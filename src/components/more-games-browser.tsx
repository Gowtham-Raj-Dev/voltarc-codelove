"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { GameCard } from "@/components/game-card";
import { fetchMoreCatalog, rowToCard, type MoreCatalog, type MoreRow } from "@/lib/more-games";

const PAGE_SIZE = 48;

interface MoreGamesBrowserProps {
  count: number;
  cats: string[];
  catCounts: Array<{ name: string; i: number; count: number }>;
  initialGames: MoreRow[];
}

/** Lists the whole GameMonetize catalog: search, category chips and endless "load more". */
export function MoreGamesBrowser({ count, cats, catCounts, initialGames }: MoreGamesBrowserProps) {
  const [data, setData] = useState<MoreCatalog | null>(null);
  const [full, setFull] = useState(false);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<number | null>(null);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // ?q= and ?cat= from the address bar (links from the player page and shared searches).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    const c = params.get("cat");
    if (q) setQuery(q);
    if (c) {
      const idx = cats.findIndex((name) => name.toLowerCase() === c.toLowerCase());
      if (idx >= 0) setCat(idx);
    }
  }, [cats]);

  const needsAll = Boolean(query.trim()) || cat !== null || visible > 480;

  useEffect(() => {
    let cancelled = false;
    fetchMoreCatalog(needsAll ? "all" : "top")
      .then((d) => {
        if (cancelled) return;
        setData(d);
        if (needsAll || d.games.length >= d.count) setFull(true);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [needsAll]);

  // Keep the address bar in step so a search or category can be shared.
  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (cat !== null && cats[cat]) params.set("cat", cats[cat]);
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [query, cat, cats]);

  const rows = data?.games ?? initialGames;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q && cat === null) return rows;
    return rows.filter((r) => (cat === null || r[2] === cat) && (!q || r[1].toLowerCase().includes(q)));
  }, [rows, query, cat]);

  const total = full ? filtered.length : query.trim() || cat !== null ? filtered.length : count;
  const shown = filtered.slice(0, visible);
  const hasMore = visible < (full ? filtered.length : count);

  // Endless scroll: load the next page when the sentinel comes into view.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setVisible((v) => v + PAGE_SIZE);
      },
      { rootMargin: "600px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, shown.length]);

  const pickCat = (i: number | null) => {
    setCat(i);
    setVisible(PAGE_SIZE);
  };

  return (
    <div className="space-y-6">
      <div className="card-elevation rounded-3xl border border-line bg-surface p-5 sm:p-6 space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisible(PAGE_SIZE);
            }}
            placeholder={`Search ${count.toLocaleString()} games by name…`}
            aria-label="Search games"
            className="w-full rounded-2xl border border-line bg-canvas py-3 pl-11 pr-10 text-sm text-ink placeholder:text-ink-3 focus:border-[#FF1E42]/60 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-3 hover:bg-elevated hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => pickCat(null)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              cat === null
                ? "border-[#FF1E42]/70 bg-[#FF1E42] text-white"
                : "border-line bg-elevated text-ink-2 hover:border-line-strong hover:text-ink"
            }`}
          >
            All
          </button>
          {catCounts.map((c) => (
            <button
              key={c.i}
              type="button"
              onClick={() => pickCat(cat === c.i ? null : c.i)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                cat === c.i
                  ? "border-[#FF1E42]/70 bg-[#FF1E42] text-white"
                  : "border-line bg-elevated text-ink-2 hover:border-line-strong hover:text-ink"
              }`}
            >
              {c.name} <span className="opacity-60">{c.count.toLocaleString()}</span>
            </button>
          ))}
        </div>

        <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest text-[#FF1E42]">
          {needsAll && !full
            ? "Loading the full list…"
            : `${total.toLocaleString()} ${query.trim() || cat !== null ? "matching games" : "games, most played first"}`}
        </p>
      </div>

      {failed && !data ? (
        <p className="rounded-2xl border border-line bg-surface p-6 text-sm text-ink-2">
          The game list could not load. Check your connection and refresh the page.
        </p>
      ) : shown.length === 0 && full ? (
        <p className="rounded-2xl border border-line bg-surface p-6 text-sm text-ink-2">
          No game matches “{query}”. Try a shorter word or another category.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {shown.map((row, i) => (
            <GameCard key={row[0]} game={rowToCard(row, data?.cats ?? cats, i)} />
          ))}
        </div>
      )}

      {hasMore && (
        <div ref={sentinelRef} className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setVisible((v) => v + PAGE_SIZE)}
            className="rounded-full border border-line-strong bg-surface px-7 py-3 text-sm font-semibold text-ink transition hover:border-[#FF1E42]/60 hover:bg-elevated"
          >
            Load more games
          </button>
        </div>
      )}
    </div>
  );
}
