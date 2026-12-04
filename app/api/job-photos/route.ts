import { randomUUID } from "node:crypto"
import { get, put } from "@vercel/blob"
import { and, eq, or, sql } from "drizzle-orm"
import { headers } from "next/headers"
import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { jobs } from "@/lib/db/schema"
import { JOB_PHOTO_LIMITS, jobPhotoPrefix } from "@/lib/jobs"

const extensionByType: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
}

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user?.role !== "CUSTOMER") {
    return NextResponse.json({ error: "Only customers can attach job photos." }, { status: 403 })
  }

  const form = await request.formData()
  const file = form.get("file")
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a photo to upload." }, { status: 400 })

  const extension = extensionByType[file.type]
  if (!extension || !(JOB_PHOTO_LIMITS.contentTypes as readonly string[]).includes(file.type)) {
    return NextResponse.json({ error: "Photos must be JPG, PNG, or WebP." }, { status: 415 })
  }
  if (file.size > JOB_PHOTO_LIMITS.maxBytes) {
    return NextResponse.json({ error: "Each photo must be 5 MB or smaller." }, { status: 413 })
  }

  const blob = await put(`${jobPhotoPrefix(session.user.id)}${randomUUID()}.${extension}`, file, {
    access: "private",
    contentType: file.type,
  })
  return NextResponse.json({ pathname: blob.pathname })
}

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: "Sign in to view job photos." }, { status: 401 })

  const pathname = request.nextUrl.searchParams.get("pathname")
  if (!pathname) return NextResponse.json({ error: "Missing photo." }, { status: 400 })

  const { id: userId, role } = session.user
  const viewerCanSeeJob =
    role === "CUSTOMER"
      ? eq(jobs.customerId, userId)
      : role === "WORKER"
        ? or(eq(jobs.status, "POSTED"), eq(jobs.workerId, userId))
        : undefined

  const [job] = await db
    .select({ id: jobs.id })
    .from(jobs)
    .where(and(sql`${jobs.photoPathnames} @> ARRAY[${pathname}]::text[]`, viewerCanSeeJob))
    .limit(1)
  if (!job) return NextResponse.json({ error: "Photo not found." }, { status: 404 })

  const result = await get(pathname, {
    access: "private",
    ifNoneMatch: request.headers.get("if-none-match") ?? undefined,
  })
  if (!result) return new NextResponse("Not found", { status: 404 })

  if (result.statusCode === 304) {
    return new NextResponse(null, {
      status: 304,
      headers: { ETag: result.blob.etag, "Cache-Control": "private, no-cache" },
    })
  }

  return new NextResponse(result.stream, {
    headers: {
      "Content-Type": result.blob.contentType,
      ETag: result.blob.etag,
      "Cache-Control": "private, no-cache",
    },
  })
}
