#!/usr/bin/env node
/**
 * Compiles Playgama's raw games.json (source of truth) into fast build-time & runtime artifacts:
 * 1. public/data/games-index.json  -> lightweight client catalog for instant search/filtering across all 3,074 games
 * 2. src/data/generated/games-full.json -> full game records used by Server Components (game & category pages)
 * 3. src/data/generated/catalog-meta.json -> dynamic counts for all genres/tags + homepage editorial sections
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SOURCE_FILE = path.join(ROOT, "games.json");
const GENERATED_DIR = path.join(ROOT, "src", "data", "generated");
const PUBLIC_DATA_DIR = path.join(ROOT, "public", "data");

if (!fs.existsSync(SOURCE_FILE)) {
  console.error(`Missing source file: ${SOURCE_FILE}`);
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(SOURCE_FILE, "utf8"));
const playgamaHits = Array.isArray(raw)
  ? raw
  : (raw.segments ?? []).flatMap((segment) => segment.hits ?? []);

// GameMonetize games with their own page (scripts/sync-gamemonetize.mjs) are spread through the Playgama order,
// most played first, so they show up in every homepage section and category page instead of sitting at the end.
const GM_FILE = path.join(ROOT, "gamemonetize.json");
const gmHits = (fs.existsSync(GM_FILE) ? (JSON.parse(fs.readFileSync(GM_FILE, "utf8")).games ?? []) : [])
  .map((g, i) => ({ g, i }))
  .sort((a, b) => (a.g.gmRank ?? 99999) - (b.g.gmRank ?? 99999) || a.i - b.i)
  .map((x) => x.g);
// Every other GameMonetize game: listed on /more-games/ and played on /play/?g=<hash> (no page of its own).
const GM_CATALOG_FILE = path.join(ROOT, "gamemonetize-catalog.json");
const gmCatalog = fs.existsSync(GM_CATALOG_FILE)
  ? JSON.parse(fs.readFileSync(GM_CATALOG_FILE, "utf8"))
  : { updated: "", count: 0, cats: [], games: [] };
const rawHits = [];
{
  const every = gmHits.length ? Math.max(3, Math.floor(playgamaHits.length / gmHits.length)) : Infinity;
  let gi = 0;
  for (let i = 0; i < playgamaHits.length; i++) {
    if (gi < gmHits.length && i >= 4 && (i - 4) % every === 0) rawHits.push(gmHits[gi++]);
    rawHits.push(playgamaHits[i]);
  }
  while (gi < gmHits.length) rawHits.push(gmHits[gi++]);
}

function stripHtml(text = "") {
  return String(text)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function makeShortDesc(text = "", maxLen = 155) {
  const clean = stripHtml(text);
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

function formatSlugLabel(slug = "") {
  const special = {
    "3d": "3D",
    "1v1": "1v1",
    "io": ".io Games",
    "rpg": "RPG",
    "pvp": "PvP",
    "pve": "PvE",
    "gta": "GTA Style",
    "match-3": "Match 3",
    "co-op": "Co-op",
    "two-player": "2 Player",
    "point-and-click": "Point & Click",
    "first-person-shooter": "FPS",
    "tower-defense": "Tower Defense",
  };
  if (special[slug]) return special[slug];
  return slug
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

function extractAllow(embed = "") {
  const match = String(embed).match(/allow=['"]([^'"]+)['"]/i);
  return (
    match?.[1] ??
    "fullscreen; accelerometer; camera; clipboard-read; clipboard-write; screen-wake-lock; speaker-selection; web-share; geolocation; gyroscope; microphone; xr-spatial-tracking; autoplay; encrypted-media; picture-in-picture; payment; publickey-credentials-get; publickey-credentials-create; storage-access; attribution-reporting; browsing-topics"
  );
}

function normalizeOrientation(screenOrientation) {
  const h = Boolean(screenOrientation?.horizontal);
  const v = Boolean(screenOrientation?.vertical);
  if (h && v) return "both";
  if (!h && v) return "vertical";
  return "horizontal";
}

const fullGames = [];
const indexGames = [];
const genreStats = new Map();
const tagStats = new Map();
const seenSlugs = new Set();

for (let idx = 0; idx < rawHits.length; idx++) {
  const g = rawHits[idx];
  if (!g?.slug || !g?.gameURL || seenSlugs.has(g.slug)) continue;
  seenSlugs.add(g.slug);

  const genres = Array.isArray(g.genres) ? g.genres.filter(Boolean) : [];
  const tags = Array.isArray(g.tags) ? g.tags.filter(Boolean) : [];
  const mobileReady = Array.isArray(g.mobileReady) ? g.mobileReady : [];
  const desktop = mobileReady.includes("For Desktop");
  const android = mobileReady.includes("For Android");
  const ios = mobileReady.includes("For IOS") || mobileReady.includes("For iOS");
  const orientation = normalizeOrientation(g.screenOrientation);
  const preview = g.images?.[0] || g.images?.[1] || "";
  const icon = g.images?.[1] || g.images?.[0] || "";
  const iap = g.inGamePurchases === "Yes";
  const languages = Array.isArray(g.supportedLanguages) ? g.supportedLanguages : [];
  const source = g.source === "gamemonetize" ? "gamemonetize" : "playgama";
  const idNum = Number(source === "gamemonetize" ? g.gmId : g.id) || 0;
  const shortDesc = makeShortDesc(g.description || g.howToPlayText || "", 155);

  const fullRecord = {
    id: String(g.id),
    idNum,
    source,
    rank: idx,
    slug: g.slug,
    title: g.title || g.slug,
    description: String(g.description || ""),
    shortDesc,
    howToPlayText: stripHtml(g.howToPlayText || ""),
    gameURL: g.gameURL,
    playgamaGameUrl: g.playgamaGameUrl || "",
    allow: extractAllow(g.embed),
    genres,
    tags,
    preview,
    icon,
    desktop,
    android,
    ios,
    mobile: android || ios,
    orientation,
    iap,
    languages,
    gender: Array.isArray(g.gender) ? g.gender : [],
    hasVideo: Array.isArray(g.videos) && g.videos.length > 0,
  };

  fullGames.push(fullRecord);

  // Compact client search/filter record
  indexGames.push({
    s: fullRecord.slug,
    t: fullRecord.title,
    d: shortDesc,
    g: genres,
    tg: tags,
    p: preview,
    ic: icon,
    pl: (desktop ? 1 : 0) | (android ? 2 : 0) | (ios ? 4 : 0), // bitmask: 1=desktop, 2=android, 4=ios
    o: orientation === "both" ? "b" : orientation === "vertical" ? "v" : "h",
    iap: iap ? 1 : 0,
    r: idx,
    n: idNum,
  });

  for (const genre of genres) {
    let entry = genreStats.get(genre);
    if (!entry) {
      entry = {
        slug: genre,
        label: formatSlugLabel(genre),
        count: 0,
        candidates: [],
      };
      genreStats.set(genre, entry);
    }
    entry.count++;
    if (entry.candidates.length < 15 && preview) {
      entry.candidates.push({ slug: fullRecord.slug, preview });
    }
  }

  for (const tag of tags) {
    let entry = tagStats.get(tag);
    if (!entry) {
      entry = { slug: tag, label: formatSlugLabel(tag), count: 0 };
      tagStats.set(tag, entry);
    }
    entry.count++;
  }
}

function toCard(g) {
  return {
    slug: g.slug,
    title: g.title,
    shortDesc: g.shortDesc,
    genres: g.genres.slice(0, 3),
    preview: g.preview,
    icon: g.icon,
    desktop: g.desktop,
    android: g.android,
    ios: g.ios,
    mobile: g.mobile,
    orientation: g.orientation,
    iap: g.iap,
    rank: g.rank,
    idNum: g.idNum,
  };
}

// Assign unique cover artwork per genre so adjacent category cards never duplicate artwork
const usedCategoryCovers = new Set();
const genresList = [...genreStats.values()]
  .sort((a, b) => b.count - a.count)
  .map((entry) => {
    const pick =
      entry.candidates.find((c) => !usedCategoryCovers.has(c.slug)) ??
      entry.candidates[0] ?? { slug: "", preview: "" };
    if (pick.slug) usedCategoryCovers.add(pick.slug);
    return {
      slug: entry.slug,
      label: entry.label,
      count: entry.count,
      preview: pick.preview,
      featuredGameSlug: pick.slug,
    };
  });

const tagsList = [...tagStats.values()].sort((a, b) => b.count - a.count);

// Curated discovery sections (all from actual games.json)
const usedHero = new Set();
function pickGames(predicate, count, sortFn = null, excludeSet = null) {
  const pool = sortFn ? [...fullGames].sort(sortFn) : fullGames;
  const result = [];
  for (const g of pool) {
    if (excludeSet && excludeSet.has(g.slug)) continue;
    if (predicate(g)) {
      result.push(g);
      if (result.length >= count) break;
    }
  }
  return result;
}

// Hero spotlight: pick 6 visually strong horizontal games across diverse top genres
const heroPreferredGenres = ["puzzle", "3d", "action", "driving", "obby", "adventure"];
const heroGames = [];
for (const targetGenre of heroPreferredGenres) {
  const found = fullGames.find(
    (g) =>
      !usedHero.has(g.slug) &&
      g.orientation !== "vertical" &&
      g.preview.includes("big") &&
      g.genres.includes(targetGenre)
  ) || fullGames.find((g) => !usedHero.has(g.slug) && g.orientation !== "vertical" && g.genres.includes(targetGenre));
  if (found) {
    usedHero.add(found.slug);
    heroGames.push(toCard(found));
  }
}

const trending = pickGames((g) => Boolean(g.preview), 16).map(toCard);
const mostPlayed = pickGames((g) => g.orientation !== "vertical", 10).map(toCard);
const newNoteworthy = pickGames(
  (g) => Boolean(g.preview),
  12,
  (a, b) => b.idNum - a.idNum
).map(toCard);
const best3d = pickGames((g) => g.genres.includes("3d") && g.orientation !== "vertical", 12).map(toCard);
const mobileCollection = pickGames(
  (g) => g.mobile && (g.orientation === "vertical" || g.orientation === "both"),
  12
).map(toCard);
const puzzleBrain = pickGames(
  (g) => g.genres.some((x) => ["puzzle", "logic", "brain", "matching"].includes(x)),
  12
).map(toCard);
const drivingRacing = pickGames(
  (g) => g.genres.some((x) => ["driving", "racing", "car", "car-racing", "drifting"].includes(x)),
  10
).map(toCard);
const cozyRelaxing = pickGames(
  (g) => g.genres.includes("cozy") || g.tags.includes("relaxing-games"),
  8
).map(toCard);

// Diverse random pool distributed across the catalog (deterministic at build time, shuffled interactively client-side)
const randomPool = [];
const step = Math.max(1, Math.floor(fullGames.length / 24));
for (let i = 17; i < fullGames.length && randomPool.length < 24; i += step) {
  randomPool.push(toCard(fullGames[i]));
}

const trendingCategorySlugs = [
  "arcade",
  "3d",
  "puzzle",
  "obby",
  "cozy",
  "driving",
  "idle",
  "adventure",
];

const collectionsDef = [
  {
    slug: "top-3d-worlds",
    title: "Next-Gen 3D Worlds",
    subtitle: "Full WebGL & Unity-powered 3D experiences that run straight in your tab.",
    accent: "violet",
    games: best3d.slice(0, 8),
    count: genresList.find((g) => g.slug === "3d")?.count ?? 0,
  },
  {
    slug: "mobile-portrait-arcade",
    title: "Mobile & Portrait Essentials",
    subtitle: "Crisp one-handed vertical games tuned for phones, tablets, and quick sessions.",
    accent: "lime",
    games: mobileCollection.slice(0, 8),
    count: fullGames.filter((g) => g.orientation === "vertical").length,
  },
  {
    slug: "cozy-merge-escapes",
    title: "Cozy & Merge Retreats",
    subtitle: "Warm atmospheric builders, cafés, decoration worlds, and soothing merge loops.",
    accent: "purple",
    games: cozyRelaxing.slice(0, 8),
    count: genresList.find((g) => g.slug === "cozy")?.count ?? 0,
  },
  {
    slug: "mind-and-logic-vault",
    title: "Brain & Logic Vault",
    subtitle: "Mahjong layouts, tile matchers, number grids, and clever spatial puzzles.",
    accent: "lime",
    games: puzzleBrain.slice(0, 8),
    count: genresList.find((g) => g.slug === "puzzle")?.count ?? 0,
  },
  {
    slug: "speed-and-asphalt",
    title: "Asphalt, Drift & Stunts",
    subtitle: "High-speed street racers, heavy rigs, hill climbs, and precision parking trials.",
    accent: "violet",
    games: drivingRacing.slice(0, 8),
    count: genresList.find((g) => g.slug === "driving")?.count ?? 0,
  },
  {
    slug: "obby-and-parkour",
    title: "Obby & Parkour Gauntlets",
    subtitle: "Jump challenges, rooftop runs, and chaotic multiplayer obstacle towers.",
    accent: "purple",
    games: pickGames((g) => g.genres.includes("obby") || g.genres.includes("parkour"), 8).map(toCard),
    count: genresList.find((g) => g.slug === "obby")?.count ?? 0,
  },
];

// Extract CLID if present (from a Playgama game; GameMonetize URLs carry none)
const clidMatch = (fullGames.find((g) => g.source === "playgama")?.gameURL || "").match(/clid=([^&]+)/);

const meta = {
  totalGames: fullGames.length,
  totalGenres: genresList.length,
  totalTags: tagsList.length,
  totalPortrait: fullGames.filter((g) => g.orientation === "vertical").length,
  totalHorizontal: fullGames.filter((g) => g.orientation !== "vertical").length,
  totalMobile: fullGames.filter((g) => g.mobile).length,
  totalIap: fullGames.filter((g) => g.iap).length,
  totalGameMonetize: fullGames.filter((g) => g.source === "gamemonetize").length,
  totalMoreGames: gmCatalog.count || gmCatalog.games.length,
  clid: clidMatch?.[1] ?? "",
  genres: genresList,
  tags: tagsList,
  trendingCategorySlugs,
  heroGames,
  sections: {
    trending,
    mostPlayed,
    newNoteworthy,
    best3d,
    mobileCollection,
    puzzleBrain,
    drivingRacing,
    cozyRelaxing,
    randomPool,
  },
  collections: collectionsDef,
};

fs.mkdirSync(GENERATED_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_DATA_DIR, { recursive: true });

fs.writeFileSync(path.join(PUBLIC_DATA_DIR, "games-index.json"), JSON.stringify(indexGames));

// Catalog size + day-by-day new games for the admin dashboard (admin.codelove.in → Games). Public, no secrets.
{
  const histFile = path.join(ROOT, "catalog-history.json");
  const history = fs.existsSync(histFile) ? JSON.parse(fs.readFileSync(histFile, "utf8")) : [];
  fs.writeFileSync(
    path.join(PUBLIC_DATA_DIR, "catalog-stats.json"),
    JSON.stringify({
      updated: new Date().toISOString(),
      total: fullGames.length,
      playgama: fullGames.filter((g) => g.source === "playgama").length,
      gamemonetize: fullGames.filter((g) => g.source === "gamemonetize").length,
      gamemonetizeAll: gmCatalog.games.length,
      history: history.slice(-180),
    })
  );
}

// /more-games/ + /play/: the full GameMonetize list for the browser (top.json first, all.json on demand),
// and the first cards for the server-rendered page.
{
  const MORE_DIR = path.join(PUBLIC_DATA_DIR, "more");
  fs.mkdirSync(MORE_DIR, { recursive: true });
  const head = { updated: gmCatalog.updated, count: gmCatalog.games.length, cats: gmCatalog.cats };
  fs.writeFileSync(path.join(MORE_DIR, "all.json"), JSON.stringify({ ...head, games: gmCatalog.games }));
  fs.writeFileSync(path.join(MORE_DIR, "top.json"), JSON.stringify({ ...head, games: gmCatalog.games.slice(0, 480) }));
  const catCounts = new Map();
  for (const row of gmCatalog.games) catCounts.set(row[2], (catCounts.get(row[2]) || 0) + 1);
  fs.writeFileSync(
    path.join(GENERATED_DIR, "more-games.json"),
    JSON.stringify({
      ...head,
      catCounts: gmCatalog.cats.map((name, i) => ({ name, i, count: catCounts.get(i) || 0 })).sort((a, b) => b.count - a.count),
      games: gmCatalog.games.slice(0, 48),
    })
  );
}
fs.writeFileSync(path.join(GENERATED_DIR, "games-full.json"), JSON.stringify(fullGames));
fs.writeFileSync(path.join(GENERATED_DIR, "catalog-meta.json"), JSON.stringify(meta));

const indexKB = Math.round(fs.statSync(path.join(PUBLIC_DATA_DIR, "games-index.json")).size / 1024);

// Sharded sitemaps in public/ (mirrors models.codelove.in architecture: sitemap.xml index + <=2,500 URL shards with image tags)
{
  const SITE_ORIGIN = (process.env.NEXT_PUBLIC_SITE_URL || "https://voltarc.codelove.in").replace(/\/$/, "");
  const PUBLIC_DIR = path.join(ROOT, "public");
  const SHARD_SIZE = 2500;
  const today = new Date().toISOString().slice(0, 10);
  const escXml = (s) =>
    String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
  const abs = (p) => new URL(p, `${SITE_ORIGIN}/`).toString();

  // Remove stale shard files if catalog shrinks/changes
  for (const name of fs.readdirSync(PUBLIC_DIR)) {
    if (/^sitemap(-core|-games-\d+)?\.xml$/i.test(name)) fs.rmSync(path.join(PUBLIC_DIR, name));
  }

  const staticPaths = [
    "/", "/games/", "/more-games/", "/categories/", "/trending/", "/new-games/",
    "/collections/", "/favorites/", "/recently-played/", "/about/", "/privacy/", "/terms/",
    "/community/", "/contact/",
  ];
  const coreEntries = [
    ...staticPaths.map((p) => ({
      loc: abs(p),
      freq: p === "/" ? "daily" : "weekly",
      pri: p === "/" ? "1.0" : "0.8",
      img: "",
    })),
    ...genresList.map((g) => ({
      loc: abs(`/category/${g.slug}/`),
      freq: "weekly",
      pri: "0.75",
      img: g.preview || "",
    })),
  ];
  const gameEntries = fullGames.map((g) => ({
    loc: abs(`/game/${g.slug}/`),
    freq: "monthly",
    pri: "0.7",
    img: g.preview || g.icon || "",
  }));

  const renderSet = (list) => {
    const body = list
      .map((u) => [
        "  <url>",
        `    <loc>${escXml(u.loc)}</loc>`,
        `    <lastmod>${today}</lastmod>`,
        `    <changefreq>${u.freq}</changefreq>`,
        `    <priority>${u.pri}</priority>`,
        ...(u.img ? [`    <image:image><image:loc>${escXml(abs(u.img))}</image:loc></image:image>`] : []),
        "  </url>",
      ].join("\n"))
      .join("\n");
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${body}\n</urlset>\n`;
  };

  const shards = [{ name: "sitemap-core.xml", list: coreEntries }];
  for (let i = 0; i < gameEntries.length; i += SHARD_SIZE) {
    shards.push({
      name: `sitemap-games-${Math.floor(i / SHARD_SIZE) + 1}.xml`,
      list: gameEntries.slice(i, i + SHARD_SIZE),
    });
  }
  for (const s of shards) fs.writeFileSync(path.join(PUBLIC_DIR, s.name), renderSet(s.list), "utf8");

  const idxXml = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...shards.map((s) => `  <sitemap>\n    <loc>${escXml(abs(`/${s.name}`))}</loc>\n    <lastmod>${today}</lastmod>\n  </sitemap>`),
    `</sitemapindex>`,
    "",
  ].join("\n");
  fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap.xml"), idxXml, "utf8");
  console.log(`prepare-catalog: wrote ${shards.length} sitemap shard(s) (${coreEntries.length + gameEntries.length} URLs)`);
}

console.log(
  `prepare-catalog: ${fullGames.length} games, ${genresList.length} genres, ${tagsList.length} tags | games-index.json=${indexKB}KB`
);
