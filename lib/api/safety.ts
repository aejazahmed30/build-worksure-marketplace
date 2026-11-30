import { apiRequest, jsonBody } from './client'

export const safetyApi = {
  report: (input: { subjectType: 'USER' | 'JOB'; subjectId: string; category: string; description: string; jobId?: string }) => apiRequest<{ id: string; status: string }>('/api/v1/reports', { method: 'POST', body: jsonBody(input) }),
  createEmergencyIncident: (input: { jobId: string; details?: string }) => apiRequest<{ id: string; status: string }>('/api/v1/emergency-incidents', { method: 'POST', body: jsonBody(input) }),
  notifications: () => apiRequest<{ items: unknown[] }>('/api/v1/notifications'),
  markNotificationRead: (id: string) => apiRequest<void>(`/api/v1/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => apiRequest<void>('/api/v1/notifications/read-all', { method: 'POST' }),
}
