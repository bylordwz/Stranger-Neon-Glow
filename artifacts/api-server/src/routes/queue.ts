import { Router, type IRouter } from "express";
import { db, roomsTable, strangersTable } from "@workspace/db";
import { eq, and, or, isNull } from "drizzle-orm";
import { randomUUID } from "crypto";

const router: IRouter = Router();

const waitingQueue: Map<string, { strangerId: string; strangerName: string; joinedAt: number }> = new Map();

// Pending match notifications for the "waiting" user (User A) who got matched while waiting
const pendingMatches: Map<string, { roomId: string; matchedWith: string }> = new Map();

router.post("/join", async (req, res) => {
  const { strangerId } = req.body as { strangerId: string };
  if (!strangerId) return res.status(400).json({ error: "strangerId required" });

  // 1. Check if this user already has a pending match (was matched by another poller while they were queued)
  const pending = pendingMatches.get(strangerId);
  if (pending) {
    pendingMatches.delete(strangerId);
    return res.json({ status: "matched", roomId: pending.roomId, matchedWith: pending.matchedWith });
  }

  const strangerRows = await db.select().from(strangersTable).where(eq(strangersTable.id, strangerId)).limit(1);
  if (!strangerRows.length) return res.status(404).json({ error: "Stranger not found" });
  const stranger = strangerRows[0];

  // 2. Look for a waiting match in the queue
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
    // Remove both from queue
    waitingQueue.delete(matchedKey);
    waitingQueue.delete(strangerId);

    // 3. Check for existing active room between these two — reuse it instead of creating a duplicate
    const existingRooms = await db
      .select()
      .from(roomsTable)
      .where(
        and(
          isNull(roomsTable.endedAt),
          or(
            and(eq(roomsTable.stranger1Id, matchedEntry.strangerId), eq(roomsTable.stranger2Id, strangerId)),
            and(eq(roomsTable.stranger1Id, strangerId), eq(roomsTable.stranger2Id, matchedEntry.strangerId))
          )
        )
      )
      .limit(1);

    let roomId: string;

    if (existingRooms.length > 0) {
      roomId = existingRooms[0].id;
    } else {
      roomId = randomUUID();
      await db.insert(roomsTable).values({
        id: roomId,
        stranger1Id: matchedEntry.strangerId,
        stranger2Id: strangerId,
        stranger1Name: matchedEntry.strangerName,
        stranger2Name: stranger.name,
      });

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
    }

    // 4. Notify User A (the one who was waiting) via pendingMatches — their next poll will get the match
    pendingMatches.set(matchedEntry.strangerId, { roomId, matchedWith: stranger.name });

    // 5. Return match immediately to User B (the current poller who triggered the match)
    return res.json({ status: "matched", roomId, matchedWith: matchedEntry.strangerName });
  }

  // 6. No match yet — add to queue and wait
  waitingQueue.set(strangerId, { strangerId, strangerName: stranger.name, joinedAt: Date.now() });
  return res.json({ status: "waiting", roomId: null, matchedWith: null });
});

router.post("/leave", async (req, res) => {
  const { strangerId } = req.body as { strangerId: string };
  waitingQueue.delete(strangerId);
  pendingMatches.delete(strangerId);
  return res.json({ success: true });
});

export default router;
