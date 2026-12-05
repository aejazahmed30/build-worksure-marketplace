"use server"

import { randomUUID } from "node:crypto"
import { and, desc, eq, isNull, ne } from "drizzle-orm"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { jobs } from "@/lib/db/schema"
import { getDashboardData } from "@/lib/dashboard-data"

async function requireRole(role: "CUSTOMER" | "WORKER") {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== role) throw new Error("You are not authorized to perform this action.")
  return session.user
}

export type JobInput = {
  title: string
  category: string
  description: string
  area: string
  city: string
  postalCode: string
  date: string
  budgetMin: string
  budgetMax: string
}

const categories = ["Electricians", "Plumbers", "Carpenters", "AC technicians", "Painters", "Appliance repair", "Home cleaning", "Water tank cleaning"]

export async function postJob(input: JobInput) {
  const customer = await requireRole("CUSTOMER")
  const text = (value: unknown, max: number) => typeof value === "string" && value.trim().length <= max ? value.trim() : ""
  const title = text(input.title, 120)
  const category = text(input.category, 60)
  const description = text(input.description, 3000)
  const area = text(input.area, 100)
  const city = text(input.city, 100)
  const postalCode = text(input.postalCode, 20)
  if (!title || !categories.includes(category) || !description || !area || !city) throw new Error("Please complete the job title, category, details, area and city.")
  if (input.postalCode && !postalCode) throw new Error("Please enter a valid postal code.")
  const preferredAt = input.date ? new Date(`${input.date}T09:00:00+05:30`) : null
  if (input.date && (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !preferredAt || Number.isNaN(preferredAt.getTime()))) throw new Error("Please enter a valid date.")
  const validAmount = (amount: string) => /^\d{1,8}(\.\d{1,2})?$/.test(amount) && Number(amount) > 0
  if ((input.budgetMin || input.budgetMax) && (!validAmount(input.budgetMin) || !validAmount(input.budgetMax) || Number(input.budgetMin) > Number(input.budgetMax))) throw new Error("Enter a valid budget range or leave both fields blank for a quote.")
  await db.insert(jobs).values({ id: randomUUID(), customerId: customer.id, workerId: null, title, category, description, area, city, postalCode: postalCode || null, preferredAt, budgetMin: input.budgetMin || null, budgetMax: input.budgetMax || null, status: "POSTED" })
}

export async function acceptJob(id: string) {
  const worker = await requireRole("WORKER")
  if (typeof id !== "string" || id.length > 100) throw new Error("Invalid job.")
  const accepted = await db.update(jobs).set({ workerId: worker.id, status: "ACCEPTED", updatedAt: new Date() })
    .where(and(eq(jobs.id, id), eq(jobs.status, "POSTED"), isNull(jobs.workerId), ne(jobs.customerId, worker.id)))
    .returning({ id: jobs.id })
  if (!accepted.length) throw new Error("This job is no longer available.")
}

export async function getJobUpdates() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || (session.user.role !== "CUSTOMER" && session.user.role !== "WORKER")) throw new Error("Please sign in to view your jobs.")
  const role = session.user.role
  const [dashboard, available] = await Promise.all([
    getDashboardData(session.user.id, role),
    role === "WORKER" ? db.select({ id: jobs.id, title: jobs.title, category: jobs.category, description: jobs.description, area: jobs.area, city: jobs.city, preferredAt: jobs.preferredAt, budgetMin: jobs.budgetMin, budgetMax: jobs.budgetMax, createdAt: jobs.createdAt }).from(jobs).where(and(eq(jobs.status, "POSTED"), isNull(jobs.workerId), ne(jobs.customerId, session.user.id))).orderBy(desc(jobs.createdAt)).limit(100) : Promise.resolve([]),
  ])
  return {
    jobs: dashboard.jobs,
    summary: dashboard.summary,
    available: available.map(job => ({ id: job.id, title: job.title, category: job.category, description: job.description, area: job.area, city: job.city, date: job.preferredAt ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(job.preferredAt) : "Flexible", budget: job.budgetMin && job.budgetMax ? `₹${Number(job.budgetMin).toLocaleString("en-IN")}–₹${Number(job.budgetMax).toLocaleString("en-IN")}` : "Quote requested", createdAt: job.createdAt.toISOString() })),
  }
}
