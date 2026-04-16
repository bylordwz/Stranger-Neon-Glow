import { pgTable, text, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const ratingsTable = pgTable("ratings", {
  id: text("id").primaryKey(),
  roomId: text("room_id").notNull(),
  raterStrangerId: text("rater_stranger_id").notNull(),
  ratedStrangerId: text("rated_stranger_id").notNull(),
  score: integer("score").notNull(), // 0-5
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertRatingSchema = createInsertSchema(ratingsTable).omit({ createdAt: true });
export type InsertRating = z.infer<typeof insertRatingSchema>;
export type Rating = typeof ratingsTable.$inferSelect;
