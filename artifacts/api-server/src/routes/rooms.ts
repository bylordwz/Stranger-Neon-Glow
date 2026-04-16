import { Router, type IRouter } from "express";
import { db, messagesTable, roomsTable, strangersTable, reportsTable, ratingsTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import { randomUUID } from "crypto";

const router: IRouter = Router();

// GET /rooms/:roomId — room info + vote status
router.get("/:roomId", async (req, res) => {
  const { roomId } = req.params;
  const rooms = await db.select().from(roomsTable).where(eq(roomsTable.id, roomId)).limit(1);
  if (!rooms.length) return res.status(404).json({ error: "Room not found" });
  const r = rooms[0];
  return res.json({
    roomId: r.id,
    stranger1Id: r.stranger1Id,
    stranger2Id: r.stranger2Id,
    stranger1Name: r.stranger1Name,
    stranger2Name: r.stranger2Name,
    startedAt: r.startedAt.toISOString(),
    endedAt: r.endedAt ? r.endedAt.toISOString() : null,
    continueVote1: r.continueVote1,
    continueVote2: r.continueVote2,
    isSaved: r.isSaved,
  });
});

// GET /rooms/:roomId/messages
router.get("/:roomId/messages", async (req, res) => {
  const { roomId } = req.params;
  const messages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.roomId, roomId))
    .orderBy(asc(messagesTable.createdAt));

  return res.json(
    messages.map((m) => ({
      id: m.id,
      roomId: m.roomId,
      strangerId: m.strangerId,
      strangerName: m.strangerName,
      content: m.content,
      createdAt: m.createdAt.toISOString(),
    }))
  );
});

// POST /rooms/:roomId/messages
router.post("/:roomId/messages", async (req, res) => {
  const { roomId } = req.params;
  const { strangerId, content } = req.body as { strangerId: string; content: string };

  if (!strangerId || !content?.trim()) {
    return res.status(400).json({ error: "strangerId and content required" });
  }

  const strangerRows = await db.select().from(strangersTable).where(eq(strangersTable.id, strangerId)).limit(1);
  if (!strangerRows.length) return res.status(404).json({ error: "Stranger not found" });
  const stranger = strangerRows[0];

  const [message] = await db.insert(messagesTable).values({
    id: randomUUID(),
    roomId,
    strangerId,
    strangerName: stranger.name,
    content: content.trim(),
  }).returning();

  await db
    .update(strangersTable)
    .set({ totalMessages: stranger.totalMessages + 1 })
    .where(eq(strangersTable.id, strangerId));

  return res.status(201).json({
    id: message.id,
    roomId: message.roomId,
    strangerId: message.strangerId,
    strangerName: message.strangerName,
    content: message.content,
    createdAt: message.createdAt.toISOString(),
  });
});

// POST /rooms/:roomId/vote — continue or close
router.post("/:roomId/vote", async (req, res) => {
  const { roomId } = req.params;
  const { strangerId, vote } = req.body as { strangerId: string; vote: "continue" | "close" };

  if (!strangerId || !vote) return res.status(400).json({ error: "strangerId and vote required" });

  const rooms = await db.select().from(roomsTable).where(eq(roomsTable.id, roomId)).limit(1);
  if (!rooms.length) return res.status(404).json({ error: "Room not found" });
  const room = rooms[0];

  if (vote === "close") {
    await db.update(roomsTable).set({ endedAt: new Date() }).where(eq(roomsTable.id, roomId));
    return res.json({ result: "closed" });
  }

  // continue vote
  const isStranger1 = room.stranger1Id === strangerId;
  const isStranger2 = room.stranger2Id === strangerId;

  if (!isStranger1 && !isStranger2) {
    return res.status(403).json({ error: "Not a participant of this room" });
  }

  const updates: Record<string, boolean | Date | null> = {};
  if (isStranger1) updates.continueVote1 = true;
  else updates.continueVote2 = true;

  const newVote1 = isStranger1 ? true : room.continueVote1;
  const newVote2 = isStranger2 ? true : room.continueVote2;

  if (newVote1 && newVote2) {
    updates.isSaved = true;
  }

  await db.update(roomsTable).set(updates as any).where(eq(roomsTable.id, roomId));

  return res.json({ result: newVote1 && newVote2 ? "saved" : "waiting" });
});

// POST /rooms/:roomId/end
router.post("/:roomId/end", async (req, res) => {
  const { roomId } = req.params;
  await db.update(roomsTable).set({ endedAt: new Date() }).where(eq(roomsTable.id, roomId));
  return res.json({ success: true });
});

// POST /rooms/:roomId/report
router.post("/:roomId/report", async (req, res) => {
  const { roomId } = req.params;
  const { reporterStrangerId, reason } = req.body as { reporterStrangerId: string; reason: string };

  if (!reporterStrangerId || !reason?.trim()) {
    return res.status(400).json({ error: "reporterStrangerId and reason required" });
  }

  const rooms = await db.select().from(roomsTable).where(eq(roomsTable.id, roomId)).limit(1);
  if (!rooms.length) return res.status(404).json({ error: "Room not found" });
  const room = rooms[0];

  const reportedStrangerId =
    room.stranger1Id === reporterStrangerId ? room.stranger2Id : room.stranger1Id;

  await db.insert(reportsTable).values({
    id: randomUUID(),
    roomId,
    reporterStrangerId,
    reportedStrangerId,
    reason: reason.trim(),
  });

  return res.status(201).json({ success: true });
});

// POST /rooms/:roomId/rate — rate the other person 0-5 stars
router.post("/:roomId/rate", async (req, res) => {
  const { roomId } = req.params;
  const { raterStrangerId, score } = req.body as { raterStrangerId: string; score: number };

  if (!raterStrangerId || score === undefined || score < 0 || score > 5) {
    return res.status(400).json({ error: "raterStrangerId and score (0-5) required" });
  }

  const rooms = await db.select().from(roomsTable).where(eq(roomsTable.id, roomId)).limit(1);
  if (!rooms.length) return res.status(404).json({ error: "Room not found" });
  const room = rooms[0];

  const ratedStrangerId =
    room.stranger1Id === raterStrangerId ? room.stranger2Id : room.stranger1Id;

  // Check if already rated this room
  const existingRating = await db
    .select()
    .from(ratingsTable)
    .where(eq(ratingsTable.roomId, roomId))
    .limit(1);

  const alreadyRated = existingRating.some((r) => r.raterStrangerId === raterStrangerId);
  if (alreadyRated) return res.status(409).json({ error: "Already rated this conversation" });

  await db.insert(ratingsTable).values({
    id: randomUUID(),
    roomId,
    raterStrangerId,
    ratedStrangerId,
    score: Math.round(score),
  });

  // Update the rated stranger's cumulative rating
  const ratedRows = await db.select().from(strangersTable).where(eq(strangersTable.id, ratedStrangerId)).limit(1);
  if (ratedRows.length > 0) {
    const rated = ratedRows[0];
    await db
      .update(strangersTable)
      .set({
        ratingTotal: rated.ratingTotal + Math.round(score),
        ratingCount: rated.ratingCount + 1,
      })
      .where(eq(strangersTable.id, ratedStrangerId));
  }

  return res.status(201).json({ success: true });
});

export default router;
