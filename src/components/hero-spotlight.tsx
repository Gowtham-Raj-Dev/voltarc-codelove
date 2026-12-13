"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Info,
  Monitor,
  Play,
  Shuffle,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { CATALOG_META, formatSlugLabel } from "@/lib/catalog";
import { useFavorites } from "@/lib/storage";
import type { GameCardData } from "@/lib/types";

interface HeroSpotlightProps {
  games: GameCardData[];
}

export function HeroSpotlight({ games }: HeroSpotlightProps) {
  const router = useRouter();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = games.length;
  const activeGame = games[index] ?? games[0];
  const favored = activeGame ? isFavorite(activeGame.slug) : false;

  const topTrendingPick =
    CATALOG_META.sections.trending.find((g) => g.slug !== activeGame?.slug) ??
    CATALOG_META.sections.trending[0];
  const top3dPick =
    CATALOG_META.sections.best3d.find(
      (g) => g.slug !== activeGame?.slug && g.slug !== topTrendingPick?.slug
    ) ?? CATALOG_META.sections.best3d[0];

  useEffect(() => {
    if (paused || count <= 1) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 6500);
    return () => window.clearInterval(id);
  }, [paused, count]);

  if (!activeGame) return null;

  const prev = () => setIndex((i) => (i - 1 + count) % count);
  const next = () => setIndex((i) => (i + 1) % count);

  const openRandom = () => {
    const pool = CATALOG_META.sections.randomPool;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) router.push(`/game/${pick.slug}/`);
  };

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Featured Games Bento Spotlight"
      className="grid grid-cols-1 gap-4 lg:grid-cols-12"
    >
      {/* LEFT (7 cols): Main Cinematic Featured Carousel Card */}
      <div className="hero-elevation relative min-h-[395px] sm:min-h-[455px] lg:col-span-7 lg:h-[505px] overflow-hidden rounded-3xl border border-line bg-black">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeGame.slug}
            initial={{ opacity: 0, scale: 1.045 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="absolute inset-0"
          >
            <img
              src={activeGame.preview || activeGame.icon}
              alt={activeGame.title}
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/15" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/30 to-transparent" />
          </motion.div>
        </AnimatePresence>

        {/* Top Bar inside Main Card */}
        <div className="relative z-10 flex items-center justify-between gap-3 p-5 sm:p-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FF1E42]/45 bg-black/70 px-3.5 py-1.5 backdrop-blur-md">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF1E42] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF1E42]" />
            </span>
            <span className="font-mono-tech text-[11px] font-bold uppercase tracking-widest text-white">
              Spotlight #{String(index + 1).padStart(2, "0")}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous featured game"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white backdrop-blur-md transition hover:border-[#FF1E42] hover:bg-[#FF1E42]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next featured game"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white backdrop-blur-md transition hover:border-[#FF1E42] hover:bg-[#FF1E42]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Bottom Animated Content inside Main Card */}
        <div className="relative z-10 flex h-[calc(100%-74px)] flex-col justify-end p-5 sm:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={`copy-${activeGame.slug}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="space-y-3.5"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <img
                  src={activeGame.icon || activeGame.preview}
                  alt=""
                  className="h-12 w-12 sm:h-14 sm:w-14 shrink-0 rounded-2xl object-cover ring-1 ring-white/25 shadow-xl bg-black"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeGame.genres.slice(0, 3).map((genre) => (
                    <Link
                      key={genre}
                      href={`/category/${genre}/`}
                      className="rounded-full border border-[#FF1E42]/45 bg-[#FF1E42]/20 px-3 py-0.5 text-xs font-semibold text-rose-100 backdrop-blur-sm transition hover:bg-[#FF1E42] hover:text-white"
                    >
                      {formatSlugLabel(genre)}
                    </Link>
                  ))}
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 text-[11px] font-medium text-neutral-200">
                    {activeGame.desktop && <Monitor className="h-3 w-3" />}
                    {activeGame.mobile && <Smartphone className="h-3 w-3 text-[#FF1E42]" />}
                    <span>{activeGame.mobile ? "All Devices" : "Desktop"}</span>
                  </span>
                </div>
              </div>

              <h2 className="font-heading text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold leading-[1.06] text-white">
                {activeGame.title}
              </h2>

              <p className="max-w-xl line-clamp-2 text-sm sm:text-[15px] leading-relaxed text-neutral-200">
                {activeGame.shortDesc}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    href={`/game/${activeGame.slug}/`}
                    className="inline-flex items-center gap-2 rounded-full bg-[#FF1E42] px-6 py-3 text-sm font-extrabold tracking-wide text-white shadow-[0_10px_28px_rgba(255,30,66,0.45)] transition hover:bg-[#FF3355] hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    PLAY NOW
                  </Link>

                  <Link
                    href={`/game/${activeGame.slug}/#game-info`}
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/65 px-5 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:border-white/40 hover:bg-white/15"
                  >
                    <Info className="h-4 w-4" />
                    Details
                  </Link>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.85 }}
                    onClick={() => toggleFavorite(activeGame.slug)}
                    aria-label={favored ? "Remove from favorites" : "Save to favorites"}
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition ${
                      favored
                        ? "border-[#FF1E42]/70 bg-[#FF1E42]/25 text-[#FF1E42]"
                        : "border-white/20 bg-black/65 text-white hover:border-white/40"
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${favored ? "fill-[#FF1E42]" : ""}`} />
                  </motion.button>
                </div>

                {/* Slide Progress Dots */}
                <div className="flex items-center gap-1.5">
                  {games.map((g, idx) => (
                    <button
                      key={g.slug}
                      type="button"
                      onClick={() => setIndex(idx)}
                      aria-label={`Slide ${idx + 1}: ${g.title}`}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        idx === index ? "w-7 bg-[#FF1E42]" : "w-2 bg-white/30 hover:bg-white/60"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* RIGHT (5 cols): Bento Grid */}
      <div className="grid grid-cols-2 gap-4 lg:col-span-5 lg:h-[505px] lg:grid-rows-[1.15fr_0.85fr]">
        {topTrendingPick && (
          <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
            <Link
              href={`/game/${topTrendingPick.slug}/`}
              className="card-elevation group relative flex h-full min-h-[195px] flex-col justify-end overflow-hidden rounded-3xl border border-line bg-black p-4 transition-colors duration-300 hover:border-[#FF1E42]/60"
            >
              <img
                src={topTrendingPick.preview || topTrendingPick.icon}
                alt={topTrendingPick.title}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-108"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/15" />
              <div className="relative z-10 space-y-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FF1E42] px-2.5 py-0.5 font-mono-tech text-[10px] font-bold uppercase text-white">
                  #1 Trending
                </span>
                <h2 className="line-clamp-1 font-heading text-base sm:text-lg font-bold text-white group-hover:text-rose-200">
                  {topTrendingPick.title}
                </h2>
                <div className="flex items-center justify-between text-[11px] text-neutral-300">
                  <span>{topTrendingPick.genres[0] ? formatSlugLabel(topTrendingPick.genres[0]) : "Arcade"}</span>
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white transition group-hover:bg-[#FF1E42] group-hover:scale-110">
                    <Play className="h-3 w-3 fill-current" />
                  </span>
                </div>
              </div>
            </Link>
          </motion.div>
        )}

        {top3dPick && (
          <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
            <Link
              href={`/game/${top3dPick.slug}/`}
              className="card-elevation group relative flex h-full min-h-[195px] flex-col justify-end overflow-hidden rounded-3xl border border-line bg-black p-4 transition-colors duration-300 hover:border-[#FF1E42]/60"
            >
              <img
                src={top3dPick.preview || top3dPick.icon}
                alt={top3dPick.title}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-108"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/15" />
              <div className="relative z-10 space-y-1.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/70 px-2.5 py-0.5 font-mono-tech text-[10px] font-bold uppercase text-white backdrop-blur-sm">
                  <Sparkles className="h-2.5 w-2.5 text-[#FF1E42]" />
                  3D Spotlight
                </span>
                <h2 className="line-clamp-1 font-heading text-base sm:text-lg font-bold text-white group-hover:text-rose-200">
                  {top3dPick.title}
                </h2>
                <div className="flex items-center justify-between text-[11px] text-neutral-300">
                  <span>{top3dPick.genres[0] ? formatSlugLabel(top3dPick.genres[0]) : "3D"}</span>
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white transition group-hover:bg-[#FF1E42] group-hover:scale-110">
                    <Play className="h-3 w-3 fill-current" />
                  </span>
                </div>
              </div>
            </Link>
          </motion.div>
        )}

        <div className="card-elevation flex flex-col justify-between rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div>
            <span className="font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#FF1E42]">
              Arcade Pulse
            </span>
            <p className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-ink">
              {CATALOG_META.totalGames.toLocaleString()}
            </p>
            <p className="mt-0.5 text-xs text-ink-2">
              Instant games across {CATALOG_META.totalGenres} genres
            </p>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={openRandom}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF1E42] px-3 py-2.5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(255,30,66,0.28)] transition hover:bg-[#FF3355]"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Surprise Me
          </motion.button>
        </div>

        <div className="card-elevation flex flex-col justify-between rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-tech text-[10px] font-bold uppercase tracking-widest text-ink-3">
              Deck
            </span>
            <Link
              href="/games/"
              className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#FF1E42] hover:underline"
            >
              All Games
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="my-2 grid grid-cols-3 gap-1.5">
            {games.map((g, idx) => {
              const current = idx === index;
              return (
                <button
                  key={g.slug}
                  type="button"
                  onClick={() => setIndex(idx)}
                  aria-label={`Select ${g.title}`}
                  className={`relative aspect-video overflow-hidden rounded-lg border transition-all ${
                    current
                      ? "border-[#FF1E42] ring-2 ring-[#FF1E42]/45 scale-[1.03]"
                      : "border-line opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={g.preview || g.icon}
                    alt={g.title}
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>

          <p className="truncate text-[11px] font-medium text-ink-2">
            Now: <span className="text-ink font-semibold">{activeGame.title}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
