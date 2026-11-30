import { apiRequest, jsonBody } from './client'

export interface AdminPage<T> { items: T[]; total: number }
export const adminApi = {
  users: (query = '') => apiRequest<AdminPage<unknown>>(`/api/v1/admin/users?q=${encodeURIComponent(query)}`),
  updateUserStatus: (userId: string, status: 'ACTIVE' | 'SUSPENDED') => apiRequest<void>(`/api/v1/admin/users/${encodeURIComponent(userId)}/status`, { method: 'PATCH', body: jsonBody({ status }) }),
  verificationQueue: () => apiRequest<AdminPage<unknown>>('/api/v1/admin/verifications'),
  reviewVerification: (id: string, decision: 'APPROVE' | 'REJECT', reason?: string) => apiRequest<void>(`/api/v1/admin/verifications/${encodeURIComponent(id)}`, { method: 'POST', body: jsonBody({ decision, reason }) }),
  jobs: () => apiRequest<AdminPage<unknown>>('/api/v1/admin/jobs'),
  reports: () => apiRequest<AdminPage<unknown>>('/api/v1/admin/reports'),
  updateReport: (id: string, status: string, notes: string) => apiRequest<void>(`/api/v1/admin/reports/${encodeURIComponent(id)}`, { method: 'PATCH', body: jsonBody({ status, notes }) }),
  analytics: () => apiRequest<Record<string, unknown>>('/api/v1/admin/analytics'),
}
