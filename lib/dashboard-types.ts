export type DashboardRole = "CUSTOMER" | "WORKER" | "ADMIN"

export interface DashboardJob {
  id: string
  title: string
  category: string
  description: string
  area: string
  city: string
  date: string
  budget: string
  status: string
  worker: string
  createdAt: string
}

export interface OpenJob extends DashboardJob {
  photoPathnames: string[]
}

export interface DashboardReview {
  id: string
  jobId: string
  jobTitle: string
  reviewerName: string
  workerName: string
  rating: number
  comment: string
  createdAt: string
}

export interface WorkerWork {
  id: string
  title: string
  category: string
  description: string
  area: string
  city: string
  createdAt: string
}

export interface MarketplaceWorker {
  id: string
  name: string
  image: string | null
  skills: string[]
  serviceAreas: string[]
  completedJobs: number
  ratingAverage: number | null
  reviewCount: number
  works: WorkerWork[]
}

export interface DashboardSummary {
  totalJobs: number
  activeJobs: number
  completedJobs: number
  openRequests: number
  averageRating: number | null
  totalReviews: number
}

export const emptyDashboardSummary: DashboardSummary = {
  totalJobs: 0,
  activeJobs: 0,
  completedJobs: 0,
  openRequests: 0,
  averageRating: null,
  totalReviews: 0,
}
