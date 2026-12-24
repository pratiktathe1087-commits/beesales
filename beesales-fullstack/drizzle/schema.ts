import { index, int, json, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * BeeSales account + workspace tables.
 * - `users` holds the platform OAuth identity (openId from Manus sign-in).
 *   BeeSales never collects or stores passwords; identity is provided by
 *   Manus OAuth (Google / Microsoft / GitHub / Manus) and the session JWT
 *   is validated server-side by the starter SDK.
 * - `workspaces` stores one CRM dataset (JSON) per user, scoped by userId.
 *   Every read/write is filtered by the authenticated user — no cross-user
 *   access is possible through the API.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }).unique(),
  loginMethod: varchar("loginMethod", { length: 64 }),
  /** Current Manus team role, separate from this site's role. */
  teamRole: varchar("teamRole", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export interface WorkspaceData {
  contacts: unknown[];
  deals: unknown[];
  tasks: unknown[];
  activity: unknown[];
  settings: {
    currency: "USD" | "EUR" | "INR";
    userName: string;
    userRole: string;
    workspace: string;
  };
}

export const workspaces = mysqlTable(
  "workspaces",
  {
    userId: int("userId").primaryKey(),
    data: json("data").$type<WorkspaceData>().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [index("workspaces_updated_idx").on(t.updatedAt)],
);

export type WorkspaceRow = typeof workspaces.$inferSelect;
