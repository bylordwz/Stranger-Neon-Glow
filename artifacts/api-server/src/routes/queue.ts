import { Router, type IRouter } from "express";
import { db, roomsTable, strangersTable } from "@workspace/db";
import { eq, and, isNull } from "drizzle-orm";
import { randomUUID } from "crypto";

const router: IRouter = Router();

// In-memory queue (simple for single-process; works for demo)
const waitingQueue: Map<string, { strangerId: string; strangerName: string; joinedAt: number }> = new Map();

router.post("/join", async (req, res) => {
  const { strangerId } = req.body as { strangerId: string };

  if (!strangerId) {
    return res.status(400).json({ error: "strangerId required" });
  }

  // Get stranger info
  const strangerRows = await db.select().from(strangersTable).where(eq(strangersTable.id, strangerId)).limit(1);
  if (strangerRows.length === 0) {
    return res.status(404).json({ error: "Stranger not found" });
  }
  const stranger = strangerRows[0];

  // Check if already in an active room
  // (handled by frontend; we just process the queue here)

  // Check if there's already someone waiting (not the same person)
  let matchedEntry: { strangerId: string; strangerName: string; joinedAt: number } | null = null;
  let matchedKey: string | null = null;

  for (const [key, entry] of waitingQueue.entries()) {
    if (entry.strangerId !== strangerId) {
      matchedEntry = entry;
      matchedKey = key;
      break;
    }
  }

  if (matchedEntry && matchedKey) {
    // Match found — create a room
    waitingQueue.delete(matchedKey);
    waitingQueue.delete(strangerId); // in case they were already queued

    const roomId = randomUUID();
    await db.insert(roomsTable).values({
      id: roomId,
      stranger1Id: matchedEntry.strangerId,
      stranger2Id: strangerId,
      stranger1Name: matchedEntry.strangerName,
      stranger2Name: stranger.name,
    });

    // Update conversation counts
    await db
      .update(strangersTable)
      .set({ totalConversations: stranger.totalConversations + 1 })
      .where(eq(strangersTable.id, strangerId));

    const matchedStranger = await db.select().from(strangersTable).where(eq(strangersTable.id, matchedEntry.strangerId)).limit(1);
    if (matchedStranger.length > 0) {
      await db
        .update(strangersTable)
        .set({ totalConversations: matchedStranger[0].totalConversations + 1 })
        .where(eq(strangersTable.id, matchedEntry.strangerId));
    }

    return res.json({ status: "matched", roomId, matchedWith: matchedEntry.strangerName });
  } else {
    // Add to queue
    waitingQueue.set(strangerId, { strangerId, strangerName: stranger.name, joinedAt: Date.now() });
    return res.json({ status: "waiting", roomId: null, matchedWith: null });
  }
});

router.post("/leave", async (req, res) => {
  const { strangerId } = req.body as { strangerId: string };
  waitingQueue.delete(strangerId);
  return res.json({ success: true });
});

export default router;
