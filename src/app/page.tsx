import type { Metadata } from "next";
import { HomeDiscovery } from "@/components/home-discovery";
import { FaqSection } from "@/components/faq-section";
import { CATALOG_META } from "@/lib/catalog";
import { absoluteUrl, SITE } from "@/lib/site";

const totalPlayable = CATALOG_META.totalGames + (CATALOG_META.totalMoreGames || 0);
const HOME_TITLE = `Free Online Games – Play ${CATALOG_META.totalGames.toLocaleString()} Browser Games | VOLTARC`;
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

const FAQS = [
  { q: "Where can I play free online games without downloading?", a: "On VOLTARC. It has more than 10,000 games with their own page, and every one starts in the browser without an installation or an account." },
  { q: "Can I play on my phone?", a: "Yes. Many games are made for touch. On each category page, switch on Mobile to see only those." },
  { q: "Are the games really free?", a: "Yes. Some games show ads or sell extras inside, but you can start and play all of them without paying." },
  { q: "Will it work at school or at work?", a: "The games need only a browser. If the network blocks game sites, VOLTARC will not open there either." },
];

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
      <FaqSection title="Questions about free online games" faqs={FAQS} />
    </>
  );
}
