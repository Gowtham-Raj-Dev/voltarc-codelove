"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Gamepad2,
  Heart,
  HelpCircle,
  Lightbulb,
  Maximize2,
  Minimize2,
  Monitor,
  Play,
  RotateCw,
  Share2,
  Smartphone,
  TabletSmartphone,
  Tag,
  Volume2,
} from "lucide-react";
import { GameCarousel } from "@/components/game-carousel";
import { GameFeedback } from "@/components/game-feedback";
import { ExploreMoreGames } from "@/components/explore-more-games";
import { normalizeGameAllow, unlockBrowserAudio } from "@/lib/audio";
import { formatSlugLabel, parseDescriptionParagraphs } from "@/lib/catalog";
import { resolveGameEmbedUrl } from "@/lib/more-games";
import { useFavorites, useRecentlyPlayed } from "@/lib/storage";
import type { FullGameRecord, GameCardData } from "@/lib/types";

interface GameTheaterProps {
  game: FullGameRecord;
  similarGames: GameCardData[];
}

export function GameTheater({ game, similarGames }: GameTheaterProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { recordPlayed } = useRecentlyPlayed();

  const [isPlaying, setIsPlaying] = useState(false);
  const [sessionKey, setSessionKey] = useState(0);
  const [lightsOff, setLightsOff] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [audioTipOpen, setAudioTipOpen] = useState(false);
  const [audioFocused, setAudioFocused] = useState(false);
  const [viewMode, setViewMode] = useState<"wide" | "portrait">(() =>
    game.orientation === "vertical" ? "portrait" : "wide"
  );

  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const favored = isFavorite(game.slug);

  const normalizedAllow = useMemo(() => normalizeGameAllow(game.allow), [game.allow]);
  const embedSrc = useMemo(
    () => (isPlaying ? resolveGameEmbedUrl(game.source, game.gameURL) : ""),
    [isPlaying, game.source, game.gameURL]
  );

  const descriptionBlocks = useMemo(
    () => parseDescriptionParagraphs(game.description || game.shortDesc),
    [game.description, game.shortDesc]
  );

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && lightsOff) setLightsOff(false);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightsOff]);

  const handleStartGame = () => {
    unlockBrowserAudio();
    setIsPlaying(true);
    recordPlayed(game.slug);
  };

  const handleRestart = () => {
    unlockBrowserAudio();
    setIsPlaying(true);
    setSessionKey((k) => k + 1);
  };

  const handleFixAudio = () => {
    unlockBrowserAudio();
    iframeRef.current?.focus();
    setAudioFocused(true);
    setAudioTipOpen((prev) => !prev);
    window.setTimeout(() => setAudioFocused(false), 1800);
  };

  const handleFullscreen = async () => {
    const el = stageRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
      iframeRef.current?.focus();
    } catch {
      // Ignore if browser blocks fullscreen API
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: game.title,
          text: game.shortDesc,
          url,
        });
        return;
      } catch {
        // Fallback
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked
    }
  };

  const isPortraitStage =
    game.orientation === "vertical" || (game.orientation === "both" && viewMode === "portrait");

  return (
    <>
      {lightsOff && (
        <div
          onClick={() => setLightsOff(false)}
          className="fixed inset-0 z-40 bg-black/95 backdrop-blur-sm transition-opacity"
          aria-hidden="true"
        />
      )}

      <div className="mx-auto max-w-[1440px] space-y-10 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={game.href ? "/more-games/" : "/games/"}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs sm:text-sm font-medium text-ink-2 transition hover:border-[#FF1E42]/50 hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4 text-[#FF1E42]" />
            Back to games
          </Link>

          <button
            type="button"
            onClick={handleFixAudio}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs text-ink-2 transition hover:border-[#FF1E42]/50 hover:text-ink"
          >
            <Volume2 className="h-3.5 w-3.5 text-[#FF1E42]" />
            {audioFocused ? "Audio Unlocked & Focused" : "Sound Help / Focus Audio"}
          </button>
        </div>

        {/* Audio Troubleshooting Helper Popover */}
        {audioTipOpen && (
          <div className="card-elevation flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#FF1E42]/35 bg-surface px-5 py-3.5 text-xs sm:text-sm">
            <div className="space-y-1">
              <p className="font-heading font-bold text-ink">
                No sound inside the game?
              </p>
              <p className="text-ink-2">
                Browser audio was unlocked and focus moved to the game. Also ensure your browser tab isn&apos;t muted, tap once inside the game canvas (required by iOS/Safari), or reload the audio session.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRestart}
                className="rounded-full bg-[#FF1E42] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#FF3355]"
              >
                Reload Audio Session
              </button>
              <button
                type="button"
                onClick={() => setAudioTipOpen(false)}
                className="rounded-full border border-line px-3 py-1.5 text-xs text-ink-2 hover:text-ink"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* A. GAME PLAYER STAGE */}
        <section
          className={`hero-elevation relative ${lightsOff ? "z-50" : "z-10"} rounded-3xl border border-line bg-surface p-3 sm:p-5`}
        >
          <div
            ref={stageRef}
            className="relative flex w-full items-center justify-center overflow-hidden rounded-2xl bg-black"
          >
            {isPortraitStage && (
              <img
                src={game.preview || game.icon}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-2xl"
              />
            )}

            <div
              className={`relative z-10 overflow-hidden bg-black transition-all duration-300 ${
                isFullscreen
                  ? isPortraitStage
                    ? "h-screen aspect-[9/16] max-w-full"
                    : "h-screen w-screen"
                  : isPortraitStage
                  ? "w-full max-w-[400px] aspect-[9/16] max-h-[76vh] rounded-2xl ring-1 ring-white/15 shadow-2xl"
                  : "w-full aspect-video max-h-[76vh]"
              }`}
            >
              {!isPlaying ? (
                <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-6 text-center">
                  <img
                    src={isPortraitStage ? game.icon || game.preview : game.preview || game.icon}
                    alt={game.title}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/70 to-black/55 backdrop-blur-[2px]" />

                  <div className="relative z-10 max-w-md space-y-5">
                    <img
                      src={game.icon || game.preview}
                      alt=""
                      className="mx-auto h-20 w-20 sm:h-24 sm:w-24 rounded-2xl object-cover ring-2 ring-white/20 shadow-2xl"
                    />
                    <div className="space-y-1.5">
                      <h2 className="font-heading text-2xl sm:text-3xl font-bold text-white">
                        {game.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-neutral-300">
                        {game.genres.slice(0, 3).map(formatSlugLabel).join(" · ")}
                      </p>
                    </div>

                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={handleStartGame}
                      data-cl={`Play · ${game.source === "gamemonetize" ? "gm" : "pg"}${game.href ? ` · ${game.title.slice(0, 80)}` : ""}`}
                      className="inline-flex items-center gap-2.5 rounded-full bg-[#FF1E42] px-8 py-3.5 text-sm sm:text-base font-extrabold text-white shadow-[0_12px_36px_rgba(255,30,66,0.5)] hover:bg-[#FF3355]"
                    >
                      <Play className="h-5 w-5 fill-current" />
                      PLAY NOW
                    </motion.button>

                    <p className="text-[11px] text-neutral-400">
                      {isPortraitStage ? "Mobile Portrait Stage" : "Widescreen Instant Play"} · Sound Ready
                    </p>
                  </div>
                </div>
              ) : (
                <iframe
                  ref={iframeRef}
                  key={`${game.slug}-${sessionKey}`}
                  src={embedSrc}
                  title={game.title}
                  allow={normalizedAllow}
                  allowFullScreen
                  referrerPolicy="no-referrer-when-downgrade"
                  onLoad={() => iframeRef.current?.focus()}
                  className="h-full w-full border-0 bg-black"
                />
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={game.icon || game.preview}
                alt=""
                className="h-10 w-10 shrink-0 rounded-xl object-cover bg-elevated"
              />
              <div className="min-w-0">
                <p className="truncate font-heading text-sm sm:text-base font-bold text-ink">
                  {game.title}
                </p>
                <p className="text-xs text-ink-2">
                  {isPlaying ? "Live in browser" : "Ready to launch"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {game.orientation === "both" && (
                <button
                  type="button"
                  onClick={() => setViewMode((m) => (m === "wide" ? "portrait" : "wide"))}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-elevated px-3 py-1.5 text-xs font-medium text-ink hover:border-[#FF1E42]/50"
                >
                  <TabletSmartphone className="h-3.5 w-3.5 text-[#FF1E42]" />
                  {viewMode === "wide" ? "Switch to Portrait" : "Switch to Wide"}
                </button>
              )}

              {isPlaying && (
                <>
                  <button
                    type="button"
                    onClick={handleFixAudio}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-elevated px-3 py-1.5 text-xs font-medium text-ink hover:border-[#FF1E42]/50"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#FF1E42]" />
                    Fix Sound
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-elevated px-3 py-1.5 text-xs font-medium text-ink hover:border-line-strong"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    Restart
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setLightsOff((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  lightsOff
                    ? "border-[#FF1E42]/70 bg-[#FF1E42] text-white"
                    : "border-line bg-elevated text-ink hover:border-line-strong"
                }`}
              >
                <Lightbulb className="h-3.5 w-3.5" />
                {lightsOff ? "Lights On" : "Lights Off"}
              </button>

              <button
                type="button"
                onClick={handleFullscreen}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-elevated px-3 py-1.5 text-xs font-medium text-ink hover:border-[#FF1E42]/50"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5 text-[#FF1E42]" />
                )}
                {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              </button>
            </div>
          </div>
        </section>

        {/* B. GAME INFORMATION (Adaptive Black/White) */}
        <section id="game-info" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-6">
            <div className="card-elevation rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {game.genres.slice(0, 3).map((genre) => (
                      <Link
                        key={genre}
                        href={`/category/${genre}/`}
                        className="rounded-full border border-[#FF1E42]/35 bg-[#FF1E42]/10 px-3 py-0.5 text-xs font-semibold text-[#FF1E42] hover:bg-[#FF1E42] hover:text-white"
                      >
                        {formatSlugLabel(genre)}
                      </Link>
                    ))}
                  </div>
                  <h1 className="font-heading text-2xl sm:text-4xl font-bold text-ink">
                    {game.title}
                  </h1>
                </div>

                <div className="flex items-center gap-2">
                  {!game.href && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={() => toggleFavorite(game.slug)}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                      favored
                        ? "border-[#FF1E42]/60 bg-[#FF1E42]/15 text-[#FF1E42]"
                        : "border-line bg-elevated text-ink hover:border-line-strong"
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${favored ? "fill-[#FF1E42] text-[#FF1E42]" : ""}`} />
                    {favored ? "Favorited" : "Favorite"}
                  </motion.button>
                  )}

                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-2 rounded-full border border-line bg-elevated px-4 py-2 text-xs font-semibold text-ink hover:border-line-strong"
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4 text-[#FF1E42]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Share2 className="h-4 w-4" />
                        Share
                      </>
                    )}
                  </button>
                </div>
              </div>

              {game.howToPlayText && (
                <div className="rounded-2xl border border-[#FF1E42]/25 bg-[#FF1E42]/[0.05] p-4 sm:p-5 space-y-2">
                  <div className="flex items-center gap-2 font-heading text-sm font-bold text-[#FF1E42]">
                    <Gamepad2 className="h-4 w-4" />
                    How to Play &amp; Controls
                  </div>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-ink-2">
                    {game.howToPlayText}
                  </p>
                </div>
              )}

              {descriptionBlocks.length > 0 && (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center gap-2 font-heading text-base font-bold text-ink">
                    <HelpCircle className="h-4 w-4 text-[#FF1E42]" />
                    About {game.title}
                  </div>
                  <div className="space-y-3 text-sm leading-relaxed text-ink-2">
                    {descriptionBlocks.map((block, idx) =>
                      block.isHeading ? (
                        <h3 key={idx} className="pt-2 font-heading text-sm font-bold text-ink">
                          {block.text}
                        </h3>
                      ) : (
                        <p key={idx} className="whitespace-pre-line">
                          {block.text}
                        </p>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-5">
            <div className="card-elevation rounded-3xl border border-line bg-surface p-6 space-y-5">
              <h2 className="font-heading text-lg font-bold text-ink">Game Details</h2>

              <dl className="space-y-3.5 text-sm">
                <div className="flex items-center justify-between gap-4 border-b border-line pb-3">
                  <dt className="text-ink-3">Devices</dt>
                  <dd className="flex flex-wrap justify-end items-center gap-1.5 text-ink">
                    {game.desktop && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-elevated px-2 py-0.5 text-xs">
                        <Monitor className="h-3 w-3" /> Desktop
                      </span>
                    )}
                    {game.android && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-elevated px-2 py-0.5 text-xs">
                        <Smartphone className="h-3 w-3" /> Android
                      </span>
                    )}
                    {game.ios && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-elevated px-2 py-0.5 text-xs">
                        <TabletSmartphone className="h-3 w-3" /> iOS
                      </span>
                    )}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4 border-b border-line pb-3">
                  <dt className="text-ink-3">Orientation</dt>
                  <dd className="font-medium text-ink capitalize">
                    {game.orientation === "both" ? "Landscape & Portrait" : game.orientation}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4 border-b border-line pb-3">
                  <dt className="text-ink-3">In-Game Purchases</dt>
                  <dd className="font-medium text-ink">
                    {game.iap ? "Optional" : "Free / None"}
                  </dd>
                </div>

                {game.languages.length > 0 && (
                  <div className="flex items-start justify-between gap-4 border-b border-line pb-3">
                    <dt className="text-ink-3">Languages</dt>
                    <dd className="text-right text-xs text-ink-2">
                      {game.languages.slice(0, 5).join(", ")}
                      {game.languages.length > 5 ? ` +${game.languages.length - 5}` : ""}
                    </dd>
                  </div>
                )}
              </dl>

              {game.genres.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-3">
                    Genres
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {game.genres.map((genre) => (
                      <Link
                        key={genre}
                        href={`/category/${genre}/`}
                        className="rounded-full border border-line bg-elevated px-3 py-1 text-xs font-medium text-ink hover:border-[#FF1E42]/50 hover:text-[#FF1E42]"
                      >
                        {formatSlugLabel(genre)}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {game.tags.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-3">
                    Tags
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {game.tags.map((tag) => (
                      <Link
                        key={tag}
                        href={`/games/?tag=${encodeURIComponent(tag)}`}
                        className="inline-flex items-center gap-1 rounded-full border border-line bg-elevated px-2.5 py-1 text-[11px] text-ink-2 hover:border-[#FF1E42]/45 hover:text-ink"
                      >
                        <Tag className="h-2.5 w-2.5" />
                        {formatSlugLabel(tag)}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </section>

        <GameFeedback gameSlug={game.slug} gameTitle={game.title} />

        <GameCarousel
          title="Similar Games"
          subtitle={`More games matching ${game.genres.slice(0, 2).map(formatSlugLabel).join(" & ")}`}
          games={similarGames}
          viewAllHref={game.genres[0] ? `/category/${game.genres[0]}/` : "/games/"}
          viewAllLabel="See category"
        />

        <ExploreMoreGames
          currentSlug={game.slug}
          excludeSlugs={similarGames.map((g) => g.slug)}
          genres={game.genres}
        />
      </div>
    </>
  );
}
