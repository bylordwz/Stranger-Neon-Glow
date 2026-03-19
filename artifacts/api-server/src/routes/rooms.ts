import { Router, type IRouter } from "express";
import { db, messagesTable, roomsTable, strangersTable, reportsTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import { randomUUID } from "crypto";

const router: IRouter = Router();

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
  });
});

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

router.post("/:roomId/end", async (req, res) => {
  const { roomId } = req.params;
  await db.update(roomsTable).set({ endedAt: new Date() }).where(eq(roomsTable.id, roomId));
  return res.json({ success: true });
});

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

export default router;
