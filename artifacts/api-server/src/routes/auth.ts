import { Router, type IRouter } from "express";
import { db, strangersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

const router: IRouter = Router();

type LangNames = { adj: string[]; noun: string[] };

const namesByLang: Record<string, LangNames> = {
  tr: {
    adj: ["Sessiz", "Gizli", "Kayıp", "Karanlık", "Gizemli", "Sonsuz", "Sakin", "Derin", "Dijital", "Neon", "Kozmik", "Kuantum", "Işıltılı", "Hızlı", "Yabancı", "Anonim", "Ruhsuz", "Soluk", "Ücra", "Uzak"],
    noun: ["Fırtına", "Seyyah", "Rüzgar", "Gece", "Yıldız", "Gezgin", "Hayalet", "Şimşek", "Yolcu", "Dalga", "Sinyal", "Siluet", "Yankı", "Göçmen", "Labirent", "Kod", "Gölge", "Işık", "Sis", "Perde"],
  },
  en: {
    adj: ["Cosmic", "Silent", "Drifting", "Neon", "Shadow", "Phantom", "Astral", "Digital", "Mystic", "Quantum", "Velvet", "Prism", "Lost", "Hollow", "Blazing", "Frozen", "Dark", "Stray", "Lucid", "Amber"],
    noun: ["Storm", "Wanderer", "Signal", "Nomad", "Seeker", "Voyager", "Walker", "Specter", "Pilgrim", "Echo", "Pulse", "Drift", "Cipher", "Whisper", "Shade", "Flare", "Surge", "Current", "Phantom", "Arc"],
  },
  de: {
    adj: ["Stiller", "Dunkler", "Geheimer", "Verlorener", "Digitaler", "Kosmischer", "Tiefer", "Schneller", "Verborgener", "Ruhiger", "Ferner", "Einsamer", "Schattenhafter", "Leerer"],
    noun: ["Sturm", "Wanderer", "Geist", "Reisender", "Blitz", "Signal", "Schatten", "Träumer", "Nomade", "Pilger", "Echo", "Puls", "Code", "Nebel", "Schimmer"],
  },
  fr: {
    adj: ["Silencieux", "Mystérieux", "Perdu", "Numérique", "Cosmique", "Sombre", "Fugace", "Fantomatique", "Errant", "Profond", "Rapide", "Vague", "Lointain"],
    noun: ["Voyageur", "Fantôme", "Tempête", "Signal", "Nomade", "Spectre", "Pèlerin", "Rêveur", "Lumière", "Ombre", "Écho", "Pulsation", "Code", "Brume"],
  },
  es: {
    adj: ["Silencioso", "Misterioso", "Perdido", "Digital", "Cósmico", "Oscuro", "Fugaz", "Errante", "Profundo", "Veloz", "Sombrío", "Lejano", "Fantasmal"],
    noun: ["Tormenta", "Viajero", "Fantasma", "Señal", "Nómada", "Espectro", "Peregrino", "Soñador", "Luz", "Sombra", "Eco", "Código", "Pulso", "Niebla"],
  },
  it: {
    adj: ["Silenzioso", "Misterioso", "Perduto", "Digitale", "Cosmico", "Oscuro", "Rapido", "Fugace", "Errante", "Profondo", "Lontano", "Solitario", "Velato"],
    noun: ["Tempesta", "Viaggiatore", "Fantasma", "Segnale", "Nomade", "Spettro", "Pellegrino", "Sognatore", "Luce", "Ombra", "Eco", "Codice", "Nebbia"],
  },
  pt: {
    adj: ["Silencioso", "Misterioso", "Perdido", "Digital", "Cósmico", "Escuro", "Rápido", "Fugaz", "Errante", "Profundo", "Solitário", "Velado", "Distante"],
    noun: ["Tempestade", "Viajante", "Fantasma", "Sinal", "Nômade", "Espectro", "Peregrino", "Sonhador", "Luz", "Sombra", "Eco", "Código", "Neblina"],
  },
  ru: {
    adj: ["Тихий", "Тёмный", "Таинственный", "Потерянный", "Цифровой", "Квантовый", "Быстрый", "Скрытый", "Одинокий", "Далёкий", "Пустой", "Астральный"],
    noun: ["Буря", "Странник", "Призрак", "Сигнал", "Кочевник", "Путник", "Мечтатель", "Паломник", "Тень", "Эхо", "Код", "Туман", "Вспышка"],
  },
  ja: {
    adj: ["静かな", "暗い", "神秘の", "迷える", "宇宙の", "量子の", "素早い", "隠れた", "孤独な", "遠い", "空の", "デジタル"],
    noun: ["嵐", "旅人", "幽霊", "信号", "遊牧民", "巡礼者", "夢想家", "影", "エコー", "コード", "霧", "閃光", "放浪者"],
  },
  ko: {
    adj: ["고요한", "어두운", "신비로운", "길잃은", "우주의", "양자", "빠른", "숨겨진", "고독한", "먼", "비어있는", "디지털"],
    noun: ["폭풍", "방랑자", "유령", "신호", "유목민", "순례자", "몽상가", "그림자", "메아리", "코드", "안개", "섬광"],
  },
  zh: {
    adj: ["寂静", "黑暗", "神秘", "迷失", "宇宙", "量子", "迅速", "隐秘", "孤独", "遥远", "数字", "空旷"],
    noun: ["风暴", "旅者", "幽灵", "信号", "游牧者", "朝圣者", "梦想家", "阴影", "回声", "代码", "迷雾", "闪光"],
  },
  ar: {
    adj: ["صامت", "مظلم", "غامض", "ضائع", "كوني", "رقمي", "سريع", "مخفي", "وحيد", "بعيد", "فارغ", "كمي"],
    noun: ["عاصفة", "مسافر", "شبح", "إشارة", "رحال", "حاج", "حالم", "ظل", "صدى", "كود", "ضباب", "وميض"],
  },
  nl: {
    adj: ["Stille", "Donkere", "Mysterieuze", "Verloren", "Digitale", "Kosmische", "Snelle", "Verborgen", "Eenzame", "Verre", "Lege", "Dromerige"],
    noun: ["Storm", "Zwerver", "Geest", "Signaal", "Nomade", "Pelgrim", "Dromer", "Schaduw", "Echo", "Code", "Mist", "Flits"],
  },
  pl: {
    adj: ["Cichy", "Ciemny", "Tajemniczy", "Zagubiony", "Cyfrowy", "Kosmiczny", "Szybki", "Ukryty", "Samotny", "Daleki", "Pusty", "Błędny"],
    noun: ["Burza", "Wędrowiec", "Duch", "Sygnał", "Nomada", "Pielgrzym", "Marzyciel", "Cień", "Echo", "Kod", "Mgła", "Błysk"],
  },
  sv: {
    adj: ["Stilla", "Mörk", "Mystisk", "Förlorad", "Digital", "Kosmisk", "Snabb", "Dold", "Ensam", "Fjärran", "Tom", "Vilsen"],
    noun: ["Storm", "Vandrare", "Spöke", "Signal", "Nomad", "Pilgrim", "Drömmare", "Skugga", "Eko", "Kod", "Dimma", "Blixt"],
  },
  no: {
    adj: ["Stille", "Mørk", "Mystisk", "Fortapt", "Digital", "Kosmisk", "Rask", "Skjult", "Ensom", "Fjern", "Tom", "Vandrede"],
    noun: ["Storm", "Vandrer", "Spøkelse", "Signal", "Nomade", "Pillegrim", "Drømmer", "Skygge", "Ekko", "Kode", "Tåke", "Blink"],
  },
  da: {
    adj: ["Stille", "Mørk", "Mystisk", "Fortabt", "Digital", "Kosmisk", "Hurtig", "Skjult", "Ensom", "Fjern", "Tom", "Vildfaren"],
    noun: ["Storm", "Vandrer", "Spøgelse", "Signal", "Nomade", "Pilgrim", "Drømmer", "Skygge", "Ekko", "Kode", "Tåge", "Glimt"],
  },
  fi: {
    adj: ["Hiljainen", "Pimeä", "Salaperäinen", "Kadonnut", "Digitaalinen", "Kosminen", "Nopea", "Piilotettu", "Yksinäinen", "Kaukainen", "Tyhjä", "Eksynyt"],
    noun: ["Myrsky", "Vaeltaja", "Aave", "Signaali", "Nomadi", "Pyhiinvaeltaja", "Uneksija", "Varjo", "Kaiku", "Koodi", "Usva", "Välähdys"],
  },
  el: {
    adj: ["Σιωπηλός", "Σκοτεινός", "Μυστηριώδης", "Χαμένος", "Ψηφιακός", "Κοσμικός", "Γρήγορος", "Κρυφός", "Μοναχικός", "Μακρινός", "Άδειος"],
    noun: ["Καταιγίδα", "Πλανήτης", "Φάντασμα", "Σήμα", "Νομάδας", "Προσκυνητής", "Ονειροπόλος", "Σκιά", "Ηχώ", "Κώδικας", "Ομίχλη"],
  },
  uk: {
    adj: ["Тихий", "Темний", "Таємничий", "Загублений", "Цифровий", "Космічний", "Швидкий", "Прихований", "Самотній", "Далекий", "Порожній"],
    noun: ["Буря", "Мандрівник", "Привид", "Сигнал", "Кочівник", "Прочанин", "Мрійник", "Тінь", "Луна", "Код", "Туман", "Спалах"],
  },
  id: {
    adj: ["Hening", "Gelap", "Misterius", "Tersesat", "Digital", "Kosmik", "Cepat", "Tersembunyi", "Sendirian", "Jauh", "Kosong", "Mengembara"],
    noun: ["Badai", "Pengembara", "Hantu", "Sinyal", "Nomaden", "Peziarah", "Pemimpi", "Bayangan", "Gema", "Kode", "Kabut", "Kilat"],
  },
  ms: {
    adj: ["Hening", "Gelap", "Misteri", "Sesat", "Digital", "Kosmik", "Laju", "Tersembunyi", "Sunyi", "Jauh", "Kosong", "Kelana"],
    noun: ["Ribut", "Pengembara", "Hantu", "Isyarat", "Nomad", "Penziarah", "Pemimpi", "Bayang", "Gema", "Kod", "Kabus", "Kilat"],
  },
  th: {
    adj: ["เงียบ", "มืด", "ลึกลับ", "หลงทาง", "ดิจิทัล", "จักรวาล", "เร็ว", "ซ่อนเร้น", "โดดเดี่ยว", "ไกล", "ว่าง"],
    noun: ["พายุ", "นักเดินทาง", "ผี", "สัญญาณ", "เร่ร่อน", "นักแสวงบุญ", "นักฝัน", "เงา", "เสียงสะท้อน", "รหัส", "หมอก"],
  },
  vi: {
    adj: ["Lặng", "Tối", "Bí", "Lạc", "Kỹ", "Vũ", "Nhanh", "Ẩn", "Cô", "Xa", "Rỗng", "Lang"],
    noun: ["Bão", "LữHành", "Bóng", "TínHiệu", "DuMục", "HànhHương", "Mộng", "BóngTối", "VangVọng", "Mã", "Sương", "Tia"],
  },
  hi: {
    adj: ["शांत", "अंधेरा", "रहस्यमय", "खोया", "डिजिटल", "ब्रह्मांडीय", "तेज़", "छिपा", "अकेला", "दूर", "खाली", "भटका"],
    noun: ["तूफान", "यात्री", "भूत", "संकेत", "खानाबदोश", "तीर्थयात्री", "सपनेबाज़", "छाया", "गूंज", "कोड", "धुंध", "चमक"],
  },
  fa: {
    adj: ["آرام", "تاریک", "رازآمیز", "گمشده", "دیجیتال", "کیهانی", "سریع", "پنهان", "تنها", "دور", "خالی", "سرگردان"],
    noun: ["طوفان", "مسافر", "شبح", "سیگنال", "کوچنشین", "زائر", "خیالپرداز", "سایه", "پژواک", "کد", "مه", "درخشش"],
  },
  he: {
    adj: ["שקט", "חשוך", "מסתורי", "אבוד", "דיגיטלי", "קוסמי", "מהיר", "נסתר", "בודד", "רחוק", "ריק", "נודד"],
    noun: ["סערה", "נוסע", "רוח", "אות", "נוודי", "עולה", "חולם", "צל", "הד", "קוד", "ערפל", "ניצוץ"],
  },
  hu: {
    adj: ["Csendes", "Sötét", "Titokzatos", "Elveszett", "Digitális", "Kozmikus", "Gyors", "Rejtett", "Magányos", "Messze", "Üres", "Bolyongó"],
    noun: ["Vihar", "Vándor", "Kísértet", "Jel", "Nomád", "Zarándok", "Álmodozó", "Árnyék", "Visszhang", "Kód", "Köd", "Villanás"],
  },
  ro: {
    adj: ["Liniştit", "Întunecat", "Misterios", "Pierdut", "Digital", "Cosmic", "Rapid", "Ascuns", "Singur", "Depărtat", "Gol", "Rătăcitor"],
    noun: ["Furtună", "Rătăcitor", "Fantomă", "Semnal", "Nomad", "Pelerin", "Visător", "Umbră", "Ecou", "Cod", "Ceaţă", "Fulger"],
  },
  cs: {
    adj: ["Tichý", "Temný", "Tajemný", "Ztracený", "Digitální", "Kosmický", "Rychlý", "Skrytý", "Osamělý", "Vzdálený", "Prázdný", "Bloudící"],
    noun: ["Bouře", "Poutník", "Duch", "Signál", "Nomád", "Snivec", "Stín", "Ozvěna", "Kód", "Mlha", "Záblesk", "Tulák"],
  },
  sk: {
    adj: ["Tichý", "Temný", "Tajomný", "Stratený", "Digitálny", "Kozmický", "Rýchly", "Skrytý", "Osamelý", "Vzdialený", "Prázdny", "Blúdiaci"],
    noun: ["Búrka", "Pútnik", "Duch", "Signál", "Nomád", "Snívač", "Tieň", "Ozvena", "Kód", "Hmla", "Záblesk", "Tulák"],
  },
  bg: {
    adj: ["Тих", "Тъмен", "Таинствен", "Изгубен", "Цифров", "Космически", "Бърз", "Скрит", "Самотен", "Далечен", "Празен", "Скитащ"],
    noun: ["Буря", "Скитник", "Призрак", "Сигнал", "Номад", "Поклонник", "Мечтател", "Сянка", "Ехо", "Код", "Мъгла", "Проблясък"],
  },
  hr: {
    adj: ["Tih", "Taman", "Tajanstven", "Izgubljen", "Digitalni", "Kozmički", "Brz", "Skriven", "Usamljen", "Dalek", "Prazan", "Lutalica"],
    noun: ["Oluja", "Lutalica", "Duh", "Signal", "Nomad", "Hodočasnik", "Sanjač", "Sjena", "Jeka", "Kod", "Magla", "Munja"],
  },
  sr: {
    adj: ["Тих", "Таман", "Тајанствен", "Изгубљен", "Дигитални", "Космички", "Брз", "Скривен", "Усамљен", "Далек", "Празан", "Луталица"],
    noun: ["Олуја", "Луталица", "Дух", "Сигнал", "Номад", "Ходочасник", "Сањар", "Сенка", "Јека", "Код", "Магла", "Муња"],
  },
  lt: {
    adj: ["Tylus", "Tamsus", "Paslaptingas", "Pameštas", "Skaitmeninis", "Kosminis", "Greitas", "Paslėptas", "Vienišas", "Tolimas", "Tuščias", "Klajojantis"],
    noun: ["Audra", "Klajūnas", "Dvasia", "Signalas", "Nomadas", "Piligrymas", "Svajotojas", "Šešėlis", "Aidas", "Kodas", "Rūkas", "Blyksnys"],
  },
  lv: {
    adj: ["Kluss", "Tumšs", "Noslēpumains", "Pazudis", "Digitāls", "Kosmisks", "Ātrs", "Slēpts", "Vientuļš", "Tāls", "Tukšs", "Klejojošs"],
    noun: ["Vētra", "Klejotājs", "Gars", "Signāls", "Nomads", "Svētceļnieks", "Sapņotājs", "Ēna", "Atbalss", "Kods", "Migla", "Zibens"],
  },
  et: {
    adj: ["Vaikne", "Pime", "Salapärane", "Kadunud", "Digitaalne", "Kosmiline", "Kiire", "Peidetud", "Üksildane", "Kauge", "Tühi", "Rändav"],
    noun: ["Torm", "Rändur", "Vaim", "Signaal", "Nomad", "Palverändur", "Unistaja", "Vari", "Kaja", "Kood", "Udu", "Välk"],
  },
  ka: {
    adj: ["მშვიდი", "ბნელი", "მისტიური", "დაკარგული", "ციფრული", "კოსმიური", "სწრაფი", "დამალული", "მარტოხელა", "შორეული", "ცარიელი"],
    noun: ["ქარიშხალი", "მოხეტიალე", "მოჩვენება", "სიგნალი", "მომთაბარე", "მომლოცველი", "მეოცნებე", "ჩრდილი", "ექო", "კოდი", "ნისლი"],
  },
  az: {
    adj: ["Sakit", "Qaranlıq", "Sirli", "İtirilmiş", "Rəqəmsal", "Kosmik", "Sürətli", "Gizli", "Tənha", "Uzaq", "Boş", "Gəzgin"],
    noun: ["Fırtına", "Gəzgin", "Xəyal", "Siqnal", "Köçəri", "Hacı", "Xəyalpərəst", "Kölgə", "Əks-sədа", "Kod", "Çən", "Işıltı"],
  },
  kk: {
    adj: ["Тыныш", "Қараңғы", "Жұмбақ", "Жоғалған", "Цифрлық", "Ғарыштық", "Жылдам", "Жасырын", "Жалғыз", "Алыс", "Бос", "Кезбе"],
    noun: ["Дауыл", "Кезбе", "Елес", "Сигнал", "Көшпенді", "Қажы", "Арманшыл", "Көлеңке", "Жаңғырық", "Код", "Тұман", "Жарқыл"],
  },
  uz: {
    adj: ["Tinch", "Qorong'u", "Sirli", "Yoqolgan", "Raqamli", "Kosmik", "Tez", "Yashirin", "Yolg'iz", "Uzoq", "Bo'sh", "Sarson"],
    noun: ["Bo'ron", "Sarson", "Xayol", "Signal", "Ko'chmanchi", "Hoji", "Xayolparast", "Soya", "Aks-sado", "Kod", "Tuman", "Chaqnash"],
  },
  am: {
    adj: ["ዝምተኛ", "ጨለማ", "ምስጢራዊ", "የጠፋ", "ዲጂታል", "ኮስሚክ", "ፈጣን", "የተደበቀ", "ብቸኛ", "ሩቅ", "ባዶ"],
    noun: ["ዐውሎ", "ተዘዋዋሪ", "ጋኔን", "ምልክት", "ዘላን", "ሐጅ", "ሕልምያ", "ጥላ", "ድምፅ", "ኮድ", "ጉም"],
  },
  sw: {
    adj: ["Kimya", "Giza", "Siri", "Zilizopotea", "Dijitali", "Kosmiki", "Haraka", "Iliyofichwa", "Peke", "Mbali", "Tupu", "Kizunguzungu"],
    noun: ["Dhoruba", "Msafiri", "Pepo", "Ishara", "Nomadi", "Mhajiri", "Mwotaji", "Kivuli", "Mwangwi", "Msimbo", "Ukungu", "Mwangaza"],
  },
  mn: {
    adj: ["Чимээгүй", "Харанхуй", "Нууцлаг", "Төөрсөн", "Дижитал", "Сансрын", "Хурдан", "Нуугдсан", "Ганц", "Хол", "Хоосон"],
    noun: ["Шуурга", "Нүүдэлчин", "Сүнс", "Дохио", "Нүүдэлч", "Мөргөлчин", "Мөрөөдөгч", "Сүүдэр", "Цуурай", "Код", "Манан"],
  },
  hy: {
    adj: ["Լուռ", "Մութ", "Խորհրդավոր", "Կորած", "Թվային", "Տիեզերական", "Արագ", "Թաքնված", "Մենակ", "Հեռու", "Դատարկ"],
    noun: ["Փոթորիկ", "Թափառող", "Ուրվական", "Ազդանշան", "Քոչվոր", "Ուխտավոր", "Երազող", "Ստվեր", "Արձագանք", "Կոդ", "Մշուշ"],
  },
};

// Fallback to English for unknown language codes
function getNames(lang: string): LangNames {
  return namesByLang[lang] ?? namesByLang["en"];
}

function generateStrangerName(language: string): string {
  const lang = language.split("-")[0].toLowerCase();
  const { adj, noun } = getNames(lang);
  const a = adj[Math.floor(Math.random() * adj.length)];
  const n = noun[Math.floor(Math.random() * noun.length)];
  const num = Math.floor(Math.random() * 900) + 100;
  return `${a}${n}_${num}`;
}

router.get("/profile", async (req, res) => {
  const { strangerId } = req.query as { strangerId: string };
  if (!strangerId) return res.status(400).json({ error: "strangerId required" });

  const rows = await db.select().from(strangersTable).where(eq(strangersTable.id, strangerId)).limit(1);
  if (!rows.length) return res.status(404).json({ error: "Not found" });
  const s = rows[0];

  const ratingScore = s.ratingCount > 0 ? Math.round((s.ratingTotal / (s.ratingCount * 5)) * 100) : null;

  return res.json({
    strangerId: s.id,
    name: s.name,
    ratingTotal: s.ratingTotal,
    ratingCount: s.ratingCount,
    ratingScore: ratingScore ?? 0,
  });
});

router.post("/session", async (req, res) => {
  const { existingStrangerId, language = "en" } = req.body as { existingStrangerId?: string; language?: string };

  if (existingStrangerId) {
    const existing = await db.select().from(strangersTable).where(eq(strangersTable.id, existingStrangerId)).limit(1);
    if (existing.length > 0) {
      return res.json({ strangerId: existing[0].id, strangerName: existing[0].name });
    }
  }

  const strangerId = randomUUID();
  const strangerName = generateStrangerName(language);
  await db.insert(strangersTable).values({ id: strangerId, name: strangerName, language: language });

  return res.json({ strangerId, strangerName });
});

export default router;
