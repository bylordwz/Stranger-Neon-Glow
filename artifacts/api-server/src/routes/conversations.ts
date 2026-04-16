import { Router, type IRouter } from "express";
import { db, roomsTable, messagesTable } from "@workspace/db";
import { eq, or, desc, count, and } from "drizzle-orm";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  const { strangerId } = req.query as { strangerId: string };
  if (!strangerId) return res.status(400).json({ error: "strangerId required" });

  // Only return conversations where isSaved = true (both parties voted to save)
  const rooms = await db
    .select()
    .from(roomsTable)
    .where(
      and(
        or(eq(roomsTable.stranger1Id, strangerId), eq(roomsTable.stranger2Id, strangerId)),
        eq(roomsTable.isSaved, true)
      )
    )
    .orderBy(desc(roomsTable.startedAt));

  const conversations = await Promise.all(
    rooms.map(async (room) => {
      const matchedWith = room.stranger1Id === strangerId ? room.stranger2Name : room.stranger1Name;

      const messages = await db
        .select()
        .from(messagesTable)
        .where(eq(messagesTable.roomId, room.id))
        .orderBy(desc(messagesTable.createdAt))
        .limit(1);

      const lastMessage = messages.length > 0 ? messages[0].content : null;

      const [{ value: messageCount }] = await db
        .select({ value: count() })
        .from(messagesTable)
        .where(eq(messagesTable.roomId, room.id));

      return {
        roomId: room.id,
        matchedWith,
        lastMessage,
        messageCount: Number(messageCount),
        startedAt: room.startedAt.toISOString(),
        endedAt: room.endedAt ? room.endedAt.toISOString() : null,
      };
    })
  );

  return res.json(conversations);
});

export default router;
