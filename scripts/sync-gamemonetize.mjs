#!/usr/bin/env node
/**
 * Adds GameMonetize games to VOLTARC next to the Playgama catalog, in two layers:
 *
 * 1. gamemonetize.json: games that get their own static page (/game/<slug>/), like Playgama games.
 *    Append-only: games already in the file keep their slug and page. New ones are taken in GameMonetize's
 *    "most played" order until GM_LIMIT is reached (default 1,100: the first 100 newest + the top 1,000).
 *    GitHub Pages caps a site at about 1 GB, so not every GameMonetize game can have its own page.
 *
 * 2. gamemonetize-catalog.json: every other playable GameMonetize game in a compact list
 *    [hash, title, categoryIndex, orientation, slug?]. The /more-games/ page lists it and /play/?g=<hash>
 *    plays any of them on one shared page. Rebuilt from the feed on every run.
 *
 * Both layers skip titles already in the Playgama catalog and titles built on other companies' brands
 * (Mario, Minecraft, Among Us…), which are knock-offs we do not want to host.
 *
 * Usage:
 *   node scripts/sync-gamemonetize.mjs          # fail on feed error
 *   node scripts/sync-gamemonetize.mjs --soft   # warn and keep the existing files on feed error
 *   GM_LIMIT=1500 node scripts/sync-gamemonetize.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { recordChange } from "./catalog-history.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const TARGET_FILE = path.join(ROOT, "gamemonetize.json");
const CATALOG_FILE = path.join(ROOT, "gamemonetize-catalog.json");
const PLAYGAMA_FILE = path.join(ROOT, "games.json");
// The RSS feed returns the whole catalog in one response (~25 MB) and honours popularity=mostplayed;
// feed.php ignores the order and rate-limits paging.
const FEED =
  "https://rss.gamemonetize.com/rssfeed.php?format=json&category=All&type=html5&popularity=mostplayed&company=All&amount=60000";
const FEED_TOP =
  "https://rss.gamemonetize.com/rssfeed.php?format=json&category=All&type=html5&popularity=mostplayed&company=All&amount=4000";
const FEED_NEWEST =
  "https://rss.gamemonetize.com/rssfeed.php?format=json&category=All&type=html5&popularity=newest&company=All&amount=1500";
const LIMIT = Math.max(1, Number(process.env.GM_LIMIT || 6900));
const MIN_DESC = 50; // a static page needs some real text
const SOFT_MODE = process.argv.includes("--soft");

/** Brand names of other companies' games, films and athletes: such titles are unofficial knock-offs. */
const BLOCKED_TITLE =
  /\b(?:mario|luigi|sonic|among ?us|impostor|squid ?game|minecraft|roblox|pok[eé]mon|pikachu|gta|grand theft|spider-?man|batman|superman|marvel|avengers|hulk|iron ?man|captain america|deadpool|disney|mickey|frozen|elsa|barbie|naruto|dragon ?ball|goku|one piece|fnaf|five nights|freddy|fortnite|pubg|free ?fire|call of duty|counter[- ]?strike|cs ?go|subway surf\w*|temple run|angry birds?|pac-?man|tetris|zelda|kirby|peppa|paw patrol|sponge ?bob|minions?|shrek|harry potter|star wars|talking tom|hello kitty|lego|hot wheels|ronaldo|messi|neymar|poppy playtime|huggy|wuggy|banban|rainbow friends|sprunki|incredibox|geometry dash|stumble guys|fall guys|brawl stars|clash royale|clash of clans|candy crush|cut the rope|fruit ninja|plants vs\.? zombies|doraemon|shin ?chan|tom and jerry|bluey|cocomelon|pou)\b/i;

/** GameMonetize category → VOLTARC genre slug (existing genres where one fits). */
const CATEGORY_GENRE = {
  "3d": "3d",
  action: "action",
  adventure: "adventure",
  arcade: "arcade",
  boys: "boys",
  clicker: "clicker",
  girls: "girls",
  hypercasual: "arcade",
  multiplayer: "multiplayer",
  puzzle: "puzzle",
  puzzles: "puzzle",
  racing: "racing",
  shooting: "shooting",
  sports: "sports",
  soccer: "sports",
  stickman: "action",
  cooking: "cooking",
  bejeweled: "match-3",
  fighting: "fighting",
  "2-player": "two-player",
  io: "io",
};

/** GameMonetize tags that match an existing VOLTARC genre are added as genres too. */
const TAG_GENRE = {
  "3d-games": "3d",
  driving: "driving",
  simulation: "simulation",
  simulator: "simulation",
  idle: "idle",
  management: "management",
  merge: "merge",
  physics: "physics",
  survival: "survival",
  strategy: "strategy",
  "tower-defense": "tower-defense",
  zombie: "zombie",
  horror: "horror",
  car: "car",
  cars: "car",
  running: "running",
  runner: "runner",
  platformer: "platform",
  platform: "platform",
  logic: "logic",
  "match-3": "match-3",
  rpg: "rpg",
  ragdoll: "ragdoll",
  "2-player": "two-player",
  "two-player": "two-player",
  fashion: "fashion",
  animals: "animals",
  kids: "kids",
  skill: "skill",
};

const ALLOW =
  "fullscreen; autoplay; gamepad; accelerometer; gyroscope; clipboard-write; screen-wake-lock; web-share; encrypted-media; picture-in-picture";

function slugify(text) {
  return String(text)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&[a-z]+;/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Same-game check across catalogs: lowercase letters and digits only. */
function titleKey(text) {
  return String(text).toLowerCase().replace(/&[a-z]+;/g, "").replace(/[^a-z0-9]/g, "");
}

function decodeEntities(text) {
  return String(text ?? "")
    .replace(/&ndash;|&mdash;/g, "–")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The game's id inside its URLs: html5.gamemonetize.co/<hash>/ (the same in both feeds, unlike the numeric id). */
function hashOf(url) {
  return (String(url).match(/gamemonetize\.com?\/([a-z0-9]+)\/?/i) || [])[1] || "";
}

function readPlaygama() {
  const raw = JSON.parse(fs.readFileSync(PLAYGAMA_FILE, "utf8"));
  const hits = Array.isArray(raw) ? raw : (raw.segments ?? []).flatMap((s) => s.hits ?? []);
  return {
    slugs: new Set(hits.map((h) => h.slug)),
    titles: new Set(hits.map((h) => titleKey(h.title || h.slug))),
  };
}

function readExisting() {
  if (!fs.existsSync(TARGET_FILE)) return [];
  try {
    const data = JSON.parse(fs.readFileSync(TARGET_FILE, "utf8"));
    return Array.isArray(data?.games) ? data.games : [];
  } catch {
    return [];
  }
}

async function fetchJsonFeed(url, timeoutMs, label) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "VOLTARC-Catalog-Sync/2.0" },
    });
    if (!res.ok) throw new Error(`${label} HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length < 100) throw new Error(`${label} returned ${data?.length ?? 0} games`);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFeed() {
  let newest = [];
  try {
    newest = await fetchJsonFeed(FEED_NEWEST, 30_000, "newest");
  } catch (err) {
    console.warn(`sync-gamemonetize: newest feed skipped (${err.message})`);
    const cachedNewest = path.join(process.env.TEMP || "/tmp", "gm_newest.json");
    if (fs.existsSync(cachedNewest)) {
      try {
        newest = JSON.parse(fs.readFileSync(cachedNewest, "utf8"));
        console.log(`sync-gamemonetize: loaded ${newest.length} cached newest games`);
      } catch { /* ignore */ }
    }
  }

  let popular = [];
  let isFullFeed = false;
  try {
    popular = await fetchJsonFeed(FEED, 60_000, "mostplayed-full");
    isFullFeed = popular.length >= 10000;
  } catch (err) {
    console.warn(`sync-gamemonetize: full feed slow/failed (${err.message}), trying top-4k feed`);
    try {
      popular = await fetchJsonFeed(FEED_TOP, 35_000, "mostplayed-top");
    } catch (err2) {
      console.warn(`sync-gamemonetize: top-4k feed skipped (${err2.message}), falling back to cached 36k catalog`);
    }
  }

  if (!popular.length && !newest.length && !fs.existsSync(CATALOG_FILE)) {
    throw new Error("All GameMonetize feeds failed and no local gamemonetize-catalog.json exists");
  }

  // Merge newest + mostplayed uniquely by hash (mostplayed order kept as base; fresh newest appended to pool)
  const merged = [];
  const seenHash = new Set();
  for (const g of popular) {
    const h = hashOf(g?.url);
    if (!h || seenHash.has(h)) continue;
    seenHash.add(h);
    merged.push(g);
  }
  for (const g of newest) {
    const h = hashOf(g?.url);
    if (!h || seenHash.has(h)) continue;
    seenHash.add(h);
    merged.push(g);
  }
  return { feed: merged, newest, isFullFeed };
}

function catalogFallbackHit(hash, title, catName, vertical, rank, slug) {
  const cleanCat = decodeEntities(catName) || "Arcade";
  const catSlug = CATEGORY_GENRE[slugify(cleanCat)] || "arcade";
  const modeDesc = vertical ? "portrait mobile & desktop browser" : "widescreen desktop, Chromebook & mobile browser";
  return {
    source: "gamemonetize",
    id: `gm-c${hash.slice(0, 12)}`,
    gmId: `c${hash.slice(0, 12)}`,
    gmRank: rank,
    slug,
    title,
    description: `Play ${title} online for free in your ${modeDesc}. As an instant-play ${cleanCat.toLowerCase()} game, ${title} loads directly in your tab with zero downloads, no login required, and smooth HTML5 controls.`,
    howToPlayText: vertical
      ? `Tap Play Now to launch ${title}. Use touch controls on Android/iOS or your mouse and keyboard on desktop to master ${cleanCat.toLowerCase()} challenges.`
      : `Click Play Now to start ${title}. Use keyboard arrows/WASD or mouse controls on desktop and touch controls on mobile devices.`,
    gameURL: `https://html5.gamemonetize.co/${hash}/`,
    playgamaGameUrl: "",
    genres: [catSlug],
    tags: [slugify(cleanCat)].filter(Boolean),
    images: [`https://img.gamemonetize.com/${hash}/512x384.jpg`, `https://img.gamemonetize.com/${hash}/512x512.jpg`],
    videos: [],
    mobileReady: ["For Desktop", "For Android", "For IOS"],
    gender: [],
    inGamePurchases: "No",
    supportedLanguages: ["en"],
    screenOrientation: { horizontal: !vertical, vertical },
    embed: `<iframe src='https://html5.gamemonetize.co/${hash}/' allow='${ALLOW}' frameborder='0' width='${vertical ? 450 : 800}' height='${vertical ? 800 : 450}'></iframe>`,
  };
}

function toHit(g, slug, rank) {
  const thumbBase = String(g.thumb || "").replace(/\/[^/]*$/, "");
  const width = Number(g.width) || 0;
  const height = Number(g.height) || 0;
  const vertical = height > width;
  const tags = String(g.tags || "")
    .split(",")
    .map((t) => slugify(t))
    .filter(Boolean);
  const genres = new Set();
  const cat = CATEGORY_GENRE[slugify(g.category)];
  if (cat) genres.add(cat);
  for (const t of tags) if (TAG_GENRE[t]) genres.add(TAG_GENRE[t]);
  if (!genres.size) genres.add("arcade");

  return {
    source: "gamemonetize",
    // "r" marks the RSS feed's numeric id (the first 100 games carry feed.php ids, a different numbering).
    id: `gm-r${g.id}`,
    gmId: `r${g.id}`,
    gmRank: rank,
    slug,
    title: decodeEntities(g.title),
    description: decodeEntities(g.description),
    howToPlayText: decodeEntities(g.instructions),
    gameURL: String(g.url),
    playgamaGameUrl: "",
    genres: [...genres],
    tags,
    images: [String(g.thumb), thumbBase ? `${thumbBase}/512x512.jpg` : String(g.thumb)],
    videos: [],
    mobileReady: ["For Desktop", "For Android", "For IOS"],
    gender: [],
    inGamePurchases: "No",
    supportedLanguages: ["en"],
    screenOrientation: { horizontal: !vertical, vertical },
    embed: `<iframe src='${g.url}' allow='${ALLOW}' frameborder='0' width='${width || 800}' height='${height || 450}'></iframe>`,
  };
}

async function main() {
  const { feed, newest, isFullFeed } = await fetchFeed();
  const playgama = readPlaygama();
  const existing = readExisting();

  // Feed position = popularity rank (most played first).
  const rankByHash = new Map();
  feed.forEach((g, i) => {
    const h = hashOf(g?.url);
    if (h && !rankByHash.has(h)) rankByHash.set(h, i);
  });
  // Games added before ranks existed get theirs once, so the interleave in prepare-catalog can use it.
  for (const g of existing) if (g.gmRank == null) g.gmRank = rankByHash.get(hashOf(g.gameURL)) ?? 99999;

  // --- 1. Static pages (append-only) ---
  const usedSlugs = new Set([...playgama.slugs, ...existing.map((g) => g.slug)]);
  const haveHashes = new Set(existing.map((g) => hashOf(g.gameURL)));
  const haveTitles = new Set([...playgama.titles, ...existing.map((g) => titleKey(g.title))]);
  const games = [...existing];
  let skippedDupes = 0, skippedBrand = 0, skippedThin = 0;

  const tryAddGame = (g, rank) => {
    const hash = hashOf(g?.url);
    if (!hash || !g?.title || haveHashes.has(hash)) return false;
    const title = decodeEntities(g.title);
    const tk = titleKey(title);
    if (!tk) return false;
    if (haveTitles.has(tk)) { skippedDupes++; return false; }
    if (BLOCKED_TITLE.test(title)) { skippedBrand++; return false; }
    if (decodeEntities(g.description).length < MIN_DESC) { skippedThin++; return false; }
    let slug = slugify(title) || `game-${g.id}`;
    if (usedSlugs.has(slug)) slug = `${slug}-gm`;
    if (usedSlugs.has(slug)) slug = `${slug}-${g.id}`;
    usedSlugs.add(slug);
    haveHashes.add(hash);
    haveTitles.add(tk);
    games.push(toHit(g, slug, rank));
    return true;
  };

  // Upgrade previously catalog-synthesized records if the live feed now provides official descriptions
  const feedByHash = new Map();
  for (const g of feed) {
    const h = hashOf(g?.url);
    if (h && !feedByHash.has(h)) feedByHash.set(h, g);
  }
  for (let i = 0; i < games.length; i++) {
    if (String(games[i].id || "").startsWith("gm-c")) {
      const liveG = feedByHash.get(hashOf(games[i].gameURL));
      if (liveG && decodeEntities(liveG.description).length >= MIN_DESC) {
        games[i] = toHit(liveG, games[i].slug, games[i].gmRank);
      }
    }
  }

  // Reserve up to 250 slots per expansion for newest low-competition releases, then fill remaining with most-played
  const newestBudget = Math.min(games.length + 250, LIMIT);
  for (let i = 0; i < newest.length && games.length < newestBudget; i++) {
    tryAddGame(newest[i], i);
  }
  for (let i = 0; i < feed.length && games.length < LIMIT; i++) {
    tryAddGame(feed[i], i);
  }

  // If still below LIMIT (e.g. live feed throttled), promote highest-ranked clean games from gamemonetize-catalog.json
  if (games.length < LIMIT && fs.existsSync(CATALOG_FILE)) {
    try {
      const prevCat = JSON.parse(fs.readFileSync(CATALOG_FILE, "utf8"));
      const prevCats = Array.isArray(prevCat?.cats) ? prevCat.cats : [];
      const prevRows = Array.isArray(prevCat?.games) ? prevCat.games : [];
      for (let i = 0; i < prevRows.length && games.length < LIMIT; i++) {
        const [hash, titleRaw, catIdx, orient] = prevRows[i];
        const title = decodeEntities(titleRaw);
        const tk = titleKey(title);
        if (!hash || !title || !tk || haveHashes.has(hash)) continue;
        if (haveTitles.has(tk)) { skippedDupes++; continue; }
        if (BLOCKED_TITLE.test(title)) { skippedBrand++; continue; }
        let slug = slugify(title) || `game-${hash.slice(0, 8)}`;
        if (usedSlugs.has(slug)) slug = `${slug}-gm`;
        if (usedSlugs.has(slug)) slug = `${slug}-${hash.slice(0, 6)}`;
        usedSlugs.add(slug);
        haveHashes.add(hash);
        haveTitles.add(tk);
        games.push(catalogFallbackHit(hash, title, prevCats[catIdx] || "Arcade", orient === "v", i, slug));
      }
    } catch { /* ignore */ }
  }

  fs.writeFileSync(
    TARGET_FILE,
    `${JSON.stringify({ source: "gamemonetize", limit: LIMIT, count: games.length, games }, null, 2)}\n`,
    "utf8"
  );
  const fresh = games.slice(existing.length);
  if (fresh.length) recordChange({ src: "gm", total: games.length, added: fresh.map((g) => ({ s: g.slug, t: g.title })) });

  // --- 2. Full catalog (preserve existing 36k+ rows when only partial feed was reachable, prepend newest) ---
  const slugByHash = new Map(games.map((g) => [hashOf(g.gameURL), g.slug]));
  const cats = [];
  const catIndex = new Map();
  const list = [];
  const seen = new Set();
  let catalogBrand = 0;
  const pushRow = (hash, title, catName, vertical) => {
    if (!hash || !title || seen.has(hash)) return;
    seen.add(hash);
    const slug = slugByHash.get(hash);
    if (!slug) {
      if (playgama.titles.has(titleKey(title))) return;
      if (BLOCKED_TITLE.test(title)) { catalogBrand++; return; }
    }
    const cat = decodeEntities(catName) || "Arcade";
    if (!catIndex.has(cat)) { catIndex.set(cat, cats.length); cats.push(cat); }
    const row = [hash, title, catIndex.get(cat), vertical ? "v" : "h"];
    if (slug) row.push(slug);
    list.push(row);
  };

  for (const g of feed) {
    pushRow(hashOf(g?.url), decodeEntities(g?.title), g?.category, (Number(g?.height) || 0) > (Number(g?.width) || 0));
  }
  if (!isFullFeed && fs.existsSync(CATALOG_FILE)) {
    try {
      const prevCat = JSON.parse(fs.readFileSync(CATALOG_FILE, "utf8"));
      const prevCats = Array.isArray(prevCat?.cats) ? prevCat.cats : [];
      for (const row of prevCat?.games || []) {
        pushRow(row[0], row[1], prevCats[row[2]] || "Arcade", row[3] === "v");
      }
    } catch { /* ignore */ }
  }
  fs.writeFileSync(
    CATALOG_FILE,
    `${JSON.stringify({ source: "gamemonetize", updated: new Date().toISOString(), count: list.length, cats, games: list })}\n`,
    "utf8"
  );

  console.log(
    `sync-gamemonetize: ${games.length} games with pages (+${fresh.length} new; skipped ${skippedDupes} already in Playgama, ${skippedBrand} brand knock-offs, ${skippedThin} without a description) | catalog ${list.length} of ${feed.length} playable (${catalogBrand} brand knock-offs left out)`
  );
}

main().catch((err) => {
  if (SOFT_MODE) {
    console.warn(`sync-gamemonetize (--soft): ${err.message} — keeping the existing GameMonetize files`);
    process.exit(0);
  }
  console.error(`sync-gamemonetize error: ${err.message}`);
  process.exit(1);
});
