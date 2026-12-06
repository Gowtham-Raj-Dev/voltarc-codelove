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
const LIMIT = Math.max(1, Number(process.env.GM_LIMIT || 1100));
const MIN_DESC = 60; // a static page needs some real text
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

async function fetchFeed(attempt = 1) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9 * 60_000);
  try {
    const res = await fetch(FEED, {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "VOLTARC-Catalog-Sync/2.0" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length < 1000) throw new Error(`feed returned ${data?.length ?? 0} games`);
    return data;
  } catch (err) {
    if (attempt >= 3) throw err;
    console.warn(`sync-gamemonetize: feed attempt ${attempt} failed (${err.message}), retrying`);
    await new Promise((r) => setTimeout(r, 5000 * attempt));
    return fetchFeed(attempt + 1);
  } finally {
    clearTimeout(timer);
  }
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
  const feed = await fetchFeed();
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

  for (let i = 0; i < feed.length && games.length < LIMIT; i++) {
    const g = feed[i];
    const hash = hashOf(g?.url);
    if (!hash || !g?.title || haveHashes.has(hash)) continue;
    const title = decodeEntities(g.title);
    const tk = titleKey(title);
    if (!tk) continue;
    if (haveTitles.has(tk)) { skippedDupes++; continue; }
    if (BLOCKED_TITLE.test(title)) { skippedBrand++; continue; }
    if (decodeEntities(g.description).length < MIN_DESC) { skippedThin++; continue; }
    let slug = slugify(title) || `game-${g.id}`;
    if (usedSlugs.has(slug)) slug = `${slug}-gm`;
    if (usedSlugs.has(slug)) slug = `${slug}-${g.id}`;
    usedSlugs.add(slug);
    haveHashes.add(hash);
    haveTitles.add(tk);
    games.push(toHit(g, slug, i));
  }

  fs.writeFileSync(
    TARGET_FILE,
    `${JSON.stringify({ source: "gamemonetize", limit: LIMIT, count: games.length, games }, null, 2)}\n`,
    "utf8"
  );
  const fresh = games.slice(existing.length);
  if (fresh.length) recordChange({ src: "gm", total: games.length, added: fresh.map((g) => ({ s: g.slug, t: g.title })) });

  // --- 2. Full catalog (every playable game, most played first) ---
  const slugByHash = new Map(games.map((g) => [hashOf(g.gameURL), g.slug]));
  const cats = [];
  const catIndex = new Map();
  const list = [];
  const seen = new Set();
  let catalogBrand = 0;
  for (const g of feed) {
    const hash = hashOf(g?.url);
    if (!hash || !g?.title || seen.has(hash)) continue;
    seen.add(hash);
    const title = decodeEntities(g.title);
    const slug = slugByHash.get(hash);
    if (!slug) {
      if (playgama.titles.has(titleKey(title))) continue;
      if (BLOCKED_TITLE.test(title)) { catalogBrand++; continue; }
    }
    const cat = decodeEntities(g.category) || "Arcade";
    if (!catIndex.has(cat)) { catIndex.set(cat, cats.length); cats.push(cat); }
    const vertical = (Number(g.height) || 0) > (Number(g.width) || 0);
    const row = [hash, title, catIndex.get(cat), vertical ? "v" : "h"];
    if (slug) row.push(slug);
    list.push(row);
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
