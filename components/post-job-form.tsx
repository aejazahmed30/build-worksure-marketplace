"use client"

import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, ImagePlus, X } from "lucide-react"
import { createJob } from "@/app/actions/jobs"
import { JOB_PHOTO_LIMITS } from "@/lib/jobs"
import { WORK_CATEGORIES } from "@/lib/works"
import "@/components/post-job-form.css"

interface PhotoDraft {
  id: string
  file: File
  previewUrl: string
}

const MAX_PHOTOS = JOB_PHOTO_LIMITS.maxCount

export function PostJobForm() {
  const router = useRouter()
  const [title, setTitle] = useState("")
  const [category, setCategory] = useState<string>(WORK_CATEGORIES[0])
  const [description, setDescription] = useState("")
  const [area, setArea] = useState("")
  const [city, setCity] = useState("Hyderabad")
  const [preferredDate, setPreferredDate] = useState("")
  const [budgetMin, setBudgetMin] = useState("")
  const [budgetMax, setBudgetMax] = useState("")
  const [photos, setPhotos] = useState<PhotoDraft[]>([])
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const photosRef = useRef<PhotoDraft[]>([])
  useEffect(() => {
    photosRef.current = photos
  }, [photos])
  useEffect(() => {
    const previews = photosRef
    return () => previews.current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl))
  }, [])

  function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? [])
    event.target.value = ""

    const room = Math.max(MAX_PHOTOS - photos.length, 0)
    const accepted: PhotoDraft[] = []
    let problem = ""
    for (const file of selected) {
      if (!(JOB_PHOTO_LIMITS.contentTypes as readonly string[]).includes(file.type)) {
        problem = "Photos must be JPG, PNG, or WebP."
        continue
      }
      if (file.size > JOB_PHOTO_LIMITS.maxBytes) {
        problem = "Each photo must be 5 MB or smaller."
        continue
      }
      accepted.push({ id: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file) })
    }

    if (accepted.length > room) {
      problem = `You can attach up to ${MAX_PHOTOS} photos.`
      accepted.splice(room).forEach((photo) => URL.revokeObjectURL(photo.previewUrl))
    }
    setPhotos((current) => [...current, ...accepted])
    setError(problem)
  }

  function removePhoto(id: string) {
    setPhotos((current) => {
      current.filter((photo) => photo.id === id).forEach((photo) => URL.revokeObjectURL(photo.previewUrl))
      return current.filter((photo) => photo.id !== id)
    })
  }

  async function uploadPhotos() {
    const pathnames: string[] = []
    for (const photo of photos) {
      const body = new FormData()
      body.append("file", photo.file)
      const response = await fetch("/api/job-photos", { method: "POST", body })
      const payload = await response.json().catch(() => null)
      if (!response.ok || typeof payload?.pathname !== "string") {
        throw new Error(payload?.error ?? "A photo could not be uploaded. Please try again.")
      }
      pathnames.push(payload.pathname)
    }
    return pathnames
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setSubmitting(true)
    try {
      const photoPathnames = await uploadPhotos()
      const result = await createJob({
        title,
        category,
        description,
        area,
        city,
        preferredDate,
        budgetMin: Number(budgetMin),
        budgetMax: Number(budgetMax),
        photoPathnames,
      })
      if (!result.ok) {
        setError(result.error)
        return
      }
      router.push("/customer/jobs")
      router.refresh()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div className="page-heading">
        <span className="section-kicker">POST A JOB</span>
        <h1>Tell us what needs doing.</h1>
        <p>Add a few details and photos so the right local workers can respond.</p>
      </div>
      <form className="panel post-job-form" onSubmit={submit}>
        <div className="form-grid">
          <label className="form-label">
            Job title
            <input required minLength={3} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Fix a leaking kitchen tap" />
          </label>
          <label className="form-label">
            Service category
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {WORK_CATEGORIES.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="form-label">
          Describe the work
          <textarea required minLength={10} maxLength={1000} rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What needs attention, and anything the worker should know" />
        </label>
        <div className="form-grid">
          <label className="form-label">
            Area / locality
            <input required maxLength={80} value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. Madhapur" />
          </label>
          <label className="form-label">
            City
            <input required maxLength={80} value={city} onChange={(e) => setCity(e.target.value)} />
          </label>
        </div>
        <div className="form-grid">
          <label className="form-label">
            Preferred date (optional)
            <input type="date" value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} />
          </label>
          <div className="form-grid">
            <label className="form-label">
              Minimum budget (₹)
              <input required type="number" min={1} inputMode="numeric" value={budgetMin} onChange={(e) => setBudgetMin(e.target.value)} />
            </label>
            <label className="form-label">
              Maximum budget (₹)
              <input required type="number" min={1} inputMode="numeric" value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)} />
            </label>
          </div>
        </div>
        <fieldset className="job-photo-picker">
          <legend>Photos of the work (optional)</legend>
          <p id="job-photo-hint">Up to {MAX_PHOTOS} photos, JPG, PNG, or WebP, 5 MB each.</p>
          <label className="btn btn-outline job-photo-add">
            <ImagePlus aria-hidden="true" size={18} /> Add photos
            <input
              type="file"
              accept={JOB_PHOTO_LIMITS.contentTypes.join(",")}
              multiple
              className="sr-only"
              onChange={addPhotos}
              disabled={photos.length >= MAX_PHOTOS || submitting}
              aria-describedby="job-photo-hint"
            />
          </label>
          {photos.length > 0 && (
            <ul className="job-photo-list">
              {photos.map((photo, index) => (
                <li key={photo.id}>
                  <img src={photo.previewUrl} alt={`Selected photo ${index + 1}`} />
                  <button type="button" className="job-photo-remove" aria-label={`Remove photo ${index + 1}`} onClick={() => removePhoto(photo.id)}>
                    <X aria-hidden="true" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </fieldset>
        {error && <p role="alert" className="form-error">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Posting…" : "Post job"} <ArrowRight />
        </button>
      </form>
    </>
  )
}
