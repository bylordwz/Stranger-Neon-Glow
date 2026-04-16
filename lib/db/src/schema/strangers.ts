import { pgTable, text, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const strangersTable = pgTable("strangers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  language: text("language").notNull().default("en"),
  totalConversations: integer("total_conversations").notNull().default(0),
  totalMessages: integer("total_messages").notNull().default(0),
  // Rating system: 0-5 per vote, cumulative
  ratingTotal: integer("rating_total").notNull().default(0),
  ratingCount: integer("rating_count").notNull().default(0),
  // Moderation
  isBanned: boolean("is_banned").notNull().default(false),
  bannedAt: timestamp("banned_at"),
  banReason: text("ban_reason"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertStrangerSchema = createInsertSchema(strangersTable).omit({ createdAt: true });
export type InsertStranger = z.infer<typeof insertStrangerSchema>;
export type Stranger = typeof strangersTable.$inferSelect;
