#!/usr/bin/env node
/**
 * Syncs Playgama's live partner catalog API into games.json while ensuring every
 * embedded game URL carries the VOLTARC Playgama partner CLID.
 *
 * Usage:
 *   node scripts/sync-catalog.mjs         # Fail on API error
 *   node scripts/sync-catalog.mjs --soft  # Warn and keep existing games.json on API error
 */
import fs from "node:fs";
import path from "node:path";
import { recordChange } from "./catalog-history.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const TARGET_FILE = path.join(ROOT, "games.json");
const CATALOG_API = "https://widgets.playgama.com/api/v1/partner/export/catalogue/games";
const DEFAULT_CLID = "p_86104e73-149d-43a9-9826-d264aa12089e";
const PAGE_SIZE = 100;
const CONCURRENCY = 4;
const MAX_RETRIES = 3;

const DEFAULT_ALLOW =
  "fullscreen; accelerometer; camera; clipboard-read; clipboard-write; screen-wake-lock; speaker-selection; web-share; geolocation; gyroscope; microphone; xr-spatial-tracking; autoplay; encrypted-media; picture-in-picture; payment; publickey-credentials-get; publickey-credentials-create; storage-access; attribution-reporting; browsing-topics";

const DEFAULT_INPUT = {
  ageGroups: [],
  interests: [],
  platforms: [],
  supportedLanguages: [],
  hasInAppPurchases: false,
  horizontal: false,
  vertical: false,
};

const DEFAULT_SORT = { type: "ranking_default" };

const SOFT_MODE = process.argv.includes("--soft");
const CLID = (process.env.PLAYGAMA_CLID || DEFAULT_CLID).trim();

function withClid(rawUrl, clid) {
  const url = new URL(rawUrl);
  if (clid) {
    url.searchParams.set("clid", clid);
  }
  return url.toString();
}

function normalizeGame(game, clid) {
  if (!game?.slug || !game?.gameURL) return null;
  const gameURL = withClid(game.gameURL, clid);
  return {
    id: String(game.id ?? ""),
    slug: String(game.slug),
    title: String(game.title ?? game.slug),
    description: String(game.description ?? ""),
    howToPlayText: String(game.howToPlayText ?? ""),
    gameURL,
    playgamaGameUrl: String(game.playgamaGameUrl ?? ""),
    genres: Array.isArray(game.genres) ? game.genres : [],
    tags: Array.isArray(game.tags) ? game.tags : [],
    images: Array.isArray(game.images) ? game.images : [],
    videos: Array.isArray(game.videos) ? game.videos : [],
    mobileReady: Array.isArray(game.mobileReady) ? game.mobileReady : [],
    gender: Array.isArray(game.gender) ? game.gender : [],
    inGamePurchases: String(game.inGamePurchases ?? "No"),
    supportedLanguages: Array.isArray(game.supportedLanguages) ? game.supportedLanguages : [],
    screenOrientation: game.screenOrientation ?? { horizontal: true, vertical: false },
    embed: `<iframe src='${gameURL}' allow='${DEFAULT_ALLOW}' frameborder='0' width='800' height='450'></iframe>`,
  };
}

async function fetchCatalogPage(offset, attempt = 1) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const res = await fetch(CATALOG_API, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "VOLTARC-Catalog-Sync/1.0",
      },
      body: JSON.stringify({
        pagination: { limit: PAGE_SIZE, offset },
        filters: DEFAULT_INPUT,
        sort: DEFAULT_SORT,
      }),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} at offset=${offset}`);
    }
    const data = await res.json();
    if (!Array.isArray(data?.games)) {
      throw new Error(`Malformed response at offset=${offset}`);
    }
    return data;
  } catch (err) {
    if (attempt >= MAX_RETRIES) throw err;
    await new Promise((r) => setTimeout(r, 1000 * attempt));
    return fetchCatalogPage(offset, attempt + 1);
  } finally {
    clearTimeout(timer);
  }
}

async function fetchAllGames() {
  const first = await fetchCatalogPage(0);
  const totalCount = Number(first.totalCount || 0);
  if (!totalCount || !first.games.length) {
    throw new Error(`Unexpected empty catalog (totalCount=${totalCount})`);
  }

  const offsets = [];
  for (let offset = PAGE_SIZE; offset < totalCount; offset += PAGE_SIZE) {
    offsets.push(offset);
  }

  const allPages = [first.games];
  for (let i = 0; i < offsets.length; i += CONCURRENCY) {
    const batch = offsets.slice(i, i + CONCURRENCY);
    const results = await Promise.all(batch.map((off) => fetchCatalogPage(off)));
    for (const r of results) allPages.push(r.games);
  }

  return { totalCount, rawGames: allPages.flat() };
}

function loadExistingSlugs() {
  if (!fs.existsSync(TARGET_FILE)) return new Set();
  try {
    const existing = JSON.parse(fs.readFileSync(TARGET_FILE, "utf8"));
    const hits = Array.isArray(existing)
      ? existing
      : (existing.segments ?? []).flatMap((segment) => segment.hits ?? []);
    return new Set(hits.map((h) => h?.slug).filter(Boolean));
  } catch {
    return new Set();
  }
}

async function main() {
  if (!CLID) {
    throw new Error("PLAYGAMA_CLID cannot be empty");
  }

  const existingSlugs = loadExistingSlugs();
  const { totalCount, rawGames } = await fetchAllGames();

  const seen = new Set();
  const hits = [];
  for (const rawGame of rawGames) {
    const normalized = normalizeGame(rawGame, CLID);
    if (!normalized || seen.has(normalized.slug)) continue;
    seen.add(normalized.slug);
    hits.push(normalized);
  }

  // Guard against writing a truncated catalog if the upstream API misbehaves.
  const minSafeCount = Math.max(1000, Math.floor(existingSlugs.size * 0.8));
  if (hits.length < minSafeCount) {
    throw new Error(
      `Fetched only ${hits.length} valid games (expected >= ${minSafeCount}, api totalCount=${totalCount})`
    );
  }

  const added = hits.filter((g) => !existingSlugs.has(g.slug)).map((g) => g.slug);
  const removed = [...existingSlugs].filter((slug) => !seen.has(slug));

  const nextPayload = {
    input: DEFAULT_INPUT,
    sort: DEFAULT_SORT,
    segments: [
      {
        title: "Specially for you",
        count: hits.length,
        hits,
      },
    ],
  };

  const nextText = `${JSON.stringify(nextPayload, null, 2)}\n`;
  const prevText = fs.existsSync(TARGET_FILE) ? fs.readFileSync(TARGET_FILE, "utf8") : "";

  if (prevText === nextText) {
    console.log(`sync-catalog: up to date (${hits.length} games, clid=${CLID})`);
    return;
  }

  fs.writeFileSync(TARGET_FILE, nextText, "utf8");
  if (added.length || removed.length) {
    const titleOf = new Map(hits.map((g) => [g.slug, g.title]));
    recordChange({
      src: "pg",
      total: hits.length,
      added: added.map((s) => ({ s, t: titleOf.get(s) || s })),
      removed: removed.length,
    });
  }
  console.log(
    `sync-catalog: updated games.json (${hits.length} games, clid=${CLID}, +${added.length} new, -${removed.length} removed)`
  );
  if (added.length > 0) {
    console.log(`New games sample: ${added.slice(0, 10).join(", ")}`);
  }
}

main().catch((err) => {
  if (SOFT_MODE && fs.existsSync(TARGET_FILE)) {
    console.warn(`sync-catalog (--soft): ${err.message} — keeping existing games.json`);
    process.exit(0);
  }
  console.error(`sync-catalog error: ${err.message}`);
  process.exit(1);
});
