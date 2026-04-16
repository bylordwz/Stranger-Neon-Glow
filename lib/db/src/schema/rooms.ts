import { pgTable, text, timestamp, boolean } from "drizzle-orm/pg-core";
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
  // Continue-vote system (both must press to save chat to messages)
  continueVote1: boolean("continue_vote1").notNull().default(false),
  continueVote2: boolean("continue_vote2").notNull().default(false),
  isSaved: boolean("is_saved").notNull().default(false),
});

export const insertRoomSchema = createInsertSchema(roomsTable).omit({ startedAt: true });
export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Room = typeof roomsTable.$inferSelect;
