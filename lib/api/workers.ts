import { apiRequest, jsonBody } from './client'

export interface WorkerProfile { id: string; name: string; bio: string; skills: string[]; experienceYears: number; serviceAreas: string[]; verified: boolean; ratingAverage: number | null; reviewCount: number; completedJobs: number; startingPrice?: number }
export interface WorkerSearchParams { query?: string; category?: string; area?: string; radiusKm?: number; minRating?: number; verified?: boolean; page?: number; size?: number }
const queryString = (params: object) => { const search = new URLSearchParams(); Object.entries(params).forEach(([key, value]) => { if (value !== undefined && value !== '') search.set(key, String(value)) }); return search.toString() }

export const workersApi = {
  search: (params: WorkerSearchParams = {}) => apiRequest<{ items: WorkerProfile[]; total: number; page: number; size: number }>(`/api/v1/workers?${queryString(params)}`),
  get: (id: string) => apiRequest<WorkerProfile>(`/api/v1/workers/${encodeURIComponent(id)}`),
  updateProfile: (input: Partial<WorkerProfile>) => apiRequest<WorkerProfile>('/api/v1/workers/me', { method: 'PUT', body: jsonBody(input) }),
  submitVerification: (documentIds: string[]) => apiRequest<void>('/api/v1/workers/me/verification', { method: 'POST', body: jsonBody({ documentIds }) }),
}
