"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownAZ, Clock, Flame, Play, Search, Smartphone } from "lucide-react";
import { GameCard } from "@/components/game-card";
import { useGameIndex } from "@/lib/use-game-index";
import type { GameCardData, GenreMeta } from "@/lib/types";

interface CategoryViewProps {
  genre: GenreMeta;
  initialGames: GameCardData[];
  totalCount: number;
  mobileCount: number;
  relatedGenres: GenreMeta[];
}

export function CategoryView({ genre, initialGames, totalCount, mobileCount, relatedGenres }: CategoryViewProps) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"popular" | "az" | "newest">("popular");
  const [mobileOnly, setMobileOnly] = useState(false);
  const [orientation, setOrientation] = useState<"all" | "horizontal" | "vertical">("all");
  const [limit, setLimit] = useState(40);

  const needsFull =
    Boolean(query.trim()) ||
    mobileOnly ||
    orientation !== "all" ||
    sort !== "popular" ||
    limit > initialGames.length;
  const { games: indexGames, loading: loadingFull } = useGameIndex(needsFull);

  const games = useMemo(() => {
    if (!indexGames) return initialGames;
    return indexGames.filter((g) => g.genres.includes(genre.slug));
  }, [indexGames, genre.slug, initialGames]);

  const featuredGame = initialGames[0];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = games.filter((g) => {
      if (q && !`${g.title} ${g.shortDesc}`.toLowerCase().includes(q)) return false;
      if (mobileOnly && !g.mobile) return false;
      if (orientation === "horizontal" && g.orientation === "vertical") return false;
      if (orientation === "vertical" && g.orientation === "horizontal") return false;
      return true;
    });

    if (sort === "az") return [...list].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "newest") return [...list].sort((a, b) => b.idNum - a.idNum);
    return list;
  }, [games, query, mobileOnly, orientation, sort]);

  const visible = filtered.slice(0, limit);

  return (
    <div className="mx-auto max-w-[1440px] space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      {/* Dark Artwork Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-line bg-black p-6 sm:p-10">
        {genre.preview && (
          <>
            <img
              src={genre.preview}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-30 blur-sm scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/90 to-black/55" />
          </>
        )}

        <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              <Link href="/" className="hover:text-white">
                Discover
              </Link>
              <span>/</span>
              <Link href="/categories/" className="hover:text-white">
                Categories
              </Link>
              <span>/</span>
              <span className="text-[#FF1E42] font-semibold">{genre.label}</span>
            </div>

            <h1 className="font-heading text-3xl sm:text-5xl font-bold text-white">
              {genre.label} Games
            </h1>
            <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-neutral-300">
              Play {totalCount.toLocaleString()} free {genre.label.toLowerCase()} games directly in your browser. Instant HTML5 &amp; WebGL gameplay with zero downloads across desktop and mobile.
            </p>
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-xs">
              <span className="rounded-full border border-[#FF1E42]/45 bg-[#FF1E42]/20 px-3 py-1 font-semibold text-rose-100">
                {totalCount.toLocaleString()} Titles
              </span>
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-neutral-200">
                {mobileCount.toLocaleString()} Mobile Ready
              </span>
            </div>
          </div>

          {featuredGame && (
            <div className="lg:col-span-5">
              <Link
                href={`/game/${featuredGame.slug}/`}
                className="group relative flex overflow-hidden rounded-2xl border border-white/15 bg-black/85 p-3 backdrop-blur-md transition hover:border-[#FF1E42]/60"
              >
                <img
                  src={featuredGame.preview || featuredGame.icon}
                  alt={featuredGame.title}
                  className="aspect-video w-40 shrink-0 rounded-xl object-cover"
                />
                <div className="ml-4 flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <span className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#FF1E42]">
                      Featured Pick
                    </span>
                    <h2 className="mt-1 truncate font-heading text-base font-bold text-white group-hover:text-rose-300">
                      {featuredGame.title}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs text-neutral-400">
                      {featuredGame.shortDesc}
                    </p>
                  </div>
                  <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                    <Play className="h-3.5 w-3.5 fill-[#FF1E42] text-[#FF1E42]" />
                    Play Featured
                  </span>
                </div>
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="card-elevation flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
        <div className="relative flex-1 min-w-[210px] max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search in ${genre.label}…`}
            className="w-full rounded-xl border border-line bg-canvas py-2 pl-10 pr-3 text-xs sm:text-sm text-ink placeholder:text-ink-3 focus:border-[#FF1E42]/60 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              mobileOnly
                ? "border-[#FF1E42]/60 bg-[#FF1E42]/15 text-[#FF1E42]"
                : "border-line bg-elevated text-ink-2"
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            Mobile
          </button>

          {(["all", "horizontal", "vertical"] as const).map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => setOrientation(o)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition ${
                orientation === o
                  ? "border-[#FF1E42]/60 bg-[#FF1E42] text-white"
                  : "border-line bg-elevated text-ink-2 hover:text-ink"
              }`}
            >
              {o === "all" ? "Any Screen" : o}
            </button>
          ))}

          <div className="h-4 w-px bg-line mx-1 hidden sm:block" />

          {[
            { id: "popular", label: "Popular", icon: Flame },
            { id: "az", label: "A–Z", icon: ArrowDownAZ },
            { id: "newest", label: "Newest", icon: Clock },
          ].map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSort(opt.id as "popular" | "az" | "newest")}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  sort === opt.id
                    ? "border-[#FF1E42]/70 bg-[#FF1E42] text-white"
                    : "border-line bg-elevated text-ink-2"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line-strong bg-surface p-10 text-center text-sm text-ink-2">
          No {genre.label} games match your filter.
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {visible.map((game) => (
              <GameCard
                key={game.slug}
                game={game}
                aspect={orientation === "vertical" ? "portrait" : "landscape"}
              />
            ))}
          </div>

          {(limit < filtered.length || (!indexGames && totalCount > initialGames.length)) && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setLimit((n) => n + 40)}
                className="rounded-full border border-line-strong bg-surface px-6 py-2.5 text-sm font-semibold text-ink hover:border-[#FF1E42]/60"
              >
                {loadingFull
                  ? "Loading catalog…"
                  : `Show more (${Math.max(0, (indexGames ? filtered.length : totalCount) - visible.length).toLocaleString()} remaining)`}
              </button>
            </div>
          )}
        </div>
      )}

      {relatedGenres.length > 0 && (
        <section className="space-y-4 pt-4">
          <h2 className="font-heading text-xl font-bold text-ink">Related Categories</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {relatedGenres.map((rel) => (
              <Link
                key={rel.slug}
                href={`/category/${rel.slug}/`}
                className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-black"
              >
                <img
                  src={rel.preview}
                  alt={rel.label}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3">
                  <p className="truncate font-heading text-sm font-bold text-white group-hover:text-rose-300">
                    {rel.label}
                  </p>
                  <p className="font-mono-tech text-[11px] text-neutral-300">{rel.count} games</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
