import WorkSureApp from "@/components/worksure-app"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

const rolePaths = {
  CUSTOMER: "/customer/dashboard",
  WORKER: "/worker/dashboard",
  ADMIN: "/admin/dashboard",
} as const

export default async function AppRoute({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params
  const requestedRole = slug[0]?.toUpperCase() as keyof typeof rolePaths | undefined

  if (!requestedRole || !(requestedRole in rolePaths)) return <WorkSureApp />

  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect("/login")

  const userRole = session.user.role === "WORKER" || session.user.role === "ADMIN" ? session.user.role : "CUSTOMER"
  if (userRole !== requestedRole) redirect(rolePaths[userRole])

  return (
    <WorkSureApp
      currentUser={{
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        role: userRole,
      }}
    />
  )
}
