import { Suspense } from "react";
import type { Metadata } from "next";
import { GamesExplorer } from "@/components/games-explorer";
import { getAllCardGamesSorted } from "@/lib/catalog-server";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "New Games",
  description: "Play the newest additions to our 40,000+ instant HTML5 & WebGL browser game library.",
  alternates: { canonical: absoluteUrl("/new-games/") },
};

export default function NewGamesPage() {
  const initialGames = getAllCardGamesSorted("newest", 48);

  return (
    <Suspense fallback={<div className="mx-auto max-w-[1440px] px-4 py-12 text-sm text-ink-2">Loading new games…</div>}>
      <GamesExplorer
        initialGames={initialGames}
        heading="New & Noteworthy"
        subtitle="Latest releases added to the cloud arcade, sorted from newest catalog IDs first."
        defaultSort="newest"
      />
    </Suspense>
  );
}
