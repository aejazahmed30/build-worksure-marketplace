import { sql } from "drizzle-orm"
import { boolean, index, numeric, pgTable, smallint, text, timestamp } from "drizzle-orm/pg-core"

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("emailVerified").notNull().default(false),
  image: text("image"),
  phone: text("phone").notNull(),
  role: text("role").notNull().default("CUSTOMER"),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
})

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expiresAt", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  userId: text("userId").notNull().references(() => user.id, { onDelete: "cascade" }),
})

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("accountId").notNull(),
  providerId: text("providerId").notNull(),
  userId: text("userId").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  accessTokenExpiresAt: timestamp("accessTokenExpiresAt", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
})

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expiresAt", { withTimezone: true }).notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow(),
})

export const jobs = pgTable("jobs", {
  id: text("id").primaryKey(),
  customerId: text("customer_id").notNull(),
  workerId: text("worker_id"),
  title: text("title").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  area: text("area").notNull(),
  city: text("city").notNull(),
  postalCode: text("postal_code"),
  preferredAt: timestamp("preferred_at", { withTimezone: true }),
  budgetMin: numeric("budget_min", { precision: 10, scale: 2 }).notNull(),
  budgetMax: numeric("budget_max", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull(),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  photoPathnames: text("photo_pathnames").array().notNull().default(sql`'{}'::text[]`),
})

export const reviews = pgTable("reviews", {
  id: text("id").primaryKey(),
  jobId: text("job_id").notNull(),
  reviewerId: text("reviewer_id").notNull(),
  workerId: text("worker_id").notNull(),
  rating: smallint("rating").notNull(),
  comment: text("comment").notNull(),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})

export const workerWorks = pgTable(
  "worker_works",
  {
    id: text("id").primaryKey(),
    workerId: text("worker_id").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    category: text("category").notNull(),
    area: text("area").notNull(),
    city: text("city").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("worker_works_worker_id_idx").on(table.workerId)],
)
