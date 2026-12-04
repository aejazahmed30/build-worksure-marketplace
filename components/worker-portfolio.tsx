"use client"

import { MapPin, Plus, X } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState, useTransition, type FormEvent } from "react"
import { createWorkerWork, deleteWorkerWork } from "@/app/actions/works"
import type { WorkerWork } from "@/lib/dashboard-types"
import { MAX_WORKS_PER_WORKER, WORK_CATEGORIES, WORK_LIMITS } from "@/lib/works"
import "./worker-portfolio.css"

const postedDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" })

function WorkMeta({ work }: { work: WorkerWork }) {
  return (
    <div className="work-meta">
      <span>{work.category}</span>
      <span>
        <MapPin size={14} aria-hidden="true" />
        {work.area}, {work.city}
      </span>
      <span>Posted {postedDate.format(new Date(work.createdAt))}</span>
    </div>
  )
}

export function WorkerPortfolio({ works }: { works: WorkerWork[] }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [title, setTitle] = useState("")
  const [category, setCategory] = useState<string>(WORK_CATEGORIES[0])
  const [area, setArea] = useState("")
  const [city, setCity] = useState("Hyderabad")
  const [description, setDescription] = useState("")
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const limitReached = works.length >= MAX_WORKS_PER_WORKER

  const addWork = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setNotice("")
    startTransition(async () => {
      const result = await createWorkerWork({ title, category, area, city, description })
      if (!result.ok) {
        setError(result.error)
        return
      }
      setTitle("")
      setArea("")
      setDescription("")
      setNotice("Work added. It now shows on your profile and in your service area.")
      router.refresh()
    })
  }

  const removeWork = (workId: string) => {
    setError("")
    setNotice("")
    startTransition(async () => {
      const result = await deleteWorkerWork(workId)
      if (!result.ok) {
        setError(result.error)
        return
      }
      setNotice("Work removed from your profile.")
      router.refresh()
    })
  }

  return (
    <section className="panel portfolio-panel" aria-labelledby="portfolio-heading">
      <div className="portfolio-head">
        <div>
          <h2 id="portfolio-heading">Your portfolio</h2>
          <p>
            Show finished jobs by service and area. Each work appears on your profile and adds its area to the places customers find you.
          </p>
        </div>
        <span className="portfolio-count">
          {works.length} of {MAX_WORKS_PER_WORKER} works
        </span>
      </div>

      {limitReached ? (
        <p className="portfolio-notice">You have reached the {MAX_WORKS_PER_WORKER}-work limit. Remove a work to add another.</p>
      ) : (
        <form className="portfolio-form" onSubmit={addWork}>
          <label>
            Work title
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              minLength={3}
              maxLength={WORK_LIMITS.title}
              required
              placeholder="Rewired a 3BHK apartment"
            />
          </label>
          <label>
            Service
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              {WORK_CATEGORIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label>
            Area or locality
            <input
              value={area}
              onChange={(event) => setArea(event.target.value)}
              minLength={2}
              maxLength={WORK_LIMITS.area}
              required
              placeholder="Gachibowli"
            />
          </label>
          <label>
            City
            <input
              value={city}
              onChange={(event) => setCity(event.target.value)}
              minLength={2}
              maxLength={WORK_LIMITS.city}
              required
            />
          </label>
          <label className="portfolio-wide">
            Description <span className="portfolio-optional">Optional</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={WORK_LIMITS.description}
              rows={4}
              placeholder="What you did, materials used, and how long it took"
            />
          </label>
          <div className="portfolio-actions">
            <button className="btn btn-primary" type="submit" disabled={isPending}>
              <Plus size={16} aria-hidden="true" /> {isPending ? "Saving…" : "Post work"}
            </button>
          </div>
        </form>
      )}

      {error && <p className="portfolio-error" role="alert">{error}</p>}
      {notice && <p className="portfolio-notice" role="status">{notice}</p>}

      {works.length === 0 ? (
        <p className="work-empty">No works posted yet. Add your first work so customers nearby can see what you do.</p>
      ) : (
        <ul className="work-list">
          {works.map((work) => (
            <li className="work-card" key={work.id}>
              <h3>{work.title}</h3>
              <WorkMeta work={work} />
              {work.description && <p>{work.description}</p>}
              <button
                className="btn btn-outline work-remove"
                type="button"
                onClick={() => removeWork(work.id)}
                disabled={isPending}
                aria-label={`Remove ${work.title}`}
              >
                <X size={15} aria-hidden="true" /> Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function WorkerWorksList({ works }: { works: WorkerWork[] }) {
  return (
    <section className="works-showcase" aria-labelledby="worker-works-heading">
      <h3 id="worker-works-heading">Recent work</h3>
      {works.length === 0 ? (
        <p className="work-empty">No work has been posted yet.</p>
      ) : (
        <ul className="work-list">
          {works.map((work) => (
            <li className="work-card" key={work.id}>
              <h4>{work.title}</h4>
              <WorkMeta work={work} />
              {work.description && <p>{work.description}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
