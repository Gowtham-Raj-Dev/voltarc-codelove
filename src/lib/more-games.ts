import { SITE, withBasePath } from "@/lib/site";
import type { FullGameRecord, GameCardData, GameSource } from "@/lib/types";

/**
 * The full GameMonetize catalog (scripts/sync-gamemonetize.mjs → public/data/more/*.json).
 * Each row: [hash, title, category index, orientation, slug if the game has its own page].
 */
export type MoreRow = [string, string, number, "h" | "v", string?];

export interface MoreCatalog {
  updated: string;
  count: number;
  cats: string[];
  games: MoreRow[];
}

export const gmThumb = (hash: string) => `https://img.gamemonetize.com/${hash}/512x384.jpg`;
export const gmSquare = (hash: string) => `https://img.gamemonetize.com/${hash}/512x512.jpg`;
export const gmPlayUrl = (hash: string) => `https://html5.gamemonetize.co/${hash}/`;

/**
 * Append ?gamedomain=voltarc.codelove.in to GameMonetize embeds on live hosts so
 * GameMonetize's SDK attributes plays and ads even if a browser strips Referer.
 */
export function resolveGameEmbedUrl(source: GameSource | undefined, gameURL: string): string {
  if (source !== "gamemonetize" && !/gamemonetize\.(com|co)\b/i.test(gameURL)) return gameURL;
  if (typeof window !== "undefined" && /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)) {
    return gameURL;
  }
  try {
    const parsed = new URL(gameURL);
    if (!parsed.searchParams.get("gamedomain")) {
      parsed.searchParams.set("gamedomain", SITE.domainName);
    }
    return parsed.toString();
  } catch {
    return gameURL;
  }
}

/** Games with their own page link there; the rest open on the shared player. */
export const moreHref = (row: MoreRow) => (row[4] ? `/game/${row[4]}/` : `/play/?g=${row[0]}`);

/** GameMonetize category → VOLTARC genre slug (same table as scripts/sync-gamemonetize.mjs). */
const CATEGORY_GENRE: Record<string, string> = {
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

export function categorySlug(name: string) {
  const key = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return CATEGORY_GENRE[key] || "arcade";
}

const cache: Partial<Record<"top" | "all", Promise<MoreCatalog>>> = {};

/** top.json holds the 480 most played games (fast first paint); all.json holds everything. */
export function fetchMoreCatalog(kind: "top" | "all"): Promise<MoreCatalog> {
  if (kind === "top" && cache.all) return cache.all;
  if (!cache[kind]) {
    cache[kind] = fetch(withBasePath(`/data/more/${kind}.json`))
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<MoreCatalog>;
      })
      .catch((err) => {
        delete cache[kind];
        throw err;
      });
  }
  return cache[kind]!;
}

export function rowToCard(row: MoreRow, cats: string[], rank = 0): GameCardData {
  const [hash, title, cat, o, slug] = row;
  return {
    slug: slug || `gm-${hash}`,
    title,
    shortDesc: "",
    genres: [categorySlug(cats[cat] || "Arcade")],
    preview: gmThumb(hash),
    icon: gmSquare(hash),
    desktop: true,
    android: true,
    ios: true,
    mobile: true,
    orientation: o === "v" ? "vertical" : "horizontal",
    iap: false,
    rank,
    idNum: 0,
    href: slug ? undefined : moreHref(row),
  };
}

const ALLOW =
  "fullscreen; autoplay; gamepad; accelerometer; gyroscope; clipboard-write; screen-wake-lock; web-share; encrypted-media; picture-in-picture";

/** A record the game theater can play, built from a catalog row (no description: the feed's text is not kept). */
export function rowToRecord(row: MoreRow, cats: string[]): FullGameRecord {
  const card = rowToCard(row, cats);
  const category = cats[row[2]] || "Arcade";
  return {
    ...card,
    id: `gm-${row[0]}`,
    source: "gamemonetize",
    shortDesc: `Play ${row[1]}, a free ${category.toLowerCase()} game, right in your browser on desktop or mobile.`,
    description: "",
    howToPlayText: "",
    gameURL: gmPlayUrl(row[0]),
    playgamaGameUrl: "",
    allow: ALLOW,
    tags: [],
    languages: [],
    gender: [],
    hasVideo: false,
  };
}
