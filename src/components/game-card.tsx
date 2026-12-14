"use client";

import { useState } from "react";
import Link from "next/link";
import { Gamepad2, Heart, Play } from "lucide-react";
import { formatSlugLabel } from "@/lib/catalog";
import { useFavorites } from "@/lib/storage";
import type { GameCardData } from "@/lib/types";

interface GameCardProps {
  game: GameCardData;
  aspect?: "landscape" | "portrait" | "adaptive";
  rankBadge?: number;
  showDescription?: boolean;
  priority?: boolean;
}

export function GameCard({
  game,
  aspect = "landscape",
  rankBadge,
  showDescription = false,
  priority = false,
}: GameCardProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const favored = isFavorite(game.slug);

  const isVerticalOnly = game.orientation === "vertical";
  const usePortraitFrame =
    aspect === "portrait" || (aspect === "adaptive" && isVerticalOnly);

  const href = game.href ?? `/game/${game.slug}/`;
  const primaryGenre = game.genres[0] ? formatSlugLabel(game.genres[0]) : "Arcade";
  const primaryImg = usePortraitFrame
    ? game.icon || game.preview
    : game.preview || game.icon;
  const fallbackImg = usePortraitFrame
    ? game.preview || ""
    : game.icon || "";
  const [imgState, setImgState] = useState<"primary" | "fallback" | "none">("primary");
  const resolvedSrc = imgState === "primary" ? primaryImg : imgState === "fallback" ? fallbackImg : "";
  const handleImgError = () => {
    if (imgState === "primary" && fallbackImg && fallbackImg !== primaryImg) {
      setImgState("fallback");
    } else {
      setImgState("none");
    }
  };

  return (
    <div className="group card-elevation relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-[#FF1E42]/55">
      {/* Media Container (always dark framed behind artwork) */}
      <div
        className={`relative w-full overflow-hidden bg-black ${
          usePortraitFrame ? "aspect-[3/4]" : "aspect-video"
        }`}
      >
        <Link href={href} className="block h-full w-full" aria-label={`Play ${game.title}`}>
          {imgState === "none" || !resolvedSrc ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-neutral-900 via-black to-neutral-950 p-4 text-center">
              <Gamepad2 className="h-8 w-8 text-[#FF1E42]/80" />
              <span className="line-clamp-1 font-heading text-xs font-bold text-white/80">
                {game.title}
              </span>
            </div>
          ) : !usePortraitFrame && isVerticalOnly ? (
            <>
              <img
                src={resolvedSrc}
                alt=""
                aria-hidden="true"
                loading={priority ? "eager" : "lazy"}
                onError={handleImgError}
                className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-md"
              />
              <img
                src={imgState === "primary" ? (game.icon || resolvedSrc) : resolvedSrc}
                alt={game.title}
                loading={priority ? "eager" : "lazy"}
                onError={handleImgError}
                className="relative z-[1] mx-auto h-full w-auto max-w-[68%] object-contain py-1.5 drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)] transition-transform duration-500 group-hover:scale-105"
              />
            </>
          ) : (
            <img
              src={resolvedSrc}
              alt={game.title}
              loading={priority ? "eager" : "lazy"}
              onError={handleImgError}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          )}

          <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-black/75 via-transparent to-black/20 opacity-65 transition-opacity duration-300 group-hover:opacity-95" />
          <div className="pointer-events-none absolute inset-0 z-[3] flex items-center justify-center opacity-0 transition-all duration-300 group-hover:opacity-100">
            <span className="inline-flex h-12 w-12 scale-90 items-center justify-center rounded-full bg-[#FF1E42] text-white shadow-[0_0_28px_rgba(255,30,66,0.65)] transition-transform duration-300 group-hover:scale-100">
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            </span>
          </div>
        </Link>

        {/* Top-Left Rank / Orientation Indicator */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 z-[4] flex items-center gap-1.5">
          {typeof rankBadge === "number" && (
            <span className="rounded-lg bg-[#FF1E42] px-2 py-0.5 font-mono-tech text-[11px] font-bold text-white shadow">
              #{rankBadge}
            </span>
          )}
          {isVerticalOnly && (
            <span className="rounded-md bg-black/75 px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold uppercase tracking-wide text-rose-300 backdrop-blur-sm ring-1 ring-white/15">
              Portrait
            </span>
          )}
        </div>

        {/* Top-Right Interactive Favorite Button (games on the shared /play/ page are not kept in favorites) */}
        {!game.href && (
        <button
          type="button"
          onClick={() => toggleFavorite(game.slug)}
          aria-label={favored ? `Remove ${game.title} from favorites` : `Add ${game.title} to favorites`}
          className={`absolute right-2.5 top-2.5 z-[4] flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition active:scale-90 ${
            favored
              ? "bg-[#FF1E42]/20 text-[#FF1E42] ring-1 ring-[#FF1E42]/65"
              : "bg-black/60 text-white ring-1 ring-white/20 hover:bg-black/85"
          }`}
        >
          <Heart className={`h-4 w-4 ${favored ? "fill-[#FF1E42]" : ""}`} />
        </button>
        )}
      </div>

      {/* Card Body (Adaptive Black & White) */}
      <Link href={href} className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <h3 className="font-heading line-clamp-1 text-[15px] font-bold text-ink transition-colors group-hover:text-[#FF1E42]">
            {game.title}
          </h3>
          {showDescription && game.shortDesc && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-2">
              {game.shortDesc}
            </p>
          )}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-ink-2">
          <span className="truncate rounded-md bg-elevated px-2 py-0.5 text-[11px] font-medium text-ink-2">
            {primaryGenre}
          </span>
          <div className="flex shrink-0 items-center gap-1 font-mono-tech text-[10px] font-semibold uppercase text-ink-3" aria-label="Supported platforms">
            {game.desktop && <span className="rounded bg-elevated px-1.5 py-0.5">PC</span>}
            {game.mobile && <span className="rounded bg-elevated px-1.5 py-0.5">Mobile</span>}
          </div>
        </div>
      </Link>
    </div>
  );
}

/** Skeleton card shown while the client catalog index loads. */
export function GameCardSkeleton({ portrait = false }: { portrait?: boolean }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className={`w-full animate-pulse bg-elevated ${portrait ? "aspect-[3/4]" : "aspect-video"}`} />
      <div className="space-y-2.5 p-3.5">
        <div className="h-4 w-3/4 animate-pulse rounded bg-elevated" />
        <div className="flex items-center justify-between">
          <div className="h-4 w-16 animate-pulse rounded bg-elevated" />
          <div className="h-4 w-10 animate-pulse rounded bg-elevated" />
        </div>
      </div>
    </div>
  );
}
