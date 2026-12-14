"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Gamepad2, Sparkles } from "lucide-react";
import { GameCard } from "@/components/game-card";
import { useGameIndex } from "@/lib/use-game-index";

interface ExploreMoreGamesProps {
  currentSlug: string;
  excludeSlugs: string[];
  genres: string[];
}

export function ExploreMoreGames({ currentSlug, excludeSlugs, genres }: ExploreMoreGamesProps) {
  const [mounted, setMounted] = useState(false);
  const [limit, setLimit] = useState(24);
  useEffect(() => {
    setMounted(true);
  }, []);

  const { games } = useGameIndex(mounted);

  const { featuredGames, moreGames, totalAvailable } = useMemo(() => {
    if (!games || games.length === 0) {
      return { featuredGames: [], moreGames: [], totalAvailable: 0 };
    }
    const skip = new Set<string>([currentSlug, ...excludeSlugs]);
    const pool = games.filter((g) => !skip.has(g.slug));

    // Deterministic rotation seeded by currentSlug so each game page surfaces a fresh mix of games.
    let hash = 0;
    for (let i = 0; i < currentSlug.length; i++) {
      hash = (hash * 31 + currentSlug.charCodeAt(i)) >>> 0;
    }

    const topRated = pool
      .slice()
      .sort((a, b) => (a.rank || 99999) - (b.rank || 99999))
      .slice(0, 18);

    const pickedTop = topRated.slice(0, 12);
    const pickedTopSet = new Set(pickedTop.map((g) => g.slug));

    const remainder = pool.filter((g) => !pickedTopSet.has(g.slug));
    const offset = remainder.length > 0 ? hash % remainder.length : 0;
    const rotated = remainder.slice(offset).concat(remainder.slice(0, offset));

    // Prioritize diverse genres & mix across the full catalog.
    const genreSet = new Set(genres);
    const mixed: typeof remainder = [];
    const nonMatching: typeof remainder = [];
    for (const g of rotated) {
      if (g.genres.some((gn) => genreSet.has(gn))) mixed.push(g);
      else nonMatching.push(g);
    }
    const ordered: typeof remainder = [];
    const maxLen = Math.max(mixed.length, nonMatching.length);
    for (let i = 0; i < maxLen && ordered.length < 72; i++) {
      if (i < nonMatching.length) ordered.push(nonMatching[i]);
      if (i < mixed.length && ordered.length < 72) ordered.push(mixed[i]);
    }

    return {
      featuredGames: pickedTop,
      moreGames: ordered,
      totalAvailable: pool.length,
    };
  }, [games, currentSlug, excludeSlugs, genres]);

  if (!mounted || !games || games.length === 0) return null;

  const visibleMore = moreGames.slice(0, limit);
  const canLoadMore = limit < moreGames.length;

  return (
    <section className="space-y-8 pt-2">
      {/* Popular across VOLTARC */}
      {featuredGames.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FF1E42]">
                <Sparkles className="h-3.5 w-3.5" />
                Popular on VOLTARC
              </div>
              <h2 className="mt-1 font-heading text-xl sm:text-2xl font-extrabold text-ink tracking-tight">
                Top Played Arcade Hits
              </h2>
            </div>
            <Link
              href="/trending/"
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-1.5 text-xs font-semibold text-ink-2 transition-colors hover:border-[#FF1E42]/50 hover:text-ink"
            >
              Trending Games
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3.5 sm:gap-4">
            {featuredGames.map((g) => (
              <GameCard key={g.slug} game={g} aspect="landscape" />
            ))}
          </div>
        </div>
      )}

      {/* Full Discovery Grid */}
      {visibleMore.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-3">
                <Gamepad2 className="h-3.5 w-3.5 text-[#FF1E42]" />
                Endless Free Play · {totalAvailable.toLocaleString()}+ Games
              </div>
              <h2 className="mt-1 font-heading text-xl sm:text-2xl font-extrabold text-ink tracking-tight">
                More Free Games to Play Next
              </h2>
            </div>
            <Link
              href="/games/"
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-1.5 text-xs font-semibold text-ink-2 transition-colors hover:border-[#FF1E42]/50 hover:text-ink"
            >
              Browse Full Catalog
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3.5 sm:gap-4">
            {visibleMore.map((g) => (
              <GameCard key={g.slug} game={g} aspect="landscape" />
            ))}
          </div>

          {canLoadMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setLimit((n) => n + 24)}
                className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface px-6 py-2.5 text-sm font-bold text-ink transition hover:border-[#FF1E42] hover:bg-[#FF1E42] hover:text-white"
              >
                Load More Games ({Math.min(24, moreGames.length - limit)}+)
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
