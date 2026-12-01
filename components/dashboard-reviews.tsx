import Link from "next/link"
import { ArrowRight, Star } from "lucide-react"
import type { DashboardReview } from "@/lib/dashboard-types"

type DashboardReviewsProps = {
  reviews: DashboardReview[]
  role: "customer" | "worker" | "admin"
  compact?: boolean
}

export function DashboardReviews({ reviews, role, compact = false }: DashboardReviewsProps) {
  const workerMode = role === "worker"
  const title = workerMode ? "Recent customer reviews" : "Reviews you’ve left"
  const visibleReviews = compact ? reviews.slice(0, 3) : reviews

  return (
    <section className="panel reviews-panel" aria-labelledby="dashboard-reviews-title">
      <div className="panel-heading">
        <div>
          <h2 id="dashboard-reviews-title">{title}</h2>
          <p>{workerMode ? "Feedback from your completed jobs" : "Your feedback, linked to completed work"}</p>
        </div>
        {compact && (
          <Link href={`/${role.toLowerCase()}/reviews`} className="text-link">
            View all <ArrowRight />
          </Link>
        )}
      </div>
      {visibleReviews.length > 0 ? (
        <div className="review-list">
          {visibleReviews.map((review) => (
            <article className="job-row review-row" key={review.id}>
              <span className="job-category-icon"><Star aria-hidden="true" /></span>
              <span className="job-info">
                <b>{workerMode ? review.reviewerName : review.workerName}</b>
                <small>{review.jobTitle} · {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(review.createdAt))}</small>
                <small>{review.comment}</small>
              </span>
              <span className="status-tag status-completed" aria-label={`${review.rating} out of 5 stars`}>
                <Star aria-hidden="true" /> {review.rating}/5
              </span>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Star aria-hidden="true" />
          <h3>No reviews yet</h3>
          <p>Reviews linked to completed jobs will appear here.</p>
        </div>
      )}
    </section>
  )
}
