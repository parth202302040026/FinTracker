import * as Sentry from '@sentry/nextjs'

// Track payment/transfer events with full context
export function trackTransfer(params: {
  amount: string
  senderId: string
  receiverId: string
  status: 'initiated' | 'success' | 'failed'
  error?: string
}) {
  if (params.status === 'failed') {
    Sentry.captureException(new Error(`Transfer failed: ${params.error || 'Unknown error'}`), {
      tags: {
        feature: 'payment-transfer',
        status: params.status,
      },
      extra: {
        amount: params.amount,
        // Never log actual IDs in full — just first 6 chars
        senderIdPrefix: params.senderId?.slice(0, 6),
        receiverIdPrefix: params.receiverId?.slice(0, 6),
        error: params.error,
      },
      level: 'error',
    })
  } else {
    Sentry.addBreadcrumb({
      category: 'payment',
      message: `Transfer ${params.status}`,
      data: { amount: params.amount, status: params.status },
      level: 'info',
    })
  }
}

// Track auth events
export function trackAuth(event: 'sign_in' | 'sign_up' | 'sign_out' | 'failed_login' | 'lockout') {
  Sentry.addBreadcrumb({
    category: 'auth',
    message: `Auth event: ${event}`,
    level: event === 'failed_login' || event === 'lockout' ? 'warning' : 'info',
  })

  if (event === 'lockout') {
    Sentry.captureMessage('User account locked out after repeated failures', {
      level: 'warning',
      tags: { feature: 'auth', event: 'lockout' },
    })
  }
}

// Track bank connection events
export function trackBankConnection(event: 'initiated' | 'success' | 'failed', error?: string) {
  if (event === 'failed') {
    Sentry.captureException(new Error(`Bank connection failed: ${error}`), {
      tags: { feature: 'plaid', event },
      level: 'error',
    })
  } else {
    Sentry.addBreadcrumb({
      category: 'bank',
      message: `Bank connection ${event}`,
      level: 'info',
    })
  }
}

// Track AI agent errors
export function trackAIError(error: string, context: 'chat' | 'budget') {
  Sentry.captureException(new Error(`AI Agent error [${context}]: ${error}`), {
    tags: { feature: 'ai-agent', context },
    level: 'warning',
  })
}

// Set user context (call after login — never include sensitive data)
export function setSentryUser(userId: string, email: string) {
  Sentry.setUser({
    id: userId,
    // Only set email if you're ok with it in Sentry dashboard
    // email: email,  // commented out for privacy — uncomment if needed
  })
}

// Clear user on logout
export function clearSentryUser() {
  Sentry.setUser(null)
}

// Wrap any async function with Sentry error catching
export async function withSentryTracking<T>(
  name: string,
  fn: () => Promise<T>,
  tags?: Record<string, string>
): Promise<T> {
  return await Sentry.startSpan({ name, op: 'function' }, async () => {
    try {
      return await fn()
    } catch (error) {
      Sentry.captureException(error, { tags: { operation: name, ...tags } })
      throw error
    }
  })
}
