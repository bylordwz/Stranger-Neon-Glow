import { Router, type IRouter } from "express";
import { db, strangersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

const router: IRouter = Router();

const trAdjectives = ["Sessiz", "Gizli", "Kayıp", "Karanlık", "Gizemli", "Sonsuz", "Sakin", "Derin", "Ücra", "Dijital", "Neon", "Kozmik", "Kuantum", "Astral", "Işıltılı", "Hızlı", "Yabancı", "Anonim", "Ruhsuz", "Soluk"];
const trNouns = ["Fırtına", "Seyyah", "Rüzgar", "Gece", "Yıldız", "Gezgin", "Hayalet", "Şimşek", "Yolcu", "Dalga", "Sinyal", "Siluet", "Yankı", "Göçmen", "Labirent", "Kod", "Gölge", "Işık", "Sis", "Perde"];

const enAdjectives = ["Cosmic", "Silent", "Drifting", "Neon", "Shadow", "Phantom", "Astral", "Digital", "Mystic", "Quantum", "Velvet", "Prism", "Lost", "Hollow", "Blazing", "Frozen", "Dark", "Stray", "Lucid", "Amber"];
const enNouns = ["Storm", "Wanderer", "Signal", "Nomad", "Seeker", "Voyager", "Walker", "Specter", "Pilgrim", "Echo", "Pulse", "Drift", "Cipher", "Whisper", "Shade", "Flare", "Surge", "Current", "Phantom", "Arc"];

function generateStrangerName(language: string): string {
  if (language === "tr") {
    const adj = trAdjectives[Math.floor(Math.random() * trAdjectives.length)];
    const noun = trNouns[Math.floor(Math.random() * trNouns.length)];
    const num = Math.floor(Math.random() * 900) + 100;
    return `${adj}${noun}_${num}`;
  } else {
    const adj = enAdjectives[Math.floor(Math.random() * enAdjectives.length)];
    const noun = enNouns[Math.floor(Math.random() * enNouns.length)];
    const num = Math.floor(Math.random() * 900) + 100;
    return `${adj}${noun}_${num}`;
  }
}

router.post("/session", async (req, res) => {
  const { existingStrangerId, language = "en" } = req.body as { existingStrangerId?: string; language?: string };
  const lang = language === "tr" ? "tr" : "en";

  if (existingStrangerId) {
    const existing = await db.select().from(strangersTable).where(eq(strangersTable.id, existingStrangerId)).limit(1);
    if (existing.length > 0) {
      return res.json({ strangerId: existing[0].id, strangerName: existing[0].name });
    }
  }

  const strangerId = randomUUID();
  const strangerName = generateStrangerName(lang);
  await db.insert(strangersTable).values({ id: strangerId, name: strangerName });

  return res.json({ strangerId, strangerName });
});

export default router;
