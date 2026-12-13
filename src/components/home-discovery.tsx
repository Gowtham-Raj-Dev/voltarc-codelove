"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Box,
  Car,
  Coffee,
  Flame,
  Gamepad2,
  Heart,
  History,
  Play,
  Puzzle,
  Shuffle,
  Smartphone,
  Sparkles,
  TabletSmartphone,
  Trophy,
  Users,
} from "lucide-react";
import { GameCard, GameCardSkeleton } from "@/components/game-card";
import { GameCarousel } from "@/components/game-carousel";
import { HeroSpotlight } from "@/components/hero-spotlight";
import {
  CATALOG_META,
  fetchGameIndex,
  formatSlugLabel,
  getGenreMeta,
} from "@/lib/catalog";
import { useFavorites, useRecentlyPlayed } from "@/lib/storage";
import { useGameIndex } from "@/lib/use-game-index";
import type { GameCardData } from "@/lib/types";

type QuickPillId =
  | "all"
  | "mobile"
  | "portrait"
  | "3d"
  | "puzzle"
  | "multiplayer"
  | "recent"
  | "favorites";

const QUICK_PILLS: Array<{
  id: QuickPillId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
    { id: "all", label: "All Games", icon: Gamepad2 },
    { id: "mobile", label: "Mobile Ready", icon: Smartphone },
    { id: "portrait", label: "Portrait Games", icon: TabletSmartphone },
    { id: "3d", label: "3D Games", icon: Box },
    { id: "puzzle", label: "Puzzle", icon: Puzzle },
    { id: "multiplayer", label: "Multiplayer", icon: Users },
    { id: "recent", label: "Recently Played", icon: History },
    { id: "favorites", label: "Favorites", icon: Heart },
  ];

const PUZZLE_SUBTABS = [
  { id: "all", label: "All Puzzle" },
  { id: "logic", label: "Logic" },
  { id: "matching", label: "Matching" },
  { id: "brain", label: "Brain" },
] as const;

export function HomeDiscovery() {
  const { favorites } = useFavorites();
  const { recentSlugs } = useRecentlyPlayed();

  const [activePill, setActivePill] = useState<QuickPillId>("all");
  const [puzzleTab, setPuzzleTab] = useState<(typeof PUZZLE_SUBTABS)[number]["id"]>("all");
  const [shuffledPicks, setShuffledPicks] = useState<GameCardData[] | null>(null);

  const needsIndex =
    activePill !== "all" || favorites.length > 0 || recentSlugs.length > 0;
  const { games: indexGames, loading: loadingIndex } = useGameIndex(needsIndex);
  const randomPicks = shuffledPicks ?? CATALOG_META.sections.randomPool.slice(0, 8);

  const gameMap = useMemo(() => {
    if (!indexGames) return null;
    return new Map(indexGames.map((g) => [g.slug, g]));
  }, [indexGames]);

  const recentGames = useMemo(() => {
    if (!gameMap || recentSlugs.length === 0) return [];
    return recentSlugs
      .map((slug) => gameMap.get(slug))
      .filter((g): g is GameCardData => Boolean(g));
  }, [gameMap, recentSlugs]);

  const favoriteGames = useMemo(() => {
    if (!gameMap || favorites.length === 0) return [];
    return favorites
      .map((slug) => gameMap.get(slug))
      .filter((g): g is GameCardData => Boolean(g));
  }, [gameMap, favorites]);

  const quickFilteredGames = useMemo(() => {
    if (activePill === "all") return [];
    if (activePill === "recent") return recentGames.slice(0, 12);
    if (activePill === "favorites") return favoriteGames.slice(0, 12);

    const pool = indexGames ?? [
      ...CATALOG_META.sections.trending,
      ...CATALOG_META.sections.best3d,
      ...CATALOG_META.sections.mobileCollection,
      ...CATALOG_META.sections.puzzleBrain,
    ];

    switch (activePill) {
      case "mobile":
        return pool.filter((g) => g.mobile).slice(0, 12);
      case "portrait":
        return pool.filter((g) => g.orientation === "vertical").slice(0, 12);
      case "3d":
        return pool.filter((g) => g.genres.includes("3d")).slice(0, 12);
      case "puzzle":
        return pool.filter((g) => g.genres.includes("puzzle")).slice(0, 12);
      case "multiplayer":
        return pool
          .filter((g) =>
            g.genres.some((x) => ["multiplayer", "two-player", "co-op", "pvp", "io", "1v1"].includes(x))
          )
          .slice(0, 12);
      default:
        return [];
    }
  }, [activePill, indexGames, recentGames, favoriteGames]);

  const trendingCategories = useMemo(
    () =>
      CATALOG_META.trendingCategorySlugs
        .map((slug) => getGenreMeta(slug))
        .filter((g): g is NonNullable<typeof g> => Boolean(g)),
    []
  );

  const filteredPuzzleGames = useMemo(() => {
    const base = CATALOG_META.sections.puzzleBrain;
    if (puzzleTab === "all") return base.slice(0, 8);
    const matching = base.filter((g) => g.genres.includes(puzzleTab));
    return (matching.length > 0 ? matching : base).slice(0, 8);
  }, [puzzleTab]);

  const handleShuffleRandom = async () => {
    let pool = indexGames;
    if (!pool) {
      try {
        pool = await fetchGameIndex();
      } catch {
        pool = CATALOG_META.sections.randomPool;
      }
    }
    const copy = [...pool];
    const picked: GameCardData[] = [];
    while (picked.length < 8 && copy.length > 0) {
      const idx = Math.floor(Math.random() * copy.length);
      picked.push(copy.splice(idx, 1)[0]);
    }
    setShuffledPicks(picked);
  };

  const mostPlayedTop = CATALOG_META.sections.mostPlayed[0];
  const mostPlayedRest = CATALOG_META.sections.mostPlayed.slice(1, 10);
  const newSpotlight = CATALOG_META.sections.newNoteworthy[0];
  const newRest = CATALOG_META.sections.newNoteworthy.slice(1, 7);
  const drivingLead = CATALOG_META.sections.drivingRacing.slice(0, 2);
  const drivingRest = CATALOG_META.sections.drivingRacing.slice(2, 6);

  return (
    <div className="mx-auto max-w-[1440px] space-y-12 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Brand Identity Header (signals VOLTARC brand + sitelink hubs clearly to Google & visitors) */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
            VOLTARC — Free Online Browser Games
          </h1>
          <p className="text-sm text-ink-2">
            Play {CATALOG_META.totalGames.toLocaleString()} dedicated &amp; {(CATALOG_META.totalMoreGames || 36000).toLocaleString()}+ instant HTML5 &amp; 3D WebGL games — no download, no login.
          </p>
        </div>
        <nav aria-label="Popular game hubs" className="flex flex-wrap items-center gap-2 font-mono-tech text-xs">
          <Link href="/trending/" className="rounded-full border border-line bg-surface px-3 py-1 text-ink-2 transition hover:border-[#FF1E42]/50 hover:text-ink">
            Trending
          </Link>
          <Link href="/new-games/" className="rounded-full border border-line bg-surface px-3 py-1 text-ink-2 transition hover:border-[#FF1E42]/50 hover:text-ink">
            New Games
          </Link>
          <Link href="/categories/" className="rounded-full border border-line bg-surface px-3 py-1 text-ink-2 transition hover:border-[#FF1E42]/50 hover:text-ink">
            {CATALOG_META.totalGenres} Categories
          </Link>
          <Link href="/more-games/" className="rounded-full border border-[#FF1E42]/40 bg-[#FF1E42]/10 px-3 py-1 font-semibold text-[#FF1E42] transition hover:bg-[#FF1E42] hover:text-white">
            More Games ({(CATALOG_META.totalMoreGames || 36000).toLocaleString()}+)
          </Link>
        </nav>
      </header>

      {/* A. Hero / Bento Spotlight Section */}
      <HeroSpotlight games={CATALOG_META.heroGames} />

      {/* B. Quick Discovery Pills */}
      <section aria-label="Quick discovery filters" className="space-y-6">
        <div className="no-scrollbar -mx-4 flex items-center gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {QUICK_PILLS.map((pill) => {
            const Icon = pill.icon;
            const active = activePill === pill.id;
            const countBadge =
              pill.id === "favorites"
                ? favorites.length
                : pill.id === "recent"
                  ? recentSlugs.length
                  : null;
            return (
              <motion.button
                key={pill.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => setActivePill(pill.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold transition-all duration-200 ${active
                  ? "border-[#FF1E42]/70 bg-[#FF1E42] text-white shadow-[0_6px_20px_rgba(255,30,66,0.3)]"
                  : "card-elevation border-line bg-surface text-ink-2 hover:border-[#FF1E42]/45 hover:bg-elevated hover:text-ink"
                  }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-white" : "text-[#FF1E42]"}`} />
                <span>{pill.label}</span>
                {countBadge !== null && countBadge > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono-tech text-[10px] font-bold tabular-nums ${active ? "bg-black/30 text-white" : "bg-elevated text-ink"
                      }`}
                  >
                    {countBadge}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>

        {activePill !== "all" && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="card-elevation rounded-3xl border border-line bg-surface p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-lg sm:text-xl font-bold text-ink">
                  {QUICK_PILLS.find((p) => p.id === activePill)?.label}
                </h2>
                <p className="text-xs sm:text-sm text-ink-2">
                  Instant quick-filter across {CATALOG_META.totalGames.toLocaleString()} games
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href={
                    activePill === "favorites"
                      ? "/favorites/"
                      : activePill === "recent"
                        ? "/recently-played/"
                        : activePill === "portrait"
                          ? "/games/?orientation=vertical"
                          : activePill === "mobile"
                            ? "/games/?mobile=1"
                            : activePill === "3d"
                              ? "/category/3d/"
                              : activePill === "puzzle"
                                ? "/category/puzzle/"
                                : "/games/?genre=multiplayer"
                  }
                  className="text-xs sm:text-sm font-semibold text-[#FF1E42] hover:underline"
                >
                  Open full view →
                </Link>
                <button
                  type="button"
                  onClick={() => setActivePill("all")}
                  className="rounded-full border border-line bg-elevated px-3 py-1 text-xs text-ink-2 hover:text-ink"
                >
                  Reset
                </button>
              </div>
            </div>

            {loadingIndex && quickFilteredGames.length === 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <GameCardSkeleton key={i} portrait={activePill === "portrait"} />
                ))}
              </div>
            ) : quickFilteredGames.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line-strong bg-subtle p-8 text-center">
                <p className="text-sm text-ink-2">
                  {activePill === "favorites"
                    ? "No favorite games saved yet. Tap the heart on any game card to save it here!"
                    : activePill === "recent"
                      ? "You haven't launched a game yet. Click Play on any game to track your history!"
                      : "No games matched this filter."}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {quickFilteredGames.map((game) => (
                  <GameCard
                    key={game.slug}
                    game={game}
                    aspect={activePill === "portrait" ? "portrait" : "landscape"}
                  />
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activePill === "all" && recentGames.length > 0 && (
          <GameCarousel
            title="Jump Back In"
            subtitle="Recently played in your browser"
            games={recentGames.slice(0, 10)}
            viewAllHref="/recently-played/"
            viewAllLabel="History"
            cardWidthClass="w-[210px] sm:w-[235px]"
            autoLoop={recentGames.length >= 5}
          />
        )}
      </section>

      {/* C. Trending Categories */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.35 }}
        className="space-y-5"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-xl sm:text-2xl font-bold text-ink">
              Trending Categories
            </h2>
            <p className="mt-1 text-sm text-ink-2">
              Jump straight into {CATALOG_META.totalGenres} dynamically indexed genres
            </p>
          </div>
          <Link
            href="/categories/"
            className="text-xs sm:text-sm font-semibold text-[#FF1E42] hover:underline transition-colors"
          >
            Browse all {CATALOG_META.totalGenres} categories →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:gap-4">
          {trendingCategories.map((cat) => (
            <motion.div key={cat.slug} whileHover={{ y: -4 }} transition={{ duration: 0.2 }}>
              <Link
                href={`/category/${cat.slug}/`}
                className="card-elevation group relative block aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-black transition-colors duration-300 hover:border-[#FF1E42]/60"
              >
                <img
                  src={cat.preview}
                  alt={cat.label}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/10 transition-opacity group-hover:opacity-90" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4">
                  <div>
                    <h3 className="font-heading text-base sm:text-lg font-bold text-white group-hover:text-rose-300 transition-colors">
                      {cat.label}
                    </h3>
                    <p className="font-mono-tech text-xs font-medium text-neutral-300">
                      {cat.count.toLocaleString()} games
                    </p>
                  </div>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-all group-hover:bg-[#FF1E42] group-hover:scale-110">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* D. Trending Games: Showcase Carousel + Main Responsive Grid */}
      <section className="space-y-8">
        <GameCarousel
          title="Trending Spotlight"
          subtitle="High-velocity browser favorites right now"
          games={CATALOG_META.sections.trending.slice(0, 10)}
          viewAllHref="/trending/"
          viewAllLabel="All trending"
          badge="Hot"
          variant="showcase"
        />

        <div className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-[#FF1E42]" />
              <h3 className="font-heading text-lg sm:text-xl font-bold text-ink">
                Top Picks Across Genres
              </h3>
            </div>
            <Link
              href="/games/"
              className="text-xs sm:text-sm font-semibold text-ink-2 hover:text-[#FF1E42]"
            >
              Explore {CATALOG_META.totalGames.toLocaleString()} games →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {CATALOG_META.sections.trending.slice(8, 16).map((game) => (
              <GameCard key={game.slug} game={game} />
            ))}
          </div>
        </div>
      </section>

      {/* E1. Most Played Today */}
      {mostPlayedTop && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.35 }}
          className="space-y-5"
        >
          <div className="flex items-end justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-5 w-5 text-[#FF1E42]" />
              <div>
                <h2 className="font-heading text-xl sm:text-2xl font-bold text-ink">
                  Most Played Today
                </h2>
                <p className="text-sm text-ink-2">Ranked top 10 arcade leaderboard</p>
              </div>
            </div>
            <Link href="/trending/" className="text-xs sm:text-sm font-semibold text-[#FF1E42] hover:underline">
              Full rankings →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="card-elevation group relative flex h-full min-h-[300px] flex-col justify-end overflow-hidden rounded-3xl border border-[#FF1E42]/40 bg-black p-6">
                <img
                  src={mostPlayedTop.preview || mostPlayedTop.icon}
                  alt={mostPlayedTop.title}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-transparent" />
                <div className="relative z-10 space-y-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF1E42] px-3 py-1 font-mono-tech text-xs font-bold text-white">
                    #1 Top Ranked
                  </span>
                  <h3 className="font-heading text-2xl sm:text-3xl font-bold text-white">
                    {mostPlayedTop.title}
                  </h3>
                  <p className="line-clamp-2 text-sm text-neutral-300">{mostPlayedTop.shortDesc}</p>
                  <Link
                    href={`/game/${mostPlayedTop.slug}/`}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-black transition hover:bg-[#FF1E42] hover:text-white"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Play #1 Game
                  </Link>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-7 lg:grid-cols-3">
              {mostPlayedRest.map((game, idx) => (
                <Link
                  key={game.slug}
                  href={`/game/${game.slug}/`}
                  className="card-elevation group flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5 transition-all hover:border-[#FF1E42]/50 hover:bg-elevated"
                >
                  <span className="w-6 text-center font-mono-tech text-sm font-bold text-ink-3 group-hover:text-[#FF1E42]">
                    {String(idx + 2).padStart(2, "0")}
                  </span>
                  <img
                    src={game.icon || game.preview}
                    alt={game.title}
                    loading="lazy"
                    className="h-14 w-14 shrink-0 rounded-xl object-cover bg-black"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-heading text-sm font-semibold text-ink group-hover:text-[#FF1E42]">
                      {game.title}
                    </p>
                    <p className="truncate text-xs text-ink-2">
                      {game.genres[0] ? formatSlugLabel(game.genres[0]) : "Arcade"}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </motion.section>
      )}

      {/* E2. New & Noteworthy */}
      {newSpotlight && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.35 }}
          className="space-y-5"
        >
          <div className="flex items-end justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 text-[#FF1E42]" />
              <div>
                <h2 className="font-heading text-xl sm:text-2xl font-bold text-ink">
                  New &amp; Noteworthy
                </h2>
                <p className="text-sm text-ink-2">Freshly cataloged arrivals ready to launch</p>
              </div>
            </div>
            <Link href="/new-games/" className="text-xs sm:text-sm font-semibold text-[#FF1E42] hover:underline">
              Explore all new games →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <GameCard game={newSpotlight} showDescription />
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:col-span-8">
              {newRest.map((game) => (
                <GameCard key={game.slug} game={game} />
              ))}
            </div>
          </div>
        </motion.section>
      )}

      {/* E3. Best 3D Games */}
      <GameCarousel
        title="Best 3D Games"
        subtitle="Real-time WebGL & 3D worlds right inside your browser"
        games={CATALOG_META.sections.best3d}
        viewAllHref="/category/3d/"
        viewAllLabel="All 3D games"
        badge="WebGL 3D"
        speedPxPerSec={32}
      />

      {/* E4. Mobile Gaming Collection */}
      <GameCarousel
        title="Mobile Gaming Collection"
        subtitle="Portrait & touch-first titles tuned for phones and quick sessions"
        games={CATALOG_META.sections.mobileCollection}
        viewAllHref="/games/?orientation=vertical"
        viewAllLabel="All portrait"
        aspect="portrait"
        cardWidthClass="w-[168px] sm:w-[190px] lg:w-[210px]"
        badge="Mobile Ready"
        speedPxPerSec={28}
      />

      {/* E5. Puzzle & Brain Games */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.35 }}
        className="space-y-5"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Puzzle className="h-5 w-5 text-[#FF1E42]" />
            <div>
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-ink">
                Puzzle &amp; Brain Games
              </h2>
              <p className="text-sm text-ink-2">Sharpen your strategy, pattern recognition, and logic</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-line bg-surface p-1">
            {PUZZLE_SUBTABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPuzzleTab(tab.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${puzzleTab === tab.id
                  ? "bg-[#FF1E42] text-white"
                  : "text-ink-2 hover:text-ink"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {filteredPuzzleGames.map((game) => (
            <GameCard key={game.slug} game={game} />
          ))}
        </div>
      </motion.section>

      {/* E6. Driving & Racing */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.35 }}
        className="space-y-5"
      >
        <div className="flex items-end justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Car className="h-5 w-5 text-[#FF1E42]" />
            <div>
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-ink">
                Driving &amp; Racing
              </h2>
              <p className="text-sm text-ink-2">Drift tracks, stunt arenas, and highway simulators</p>
            </div>
          </div>
          <Link href="/category/driving/" className="text-xs sm:text-sm font-semibold text-[#FF1E42] hover:underline">
            All driving →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {drivingLead.map((game) => (
            <GameCard key={game.slug} game={game} showDescription />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {drivingRest.map((game) => (
            <GameCard key={game.slug} game={game} />
          ))}
        </div>
      </motion.section>

      {/* E7. Relaxing & Cozy Games */}
      <section className="card-elevation cozy-showcase-bg rounded-3xl border border-[#FF1E42]/20 p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Coffee className="h-5 w-5 text-[#FF1E42]" />
            <div>
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-ink">
                Relaxing &amp; Cozy Games
              </h2>
              <p className="text-sm text-ink-2">
                Unwind with baking, merge worlds, home decor, and gentle builders
              </p>
            </div>
          </div>
          <Link href="/category/cozy/" className="text-xs sm:text-sm font-semibold text-[#FF1E42] hover:underline">
            Explore cozy collection →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATALOG_META.sections.cozyRelaxing.slice(0, 4).map((game) => (
            <GameCard key={game.slug} game={game} showDescription />
          ))}
        </div>
      </section>

      {/* E8. Random Picks For You */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-xl sm:text-2xl font-bold text-ink">
              Random Picks For You
            </h2>
            <p className="text-sm text-ink-2">
              Hand-shuffled surprises from {CATALOG_META.totalGames.toLocaleString()} instant titles
            </p>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={handleShuffleRandom}
            className="inline-flex items-center gap-2 rounded-full border border-[#FF1E42]/45 bg-[#FF1E42]/10 px-4 py-2 text-xs sm:text-sm font-semibold text-[#FF1E42] transition hover:bg-[#FF1E42] hover:text-white"
          >
            <Shuffle className="h-4 w-4" />
            Shuffle Picks
          </motion.button>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {randomPicks.map((game) => (
            <GameCard key={game.slug} game={game} />
          ))}
        </div>
      </section>
    </div>
  );
}
