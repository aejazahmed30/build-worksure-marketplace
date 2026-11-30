import { apiRequest, jsonBody } from './client'

export interface Review { id: string; jobId: string; authorName: string; rating: number; comment: string; createdAt: string }
export const reviewsApi = {
  submit: (input: { jobId: string; subjectId: string; rating: number; comment: string }) => apiRequest<Review>('/api/v1/reviews', { method: 'POST', body: jsonBody(input) }),
  listForWorker: (workerId: string, page = 0) => apiRequest<{ items: Review[]; total: number }>(`/api/v1/workers/${encodeURIComponent(workerId)}/reviews?page=${page}`),
}
