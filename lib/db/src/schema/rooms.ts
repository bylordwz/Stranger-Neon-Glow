import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const roomsTable = pgTable("rooms", {
  id: text("id").primaryKey(),
  stranger1Id: text("stranger1_id").notNull(),
  stranger2Id: text("stranger2_id").notNull(),
  stranger1Name: text("stranger1_name").notNull(),
  stranger2Name: text("stranger2_name").notNull(),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  endedAt: timestamp("ended_at"),
});

export const insertRoomSchema = createInsertSchema(roomsTable).omit({ startedAt: true });
export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Room = typeof roomsTable.$inferSelect;
