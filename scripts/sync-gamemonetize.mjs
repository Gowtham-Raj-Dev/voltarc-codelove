#!/usr/bin/env node
/**
 * Adds GameMonetize games to VOLTARC next to the Playgama catalog.
 *
 * VOLTARC (voltarc.codelove.in) is an approved GameMonetize publisher site, so ads inside these games
 * earn for the site. The list is append-only: games already in gamemonetize.json are kept (their pages
 * and links stay stable) and new ones are only added until GM_LIMIT is reached. Titles that already
 * exist in the Playgama catalog are skipped so the same game never shows twice.
 *
 * Usage:
 *   node scripts/sync-gamemonetize.mjs          # fail on feed error
 *   node scripts/sync-gamemonetize.mjs --soft   # warn and keep the existing file on feed error
 *   GM_LIMIT=200 node scripts/sync-gamemonetize.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { recordChange } from "./catalog-history.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const TARGET_FILE = path.join(ROOT, "gamemonetize.json");
const PLAYGAMA_FILE = path.join(ROOT, "games.json");
const FEED = "https://gamemonetize.com/feed.php";
const PAGE_SIZE = 100;
const MAX_PAGES = 10;
const LIMIT = Math.max(1, Number(process.env.GM_LIMIT || 100));
const SOFT_MODE = process.argv.includes("--soft");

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

async function fetchPage(page, attempt = 1) {
  const url = `${FEED}?format=0&num=${PAGE_SIZE}&page=${page}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "VOLTARC-Catalog-Sync/1.0" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} on page ${page}`);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error(`Malformed feed on page ${page}`);
    return data;
  } catch (err) {
    if (attempt >= 3) throw err;
    await new Promise((r) => setTimeout(r, 1500 * attempt));
    return fetchPage(page, attempt + 1);
  } finally {
    clearTimeout(timer);
  }
}

function toHit(g, slug) {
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
    id: `gm${g.id}`,
    gmId: String(g.id),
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
  const existing = readExisting();
  if (existing.length >= LIMIT) {
    console.log(`sync-gamemonetize: up to date (${existing.length} games, limit ${LIMIT})`);
    return;
  }

  const playgama = readPlaygama();
  const usedSlugs = new Set([...playgama.slugs, ...existing.map((g) => g.slug)]);
  const haveIds = new Set(existing.map((g) => g.gmId));
  const haveTitles = new Set([...playgama.titles, ...existing.map((g) => titleKey(g.title))]);

  const games = [...existing];
  let skippedDupes = 0;
  for (let page = 1; page <= MAX_PAGES && games.length < LIMIT; page++) {
    const feed = await fetchPage(page);
    if (!feed.length) break;
    for (const g of feed) {
      if (games.length >= LIMIT) break;
      if (!g?.id || !g?.url || !g?.title || haveIds.has(String(g.id))) continue;
      const tk = titleKey(decodeEntities(g.title));
      if (!tk) continue;
      if (haveTitles.has(tk)) {
        skippedDupes++;
        continue;
      }
      let slug = slugify(decodeEntities(g.title)) || `game-${g.id}`;
      if (usedSlugs.has(slug)) slug = `${slug}-gm`;
      if (usedSlugs.has(slug)) slug = `${slug}-${g.id}`;
      usedSlugs.add(slug);
      haveIds.add(String(g.id));
      haveTitles.add(tk);
      games.push(toHit(g, slug));
    }
  }

  const payload = { source: "gamemonetize", limit: LIMIT, count: games.length, games };
  fs.writeFileSync(TARGET_FILE, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  const fresh = games.slice(existing.length);
  if (fresh.length) recordChange({ src: "gm", total: games.length, added: fresh.map((g) => ({ s: g.slug, t: g.title })) });
  console.log(
    `sync-gamemonetize: ${games.length} games (+${games.length - existing.length} new, ${skippedDupes} skipped as already in Playgama)`
  );
}

main().catch((err) => {
  if (SOFT_MODE) {
    console.warn(`sync-gamemonetize (--soft): ${err.message} — keeping existing gamemonetize.json`);
    process.exit(0);
  }
  console.error(`sync-gamemonetize error: ${err.message}`);
  process.exit(1);
});
