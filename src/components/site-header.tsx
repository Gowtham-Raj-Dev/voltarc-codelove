"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Compass,
  Flame,
  Gamepad2,
  Grid2x2,
  Heart,
  History,
  Layers,
  Menu,
  Play,
  Search,
  Shuffle,
  Sparkles,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { CATALOG_META, fetchGameIndex, formatSlugLabel } from "@/lib/catalog";
import { useFavorites, useRecentSearches, useRecentlyPlayed } from "@/lib/storage";
import { useGameIndex } from "@/lib/use-game-index";
import type { GameCardData } from "@/lib/types";

const PRIMARY_NAV_LINKS = [
  { href: "/", label: "Discover", icon: Compass },
  { href: "/categories/", label: "Categories", icon: Grid2x2 },
  { href: "/new-games/", label: "New Games", icon: Sparkles },
  { href: "/trending/", label: "Trending", icon: Flame },
  { href: "/more-games/", label: "More Games", icon: Gamepad2 },
] as const;

const MORE_NAV_LINKS = [
  { href: "/collections/", label: "Collections", icon: Layers },
  { href: "/community/", label: "Community", icon: Sparkles },
  { href: "/games/", label: "All Games", icon: Search },
] as const;

const ALL_NAV_LINKS = [
  ...PRIMARY_NAV_LINKS.slice(0, 4),
  ...MORE_NAV_LINKS.slice(0, 2),
  PRIMARY_NAV_LINKS[4],
] as const;

function normalizeRoute(path: string) {
  if (!path || path === "/") return "/";
  return path.endsWith("/") ? path : `${path}/`;
}

export function SiteHeader() {
  const pathname = normalizeRoute(usePathname() || "/");
  const router = useRouter();
  const { count: favCount } = useFavorites();
  const { count: recentCount } = useRecentlyPlayed();
  const { recentSearches, addSearch, clearSearches } = useRecentSearches();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  const { games: indexGames, loading: loadingIndex } = useGameIndex(searchOpen);

  useEffect(() => {
    if (!searchOpen) return;
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [searchOpen]);

  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [moreOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !isInput)) {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setMobileOpen(false);
        setMoreOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleRandomGame = async () => {
    setMobileOpen(false);
    try {
      const pool = indexGames ?? (await fetchGameIndex());
      if (pool && pool.length > 0) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        router.push(`/game/${pick.slug}/`);
        return;
      }
    } catch {
      // Fallback
    }
    const fallbackPool = CATALOG_META.sections.randomPool;
    const pick = fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
    if (pick) router.push(`/game/${pick.slug}/`);
  };

  const quickResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = indexGames ?? CATALOG_META.sections.trending;
    if (!q) return pool.slice(0, 8);
    const terms = q.split(/\s+/).filter(Boolean);
    const matches: GameCardData[] = [];
    for (const g of pool) {
      const hay = `${g.title} ${g.genres.join(" ")} ${(g.tags ?? []).join(" ")}`.toLowerCase();
      if (terms.every((t) => hay.includes(t))) {
        matches.push(g);
        if (matches.length >= 10) break;
      }
    }
    return matches;
  }, [query, indexGames]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) addSearch(trimmed);
    setSearchOpen(false);
    router.push(trimmed ? `/games/?q=${encodeURIComponent(trimmed)}` : "/games/");
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-header backdrop-blur-md transition-colors">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex shrink-0 items-center">
            <BrandLogo />
          </div>

          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1 rounded-full border border-line bg-surface/90 p-1">
            {PRIMARY_NAV_LINKS.map((item) => {
              const isActive =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-all duration-200 ${isActive
                    ? "bg-elevated text-ink shadow-[inset_0_0_0_1px_rgba(255,30,66,0.45)]"
                    : "text-ink-2 hover:text-ink hover:bg-elevated/60"
                    }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <div ref={moreRef} className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold transition-all duration-200 ${MORE_NAV_LINKS.some((m) => pathname.startsWith(m.href)) || moreOpen
                  ? "bg-elevated text-ink shadow-[inset_0_0_0_1px_rgba(255,30,66,0.45)]"
                  : "text-ink-2 hover:text-ink hover:bg-elevated/60"
                  }`}
              >
                More
                <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${moreOpen ? "rotate-180" : ""}`} />
              </button>

              {moreOpen && (
                <div
                  role="menu"
                  className="hero-elevation absolute right-0 top-full mt-2 w-48 overflow-hidden rounded-2xl border border-line-strong bg-surface p-1.5"
                >
                  {MORE_NAV_LINKS.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        role="menuitem"
                        href={item.href}
                        onClick={() => setMoreOpen(false)}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${isActive
                          ? "bg-[#FF1E42]/12 text-[#FF1E42]"
                          : "text-ink-2 hover:bg-elevated hover:text-ink"
                          }`}
                      >
                        <Icon className={`h-4 w-4 ${isActive ? "text-[#FF1E42]" : "text-ink-3"}`} />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search games"
              className="group inline-flex h-9 w-9 sm:w-auto items-center justify-center sm:justify-start gap-2 rounded-full border border-line bg-surface sm:px-3.5 text-sm text-ink-2 transition-colors hover:border-[#FF1E42]/50 hover:text-ink"
            >
              <Search className="h-4 w-4 text-ink-3 group-hover:text-[#FF1E42] transition-colors" />
              <span className="hidden sm:inline text-xs text-ink-2 group-hover:text-ink">
                Search
              </span>
              <kbd className="hidden xl:inline-flex items-center rounded bg-elevated px-1.5 py-0.5 font-mono-tech text-[10px] font-medium text-ink-3">
                /
              </kbd>
            </button>

            <ThemeToggle />

            <Link
              href="/recently-played/"
              aria-label="Recently Played"
              title="Recently Played"
              className={`relative hidden md:inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${pathname === "/recently-played/"
                ? "border-[#FF1E42]/60 bg-[#FF1E42]/15 text-[#FF1E42]"
                : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink"
                }`}
            >
              <History className="h-4 w-4" />
              {recentCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#FF1E42] ring-2 ring-canvas" />
              )}
            </Link>

            <Link
              href="/favorites/"
              aria-label={`Favorites (${favCount})`}
              title="Favorites"
              className={`relative hidden sm:inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 transition-colors ${pathname === "/favorites/"
                ? "border-[#FF1E42]/60 bg-[#FF1E42]/15 text-[#FF1E42]"
                : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink"
                }`}
            >
              <Heart className={`h-4 w-4 ${favCount > 0 ? "fill-[#FF1E42] text-[#FF1E42]" : ""}`} />
              <span className="font-mono-tech text-xs font-bold tabular-nums">{favCount}</span>
            </Link>

            <button
              type="button"
              onClick={handleRandomGame}
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-full bg-[#FF1E42] px-3.5 text-xs font-bold text-white shadow-[0_0_24px_rgba(255,30,66,0.35)] transition-all hover:bg-[#FF3355] hover:scale-[1.02] active:scale-[0.98]"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Random</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink hover:bg-elevated"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-line bg-surface lg:hidden"
            >
              <div className="space-y-1 px-4 py-4">
                {ALL_NAV_LINKS.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${isActive
                        ? "bg-[#FF1E42]/12 text-[#FF1E42] ring-1 ring-[#FF1E42]/35"
                        : "text-ink-2 hover:bg-elevated hover:text-ink"
                        }`}
                    >
                      <Icon className={`h-4 w-4 ${isActive ? "text-[#FF1E42]" : "text-ink-3"}`} />
                      {item.label}
                    </Link>
                  );
                })}

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Link
                    href="/recently-played/"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-elevated px-3 py-2 text-xs font-medium text-ink"
                  >
                    <History className="h-3.5 w-3.5 text-[#FF1E42]" />
                    Recent{recentCount > 0 ? ` (${recentCount})` : ""}
                  </Link>
                  <Link
                    href="/favorites/"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-elevated px-3 py-2 text-xs font-medium text-ink"
                  >
                    <Heart className={`h-3.5 w-3.5 ${favCount > 0 ? "fill-[#FF1E42] text-[#FF1E42]" : "text-[#FF1E42]"}`} />
                    Favorites ({favCount})
                  </Link>
                </div>

                <div className="pt-2 flex flex-wrap gap-2">
                  <Link
                    href="/games/"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-elevated px-3 py-2.5 text-sm font-medium text-ink"
                  >
                    <Search className="h-4 w-4 text-[#FF1E42]" />
                    All Games
                  </Link>
                  <button
                    type="button"
                    onClick={handleRandomGame}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF1E42] px-3 py-2.5 text-sm font-bold text-white"
                  >
                    <Shuffle className="h-4 w-4" />
                    Surprise Me
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-16 sm:pt-24 backdrop-blur-sm"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="hero-elevation w-full max-w-2xl overflow-hidden rounded-2xl border border-line-strong bg-surface"
            >
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-3 border-b border-line px-4 py-3.5">
                <Search className="h-5 w-5 shrink-0 text-[#FF1E42]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search across ${CATALOG_META.totalGames.toLocaleString()} instant games, genres, or tags…`}
                  className="w-full bg-transparent text-sm sm:text-base text-ink placeholder:text-ink-3 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="rounded-lg p-1 text-ink-3 hover:bg-elevated hover:text-ink"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className="shrink-0 rounded-lg bg-[#FF1E42] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#FF3355]"
                >
                  Explore
                </button>
              </form>

              <div className="max-h-[65vh] overflow-y-auto p-4 space-y-4">
                {!query && recentSearches.length > 0 && (
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs font-medium text-ink-3">
                      <span>Recent Searches</span>
                      <button
                        type="button"
                        onClick={clearSearches}
                        className="text-ink-3 hover:text-ink"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {recentSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setQuery(term)}
                          className="rounded-full border border-line bg-elevated px-3 py-1 text-xs text-ink-2 hover:border-[#FF1E42]/50 hover:text-ink"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {!query && (
                  <div>
                    <p className="mb-2 text-xs font-medium text-ink-3">Popular Genres</p>
                    <div className="flex flex-wrap gap-1.5">
                      {CATALOG_META.genres.slice(0, 8).map((genre) => (
                        <Link
                          key={genre.slug}
                          href={`/category/${genre.slug}/`}
                          onClick={() => setSearchOpen(false)}
                          className="rounded-full border border-line bg-elevated px-3 py-1 text-xs text-ink-2 hover:border-[#FF1E42]/50 hover:text-[#FF1E42]"
                        >
                          {genre.label} · {genre.count}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <div className="mb-2 flex items-center justify-between text-xs font-medium text-ink-3">
                    <span>
                      {query
                        ? `Instant Matches${loadingIndex ? " (loading full index…)" : ""}`
                        : "Trending Picks"}
                    </span>
                    <Link
                      href={query ? `/games/?q=${encodeURIComponent(query)}` : "/games/"}
                      onClick={() => setSearchOpen(false)}
                      className="text-[#FF1E42] hover:underline"
                    >
                      Open full explorer →
                    </Link>
                  </div>

                  {quickResults.length === 0 ? (
                    <div className="rounded-xl border border-line bg-canvas p-6 text-center text-sm text-ink-2">
                      No instant matches for &ldquo;{query}&rdquo;. Press Enter to check all filters in Explorer.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {quickResults.map((game) => (
                        <Link
                          key={game.slug}
                          href={`/game/${game.slug}/`}
                          onClick={() => {
                            if (query.trim()) addSearch(query.trim());
                            setSearchOpen(false);
                          }}
                          className="group flex items-center gap-3 rounded-xl border border-line bg-subtle p-2 transition-colors hover:border-[#FF1E42]/45 hover:bg-elevated"
                        >
                          <img
                            src={game.icon || game.preview}
                            alt={game.title}
                            loading="lazy"
                            className="h-12 w-12 shrink-0 rounded-lg object-cover bg-black"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-ink group-hover:text-[#FF1E42]">
                              {game.title}
                            </p>
                            <p className="truncate text-xs text-ink-3">
                              {game.genres.slice(0, 2).map(formatSlugLabel).join(" · ")}
                            </p>
                          </div>
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-elevated text-ink-2 group-hover:bg-[#FF1E42] group-hover:text-white">
                            <Play className="h-3.5 w-3.5 fill-current" />
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
