"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { GameCard } from "@/components/game-card";
import type { GameCardData } from "@/lib/types";

interface GameCarouselProps {
  title: string;
  subtitle?: string;
  games: GameCardData[];
  viewAllHref?: string;
  viewAllLabel?: string;
  aspect?: "landscape" | "portrait" | "adaptive";
  cardWidthClass?: string;
  badge?: string;
  variant?: "rail" | "showcase";
  /** Enables seamless infinite horizontal auto-looping (pauses on hover/touch/focus). */
  autoLoop?: boolean;
  /** Pixels per second for continuous auto-looping. */
  speedPxPerSec?: number;
}

export function GameCarousel({
  title,
  subtitle,
  games,
  viewAllHref,
  viewAllLabel = "View all",
  aspect = "landscape",
  cardWidthClass,
  badge,
  variant = "rail",
  autoLoop = true,
  speedPxPerSec = 36,
}: GameCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const [isPaused, setIsPaused] = useState(false);
  // The mirrored copy for the seamless loop is added only in the browser, so the static HTML carries each card once.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const shouldLoop = autoLoop && games.length >= 5;
  const renderedGames = shouldLoop && mounted ? [...games, ...games] : games;

  const resolvedWidth =
    cardWidthClass ??
    (variant === "showcase"
      ? "w-[290px] sm:w-[330px] lg:w-[360px]"
      : "w-[240px] sm:w-[270px] lg:w-[290px]");

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  // Seamless infinite requestAnimationFrame auto-loop ticker
  useEffect(() => {
    if (!shouldLoop) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let carry = 0;

    const getLoopSpan = (el: HTMLDivElement) => {
      const first = el.children[0] as HTMLElement | undefined;
      const mirrorStart = el.children[games.length] as HTMLElement | undefined;
      if (first && mirrorStart && mirrorStart.offsetLeft > first.offsetLeft) {
        return mirrorStart.offsetLeft - first.offsetLeft;
      }
      return el.scrollWidth / 2;
    };

    const tick = (now: number) => {
      const dt = Math.min(64, now - lastTime);
      lastTime = now;

      const el = scrollerRef.current;
      if (el && !pausedRef.current && !document.hidden) {
        const loopSpan = getLoopSpan(el);
        if (loopSpan > el.clientWidth) {
          carry += (speedPxPerSec * dt) / 1000;
          if (carry >= 1) {
            const step = Math.floor(carry);
            carry -= step;
            el.scrollLeft += step;
            if (el.scrollLeft >= loopSpan) {
              el.scrollLeft -= loopSpan;
            }
          }
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [shouldLoop, speedPxPerSec, games.length]);

  const scrollBy = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const step = Math.max(300, Math.round(el.clientWidth * 0.72));

    if (shouldLoop) {
      const first = el.children[0] as HTMLElement | undefined;
      const mirrorStart = el.children[games.length] as HTMLElement | undefined;
      const loopSpan =
        first && mirrorStart && mirrorStart.offsetLeft > first.offsetLeft
          ? mirrorStart.offsetLeft - first.offsetLeft
          : el.scrollWidth / 2;
      if (direction === -1 && el.scrollLeft < step) {
        el.scrollLeft += loopSpan;
      } else if (direction === 1 && el.scrollLeft + step >= loopSpan * 1.8) {
        el.scrollLeft -= loopSpan;
      }
    }

    el.scrollBy({ left: step * direction, behavior: "smooth" });
  };

  if (!games || games.length === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="font-heading text-xl sm:text-2xl font-bold text-ink">
              {title}
            </h2>
            {badge && (
              <span className="rounded-full border border-[#FF1E42]/40 bg-[#FF1E42]/12 px-2.5 py-0.5 font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#FF1E42]">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-1 text-sm text-ink-2">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-2">
          {viewAllHref && (
            <Link
              href={viewAllHref}
              className="mr-1 text-xs sm:text-sm font-semibold text-[#FF1E42] hover:underline transition-colors"
            >
              {viewAllLabel} →
            </Link>
          )}
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label={`Scroll ${title} left`}
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-[#FF1E42]/60 hover:text-[#FF1E42]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label={`Scroll ${title} right`}
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-[#FF1E42]/60 hover:text-[#FF1E42]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Seamless Auto-Looping Carousel Track (zero scrollbar lines) */}
      <div
        className="relative overflow-hidden"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={() => setIsPaused(false)}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden sm:block w-8 bg-gradient-to-r from-canvas to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden sm:block w-10 bg-gradient-to-l from-canvas to-transparent"
        />

        <div
          ref={scrollerRef}
          className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0"
        >
          {renderedGames.map((game, idx) => (
            <div
              key={`${game.slug}-${idx}`}
              aria-hidden={shouldLoop && idx >= games.length ? true : undefined}
              className={`shrink-0 ${resolvedWidth}`}
            >
              <GameCard
                game={game}
                aspect={aspect}
                showDescription={variant === "showcase"}
              />
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  );
}
