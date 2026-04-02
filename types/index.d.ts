declare type SearchParamProps = {
  params: { [key: string]: string }
  searchParams: { [key: string]: string | string[] | undefined }
}

declare type User = {
  $id: string; email: string; userId: string;
  firstName: string; lastName: string; name?: string;
  dwollaCustomerUrl?: string; dwollaCustomerId?: string;
  address1?: string; city?: string; state?: string;
  postalCode?: string; dateOfBirth?: string; ssn?: string;
}
