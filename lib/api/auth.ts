import { apiRequest, jsonBody } from './client'

export type AccountRole = 'CUSTOMER' | 'WORKER' | 'ADMIN'
export interface CurrentUser { id: string; name: string; email: string; role: AccountRole }

export const authApi = {
  register: (input: { name: string; email: string; phone: string; password: string; role: Exclude<AccountRole, 'ADMIN'> }) => apiRequest<CurrentUser>('/api/v1/auth/register', { method: 'POST', body: jsonBody(input) }),
  login: (input: { identifier: string; password: string }) => apiRequest<CurrentUser>('/api/v1/auth/login', { method: 'POST', body: jsonBody(input) }),
  logout: () => apiRequest<void>('/api/v1/auth/logout', { method: 'POST' }),
  currentUser: () => apiRequest<CurrentUser>('/api/v1/auth/me'),
  requestPasswordReset: (email: string) => apiRequest<void>('/api/v1/auth/password-reset', { method: 'POST', body: jsonBody({ email }) }),
}
