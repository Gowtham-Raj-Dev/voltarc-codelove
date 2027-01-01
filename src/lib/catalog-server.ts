import gamesFullJson from "@/data/generated/games-full.json";
import type { FullGameRecord, GameCardData } from "@/lib/types";

const FULL_GAMES = gamesFullJson as FullGameRecord[];
const BY_SLUG = new Map<string, FullGameRecord>(FULL_GAMES.map((g) => [g.slug, g]));

/** Strip heavyweight body fields to pass compact GameCardData to Client Components. */
export function toCardData(game: FullGameRecord): GameCardData {
  return {
    slug: game.slug,
    title: game.title,
    shortDesc: game.shortDesc,
    genres: game.genres.slice(0, 3),
    preview: game.preview,
    icon: game.icon,
    desktop: game.desktop,
    android: game.android,
    ios: game.ios,
    mobile: game.mobile,
    orientation: game.orientation,
    iap: game.iap,
    rank: game.rank,
    idNum: game.idNum,
  };
}

export function getAllGameSlugs(): string[] {
  return FULL_GAMES.map((g) => g.slug);
}

export function getGameBySlug(slug: string): FullGameRecord | undefined {
  return BY_SLUG.get(slug);
}

export function getGamesByGenre(genreSlug: string): GameCardData[] {
  return FULL_GAMES.filter((g) => g.genres.includes(genreSlug)).map(toCardData);
}

/** Games whose title fits, most popular first. */
export function getGamesByTitle(match: string): GameCardData[] {
  const re = new RegExp(match, "i");
  return FULL_GAMES.filter((g) => re.test(g.title)).map(toCardData);
}

export function getAllCardGamesSorted(mode: "popular" | "newest" = "popular", limit?: number): GameCardData[] {
  const list =
    mode === "newest"
      ? [...FULL_GAMES].sort((a, b) => b.idNum - a.idNum)
      : FULL_GAMES;
  const sliced = typeof limit === "number" ? list.slice(0, limit) : list;
  return sliced.map(toCardData);
}

/** Find up to `limit` related games scored by overlapping genres and tags. */
export function getSimilarGames(target: FullGameRecord, limit = 12): GameCardData[] {
  const targetGenres = new Set(target.genres);
  const targetTags = new Set(target.tags);
  const scored: Array<{ game: FullGameRecord; score: number }> = [];

  for (const candidate of FULL_GAMES) {
    if (candidate.slug === target.slug) continue;
    let score = 0;
    for (const g of candidate.genres) {
      if (targetGenres.has(g)) score += 3;
    }
    for (const t of candidate.tags) {
      if (targetTags.has(t)) score += 1;
    }
    if (score > 0) {
      // Slightly prefer higher-ranked popular games on ties
      scored.push({ game: candidate, score: score * 10000 - candidate.rank });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => ({ ...toCardData(s.game), shortDesc: "" }));
}
