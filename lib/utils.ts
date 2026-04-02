import { type ClassValue, clsx } from "clsx"
import qs from "query-string"
import { twMerge } from "tailwind-merge"
import { z } from "zod"

export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)) }

export const formatDateTime = (dateString: Date) => {
  const opts: Intl.DateTimeFormatOptions = { weekday:"short", month:"short", day:"numeric", hour:"numeric", minute:"numeric", hour12:true }
  return {
    dateTime: new Date(dateString).toLocaleString("en-IN", opts),
    dateDay: new Date(dateString).toLocaleString("en-IN", { weekday:"short", year:"numeric", month:"2-digit", day:"2-digit" }),
    dateOnly: new Date(dateString).toLocaleString("en-IN", { month:"short", year:"numeric", day:"numeric" }),
    timeOnly: new Date(dateString).toLocaleString("en-IN", { hour:"numeric", minute:"numeric", hour12:true }),
  }
}

export function formatAmount(amount: number): string {
  return new Intl.NumberFormat("en-IN", { style:"currency", currency:"INR", minimumFractionDigits:2 }).format(amount)
}

export const parseStringify = (value: any) => JSON.parse(JSON.stringify(value))
export const removeSpecialCharacters = (value: string) => value.replace(/[^\w\s]/gi, "")

export function formUrlQuery({ params, key, value }: { params:string; key:string; value:string }) {
  const currentUrl = qs.parse(params)
  currentUrl[key] = value
  return qs.stringifyUrl({ url: window.location.pathname, query: currentUrl }, { skipNull: true })
}

export function encryptId(id: string) { return btoa(id) }
export function decryptId(id: string) { return atob(id) }
export const getTransactionStatus = (date: Date) => {
  const twoDaysAgo = new Date(); twoDaysAgo.setDate(twoDaysAgo.getDate() - 2)
  return date > twoDaysAgo ? "Processing" : "Success"
}
