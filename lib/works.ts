export const WORK_CATEGORIES = [
  "Electricians",
  "Plumbers",
  "Carpenters",
  "AC technicians",
  "Painters",
  "Appliance repair",
  "Home cleaning",
  "Water tank cleaning",
] as const

export const MAX_WORKS_PER_WORKER = 20

export const WORK_LIMITS = { title: 120, area: 80, city: 80, description: 600 } as const

export interface WorkInput {
  title: string
  category: string
  area: string
  city: string
  description: string
}

const cleanText = (value: unknown) => (typeof value === "string" ? value.trim() : "")

export function validateWorkInput(input: WorkInput): { ok: true; value: WorkInput } | { ok: false; error: string } {
  const value = {
    title: cleanText(input.title),
    category: cleanText(input.category),
    area: cleanText(input.area),
    city: cleanText(input.city),
    description: cleanText(input.description),
  }

  if (value.title.length < 3 || value.title.length > WORK_LIMITS.title) {
    return { ok: false, error: `Give the work a title between 3 and ${WORK_LIMITS.title} characters.` }
  }
  if (!(WORK_CATEGORIES as readonly string[]).includes(value.category)) {
    return { ok: false, error: "Choose a service from the list." }
  }
  if (value.area.length < 2 || value.area.length > WORK_LIMITS.area) {
    return { ok: false, error: "Enter the area or locality where the work was done." }
  }
  if (value.city.length < 2 || value.city.length > WORK_LIMITS.city) {
    return { ok: false, error: "Enter the city where the work was done." }
  }
  if (value.description.length > WORK_LIMITS.description) {
    return { ok: false, error: `Keep the description under ${WORK_LIMITS.description} characters.` }
  }

  return { ok: true, value }
}
