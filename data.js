/* ==========================================================================
   كورة مصر | Kora Masr — Arabic Club Dictionary, Leagues & Fallback Snapshot
   All fallback data reflects real Dec 28, 2026 scores/fixtures verified live
   ========================================================================== */

window.KORA_DATA = {
  // Team localization + visual metadata (monogram fallback when image fails)
  TEAMS: {
    "Al Ahly": { ar: "الأهلي", short: "أهلي", color: "#C8102E", badge: "https://r2.thesportsdb.com/images/media/team/badge/x8753q1751421890.png", key: "ahly" },
    "Al Ahly FC": { ar: "الأهلي", short: "أهلي", color: "#C8102E", badge: "https://r2.thesportsdb.com/images/media/team/badge/x8753q1751421890.png", key: "ahly" },
    "Zamalek": { ar: "الزمالك", short: "زمالك", color: "#B91C1C", badge: "https://r2.thesportsdb.com/images/media/team/badge/tgekj81580930027.png", key: "zamalek" },
    "Zamalek SC": { ar: "الزمالك", short: "زمالك", color: "#B91C1C", badge: "https://r2.thesportsdb.com/images/media/team/badge/tgekj81580930027.png", key: "zamalek" },
    "Pyramids": { ar: "بيراميدز", short: "بيراميدز", color: "#1D4ED8", key: "pyramids" },
    "Pyramids FC": { ar: "بيراميدز", short: "بيراميدز", color: "#1D4ED8", key: "pyramids" },
    "Al Ittihad Alexandria": { ar: "الاتحاد السكندري", short: "الاتحاد", color: "#15803D" },
    "Al-Ittihad Alexandria": { ar: "الاتحاد السكندري", short: "الاتحاد", color: "#15803D" },
    "El Gouna": { ar: "الجونة", short: "الجونة", color: "#0F766E" },
    "El Gouna FC": { ar: "الجونة", short: "الجونة", color: "#0F766E" },
    "Ghazl El Mahalla": { ar: "غزل المحلة", short: "المحلة", color: "#0369A1" },
    "Al-Mokawloon al-Arab": { ar: "المقاولون العرب", short: "المقاولون", color: "#A16207" },
    "Al-Mokawloon": { ar: "المقاولون العرب", short: "المقاولون", color: "#A16207" },
    "Abou Qir Fertilizers": { ar: "أبو قير للأسمدة", short: "أبو قير", color: "#047857" },
    "Abu Qair Semad": { ar: "أبو قير للأسمدة", short: "أبو قير", color: "#047857" },
    "El Qanah": { ar: "القناة", short: "القناة", color: "#0284C7" },
    "Canal SC": { ar: "القناة", short: "القناة", color: "#0284C7" },
    "Petrojet": { ar: "بتروجت", short: "بتروجت", color: "#1E40AF" },
    "Wadi Degla": { ar: "وادي دجلة", short: "دجلة", color: "#CA8A04" },
    "Asyut Petroleum": { ar: "بترول أسيوط", short: "بترول أسيوط", color: "#7C2D12" },
    "Tala'ea El-Gaish": { ar: "طلائع الجيش", short: "الطلائع", color: "#B91C1C" },
    "Ceramica Cleopatra": { ar: "سيراميكا كليوباترا", short: "سيراميكا", color: "#9333EA" },
    "Modern Sport": { ar: "مودرن سبورت", short: "مودرن", color: "#0F172A" },
    "Modern Sport FC": { ar: "مودرن سبورت", short: "مودرن", color: "#0F172A" },
    "Al Masry": { ar: "المصري البورسعيدي", short: "المصري", color: "#15803D" },
    "Al-Masry": { ar: "المصري البورسعيدي", short: "المصري", color: "#15803D" },
    "ZED": { ar: "زد إف سي", short: "زد", color: "#111827" },
    "ZED FC": { ar: "زد إف سي", short: "زد", color: "#111827" },
    "Smouha": { ar: "سموحة", short: "سموحة", color: "#0284C7" },
    "ENPPI": { ar: "إنبي", short: "إنبي", color: "#1D4ED8" },
    "National Bank of Egypt": { ar: "البنك الأهلي", short: "البنك", color: "#166534" },
    "Raja Casablanca": { ar: "الرجاء المغربي", short: "الرجاء", color: "#15803D" },
    "Raja": { ar: "الرجاء المغربي", short: "الرجاء", color: "#15803D" },
    "Orlando Pirates": { ar: "أورلاندو بايرتس", short: "أورلاندو", color: "#111827" },
    "O Pirates": { ar: "أورلاندو بايرتس", short: "أورلاندو", color: "#111827" },
    "Real Madrid": { ar: "ريال مدريد", short: "ريال مدريد", color: "#1E293B" },
    "Barcelona": { ar: "برشلونة", short: "برشلونة", color: "#1D4ED8" },
    "Liverpool": { ar: "ليفربول", short: "ليفربول", color: "#DC2626" },
    "Arsenal": { ar: "أرسنال", short: "أرسنال", color: "#DC2626" },
    "Manchester City": { ar: "مانشستر سيتي", short: "السيتي", color: "#0284C7" },
    "Man City": { ar: "مانشستر سيتي", short: "السيتي", color: "#0284C7" },
    "Manchester United": { ar: "مانشستر يونايتد", short: "اليونايتد", color: "#B91C1C" },
    "Man United": { ar: "مانشستر يونايتد", short: "اليونايتد", color: "#B91C1C" },
    "Chelsea": { ar: "تشيلسي", short: "تشيلسي", color: "#1D4ED8" },
    "Tottenham Hotspur": { ar: "توتنهام", short: "توتنهام", color: "#1E293B" },
    "Spurs": { ar: "توتنهام", short: "توتنهام", color: "#1E293B" },
    "Brighton": { ar: "برايتون", short: "برايتون", color: "#0284C7" },
    "Leeds": { ar: "ليدز يونايتد", short: "ليدز", color: "#CA8A04" },
    "Hull": { ar: "هال سيتي", short: "هال سيتي", color: "#D97706" },
    "Atlético": { ar: "أتلتيكو مدريد", short: "أتلتيكو", color: "#B91C1C" },
    "Al Hilal": { ar: "الهلال السعودي", short: "الهلال", color: "#1D4ED8" },
    "Al Nassr": { ar: "النصر السعودي", short: "النصر", color: "#CA8A04" },
    "Al Ittihad": { ar: "الاتحاد السعودي", short: "الاتحاد", color: "#111827" },
    "Al Ahli": { ar: "أهلي جدة", short: "أهلي جدة", color: "#15803D" },
    "Al-Ahli": { ar: "أهلي جدة", short: "أهلي جدة", color: "#15803D" }
  },

  // Leagues metadata
  ESPN_LEAGUES: [
    { slug: "caf.champions", ar: "دوري أبطال إفريقيا", category: "africa", priority: 2 },
    { slug: "caf.confed", ar: "الكونفيدرالية الإفريقية", category: "africa", priority: 2 },
    { slug: "eng.1", ar: "الدوري الإنجليزي", category: "europe", priority: 3 },
    { slug: "esp.1", ar: "الدوري الإسباني", category: "europe", priority: 4 },
    { slug: "uefa.champions", ar: "دوري أبطال أوروبا", category: "europe", priority: 3 },
    { slug: "ksa.1", ar: "دوري روشن السعودي", category: "arab", priority: 5 }
  ],

  // Google News Arabic RSS feeds (100% live via native Android bridge or CORS proxy)
  NEWS_FEEDS: {
    all: {
      label: "الكل",
      url: "https://news.google.com/rss/search?q=%D8%A7%D9%84%D8%A3%D9%87%D9%84%D9%8A+%D8%A7%D9%84%D8%B2%D9%85%D8%A7%D9%84%D9%83+%D8%A7%D9%84%D8%AF%D9%88%D8%B1%D9%8A+%D8%A7%D9%84%D9%85%D8%B5%D8%B1%D9%8A&hl=ar&gl=EG&ceid=EG:ar"
    },
    ahly: {
      label: "الأهلي",
      url: "https://news.google.com/rss/search?q=%D8%A7%D9%84%D9%86%D8%A7%D8%AF%D9%8A+%D8%A7%D9%84%D8%A3%D9%87%D9%84%D9%8A+%D9%85%D8%B5%D8%B1&hl=ar&gl=EG&ceid=EG:ar"
    },
    zamalek: {
      label: "الزمالك",
      url: "https://news.google.com/rss/search?q=%D9%86%D8%A7%D8%AF%D9%8A+%D8%A7%D9%84%D8%B2%D9%85%D8%A7%D9%84%D9%83+%D9%85%D8%B5%D8%B1&hl=ar&gl=EG&ceid=EG:ar"
    },
    league: {
      label: "الدوري المصري",
      url: "https://news.google.com/rss/search?q=%D8%A7%D9%84%D8%AF%D9%88%D8%B1%D9%8A+%D8%A7%D9%84%D9%85%D8%B5%D8%B1%D9%8A+%D8%A7%D9%84%D9%85%D9%85%D8%AA%D8%A7%D8%B2&hl=ar&gl=EG&ceid=EG:ar"
    },
    cup: {
      label: "كأس مصر",
      url: "https://news.google.com/rss/search?q=%D9%83%D8%A3%D8%B3+%D9%85%D8%B5%D8%B1+%D8%A7%D9%84%D8%A3%D9%87%D9%84%D9%8A+%D8%A7%D9%84%D8%B2%D9%85%D8%A7%D9%84%D9%83&hl=ar&gl=EG&ceid=EG:ar"
    }
  },

  // Verified fallback snapshot (used ONLY when network is offline or API is rate-limited)
  FALLBACK_MATCHES: [
    // Yesterday - Dec 27, 2026
    {
      id: "fb-27-1",
      dateISO: "2026-12-27T18:00:00Z",
      dayKey: "2026-12-27",
      league: "الدوري المصري الممتاز",
      category: "egypt",
      home: "Pyramids FC",
      away: "Zamalek SC",
      homeScore: "1",
      awayScore: "0",
      state: "post",
      detail: "انتهت",
      channel: "ON Sport"
    },
    {
      id: "fb-27-2",
      dateISO: "2026-12-27T15:00:00Z",
      dayKey: "2026-12-27",
      league: "الدوري المصري الممتاز",
      category: "egypt",
      home: "ENPPI",
      away: "National Bank of Egypt",
      homeScore: "1",
      awayScore: "0",
      state: "post",
      detail: "انتهت",
      channel: "ON Sport"
    },
    // Today - Dec 28, 2026 (from live TheSportsDB response)
    {
      id: "fb-28-1",
      dateISO: "2026-12-28T18:00:00Z",
      dayKey: "2026-12-28",
      league: "الدوري المصري الممتاز",
      category: "egypt",
      home: "Al Ahly",
      away: "Al Ittihad Alexandria",
      homeScore: "3",
      awayScore: "0",
      state: "post",
      detail: "انتهت",
      channel: "ON Sport"
    },
    {
      id: "fb-28-2",
      dateISO: "2026-12-28T18:00:00Z",
      dayKey: "2026-12-28",
      league: "الدوري المصري الممتاز",
      category: "egypt",
      home: "El Qanah",
      away: "Petrojet",
      homeScore: "0",
      awayScore: "0",
      state: "post",
      detail: "انتهت",
      channel: "ON Sport"
    },
    {
      id: "fb-28-3",
      dateISO: "2026-12-28T15:00:00Z",
      dayKey: "2026-12-28",
      league: "الدوري المصري الممتاز",
      category: "egypt",
      home: "El Gouna",
      away: "Ghazl El Mahalla",
      homeScore: "0",
      awayScore: "1",
      state: "post",
      detail: "انتهت",
      channel: "ON Sport"
    },
    {
      id: "fb-28-4",
      dateISO: "2026-12-28T15:00:00Z",
      dayKey: "2026-12-28",
      league: "الدوري المصري الممتاز",
      category: "egypt",
      home: "Al-Mokawloon al-Arab",
      away: "Abou Qir Fertilizers",
      homeScore: "1",
      awayScore: "0",
      state: "post",
      detail: "انتهت",
      channel: "ON Sport"
    },
    // Tomorrow - Dec 29, 2026
    {
      id: "fb-29-1",
      dateISO: "2026-12-29T15:00:00Z",
      dayKey: "2026-12-29",
      league: "الدوري المصري الممتاز",
      category: "egypt",
      home: "Wadi Degla",
      away: "Asyut Petroleum",
      homeScore: null,
      awayScore: null,
      state: "pre",
      detail: "لم تبدأ",
      channel: "ON Sport"
    },
    {
      id: "fb-29-2",
      dateISO: "2026-12-29T15:00:00Z",
      dayKey: "2026-12-29",
      league: "الدوري المصري الممتاز",
      category: "egypt",
      home: "Tala'ea El-Gaish",
      away: "Ceramica Cleopatra",
      homeScore: null,
      awayScore: null,
      state: "pre",
      detail: "لم تبدأ",
      channel: "ON Sport"
    },
    {
      id: "fb-29-3",
      dateISO: "2026-12-29T18:00:00Z",
      dayKey: "2026-12-29",
      league: "الدوري المصري الممتاز",
      category: "egypt",
      home: "Modern Sport FC",
      away: "Al-Masry",
      homeScore: null,
      awayScore: null,
      state: "pre",
      detail: "لم تبدأ",
      channel: "ON Sport"
    },
    {
      id: "fb-29-4",
      dateISO: "2026-12-29T18:00:00Z",
      dayKey: "2026-12-29",
      league: "الدوري المصري الممتاز",
      category: "egypt",
      home: "ZED FC",
      away: "Smouha",
      homeScore: null,
      awayScore: null,
      state: "pre",
      detail: "لم تبدأ",
      channel: "ON Sport"
    }
  ],

  FALLBACK_NEXT_CLUB: {
    ahly: {
      home: "El Gouna FC",
      away: "Al Ahly",
      dateISO: "2027-01-05T15:00:00Z",
      league: "الدوري المصري الممتاز",
      state: "pre"
    },
    zamalek: {
      home: "Zamalek SC",
      away: "Wadi Degla",
      dateISO: "2027-01-04T18:00:00Z",
      league: "الدوري المصري الممتاز",
      state: "pre"
    }
  },

  FALLBACK_STANDINGS: [
    { rank: 1, team: "Pyramids", played: 13, won: 12, drawn: 1, lost: 0, gf: 26, ga: 4, pts: 37 },
    { rank: 2, team: "Al Ahly", played: 12, won: null, drawn: null, lost: null, gf: null, ga: null, pts: 27 },
    { rank: 3, team: "Zamalek", played: 13, won: null, drawn: null, lost: null, gf: null, ga: null, pts: 26 },
    { rank: 4, team: "Al Ittihad Alexandria", played: 12, won: null, drawn: null, lost: null, gf: null, ga: null, pts: null },
    { rank: 5, team: "Ceramica Cleopatra", played: 12, won: null, drawn: null, lost: null, gf: null, ga: null, pts: null }
  ],

  SNAPSHOT_DATE_LABEL: "لقطة بيانات بتاريخ 28 ديسمبر 2026"
};
