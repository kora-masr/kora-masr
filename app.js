/* ==========================================================================
   كورة مصر | Kora Masr — Live Matches, Breaking News, Clubs & Standings
   100% XSS-safe DOM rendering • Cairo Timezone • Native Android CORS Bridge
   ========================================================================== */

(() => {
  const DATA = window.KORA_DATA;
  const CAIRO_TZ = "Africa/Cairo";
  const CACHE_TTL = {
    matches: 10 * 60 * 1000,
    news: 15 * 60 * 1000,
    standings: 45 * 60 * 1000
  };

  // State
  const state = {
    section: "matches",
    dayOffset: 0,
    matchFilter: "all",
    newsCat: "all",
    newsQuery: "",
    club: "ahly",
    matchesByDay: {},     // { 'YYYY-MM-DD': { items, ts, source } }
    newsByCat: {},        // { cat: { items, ts, source } }
    standings: null,      // { items, ts, source }
    nextClubMatches: { ...DATA.FALLBACK_NEXT_CLUB },
    isRefreshing: false
  };

  // Native fetch promise registry
  let fetchSeq = 1;
  const pendingNative = new Map();
  window.__koraResolveFetch = (id, ok, payload) => {
    const entry = pendingNative.get(id);
    if (!entry) return;
    pendingNative.delete(id);
    clearTimeout(entry.timer);
    if (ok) entry.resolve(String(payload ?? ""));
    else entry.reject(new Error(String(payload || "Network error")));
  };

  function hasNativeBridge() {
    return typeof window.KoraMasrAndroid !== "undefined" && typeof window.KoraMasrAndroid.fetchUrl === "function";
  }

  function fetchText(url, timeoutMs = 10000) {
    if (hasNativeBridge()) {
      return new Promise((resolve, reject) => {
        const id = fetchSeq++;
        const timer = setTimeout(() => {
          pendingNative.delete(id);
          reject(new Error("Timeout"));
        }, timeoutMs);
        pendingNative.set(id, { resolve, reject, timer });
        try {
          window.KoraMasrAndroid.fetchUrl(url, id);
        } catch (err) {
          clearTimeout(timer);
          pendingNative.delete(id);
          reject(err);
        }
      });
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    return fetch(url, { signal: ctrl.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .finally(() => clearTimeout(timer));
  }

  async function fetchRssText(rssUrl) {
    if (hasNativeBridge()) {
      return fetchText(rssUrl, 10000);
    }
    const proxies = [
      `https://api.allorigins.win/raw?url=${encodeURIComponent(rssUrl)}`,
      `https://corsproxy.io/?url=${encodeURIComponent(rssUrl)}`
    ];
    for (const p of proxies) {
      try {
        const txt = await fetchText(p, 7000);
        if (txt && txt.includes("<item")) return txt;
      } catch (_) {}
    }
    throw new Error("RSS proxy unavailable");
  }

  // Safe DOM builder (zero innerHTML for untrusted data)
  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === "class") node.className = v;
      else if (k === "text") node.textContent = v;
      else if (k === "style" && typeof v === "object") Object.assign(node.style, v);
      else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
      else if (k === "href") {
        const safe = safeHttpUrl(v);
        if (safe) node.setAttribute("href", safe);
      } else {
        node.setAttribute(k, String(v));
      }
    }
    for (const child of Array.isArray(children) ? children : [children]) {
      if (child === null || child === undefined || child === false) continue;
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    }
    return node;
  }

  function safeHttpUrl(raw) {
    if (!raw || typeof raw !== "string") return "";
    try {
      const u = new URL(raw);
      return (u.protocol === "https:" || u.protocol === "http:") ? u.href : "";
    } catch (_) {
      return "";
    }
  }

  // LocalStorage helpers
  function readCache(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function writeCache(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  // Toast
  let toastTimer = null;
  function showToast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-visible"), 2400);
  }

  // Share helper — كل مشاركة بتحمل رابط الموقع الرسمي
  const SITE_URL = "https://kora-masr.github.io/kora-masr/";
  function shareContent(title, text, url) {
    const safeUrl = safeHttpUrl(url);
    const full = [text, safeUrl, SITE_URL]
      .filter(Boolean)
      .filter((v, i, arr) => arr.indexOf(v) === i)
      .join("\n");
    if (typeof window.KoraMasrAndroid !== "undefined" && typeof window.KoraMasrAndroid.shareText === "function") {
      window.KoraMasrAndroid.shareText(title, full);
      return;
    }
    if (navigator.share) {
      navigator.share({ title, text: full, url: safeUrl || SITE_URL }).catch(() => {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(full).then(() => showToast("تم نسخ النص للمشاركة")).catch(() => showToast("تعذّر النسخ"));
    } else {
      showToast("تم التجهيز للمشاركة");
    }
  }

  // External link opener (routes nicely through native Android browser)
  function openArticle(url) {
    const safe = safeHttpUrl(url);
    if (!safe) return;
    if (typeof window.KoraMasrAndroid !== "undefined" && typeof window.KoraMasrAndroid.openExternalUrl === "function") {
      window.KoraMasrAndroid.openExternalUrl(safe);
    } else {
      window.open(safe, "_blank", "noopener,noreferrer");
    }
  }

  // Cairo Date/Time formatting
  function getCairoDayKey(offsetDays = 0) {
    const d = new Date(Date.now() + offsetDays * 86400000);
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: CAIRO_TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(d);
    const map = {};
    for (const p of parts) map[p.type] = p.value;
    return `${map.year}-${map.month}-${map.day}`;
  }

  function formatShortDateAr(dayKey) {
    const [y, m, d] = dayKey.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone: CAIRO_TZ,
      day: "numeric",
      month: "short"
    }).format(dt);
  }

  function formatCairoTime(iso) {
    if (!iso) return "—";
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return "—";
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone: CAIRO_TZ,
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    }).format(dt);
  }

  function formatRelativeTimeAr(dateStr) {
    if (!dateStr) return "";
    const dt = new Date(dateStr);
    if (Number.isNaN(dt.getTime())) return "";
    const diffMin = Math.round((Date.now() - dt.getTime()) / 60000);
    if (diffMin < 1) return "الآن";
    if (diffMin < 60) return `منذ ${diffMin} دقيقة`;
    const diffHr = Math.round(diffMin / 60);
    if (diffHr < 24) return diffHr === 1 ? "منذ ساعة" : diffHr === 2 ? "منذ ساعتين" : `منذ ${diffHr} ساعات`;
    const diffDay = Math.round(diffHr / 24);
    if (diffDay === 1) return "أمس";
    if (diffDay === 2) return "منذ يومين";
    if (diffDay <= 10) return `منذ ${diffDay} أيام`;
    return new Intl.DateTimeFormat("ar-EG", { timeZone: CAIRO_TZ, day: "numeric", month: "short" }).format(dt);
  }

  function updateClock() {
    const node = document.getElementById("cairoClock");
    if (!node) return;
    const now = new Intl.DateTimeFormat("ar-EG", {
      timeZone: CAIRO_TZ,
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    }).format(new Date());
    node.textContent = `القاهرة ${now}`;
  }

  function setStatus(kind, message) {
    const bar = document.getElementById("statusBar");
    const txt = document.getElementById("statusText");
    if (!bar || !txt) return;
    bar.classList.remove("is-live", "is-cached");
    if (kind === "live") bar.classList.add("is-live");
    else if (kind === "cached") bar.classList.add("is-cached");
    txt.textContent = message;
  }

  // Team localization
  function getTeamInfo(englishName, fallbackBadge) {
    const raw = (englishName || "").trim();
    const mapped = DATA.TEAMS[raw];
    if (mapped) {
      return {
        ar: mapped.ar,
        short: mapped.short,
        color: mapped.color,
        badge: fallbackBadge || mapped.badge || "",
        key: mapped.key || ""
      };
    }
    // Partial match for Ahly / Zamalek / Pyramids
    const lower = raw.toLowerCase();
    let key = "";
    if (lower.includes("al ahly") && !lower.includes("jeddah") && !lower.includes("saudi")) key = "ahly";
    else if (lower.includes("zamalek")) key = "zamalek";
    else if (lower.includes("pyramids")) key = "pyramids";
    return {
      ar: raw || "فريق",
      short: (raw || "ف").split(/\s+/).slice(0, 1).join("").slice(0, 3).toUpperCase(),
      color: hashColor(raw),
      badge: fallbackBadge || "",
      key
    };
  }

  function hashColor(str) {
    const palette = ["#0b6b43", "#1d4ed8", "#b91c1c", "#0f766e", "#6d28d9", "#b45309", "#334155"];
    let h = 0;
    for (let i = 0; i < (str || "").length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return palette[h % palette.length];
  }

  function createTeamBadge(info) {
    const wrap = el("div", { class: "team-side" });
    const mono = el("div", {
      class: "team-monogram",
      style: { backgroundColor: info.color },
      text: info.short
    });
    wrap.appendChild(mono);
    if (info.badge && safeHttpUrl(info.badge)) {
      const img = new Image();
      img.className = "team-badge";
      img.alt = info.ar;
      img.referrerPolicy = "no-referrer";
      img.onload = () => {
        if (mono.parentNode) mono.replaceWith(img);
      };
      img.src = safeHttpUrl(info.badge);
    }
    wrap.appendChild(el("span", { class: "team-name", text: info.ar }));
    return wrap;
  }

  // Theme toggle (2-state following Modern Web Guidance)
  function getEffectiveScheme() {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta && (meta.content === "light" || meta.content === "dark")) return meta.content;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function notifyNativeTheme() {
    if (typeof window.KoraMasrAndroid !== "undefined" && typeof window.KoraMasrAndroid.setTheme === "function") {
      window.KoraMasrAndroid.setTheme(getEffectiveScheme());
    }
  }

  function toggleTheme() {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const systemScheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const current = getEffectiveScheme();
    const target = current === "dark" ? "light" : "dark";
    try {
      if (target === systemScheme) {
        localStorage.removeItem("kora_color_scheme");
        meta.content = "light dark";
      } else {
        localStorage.setItem("kora_color_scheme", target);
        meta.content = target;
      }
    } catch (_) {
      meta.content = target;
    }
    notifyNativeTheme();
  }

  // ========================================================================
  // DATA FETCHING: MATCHES (TheSportsDB Egypt + ESPN Africa/Europe/Saudi)
  // ========================================================================
  async function loadMatchesForDay(dayKey, force = false) {
    const cacheKey = `kora_matches_${dayKey}`;
    const cached = readCache(cacheKey);
    if (!force && cached && cached.items && (Date.now() - cached.ts) < CACHE_TTL.matches) {
      state.matchesByDay[dayKey] = cached;
      renderMatches();
      setStatus("live", `محدّث ${formatRelativeTimeAr(new Date(cached.ts).toISOString())}`);
      return;
    }

    // Show cached or fallback immediately while fetching fresh
    if (cached && cached.items && cached.items.length) {
      state.matchesByDay[dayKey] = cached;
      renderMatches();
    } else {
      const fb = DATA.FALLBACK_MATCHES.filter((m) => m.dayKey === dayKey);
      if (fb.length && !state.matchesByDay[dayKey]) {
        state.matchesByDay[dayKey] = { items: fb, ts: Date.now(), source: "snapshot" };
        renderMatches();
      }
    }

    const compactDate = dayKey.replace(/-/g, "");
    const collected = [];
    let gotAnyLive = false;

    // 1) Fetch Egyptian Premier League from TheSportsDB (single polite call)
    try {
      const raw = await fetchText(`https://www.thesportsdb.com/api/v1/json/123/eventsday.php?d=${dayKey}&l=4829`, 9000);
      if (raw && raw.trim().startsWith("{")) {
        const json = JSON.parse(raw);
        const evs = Array.isArray(json.events) ? json.events : [];
        if (evs.length) {
          gotAnyLive = true;
          for (const ev of evs) {
            const iso = ev.dateEvent && ev.strTime
              ? `${ev.dateEvent}T${ev.strTime.slice(0, 8)}Z`
              : (ev.strTimestamp ? ev.strTimestamp : `${dayKey}T15:00:00Z`);
            const hasScore = ev.intHomeScore !== null && ev.intHomeScore !== undefined && ev.intHomeScore !== "";
            const stRaw = String(ev.strStatus || "").toLowerCase();
            let matchState = "pre";
            let detail = "لم تبدأ";
            if (stRaw.includes("ft") || stRaw.includes("finish") || stRaw.includes("aet") || hasScore) {
              matchState = "post";
              detail = "انتهت";
            } else if (stRaw.includes("live") || stRaw.includes("ht") || /\d+'/.test(stRaw)) {
              matchState = "in";
              detail = ev.strStatus || "مباشر";
            }
            collected.push({
              id: `tsdb-${ev.idEvent}`,
              dateISO: iso,
              dayKey,
              league: "الدوري المصري الممتاز",
              category: "egypt",
              priority: 1,
              home: ev.strHomeTeam || "",
              away: ev.strAwayTeam || "",
              homeBadge: ev.strHomeTeamBadge || "",
              awayBadge: ev.strAwayTeamBadge || "",
              homeScore: hasScore ? String(ev.intHomeScore) : null,
              awayScore: hasScore ? String(ev.intAwayScore) : null,
              state: matchState,
              detail,
              channel: "ON Sport"
            });
          }
        }
      }
    } catch (_) {}

    // 2) Fetch Africa + Europe + Saudi leagues from ESPN in parallel (no rate limit, CORS *)
    const espnResults = await Promise.allSettled(
      DATA.ESPN_LEAGUES.map(async (lg) => {
        const raw = await fetchText(`https://site.api.espn.com/apis/site/v2/sports/soccer/${lg.slug}/scoreboard?dates=${compactDate}`, 9000);
        const json = JSON.parse(raw);
        const events = Array.isArray(json.events) ? json.events : [];
        return events.map((ev) => {
          const comp = ev.competitions && ev.competitions[0];
          const competitors = (comp && comp.competitors) || [];
          const homeObj = competitors.find((c) => c.homeAway === "home") || competitors[0] || {};
          const awayObj = competitors.find((c) => c.homeAway === "away") || competitors[1] || {};
          const st = (ev.status && ev.status.type && ev.status.type.state) || "pre";
          const shortDetail = (ev.status && ev.status.type && ev.status.type.shortDetail) || "";
          let detailAr = "لم تبدأ";
          if (st === "post") detailAr = "انتهت";
          else if (st === "in") detailAr = shortDetail === "HT" ? "استراحة" : (shortDetail || "مباشر");
          return {
            id: `espn-${lg.slug}-${ev.id}`,
            dateISO: ev.date,
            dayKey,
            league: lg.ar,
            category: lg.category,
            priority: lg.priority,
            home: (homeObj.team && (homeObj.team.displayName || homeObj.team.shortDisplayName)) || "",
            away: (awayObj.team && (awayObj.team.displayName || awayObj.team.shortDisplayName)) || "",
            homeBadge: (homeObj.team && homeObj.team.logo) || "",
            awayBadge: (awayObj.team && awayObj.team.logo) || "",
            homeScore: st !== "pre" ? String(homeObj.score ?? "0") : null,
            awayScore: st !== "pre" ? String(awayObj.score ?? "0") : null,
            state: st,
            detail: detailAr,
            channel: lg.category === "africa" || lg.category === "europe" ? "beIN Sports" : "SSC"
          };
        });
      })
    );

    for (const r of espnResults) {
      if (r.status === "fulfilled") {
        gotAnyLive = true;
        collected.push(...r.value);
      }
    }

    // If TheSportsDB didn't return Egypt games for today's date but we have snapshot matches for this dayKey, merge them cleanly
    const hasEgyptLive = collected.some((m) => m.category === "egypt");
    if (!hasEgyptLive) {
      const fbEgypt = DATA.FALLBACK_MATCHES.filter((m) => m.dayKey === dayKey && m.category === "egypt");
      if (fbEgypt.length) {
        collected.unshift(...fbEgypt.map((m) => ({ ...m, priority: 1, isSnapshot: true })));
      }
    }

    if (collected.length || gotAnyLive) {
      collected.sort((a, b) => (a.priority - b.priority) || (new Date(a.dateISO) - new Date(b.dateISO)));
      const entry = {
        items: collected,
        ts: Date.now(),
        source: gotAnyLive ? (hasEgyptLive ? "live" : "mixed") : "snapshot"
      };
      state.matchesByDay[dayKey] = entry;
      if (gotAnyLive) writeCache(cacheKey, entry);
      if (entry.source === "live") setStatus("live", "تم التحديث مباشرة الآن");
      else if (entry.source === "mixed") setStatus("cached", "أخبار/أوروبا مباشر • الدوري المصري محفوظ");
      else setStatus("cached", DATA.SNAPSHOT_DATE_LABEL);
    } else if (!state.matchesByDay[dayKey]) {
      setStatus("cached", "لا توجد بيانات متاحة حالياً لهذا اليوم");
    }

    renderMatches();
  }

  // ========================================================================
  // DATA FETCHING: LIVE ARABIC NEWS (Google News RSS)
  // ========================================================================
  function parseRssItems(xmlText, categoryKey) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, "text/xml");
    if (doc.querySelector("parsererror")) return [];
    const nodes = Array.from(doc.querySelectorAll("item"));
    const items = [];
    const seen = new Set();

    for (const node of nodes.slice(0, 35)) {
      const rawTitle = (node.querySelector("title")?.textContent || "").trim();
      const link = (node.querySelector("link")?.textContent || "").trim();
      const pubDate = (node.querySelector("pubDate")?.textContent || "").trim();
      const sourceEl = node.querySelector("source");
      let source = sourceEl ? sourceEl.textContent.trim() : "";

      let title = rawTitle;
      if (source && title.endsWith(` - ${source}`)) {
        title = title.slice(0, title.length - source.length - 3).trim();
      } else if (!source && title.includes(" - ")) {
        const idx = title.lastIndexOf(" - ");
        source = title.slice(idx + 3).trim();
        title = title.slice(0, idx).trim();
      }

      if (!title || seen.has(title)) continue;
      seen.add(title);

      // Classify tag from title
      let tag = "الدوري المصري";
      let tagClass = "";
      if (title.includes("الأهلي") || title.includes("الاهلي")) {
        tag = "الأهلي";
        tagClass = "tag-ahly";
      } else if (title.includes("الزمالك")) {
        tag = "الزمالك";
        tagClass = "tag-zamalek";
      } else if (title.includes("كأس مصر")) {
        tag = "كأس مصر";
      } else if (categoryKey === "ahly") {
        tag = "الأهلي";
        tagClass = "tag-ahly";
      } else if (categoryKey === "zamalek") {
        tag = "الزمالك";
        tagClass = "tag-zamalek";
      }

      items.push({
        title,
        link: safeHttpUrl(link),
        pubDate,
        source: source || "مصدر رياضي",
        tag,
        tagClass
      });
    }
    return items;
  }

  async function loadNews(catKey, force = false) {
    const cacheKey = `kora_news_${catKey}`;
    const cached = readCache(cacheKey);
    if (!force && cached && cached.items && (Date.now() - cached.ts) < CACHE_TTL.news) {
      state.newsByCat[catKey] = cached;
      renderNews();
      renderClubHub();
      return;
    }

    if (cached && cached.items && cached.items.length) {
      state.newsByCat[catKey] = cached;
      renderNews();
      renderClubHub();
    } else if (state.section === "news") {
      renderNewsLoading();
    }

    const feed = DATA.NEWS_FEEDS[catKey];
    if (!feed) return;

    try {
      const xml = await fetchRssText(feed.url);
      const items = parseRssItems(xml, catKey);
      if (items.length) {
        const entry = { items, ts: Date.now(), source: "live" };
        state.newsByCat[catKey] = entry;
        writeCache(cacheKey, entry);
        if (state.section === "news" || state.section === "clubs") {
          setStatus("live", "تم تحديث الأخبار مباشرة الآن");
        }
      }
    } catch (_) {
      if (!state.newsByCat[catKey]) {
        state.newsByCat[catKey] = { items: [], ts: Date.now(), source: "error" };
      }
      if (state.section === "news") {
        setStatus("cached", hasNativeBridge() ? "تعذّر تحديث الأخبار — تحقق من الإنترنت" : "الأخبار المباشرة تعمل بالكامل داخل تطبيق الأندرويد");
      }
    }

    renderNews();
    renderClubHub();
  }

  // ========================================================================
  // DATA FETCHING: STANDINGS (TheSportsDB League 4829)
  // ========================================================================
  async function loadStandings(force = false) {
    const cacheKey = "kora_standings_4829";
    const cached = readCache(cacheKey);
    if (!force && cached && cached.items && (Date.now() - cached.ts) < CACHE_TTL.standings) {
      state.standings = cached;
      renderStandings();
      renderClubHub();
      return;
    }

    if (cached && cached.items && cached.items.length) {
      state.standings = cached;
    } else {
      state.standings = { items: DATA.FALLBACK_STANDINGS, ts: Date.now(), source: "snapshot" };
    }
    renderStandings();
    renderClubHub();

    try {
      const raw = await fetchText("https://www.thesportsdb.com/api/v1/json/123/lookuptable.php?l=4829&s=2026-2027", 9000);
      if (raw && raw.trim().startsWith("{")) {
        const json = JSON.parse(raw);
        const rows = Array.isArray(json.table) ? json.table : [];
        if (rows.length) {
          const parsed = rows.map((r) => ({
            rank: Number(r.intRank || 0),
            team: r.strTeam || "",
            badge: r.strBadge || "",
            played: r.intPlayed !== null ? Number(r.intPlayed) : null,
            won: r.intWin !== null ? Number(r.intWin) : null,
            drawn: r.intDraw !== null ? Number(r.intDraw) : null,
            lost: r.intLoss !== null ? Number(r.intLoss) : null,
            gf: r.intGoalsFor !== null ? Number(r.intGoalsFor) : null,
            ga: r.intGoalsAgainst !== null ? Number(r.intGoalsAgainst) : null,
            pts: r.intPoints !== null ? Number(r.intPoints) : null
          })).sort((a, b) => a.rank - b.rank);
          const entry = { items: parsed, ts: Date.now(), source: "live" };
          state.standings = entry;
          writeCache(cacheKey, entry);
        }
      }
    } catch (_) {}

    renderStandings();
    renderClubHub();
  }

  // ========================================================================
  // RENDERERS
  // ========================================================================
  function renderMatches() {
    const host = document.getElementById("matchesList");
    if (!host) return;
    const dayKey = getCairoDayKey(state.dayOffset);
    const entry = state.matchesByDay[dayKey];

    if (!entry) {
      host.replaceChildren(el("div", { class: "empty-state" }, [
        el("strong", { text: "جارٍ تحميل مباريات اليوم..." }),
        el("span", { text: "يتم جلب أحدث المواعيد والنتائج بتوقيت القاهرة" })
      ]));
      return;
    }

    const filtered = entry.items.filter((m) => {
      if (state.matchFilter === "all") return true;
      if (state.matchFilter === "ahly") {
        const h = (m.home || "").toLowerCase();
        const a = (m.away || "").toLowerCase();
        return (h.includes("ahly") && !h.includes("jeddah")) || (a.includes("ahly") && !a.includes("jeddah"));
      }
      if (state.matchFilter === "zamalek") {
        return (m.home || "").toLowerCase().includes("zamalek") || (m.away || "").toLowerCase().includes("zamalek");
      }
      return m.category === state.matchFilter;
    });

    if (!filtered.length) {
      host.replaceChildren(el("div", { class: "empty-state" }, [
        el("strong", { text: "لا توجد مباريات في هذا القسم اليوم" }),
        el("span", { text: "جرّب يوم تاني أو اضغط \"الكل\" لعرض جميع المباريات" })
      ]));
      return;
    }

    const groups = new Map();
    for (const m of filtered) {
      if (!groups.has(m.league)) groups.set(m.league, []);
      groups.get(m.league).push(m);
    }

    const frag = document.createDocumentFragment();
    for (const [leagueName, list] of groups.entries()) {
      frag.appendChild(el("div", { class: "league-group-title", text: leagueName }));
      for (const m of list) {
        const homeInfo = getTeamInfo(m.home, m.homeBadge);
        const awayInfo = getTeamInfo(m.away, m.awayBadge);
        const isBig = homeInfo.key === "ahly" || awayInfo.key === "ahly" || homeInfo.key === "zamalek" || awayInfo.key === "zamalek";

        const statusClasses = ["match-status"];
        if (m.state === "in") statusClasses.push("is-live");
        else if (m.state === "post") statusClasses.push("is-finished");

        const center = el("div", { class: "match-center" });
        if (m.state !== "pre" && m.homeScore !== null && m.awayScore !== null) {
          center.appendChild(el("div", { class: "score-box", text: `${m.homeScore} - ${m.awayScore}` }));
          center.appendChild(el("div", { class: "kickoff-sub", text: formatCairoTime(m.dateISO) }));
        } else {
          center.appendChild(el("div", { class: "kickoff-time", text: formatCairoTime(m.dateISO) }));
          center.appendChild(el("div", { class: "kickoff-sub", text: "توقيت القاهرة" }));
        }

        const shareSummary = m.state === "pre"
          ? `⚽ ${homeInfo.ar} × ${awayInfo.ar}\n📅 ${m.league}\n⏰ ${formatCairoTime(m.dateISO)} بتوقيت القاهرة\nعبر تطبيق كورة مصر`
          : `⚽ ${homeInfo.ar} ${m.homeScore} - ${m.awayScore} ${awayInfo.ar} (${m.detail})\n🏆 ${m.league}\nعبر تطبيق كورة مصر`;

        const card = el("article", {
          class: `match-card${m.state === "in" ? " is-live" : ""}${isBig ? " is-big" : ""}`
        }, [
          el("div", { class: "match-meta" }, [
            el("span", { text: m.isSnapshot ? `${m.league} • لقطة` : m.league }),
            el("span", { class: statusClasses.join(" "), text: m.detail })
          ]),
          el("div", { class: "match-teams" }, [
            createTeamBadge(homeInfo),
            center,
            createTeamBadge(awayInfo)
          ]),
          el("div", { class: "match-footer" }, [
            el("span", { text: m.channel ? `📺 ${m.channel}` : "بتوقيت القاهرة" }),
            el("button", {
              type: "button",
              class: "share-btn",
              onclick: () => shareContent("كورة مصر", shareSummary, "")
            }, ["مشاركة"])
          ])
        ]);

        frag.appendChild(card);
      }
    }

    host.replaceChildren(frag);
  }

  function renderNewsLoading() {
    const host = document.getElementById("newsList");
    if (!host) return;
    host.replaceChildren(el("div", { class: "empty-state" }, [
      el("strong", { text: "جارٍ جلب أحدث الأخبار..." }),
      el("span", { text: "أخبار الأهلي والزمالك والدوري المصري لحظة بلحظة" })
    ]));
  }

  function buildNewsCard(item) {
    const titleLink = el("a", {
      href: item.link || "#",
      onclick: (e) => {
        if (item.link) {
          e.preventDefault();
          openArticle(item.link);
        }
      },
      text: item.title
    });

    const readMore = el("a", {
      class: "read-link",
      href: item.link || "#",
      onclick: (e) => {
        if (item.link) {
          e.preventDefault();
          openArticle(item.link);
        }
      },
      text: "اقرأ الخبر ←"
    });

    return el("article", { class: "news-card" }, [
      el("div", { class: "news-top" }, [
        el("span", { class: `news-tag ${item.tagClass || ""}`.trim(), text: item.tag }),
        el("span", { class: "news-time", text: formatRelativeTimeAr(item.pubDate) })
      ]),
      el("h3", {}, [titleLink]),
      el("div", { class: "news-footer" }, [
        el("span", { class: "news-source", text: item.source }),
        el("div", { class: "news-actions" }, [
          el("button", {
            type: "button",
            class: "share-btn",
            onclick: () => shareContent(item.title, `📰 ${item.title}\n(${item.source})`, item.link)
          }, ["مشاركة"]),
          readMore
        ])
      ])
    ]);
  }

  function renderNews() {
    const host = document.getElementById("newsList");
    if (!host) return;
    const entry = state.newsByCat[state.newsCat];
    if (!entry) {
      renderNewsLoading();
      return;
    }

    const q = state.newsQuery.trim().toLowerCase();
    const list = entry.items.filter((it) => {
      if (!q) return true;
      return it.title.toLowerCase().includes(q) || it.source.toLowerCase().includes(q);
    });

    if (!list.length) {
      host.replaceChildren(el("div", { class: "empty-state" }, [
        el("strong", { text: entry.source === "error" ? "تعذّر جلب الأخبار الآن" : "مفيش أخبار مطابقة للبحث" }),
        el("span", { text: entry.source === "error" ? "اضغط زرار التحديث فوق بعد التأكد من اتصال الإنترنت" : "جرّب كلمة بحث تانية" })
      ]));
      return;
    }

    const frag = document.createDocumentFragment();
    for (const item of list) frag.appendChild(buildNewsCard(item));
    host.replaceChildren(frag);
  }

  function renderClubHub() {
    const hero = document.getElementById("clubHero");
    const newsHost = document.getElementById("clubNewsList");
    const heading = document.getElementById("clubNewsHeading");
    if (!hero || !newsHost) return;

    const isAhly = state.club === "ahly";
    const info = getTeamInfo(isAhly ? "Al Ahly" : "Zamalek");
    const clubName = isAhly ? "النادي الأهلي" : "نادي الزمالك";
    const motto = isAhly ? "نادي القرن • القلعة الحمراء" : "الفارس الأبيض • القلعة البيضاء";
    if (heading) heading.textContent = `أحدث أخبار ${clubName}`;

    hero.className = `club-hero ${isAhly ? "is-ahly" : "is-zamalek"}`;

    // Find club row in standings
    const rows = (state.standings && state.standings.items) || [];
    const standingRow = rows.find((r) => getTeamInfo(r.team).key === state.club);

    const badgeEl = info.badge
      ? el("img", { class: "club-hero-badge", src: info.badge, alt: clubName, referrerpolicy: "no-referrer" })
      : el("div", { class: "team-monogram", style: { backgroundColor: info.color, width: "58px", height: "58px" }, text: info.short });
    if (badgeEl.tagName === "IMG") {
      badgeEl.addEventListener("error", () => {
        badgeEl.replaceWith(el("div", { class: "team-monogram", style: { backgroundColor: info.color, width: "58px", height: "58px" }, text: info.short }));
      });
    }

    const nextM = state.nextClubMatches[state.club];
    const nextHome = nextM ? getTeamInfo(nextM.home).ar : "";
    const nextAway = nextM ? getTeamInfo(nextM.away).ar : "";

    hero.replaceChildren(
      el("div", { class: "club-hero-head" }, [
        badgeEl,
        el("div", {}, [
          el("h2", { text: clubName }),
          el("p", { text: motto })
        ])
      ]),
      el("div", { class: "club-stats-row" }, [
        el("div", { class: "stat-tile" }, [
          el("span", { class: "stat-val", text: standingRow && standingRow.rank ? `#${standingRow.rank}` : "—" }),
          el("span", { class: "stat-lbl", text: "الترتيب" })
        ]),
        el("div", { class: "stat-tile" }, [
          el("span", { class: "stat-val", text: standingRow && standingRow.pts !== null ? String(standingRow.pts) : "—" }),
          el("span", { class: "stat-lbl", text: "النقاط" })
        ]),
        el("div", { class: "stat-tile" }, [
          el("span", { class: "stat-val", text: standingRow && standingRow.played !== null ? String(standingRow.played) : "—" }),
          el("span", { class: "stat-lbl", text: "لعب" })
        ])
      ]),
      nextM ? el("div", { class: "club-next-match" }, [
        el("strong", { text: `المباراة القادمة: ${nextHome} × ${nextAway}` }),
        el("span", { text: `${new Intl.DateTimeFormat("ar-EG", { timeZone: CAIRO_TZ, day: "numeric", month: "short" }).format(new Date(nextM.dateISO))} • ${formatCairoTime(nextM.dateISO)}` })
      ]) : null
    );

    const clubNewsEntry = state.newsByCat[state.club];
    if (!clubNewsEntry) {
      newsHost.replaceChildren(el("div", { class: "empty-state" }, [
        el("strong", { text: `جارٍ تحميل أخبار ${clubName}...` })
      ]));
      return;
    }
    if (!clubNewsEntry.items.length) {
      newsHost.replaceChildren(el("div", { class: "empty-state" }, [
        el("strong", { text: "تعذّر تحميل أخبار النادي حالياً" }),
        el("span", { text: "تأكد من الاتصال بالإنترنت واضغط تحديث" })
      ]));
      return;
    }

    const frag = document.createDocumentFragment();
    for (const item of clubNewsEntry.items.slice(0, 12)) frag.appendChild(buildNewsCard(item));
    newsHost.replaceChildren(frag);
  }

  function renderStandings() {
    const body = document.getElementById("standingsBody");
    const badge = document.getElementById("standingsSourceBadge");
    if (!body) return;
    const entry = state.standings;
    if (!entry) return;

    if (badge) {
      badge.textContent = entry.source === "live" ? "محدّث مباشرة" : "لقطة محفوظة (28 ديسمبر)";
    }

    const frag = document.createDocumentFragment();
    for (const r of entry.items) {
      const info = getTeamInfo(r.team, r.badge);
      const isBig = info.key === "ahly" || info.key === "zamalek";
      const isTop = r.rank > 0 && r.rank <= 6;
      frag.appendChild(el("tr", { class: `${isTop ? "is-top " : ""}${isBig ? "is-big" : ""}`.trim() }, [
        el("th", { scope: "row", class: "col-rank", text: String(r.rank) }),
        el("td", { class: "col-team", text: info.ar }),
        el("td", { text: r.played !== null ? String(r.played) : "—" }),
        el("td", { text: r.won !== null ? String(r.won) : "—" }),
        el("td", { text: r.drawn !== null ? String(r.drawn) : "—" }),
        el("td", { text: r.lost !== null ? String(r.lost) : "—" }),
        el("td", { text: r.gf !== null ? String(r.gf) : "—" }),
        el("td", { text: r.ga !== null ? String(r.ga) : "—" }),
        el("td", { class: "col-pts", text: r.pts !== null ? String(r.pts) : "—" })
      ]));
    }
    body.replaceChildren(frag);
  }

  // ========================================================================
  // NAVIGATION & EVENTS
  // ========================================================================
  function switchSection(section) {
    state.section = section;
    const tabs = document.querySelectorAll('.primary-tabs [role="tab"]');
    tabs.forEach((t) => {
      const active = t.dataset.section === section;
      t.setAttribute("aria-selected", String(active));
      if (active) {
        t.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    });

    for (const sec of ["matches", "news", "league", "clubs", "standings"]) {
      const panel = document.getElementById(`panel-${sec}`);
      if (!panel) continue;
      if (sec === section) {
        panel.hidden = false;
        panel.setAttribute("tabindex", "0");
      } else {
        panel.hidden = true;
        panel.removeAttribute("tabindex");
      }
    }

    if (section === "news") loadNews(state.newsCat);
    else if (section === "clubs") {
      loadNews(state.club);
      loadStandings();
    } else if (section === "standings") {
      loadStandings();
    }
  }

  async function refreshCurrent() {
    if (state.isRefreshing) return;
    state.isRefreshing = true;
    const btn = document.getElementById("refreshBtn");
    if (btn) btn.classList.add("is-spinning");

    try {
      if (state.section === "matches") {
        await loadMatchesForDay(getCairoDayKey(state.dayOffset), true);
      } else if (state.section === "news") {
        await loadNews(state.newsCat, true);
      } else if (state.section === "clubs") {
        await Promise.all([loadNews(state.club, true), loadStandings(true)]);
      } else if (state.section === "standings") {
        await loadStandings(true);
      }
      showToast("تم التحديث");
    } finally {
      state.isRefreshing = false;
      if (btn) btn.classList.remove("is-spinning");
    }
  }

  function initDates() {
    const prev = document.getElementById("dateLabelPrev");
    const today = document.getElementById("dateLabelToday");
    const next = document.getElementById("dateLabelNext");
    if (prev) prev.textContent = formatShortDateAr(getCairoDayKey(-1));
    if (today) today.textContent = formatShortDateAr(getCairoDayKey(0));
    if (next) next.textContent = formatShortDateAr(getCairoDayKey(1));
  }

  function wireEvents() {
    // Primary tabs
    document.querySelectorAll('.primary-tabs [role="tab"]').forEach((btn) => {
      btn.addEventListener("click", () => switchSection(btn.dataset.section));
    });

    // Day switcher
    document.querySelectorAll("[data-day-offset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.dayOffset = Number(btn.dataset.dayOffset);
        document.querySelectorAll("[data-day-offset]").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        loadMatchesForDay(getCairoDayKey(state.dayOffset));
      });
    });

    // Match filter chips
    document.querySelectorAll("[data-match-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.matchFilter = btn.dataset.matchFilter;
        document.querySelectorAll("[data-match-filter]").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        renderMatches();
      });
    });

    // News category chips
    document.querySelectorAll("[data-news-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.newsCat = btn.dataset.newsCat;
        document.querySelectorAll("[data-news-cat]").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        loadNews(state.newsCat);
      });
    });

    // News search
    const searchInput = document.getElementById("newsSearchInput");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        state.newsQuery = searchInput.value;
        renderNews();
      });
    }

    // Club hub switcher
    document.querySelectorAll("[data-club]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.club = btn.dataset.club;
        document.querySelectorAll("[data-club]").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        loadNews(state.club);
        renderClubHub();
      });
    });

    // Refresh & Theme buttons
    document.getElementById("refreshBtn")?.addEventListener("click", refreshCurrent);
    document.getElementById("themeToggleBtn")?.addEventListener("click", toggleTheme);

    // Sync theme changes across tabs / OS
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", notifyNativeTheme);
  }

  // Boot
  initDates();
  updateClock();
  setInterval(updateClock, 30000);
  wireEvents();
  notifyNativeTheme();

  // Initial load: today's matches first, prefetch news silently in background
  loadMatchesForDay(getCairoDayKey(0));
  setTimeout(() => loadNews("all"), 900);
})();
