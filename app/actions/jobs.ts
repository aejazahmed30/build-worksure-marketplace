"use server"

import { randomUUID } from "node:crypto"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { and, eq, isNull } from "drizzle-orm"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { jobs } from "@/lib/db/schema"
import { validateJobInput } from "@/lib/jobs"

type ActionResult = { ok: true } | { ok: false; error: string }

async function getSessionUser() {
  const session = await auth.api.getSession({ headers: await headers() })
  return session?.user ?? null
}

export async function createJob(input: unknown): Promise<({ ok: true; id: string } | { ok: false; error: string })> {
  const user = await getSessionUser()
  if (user?.role !== "CUSTOMER") return { ok: false, error: "Sign in as a customer to post a job." }

  const validation = validateJobInput(input, user.id)
  if (!validation.ok) return validation

  const id = randomUUID()
  const job = validation.value
  await db.insert(jobs).values({
    id,
    customerId: user.id,
    workerId: null,
    title: job.title,
    category: job.category,
    description: job.description,
    area: job.area,
    city: job.city,
    preferredAt: job.preferredAt,
    budgetMin: String(job.budgetMin),
    budgetMax: String(job.budgetMax),
    status: "POSTED",
    photoPathnames: job.photoPathnames,
  })

  revalidatePath("/", "layout")
  return { ok: true, id }
}

export async function acceptJob(jobId: string): Promise<ActionResult> {
  const user = await getSessionUser()
  if (user?.role !== "WORKER") return { ok: false, error: "Sign in as a worker to accept requests." }
  if (typeof jobId !== "string" || jobId.length === 0 || jobId.length > 100) {
    return { ok: false, error: "This request could not be found." }
  }

  const accepted = await db
    .update(jobs)
    .set({ workerId: user.id, status: "ACCEPTED", updatedAt: new Date() })
    .where(and(eq(jobs.id, jobId), eq(jobs.status, "POSTED"), isNull(jobs.workerId)))
    .returning({ id: jobs.id })

  if (accepted.length === 0) return { ok: false, error: "This request was already accepted or is no longer open." }

  revalidatePath("/", "layout")
  return { ok: true }
}
