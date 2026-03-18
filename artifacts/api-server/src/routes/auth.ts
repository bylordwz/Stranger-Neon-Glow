import { Router, type IRouter } from "express";
import { db, strangersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

const router: IRouter = Router();

const adjectives = ["Cosmic", "Silent", "Drifting", "Neon", "Shadow", "Ghost", "Phantom", "Astral", "Digital", "Mystic", "Lunar", "Solar", "Quantum", "Cipher", "Velvet", "Prism", "Echo", "Flux", "Nova", "Zenith"];
const nouns = ["Wanderer", "Specter", "Nomad", "Drifter", "Pilgrim", "Seeker", "Phantom", "Voyager", "Stranger", "Cipher", "Walker", "Dreamer", "Whisperer", "Shadow", "Signal"];

function generateStrangerName(): string {
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(Math.random() * 900) + 100;
  return `${adj}${noun}_${num}`;
}

router.post("/session", async (req, res) => {
  const { existingStrangerId } = req.body as { existingStrangerId?: string };

  if (existingStrangerId) {
    const existing = await db.select().from(strangersTable).where(eq(strangersTable.id, existingStrangerId)).limit(1);
    if (existing.length > 0) {
      return res.json({ strangerId: existing[0].id, strangerName: existing[0].name });
    }
  }

  const strangerId = randomUUID();
  const strangerName = generateStrangerName();
  await db.insert(strangersTable).values({ id: strangerId, name: strangerName });

  return res.json({ strangerId, strangerName });
});

export default router;
