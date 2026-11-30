import { apiRequest, jsonBody } from './client'

export type JobStatus = 'POSTED' | 'ACCEPTED' | 'ARRIVED' | 'IN_PROGRESS' | 'COMPLETED' | 'CUSTOMER_CONFIRMED' | 'CANCELLED' | 'DISPUTED' | 'RESOLVED'
export interface JobRecord { id: string; title: string; category: string; description: string; area: string; preferredAt?: string; budgetMin?: number; budgetMax?: number; status: JobStatus; customerId: string; workerId?: string; createdAt: string }
export interface CreateJobInput { title: string; category: string; description: string; area: string; city: string; postalCode?: string; preferredAt?: string; flexibleSchedule: boolean; budgetMin?: number; budgetMax?: number; quoteRequested: boolean }

export const jobsApi = {
  create: (input: CreateJobInput) => apiRequest<JobRecord>('/api/v1/jobs', { method: 'POST', body: jsonBody(input) }),
  search: (params: { category?: string; area?: string; status?: JobStatus; page?: number; size?: number } = {}) => { const query = new URLSearchParams(Object.entries(params).filter(([,v]) => v !== undefined).map(([k,v]) => [k, String(v)])).toString(); return apiRequest<{ items: JobRecord[]; total: number }>(`/api/v1/jobs${query ? `?${query}` : ''}`) },
  get: (id: string) => apiRequest<JobRecord>(`/api/v1/jobs/${encodeURIComponent(id)}`),
  accept: (id: string) => apiRequest<JobRecord>(`/api/v1/jobs/${encodeURIComponent(id)}/accept`, { method: 'POST' }),
  cancel: (id: string, reason: string) => apiRequest<JobRecord>(`/api/v1/jobs/${encodeURIComponent(id)}/cancel`, { method: 'POST', body: jsonBody({ reason }) }),
  generateArrivalOtp: (id: string) => apiRequest<{ expiresAt: string }>('/api/v1/jobs/' + encodeURIComponent(id) + '/arrival-otp', { method: 'POST' }),
  verifyArrivalOtp: (id: string, code: string) => apiRequest<JobRecord>(`/api/v1/jobs/${encodeURIComponent(id)}/arrival-otp/verify`, { method: 'POST', body: jsonBody({ code }) }),
  start: (id: string) => apiRequest<JobRecord>(`/api/v1/jobs/${encodeURIComponent(id)}/start`, { method: 'POST' }),
  uploadEvidence: async (id: string, files: File[]) => { const body = new FormData(); files.forEach(file => body.append('files', file)); return apiRequest<{ id: string; url: string }[]>(`/api/v1/jobs/${encodeURIComponent(id)}/evidence`, { method: 'POST', body }) },
  complete: (id: string) => apiRequest<JobRecord>(`/api/v1/jobs/${encodeURIComponent(id)}/complete`, { method: 'POST' }),
  confirmCompletion: (id: string) => apiRequest<JobRecord>(`/api/v1/jobs/${encodeURIComponent(id)}/confirm-completion`, { method: 'POST' }),
  dispute: (id: string, reason: string) => apiRequest<JobRecord>(`/api/v1/jobs/${encodeURIComponent(id)}/disputes`, { method: 'POST', body: jsonBody({ reason }) }),
}
