import "server-only"
import { and, avg, count, desc, eq, inArray, isNull } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"
import { db } from "@/lib/db"
import { jobs, reviews, user, workerWorks } from "@/lib/db/schema"
import type { DashboardJob, DashboardReview, DashboardRole, DashboardSummary, MarketplaceWorker, OpenJob, WorkerWork } from "@/lib/dashboard-types"
import { emptyDashboardSummary } from "@/lib/dashboard-types"

const statusLabels: Record<string, string> = {
  POSTED: "Posted",
  ACCEPTED: "Confirmed",
  ARRIVED: "Worker en route",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CUSTOMER_CONFIRMED: "Completed",
  CANCELLED: "Cancelled",
  DISPUTED: "Disputed",
  RESOLVED: "Resolved",
}

function formatDate(value: Date | null) {
  if (!value) return "Schedule to be confirmed"
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(value)
}

function formatBudget(minimum: string | null, maximum: string | null) {
  if (minimum === null || maximum === null) return "Quote requested"
  const min = Number(minimum).toLocaleString("en-IN")
  const max = Number(maximum).toLocaleString("en-IN")
  return `₹${min}–₹${max}`
}

function toWorkerWork(work: typeof workerWorks.$inferSelect): WorkerWork {
  return {
    id: work.id,
    title: work.title,
    category: work.category,
    description: work.description,
    area: work.area,
    city: work.city,
    createdAt: work.createdAt.toISOString(),
  }
}

export async function getMarketplaceWorkers(): Promise<MarketplaceWorker[]> {
  const workerRows = await db
    .select({ id: user.id, name: user.name, image: user.image })
    .from(user)
    .where(eq(user.role, "WORKER"))
    .orderBy(desc(user.createdAt))
    .limit(100)

  if (workerRows.length === 0) return []

  const workerIds = workerRows.map((worker) => worker.id)
  const [jobRows, reviewRows, workRows] = await Promise.all([
    db
      .select({ workerId: jobs.workerId, category: jobs.category, area: jobs.area, city: jobs.city, status: jobs.status })
      .from(jobs)
      .where(inArray(jobs.workerId, workerIds)),
    db
      .select({ workerId: reviews.workerId, average: avg(reviews.rating), total: count() })
      .from(reviews)
      .where(inArray(reviews.workerId, workerIds))
      .groupBy(reviews.workerId),
    db
      .select()
      .from(workerWorks)
      .where(inArray(workerWorks.workerId, workerIds))
      .orderBy(desc(workerWorks.createdAt)),
  ])

  const jobsByWorker = new Map<string, typeof jobRows>()
  for (const job of jobRows) {
    if (!job.workerId) continue
    const rows = jobsByWorker.get(job.workerId) ?? []
    rows.push(job)
    jobsByWorker.set(job.workerId, rows)
  }
  const reviewsByWorker = new Map(reviewRows.map((review) => [review.workerId, review]))
  const worksByWorker = new Map<string, WorkerWork[]>()
  for (const work of workRows) {
    const rows = worksByWorker.get(work.workerId) ?? []
    rows.push(toWorkerWork(work))
    worksByWorker.set(work.workerId, rows)
  }

  return workerRows.map((worker) => {
    const workerJobs = jobsByWorker.get(worker.id) ?? []
    const review = reviewsByWorker.get(worker.id)
    return {
      id: worker.id,
      name: worker.name,
      image: worker.image,
      skills: [...new Set(workerJobs.map((job) => job.category).filter(Boolean))],
      serviceAreas: [
        ...new Set(
          [
            ...workerJobs.map((job) => [job.area, job.city].filter(Boolean).join(", ")),
            ...(worksByWorker.get(worker.id) ?? []).map((work) => [work.area, work.city].filter(Boolean).join(", ")),
          ].filter(Boolean),
        ),
      ],
      completedJobs: workerJobs.filter((job) => job.status === "COMPLETED" || job.status === "CUSTOMER_CONFIRMED").length,
      ratingAverage: review?.average == null ? null : Number(review.average),
      reviewCount: Number(review?.total ?? 0),
      works: worksByWorker.get(worker.id) ?? [],
    }
  })
}

export async function getWorkerWorks(workerId: string): Promise<WorkerWork[]> {
  const rows = await db
    .select()
    .from(workerWorks)
    .where(eq(workerWorks.workerId, workerId))
    .orderBy(desc(workerWorks.createdAt))
  return rows.map(toWorkerWork)
}

export async function getOpenJobs(): Promise<OpenJob[]> {
  const rows = await db
    .select({
      id: jobs.id,
      title: jobs.title,
      category: jobs.category,
      description: jobs.description,
      area: jobs.area,
      city: jobs.city,
      preferredAt: jobs.preferredAt,
      budgetMin: jobs.budgetMin,
      budgetMax: jobs.budgetMax,
      status: jobs.status,
      createdAt: jobs.createdAt,
      photoPathnames: jobs.photoPathnames,
    })
    .from(jobs)
    .where(and(eq(jobs.status, "POSTED"), isNull(jobs.workerId)))
    .orderBy(desc(jobs.createdAt))
    .limit(50)

  return rows.map((job) => ({
    id: job.id,
    title: job.title,
    category: job.category,
    description: job.description,
    area: job.area,
    city: job.city,
    date: formatDate(job.preferredAt),
    budget: formatBudget(job.budgetMin, job.budgetMax),
    status: statusLabels[job.status] ?? job.status,
    worker: "Awaiting match",
    createdAt: job.createdAt.toISOString(),
    photoPathnames: job.photoPathnames,
  }))
}

export async function getDashboardData(userId: string, role: DashboardRole): Promise<{
  jobs: DashboardJob[]
  reviews: DashboardReview[]
  summary: DashboardSummary
}> {
  if (role === "ADMIN") return { jobs: [], reviews: [], summary: emptyDashboardSummary }

  const workerMode = role === "WORKER"
  const assignedWorker = alias(user, "assigned_worker")
  const reviewerUser = alias(user, "reviewer_user")
  const reviewWorker = alias(user, "review_worker")
  const ownerColumn = workerMode ? jobs.workerId : jobs.customerId
  const reviewOwnerColumn = workerMode ? reviews.workerId : reviews.reviewerId

  const [jobRows, reviewRows, jobStatusRows, reviewSummaryRows] = await Promise.all([
    db
      .select({
        id: jobs.id,
        title: jobs.title,
        category: jobs.category,
        description: jobs.description,
        area: jobs.area,
        city: jobs.city,
        preferredAt: jobs.preferredAt,
        budgetMin: jobs.budgetMin,
        budgetMax: jobs.budgetMax,
        status: jobs.status,
        createdAt: jobs.createdAt,
        workerName: assignedWorker.name,
      })
      .from(jobs)
      .leftJoin(assignedWorker, eq(jobs.workerId, assignedWorker.id))
      .where(eq(ownerColumn, userId))
      .orderBy(desc(jobs.createdAt))
      .limit(50),
    db
      .select({
        id: reviews.id,
        jobId: reviews.jobId,
        jobTitle: jobs.title,
        reviewerName: reviewerUser.name,
        workerName: reviewWorker.name,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .innerJoin(jobs, eq(reviews.jobId, jobs.id))
      .leftJoin(reviewerUser, eq(reviews.reviewerId, reviewerUser.id))
      .leftJoin(reviewWorker, eq(reviews.workerId, reviewWorker.id))
      .where(eq(reviewOwnerColumn, userId))
      .orderBy(desc(reviews.createdAt))
      .limit(50),
    db
      .select({ status: jobs.status, total: count() })
      .from(jobs)
      .where(eq(ownerColumn, userId))
      .groupBy(jobs.status),
    db
      .select({ average: avg(reviews.rating), total: count() })
      .from(reviews)
      .where(eq(reviewOwnerColumn, userId)),
  ])

  const statusCounts = new Map(jobStatusRows.map((row) => [row.status, Number(row.total)]))
  const statusTotal = (...statuses: string[]) => statuses.reduce((total, status) => total + (statusCounts.get(status) ?? 0), 0)
  const reviewSummary = reviewSummaryRows[0]

  return {
    jobs: jobRows.map((job) => ({
      id: job.id,
      title: job.title,
      category: job.category,
      description: job.description,
      area: job.area,
      city: job.city,
      date: formatDate(job.preferredAt),
      budget: formatBudget(job.budgetMin, job.budgetMax),
      status: statusLabels[job.status] ?? job.status,
      worker: job.workerName ?? "Worker assignment pending",
      createdAt: job.createdAt.toISOString(),
    })),
    reviews: reviewRows.map((review) => ({
      id: review.id,
      jobId: review.jobId,
      jobTitle: review.jobTitle,
      reviewerName: review.reviewerName ?? "WorkSure customer",
      workerName: review.workerName ?? "WorkSure worker",
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt.toISOString(),
    })),
    summary: {
      totalJobs: statusTotal("POSTED", "ACCEPTED", "ARRIVED", "IN_PROGRESS", "COMPLETED", "CUSTOMER_CONFIRMED", "CANCELLED", "DISPUTED", "RESOLVED"),
      activeJobs: statusTotal("ACCEPTED", "ARRIVED", "IN_PROGRESS"),
      completedJobs: statusTotal("COMPLETED", "CUSTOMER_CONFIRMED"),
      openRequests: statusTotal("POSTED"),
      averageRating: reviewSummary?.average === null || reviewSummary?.average === undefined ? null : Number(reviewSummary.average),
      totalReviews: Number(reviewSummary?.total ?? 0),
    },
  }
}
