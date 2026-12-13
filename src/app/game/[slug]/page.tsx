import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GameTheater } from "@/components/game-theater";
import { formatSlugLabel } from "@/lib/catalog";
import { getAllGameSlugs, getGameBySlug, getSimilarGames } from "@/lib/catalog-server";
import { breadcrumbJsonLd, clampDescription, ROBOTS } from "@/lib/seo";
import { absoluteUrl, SITE } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllGameSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const game = getGameBySlug(slug);
  if (!game) return { title: "Game Not Found" };

  const primaryGenre = game.genres[0] ? formatSlugLabel(game.genres[0]) : "Browser";
  const title = `${game.title} — Play Free ${primaryGenre} Game Online (No Download, Unblocked)`;
  const description = clampDescription(
    game.shortDesc
      ? `Play ${game.title} free online — no download, no login, instant ${primaryGenre.toLowerCase()} action. ${game.shortDesc}`
      : `Play ${game.title} free online in your browser on desktop or mobile. No download, no login, instant play.`
  );

  return {
    title,
    description,
    keywords: [game.title, ...game.genres.slice(0, 4).map(formatSlugLabel), "free browser game"],
    alternates: { canonical: absoluteUrl(`/game/${game.slug}/`) },
    robots: ROBOTS,
    openGraph: {
      type: "website",
      siteName: SITE.name,
      title: `${game.title} | ${SITE.name}`,
      description,
      url: absoluteUrl(`/game/${game.slug}/`),
      images: game.preview
        ? [{ url: game.preview, alt: game.title }]
        : game.icon
        ? [{ url: game.icon, alt: game.title }]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${game.title} — Play Free Online`,
      description,
      images: game.preview || game.icon ? [game.preview || game.icon] : undefined,
    },
  };
}

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = getGameBySlug(slug);
  if (!game) notFound();

  const similarGames = getSimilarGames(game, 12);
  const primaryGenre = game.genres[0];

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "VideoGame",
      name: game.title,
      url: absoluteUrl(`/game/${game.slug}/`),
      image: game.preview || game.icon,
      description: clampDescription(game.shortDesc),
      genre: game.genres.map(formatSlugLabel),
      playMode: game.genres.includes("multiplayer") ? "MultiPlayer" : "SinglePlayer",
      applicationCategory: "Game",
      operatingSystem: [
        game.desktop ? "Web Browser" : null,
        game.android ? "Android" : null,
        game.ios ? "iOS" : null,
      ]
        .filter(Boolean)
        .join(", "),
    },
    breadcrumbJsonLd([
      ...(primaryGenre
        ? [{ name: `${formatSlugLabel(primaryGenre)} Games`, path: `/category/${primaryGenre}/` }]
        : [{ name: "Explore Games", path: "/games/" }]),
      { name: game.title, path: `/game/${game.slug}/` },
    ]),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <GameTheater game={game} similarGames={similarGames} />
    </>
  );
}
