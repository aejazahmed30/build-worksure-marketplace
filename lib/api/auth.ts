import { authClient } from "@/lib/auth-client"

export type AccountRole = "CUSTOMER" | "WORKER" | "ADMIN"
export interface CurrentUser { id: string; name: string; email: string; role: AccountRole }

type AuthUser = { id: string; name: string; email: string; role?: string }

function toCurrentUser(user: AuthUser): CurrentUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role === "WORKER" || user.role === "ADMIN" ? user.role : "CUSTOMER",
  }
}

export const authApi = {
  async register(input: { name: string; email: string; phone: string; password: string; role: Exclude<AccountRole, "ADMIN"> }) {
    const { data, error } = await authClient.signUp.email({
      name: input.name,
      email: input.email,
      password: input.password,
      phone: input.phone,
      role: input.role,
    })
    if (error || !data?.user) throw new Error("We couldn’t create your account. Check your details or try logging in.")
    return toCurrentUser(data.user as AuthUser)
  },
  async login(input: { identifier: string; password: string }) {
    const { data, error } = await authClient.signIn.email({ email: input.identifier, password: input.password })
    if (error?.status === 429) throw new Error("Too many sign-in attempts. Please wait a moment and try again.")
    if (error?.status === 401) throw new Error("The email or password is incorrect.")
    if (error || !data?.user) throw new Error("We couldn’t sign you in right now. Please try again.")
    return toCurrentUser(data.user as AuthUser)
  },
  async logout() {
    const { error } = await authClient.signOut()
    if (error) throw new Error("We couldn’t sign you out. Please try again.")
  },
  async currentUser() {
    const { data, error } = await authClient.getSession()
    if (error || !data?.user) throw new Error("You need to sign in to continue.")
    return toCurrentUser(data.user as AuthUser)
  },
  async requestPasswordReset(_email: string) {
    throw new Error("Password recovery is unavailable until email delivery is configured. Please contact support.")
  },
}
