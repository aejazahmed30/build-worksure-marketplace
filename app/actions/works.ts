"use server"

import { randomUUID } from "node:crypto"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { and, count, eq } from "drizzle-orm"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { workerWorks } from "@/lib/db/schema"
import { MAX_WORKS_PER_WORKER, validateWorkInput, type WorkInput } from "@/lib/works"

type ActionResult = { ok: true } | { ok: false; error: string }

async function getSignedInWorkerId(): Promise<string | null> {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.role !== "WORKER") return null
  return session.user.id
}

export async function createWorkerWork(input: WorkInput): Promise<ActionResult> {
  const workerId = await getSignedInWorkerId()
  if (!workerId) return { ok: false, error: "Sign in with a worker account to post work." }

  const validation = validateWorkInput(input)
  if (!validation.ok) return { ok: false, error: validation.error }

  const [{ total }] = await db
    .select({ total: count() })
    .from(workerWorks)
    .where(eq(workerWorks.workerId, workerId))
  if (total >= MAX_WORKS_PER_WORKER) {
    return { ok: false, error: `You can post up to ${MAX_WORKS_PER_WORKER} works.` }
  }

  await db.insert(workerWorks).values({ id: randomUUID(), workerId, ...validation.value })
  revalidatePath("/", "layout")
  return { ok: true }
}

export async function deleteWorkerWork(workId: string): Promise<ActionResult> {
  const workerId = await getSignedInWorkerId()
  if (!workerId) return { ok: false, error: "Sign in with a worker account to manage work." }
  if (typeof workId !== "string" || workId.length === 0 || workId.length > 64) {
    return { ok: false, error: "That work could not be found." }
  }

  await db.delete(workerWorks).where(and(eq(workerWorks.id, workId), eq(workerWorks.workerId, workerId)))
  revalidatePath("/", "layout")
  return { ok: true }
}
