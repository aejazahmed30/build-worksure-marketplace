export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message)
    this.name = 'ApiError'
  }
}

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '')

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!baseUrl) throw new ApiError('The WorkSure API is not connected. Configure NEXT_PUBLIC_API_BASE_URL to enable live data.', 0, 'API_NOT_CONFIGURED')
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    credentials: 'include',
    headers: { Accept: 'application/json', ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...init.headers },
  })
  const payload = response.status === 204 ? undefined : await response.json().catch(() => undefined)
  if (!response.ok) {
    throw new ApiError(payload?.message || 'The request could not be completed.', response.status, payload?.code)
  }
  return payload as T
}

export const jsonBody = (value: unknown) => JSON.stringify(value)
