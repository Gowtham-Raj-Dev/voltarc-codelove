"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { CATALOG_META } from "@/lib/catalog";

const ALL_GENRES = CATALOG_META.genres;
const TOP_VISUAL_GENRES = ALL_GENRES.slice(0, 12);

export function CategoriesDirectory() {
  const [query, setQuery] = useState("");
  const [sortMode, setSortMode] = useState<"count" | "az">("count");

  const q = query.trim().toLowerCase();
  const baseList = q
    ? ALL_GENRES.filter((g) => g.label.toLowerCase().includes(q) || g.slug.includes(q))
    : ALL_GENRES;

  const filtered =
    sortMode === "az"
      ? [...baseList].sort((a, b) => a.label.localeCompare(b.label))
      : [...baseList].sort((a, b) => b.count - a.count);

  return (
    <div className="mx-auto max-w-[1440px] space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <div className="card-elevation rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest text-[#FF1E42]">
              {CATALOG_META.totalGenres} Dynamic Genres
            </p>
            <h1 className="mt-1 font-heading text-3xl sm:text-4xl font-bold text-ink">
              Browse Game Categories
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-2">
              Every genre page is statically generated with live counts from {CATALOG_META.totalGames.toLocaleString()} Playgama and GameMonetize HTML5 titles.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-line bg-canvas p-1">
            <button
              type="button"
              onClick={() => setSortMode("count")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                sortMode === "count" ? "bg-[#FF1E42] text-white" : "text-ink-2 hover:text-ink"
              }`}
            >
              Most Games
            </button>
            <button
              type="button"
              onClick={() => setSortMode("az")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                sortMode === "az" ? "bg-[#FF1E42] text-white" : "text-ink-2 hover:text-ink"
              }`}
            >
              A–Z
            </button>
          </div>
        </div>

        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a genre (e.g. obby, merge, mahjong, racing)…"
            className="w-full rounded-2xl border border-line bg-canvas py-2.5 pl-11 pr-4 text-sm text-ink placeholder:text-ink-3 focus:border-[#FF1E42]/60 focus:outline-none"
          />
        </div>
      </div>

      {!query && (
        <section className="space-y-4">
          <h2 className="font-heading text-xl font-bold text-ink">Spotlight Genres</h2>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
            {TOP_VISUAL_GENRES.map((genre) => (
              <Link
                key={genre.slug}
                href={`/category/${genre.slug}/`}
                className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-black transition duration-300 hover:-translate-y-1 hover:border-[#FF1E42]/60"
              >
                <img
                  src={genre.preview}
                  alt={genre.label}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4">
                  <div>
                    <h3 className="font-heading text-base sm:text-lg font-bold text-white group-hover:text-rose-300">
                      {genre.label}
                    </h3>
                    <p className="font-mono-tech text-xs text-neutral-300">{genre.count.toLocaleString()} games</p>
                  </div>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white group-hover:bg-[#FF1E42]">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="font-heading text-xl font-bold text-ink">
          All Genres ({filtered.length})
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((genre) => (
            <Link
              key={genre.slug}
              href={`/category/${genre.slug}/`}
              className="card-elevation group flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 transition hover:border-[#FF1E42]/50 hover:bg-elevated"
            >
              <img
                src={genre.preview}
                alt={genre.label}
                loading="lazy"
                className="h-14 w-20 shrink-0 rounded-xl object-cover bg-black"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-heading text-sm font-semibold text-ink group-hover:text-[#FF1E42]">
                  {genre.label}
                </p>
                <p className="font-mono-tech text-xs text-ink-2">{genre.count.toLocaleString()} games</p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:text-[#FF1E42]" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
