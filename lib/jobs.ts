import { WORK_CATEGORIES } from "@/lib/works"

export const JOB_PHOTO_LIMITS = {
  maxCount: 5,
  maxBytes: 5 * 1024 * 1024,
  contentTypes: ["image/jpeg", "image/png", "image/webp"],
} as const

const JOB_TEXT_LIMITS = { title: 120, area: 80, city: 80, description: 1000 } as const
const MAX_BUDGET = 1_000_000
const MAX_PATHNAME_LENGTH = 300
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export interface ValidatedJob {
  title: string
  category: string
  description: string
  area: string
  city: string
  preferredAt: Date | null
  budgetMin: number
  budgetMax: number
  photoPathnames: string[]
}

type ValidationResult = { ok: true; value: ValidatedJob } | { ok: false; error: string }

export function jobPhotoPrefix(userId: string) {
  return `job-photos/${userId}/`
}

export function jobPhotoUrl(pathname: string) {
  return `/api/job-photos?pathname=${encodeURIComponent(pathname)}`
}

function readText(value: unknown) {
  return typeof value === "string" ? value.trim() : ""
}

function fail(error: string): ValidationResult {
  return { ok: false, error }
}

export function validateJobInput(input: unknown, userId: string): ValidationResult {
  if (typeof input !== "object" || input === null) return fail("Check the job details and try again.")

  const draft = input as Record<string, unknown>
  const title = readText(draft.title)
  const category = readText(draft.category)
  const description = readText(draft.description)
  const area = readText(draft.area)
  const city = readText(draft.city)
  const preferredDate = readText(draft.preferredDate)
  const budgetMin = Number(draft.budgetMin)
  const budgetMax = Number(draft.budgetMax)
  const photos: unknown[] = Array.isArray(draft.photoPathnames) ? draft.photoPathnames : []

  if (title.length < 3 || title.length > JOB_TEXT_LIMITS.title) {
    return fail(`Add a job title between 3 and ${JOB_TEXT_LIMITS.title} characters.`)
  }
  if (!(WORK_CATEGORIES as readonly string[]).includes(category)) return fail("Choose a service category.")
  if (description.length < 10 || description.length > JOB_TEXT_LIMITS.description) {
    return fail(`Describe the work in 10 to ${JOB_TEXT_LIMITS.description} characters.`)
  }
  if (area.length < 2 || area.length > JOB_TEXT_LIMITS.area) return fail("Add the area or locality for the work.")
  if (city.length < 2 || city.length > JOB_TEXT_LIMITS.city) return fail("Add the city for the work.")
  if (
    !Number.isFinite(budgetMin) ||
    !Number.isFinite(budgetMax) ||
    budgetMin <= 0 ||
    budgetMax < budgetMin ||
    budgetMax > MAX_BUDGET
  ) {
    return fail("Enter a budget range, with the maximum at least the minimum.")
  }

  let preferredAt: Date | null = null
  if (preferredDate) {
    const parsed = DATE_PATTERN.test(preferredDate) ? new Date(`${preferredDate}T00:00:00+05:30`) : null
    if (!parsed || Number.isNaN(parsed.getTime())) return fail("Choose a valid preferred date.")
    preferredAt = parsed
  }

  const prefix = jobPhotoPrefix(userId)
  const photosAreValid =
    photos.length <= JOB_PHOTO_LIMITS.maxCount &&
    photos.every(
      (pathname) =>
        typeof pathname === "string" && pathname.startsWith(prefix) && pathname.length <= MAX_PATHNAME_LENGTH,
    )
  if (!photosAreValid) return fail(`Attach up to ${JOB_PHOTO_LIMITS.maxCount} photos uploaded from your account.`)

  return {
    ok: true,
    value: {
      title,
      category,
      description,
      area,
      city,
      preferredAt,
      budgetMin,
      budgetMax,
      photoPathnames: photos as string[],
    },
  }
}
