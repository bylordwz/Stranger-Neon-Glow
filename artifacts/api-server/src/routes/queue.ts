import { Router, type IRouter } from "express";
import { db, roomsTable, strangersTable } from "@workspace/db";
import { eq, and, or, isNull } from "drizzle-orm";
import { randomUUID } from "crypto";

const router: IRouter = Router();

interface QueueEntry {
  strangerId: string;
  strangerName: string;
  aliasLang: string;
  isPremium: boolean;  // premium = only match with own lang
  joinedAt: number;
}

// In-memory queue — single-process safe (Node.js is single-threaded)
const waitingQueue = new Map<string, QueueEntry>();

// Pending match notifications for the "waiting" user (User A) matched while polling
const pendingMatches = new Map<string, { roomId: string; matchedWith: string }>();

function findMatch(seeker: QueueEntry): QueueEntry | null {
  // Pass 1: same language (respects both parties' premium constraints)
  for (const candidate of waitingQueue.values()) {
    if (candidate.strangerId === seeker.strangerId) continue;
    if (seeker.isPremium && candidate.aliasLang !== seeker.aliasLang) continue;
    if (candidate.isPremium && candidate.aliasLang !== seeker.aliasLang) continue;
    if (candidate.aliasLang === seeker.aliasLang) return candidate;
  }

  // Pass 2: any language (only for non-premium seekers)
  if (!seeker.isPremium) {
    for (const candidate of waitingQueue.values()) {
      if (candidate.strangerId === seeker.strangerId) continue;
      if (candidate.isPremium && candidate.aliasLang !== seeker.aliasLang) continue;
      return candidate;
    }
  }

  return null;
}

router.post("/join", async (req, res) => {
  const { strangerId, aliasLang: bodyAliasLang, isPremium: bodyIsPremium } = req.body as {
    strangerId: string;
    aliasLang?: string;
    isPremium?: boolean;
  };

  if (!strangerId) return res.status(400).json({ error: "strangerId required" });

  // 1. Check pending match (was matched while waiting)
  const pending = pendingMatches.get(strangerId);
  if (pending) {
    pendingMatches.delete(strangerId);
    return res.json({ status: "matched", roomId: pending.roomId, matchedWith: pending.matchedWith });
  }

  const strangerRows = await db
    .select()
    .from(strangersTable)
    .where(eq(strangersTable.id, strangerId))
    .limit(1);
  if (!strangerRows.length) return res.status(404).json({ error: "Stranger not found" });
  const stranger = strangerRows[0];

  // 2. Ban check
  if (stranger.isBanned) {
    return res.status(403).json({ error: "banned", message: "Your account has been suspended." });
  }

  const aliasLang = bodyAliasLang ?? stranger.language ?? "en";
  const isPremium = bodyIsPremium ?? false;

  const seeker: QueueEntry = {
    strangerId,
    strangerName: stranger.name,
    aliasLang,
    isPremium,
    joinedAt: Date.now(),
  };

  // 3. Try to find a match
  const matchedEntry = findMatch(seeker);

  if (matchedEntry) {
    // CRITICAL: Remove matched pair from queue BEFORE any async operations
    // (prevents race condition where a third concurrent poller could see them)
    waitingQueue.delete(matchedEntry.strangerId);
    waitingQueue.delete(strangerId);

    // 4. Check for existing active room between these two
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

      // Update conversation counts
      await Promise.all([
        db.update(strangersTable).set({ totalConversations: stranger.totalConversations + 1 }).where(eq(strangersTable.id, strangerId)),
        db.update(strangersTable).set({ totalConversations: matchedEntry.joinedAt }).where(eq(strangersTable.id, matchedEntry.strangerId)),
      ]);
    }

    // 5. Notify waiting user A via pendingMatches
    pendingMatches.set(matchedEntry.strangerId, { roomId, matchedWith: stranger.name });

    // 6. Return match to current user B
    return res.json({ status: "matched", roomId, matchedWith: matchedEntry.strangerName });
  }

  // 7. No match — add/update in queue and wait
  waitingQueue.set(strangerId, seeker);
  return res.json({ status: "waiting", roomId: null, matchedWith: null });
});

router.post("/leave", async (req, res) => {
  const { strangerId } = req.body as { strangerId: string };
  waitingQueue.delete(strangerId);
  pendingMatches.delete(strangerId);
  return res.json({ success: true });
});

export default router;
