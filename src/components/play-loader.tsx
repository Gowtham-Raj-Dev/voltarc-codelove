"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { GameTheater } from "@/components/game-theater";
import { fetchMoreCatalog, rowToCard, rowToRecord, type MoreCatalog, type MoreRow } from "@/lib/more-games";
import { withBasePath } from "@/lib/site";
import type { FullGameRecord, GameCardData } from "@/lib/types";

type State =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "ready"; game: FullGameRecord; similar: GameCardData[] };

function findRow(cat: MoreCatalog, hash: string) {
  const i = cat.games.findIndex((r) => r[0] === hash);
  return i >= 0 ? { row: cat.games[i], index: i } : null;
}

/** Up to 12 other games from the same category, the most played first, starting after this one. */
function similarTo(cat: MoreCatalog, row: MoreRow, index: number): GameCardData[] {
  const out: GameCardData[] = [];
  const n = cat.games.length;
  for (let k = 1; k < n && out.length < 12; k++) {
    const r = cat.games[(index + k) % n];
    if (r[2] === row[2]) out.push(rowToCard(r, cat.cats, k));
  }
  return out;
}

/** Reads ?g=<hash>, finds the game in the GameMonetize list and plays it in the regular game theater. */
export function PlayLoader() {
  const hash = (useSearchParams().get("g") || "").replace(/[^a-z0-9]/gi, "");
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    if (!hash) {
      setState({ status: "missing" });
      return;
    }
    let cancelled = false;
    setState({ status: "loading" });
    (async () => {
      let catalog = await fetchMoreCatalog("top");
      let hit = findRow(catalog, hash);
      if (!hit) {
        catalog = await fetchMoreCatalog("all");
        hit = findRow(catalog, hash);
      }
      if (cancelled) return;
      if (!hit) {
        setState({ status: "missing" });
        return;
      }
      if (hit.row[4]) {
        // The game has its own page: send the visitor there.
        window.location.replace(withBasePath(`/game/${hit.row[4]}/`));
        return;
      }
      document.title = `${hit.row[1]} — Play Free Online | VOLTARC`;
      setState({ status: "ready", game: rowToRecord(hit.row, catalog.cats), similar: similarTo(catalog, hit.row, hit.index) });
    })().catch(() => !cancelled && setState({ status: "missing" }));
    return () => {
      cancelled = true;
    };
  }, [hash]);

  if (state.status === "loading") {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="aspect-video w-full animate-pulse rounded-3xl border border-line bg-surface" />
      </div>
    );
  }

  if (state.status === "missing") {
    return (
      <div className="mx-auto max-w-xl space-y-4 px-4 py-20 text-center">
        <h1 className="font-heading text-2xl font-bold text-ink">Game not found</h1>
        <p className="text-sm text-ink-2">This game is no longer in our library. Pick another one from the full list.</p>
        <Link
          href="/more-games/"
          className="inline-flex rounded-full bg-[#FF1E42] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#FF3355]"
        >
          Browse more games
        </Link>
      </div>
    );
  }

  return <GameTheater key={state.game.id} game={state.game} similarGames={state.similar} />;
}
