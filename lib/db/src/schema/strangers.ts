import { pgTable, text, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const strangersTable = pgTable("strangers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  totalConversations: integer("total_conversations").notNull().default(0),
  totalMessages: integer("total_messages").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertStrangerSchema = createInsertSchema(strangersTable).omit({ createdAt: true });
export type InsertStranger = z.infer<typeof insertStrangerSchema>;
export type Stranger = typeof strangersTable.$inferSelect;
