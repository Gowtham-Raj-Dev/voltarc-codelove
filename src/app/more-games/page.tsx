import type { Metadata } from "next";
import Link from "next/link";
import moreGames from "@/data/generated/more-games.json";
import { MoreGamesBrowser } from "@/components/more-games-browser";
import type { MoreRow } from "@/lib/more-games";
import { breadcrumbJsonLd, ROBOTS } from "@/lib/seo";
import { absoluteUrl, SITE } from "@/lib/site";

const COUNT = moreGames.count;
const roundDown = (n: number) => (n >= 1000 ? `${Math.floor(n / 1000).toLocaleString()},000+` : n.toLocaleString());

export const metadata: Metadata = {
  title: `${roundDown(COUNT)} More Free Online Games`,
  description: `Browse ${COUNT.toLocaleString()} more free HTML5 games from GameMonetize: puzzle, racing, shooting, girls, sports and arcade games that play instantly in your browser.`,
  alternates: { canonical: absoluteUrl("/more-games/") },
  robots: ROBOTS,
  openGraph: {
    title: `${roundDown(COUNT)} More Free Games | ${SITE.name}`,
    description: `Search ${COUNT.toLocaleString()} free browser games by name or category.`,
    url: absoluteUrl("/more-games/"),
  },
};

export default function MoreGamesPage() {
  const jsonLd = breadcrumbJsonLd([{ name: "More Games", path: "/more-games/" }]);

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="space-y-2">
        <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest text-[#FF1E42]">
          {COUNT.toLocaleString()} games · free · no download
        </p>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-ink">More Free Games</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">
          Our full GameMonetize library: {COUNT.toLocaleString()} HTML5 games that run in any browser on desktop,
          Android and iPhone. Search by name or pick a category; the most played games come first. Looking for our
          hand-picked catalog with full game guides? Head to{" "}
          <Link href="/games/" className="font-semibold text-[#FF1E42] hover:underline">
            Explore Games
          </Link>
          .
        </p>
      </header>

      <MoreGamesBrowser
        count={COUNT}
        cats={moreGames.cats}
        catCounts={moreGames.catCounts}
        initialGames={moreGames.games as MoreRow[]}
      />
    </div>
  );
}
