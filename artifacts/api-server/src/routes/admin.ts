import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { db, strangersTable, roomsTable, reportsTable, messagesTable, ratingsTable } from "@workspace/db";
import { eq, desc, count, or, sql } from "drizzle-orm";

const router: IRouter = Router();

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "familiar_admin_2026";

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const password = req.headers["x-admin-password"] ?? req.query.password;
  if (password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  return next();
}

router.use(requireAdmin);

// Stats overview
router.get("/stats", async (_req, res) => {
  const [totalUsers] = await db.select({ count: count() }).from(strangersTable);
  const [totalRooms] = await db.select({ count: count() }).from(roomsTable);
  const [totalMessages] = await db.select({ count: count() }).from(messagesTable);
  const [totalReports] = await db.select({ count: count() }).from(reportsTable);
  const [bannedUsers] = await db.select({ count: count() }).from(strangersTable).where(eq(strangersTable.isBanned, true));

  return res.json({
    totalUsers: totalUsers.count,
    totalRooms: totalRooms.count,
    totalMessages: totalMessages.count,
    totalReports: totalReports.count,
    bannedUsers: bannedUsers.count,
  });
});

// List all users
router.get("/users", async (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 100), 500);
  const offset = Number(req.query.offset ?? 0);

  const users = await db
    .select()
    .from(strangersTable)
    .orderBy(desc(strangersTable.createdAt))
    .limit(limit)
    .offset(offset);

  return res.json(users.map((u) => ({
    id: u.id,
    name: u.name,
    language: u.language,
    totalConversations: u.totalConversations,
    totalMessages: u.totalMessages,
    isBanned: u.isBanned,
    bannedAt: u.bannedAt?.toISOString() ?? null,
    banReason: u.banReason ?? null,
    createdAt: u.createdAt.toISOString(),
  })));
});

// List all rooms
router.get("/rooms", async (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 100), 500);
  const offset = Number(req.query.offset ?? 0);

  const rooms = await db
    .select()
    .from(roomsTable)
    .orderBy(desc(roomsTable.startedAt))
    .limit(limit)
    .offset(offset);

  return res.json(rooms.map((r) => ({
    id: r.id,
    stranger1Id: r.stranger1Id,
    stranger2Id: r.stranger2Id,
    stranger1Name: r.stranger1Name,
    stranger2Name: r.stranger2Name,
    startedAt: r.startedAt.toISOString(),
    endedAt: r.endedAt?.toISOString() ?? null,
  })));
});

// List all reports
router.get("/reports", async (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 100), 500);
  const offset = Number(req.query.offset ?? 0);

  const reports = await db
    .select()
    .from(reportsTable)
    .orderBy(desc(reportsTable.createdAt))
    .limit(limit)
    .offset(offset);

  return res.json(reports.map((r) => ({
    id: r.id,
    roomId: r.roomId,
    reporterStrangerId: r.reporterStrangerId,
    reportedStrangerId: r.reportedStrangerId,
    reason: r.reason,
    createdAt: r.createdAt.toISOString(),
  })));
});

// Ban a user
router.post("/ban", async (req, res) => {
  const { strangerId, reason } = req.body as { strangerId: string; reason?: string };
  if (!strangerId) return res.status(400).json({ error: "strangerId required" });

  await db
    .update(strangersTable)
    .set({ isBanned: true, bannedAt: new Date(), banReason: reason ?? "Admin ban" })
    .where(eq(strangersTable.id, strangerId));

  return res.json({ success: true });
});

// Unban a user
router.post("/unban", async (req, res) => {
  const { strangerId } = req.body as { strangerId: string };
  if (!strangerId) return res.status(400).json({ error: "strangerId required" });

  await db
    .update(strangersTable)
    .set({ isBanned: false, bannedAt: null, banReason: null })
    .where(eq(strangersTable.id, strangerId));

  return res.json({ success: true });
});

// Delete a user and all their data permanently
router.post("/delete", async (req, res) => {
  const { strangerId } = req.body as { strangerId: string };
  if (!strangerId) return res.status(400).json({ error: "strangerId required" });

  // Find all rooms involving this user
  const userRooms = await db
    .select({ id: roomsTable.id })
    .from(roomsTable)
    .where(or(eq(roomsTable.stranger1Id, strangerId), eq(roomsTable.stranger2Id, strangerId)));

  // Delete messages in those rooms
  for (const room of userRooms) {
    await db.delete(messagesTable).where(eq(messagesTable.roomId, room.id));
  }

  // Delete ratings
  await db.delete(ratingsTable).where(
    or(eq(ratingsTable.raterStrangerId, strangerId), eq(ratingsTable.ratedStrangerId, strangerId))
  );

  // Delete reports
  await db.delete(reportsTable).where(
    or(eq(reportsTable.reporterStrangerId, strangerId), eq(reportsTable.reportedStrangerId, strangerId))
  );

  // Delete rooms
  await db.delete(roomsTable).where(
    or(eq(roomsTable.stranger1Id, strangerId), eq(roomsTable.stranger2Id, strangerId))
  );

  // Delete user
  await db.delete(strangersTable).where(eq(strangersTable.id, strangerId));

  return res.json({ success: true });
});

export default router;
