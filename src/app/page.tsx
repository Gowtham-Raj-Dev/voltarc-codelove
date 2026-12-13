import type { Metadata } from "next";
import { HomeDiscovery } from "@/components/home-discovery";
import { CATALOG_META } from "@/lib/catalog";
import { absoluteUrl, SITE } from "@/lib/site";

const totalPlayable = CATALOG_META.totalGames + (CATALOG_META.totalMoreGames || 0);
const HOME_TITLE = `VOLTARC: Free Online Browser Games — Play ${CATALOG_META.totalGames.toLocaleString()}+ Games`;
const HOME_DESC = `VOLTARC (voltarc.codelove.in) is CodeLove's instant-play browser arcade with ${CATALOG_META.totalGames.toLocaleString()} dedicated game pages and ${totalPlayable.toLocaleString()}+ free HTML5, 3D WebGL, racing, puzzle, and multiplayer games — no download, no login.`;

export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESC,
  alternates: {
    canonical: absoluteUrl("/"),
  },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    title: HOME_TITLE,
    description: HOME_DESC,
    url: absoluteUrl("/"),
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: HOME_DESC,
  },
};

const sitelinksJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": absoluteUrl("/#webpage"),
    url: absoluteUrl("/"),
    name: HOME_TITLE,
    description: HOME_DESC,
    isPartOf: { "@id": absoluteUrl("/#website") },
    about: { "@id": absoluteUrl("/#brand") },
  },
  ...[
    { name: "All Games Explorer", description: `Search and filter ${CATALOG_META.totalGames.toLocaleString()}+ instant browser games.`, path: "/games/" },
    { name: "Trending Games", description: "Most played free online HTML5 & 3D games right now.", path: "/trending/" },
    { name: "New Games", description: "Latest free browser games added daily to VOLTARC.", path: "/new-games/" },
    { name: "3D WebGL Games", description: "Instant 3D racing, action and simulator browser games.", path: "/category/3d/" },
    { name: "Driving & Racing Games", description: "Free online car racing, drifting and stunt games.", path: "/category/driving/" },
    { name: "Puzzle & Brain Games", description: "Logic, match-3, word and spatial puzzle games online.", path: "/category/puzzle/" },
    { name: "All Game Categories", description: `Browse all ${CATALOG_META.totalGenres} game genres on VOLTARC.`, path: "/categories/" },
    { name: "More Free Games", description: `Play ${(CATALOG_META.totalMoreGames || 36000).toLocaleString()}+ additional HTML5 browser games.`, path: "/more-games/" },
  ].map((item) => ({
    "@context": "https://schema.org",
    "@type": "SiteNavigationElement",
    name: item.name,
    description: item.description,
    url: absoluteUrl(item.path),
  })),
];

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(sitelinksJsonLd) }}
      />
      <HomeDiscovery />
    </>
  );
}
