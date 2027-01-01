import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FaqSection } from "@/components/faq-section";
import { GameCard } from "@/components/game-card";
import { getGamesByTitle } from "@/lib/catalog-server";
import { breadcrumbJsonLd, clampDescription, ROBOTS } from "@/lib/seo";
import { absoluteUrl, SITE } from "@/lib/site";
import { TOPICS } from "@/lib/topics";

export const dynamicParams = false;
const SHOWN = 60;

export function generateStaticParams() {
  return TOPICS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const topic = TOPICS.find((t) => t.slug === slug);
  if (!topic) return {};
  const games = getGamesByTitle(topic.match), url = absoluteUrl(`/topic/${slug}/`);
  const title = [`Free ${topic.name} Online – No Download | ${SITE.name}`, `Free ${topic.name} Online | ${SITE.name}`].find((t) => t.length <= 60) ?? `Free ${topic.name} Online`, description = clampDescription(`${topic.intro} Free in your browser, no account.`);
  const images = games[0]?.preview ? [{ url: games[0].preview, alt: games[0].title }] : undefined;
  return { title: { absolute: title }, description, alternates: { canonical: url }, robots: ROBOTS, openGraph: { type: "website", siteName: SITE.name, title, description, url, images }, twitter: { card: "summary_large_image", title, description, images: games[0]?.preview ? [games[0].preview] : undefined } };
}

export default async function TopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const topic = TOPICS.find((t) => t.slug === slug);
  if (!topic) notFound();
  const games = getGamesByTitle(topic.match), shown = games.slice(0, SHOWN);
  const best = { q: `Which ${topic.name.toLowerCase()} are popular on VOLTARC?`, a: `${shown.slice(0, 5).map((g) => g.title.trim()).join(", ")}. All are free and start in the browser.` };
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "ItemList", name: `Free ${topic.name}`, numberOfItems: shown.length, itemListElement: shown.slice(0, 20).map((g, i) => ({ "@type": "ListItem", position: i + 1, name: g.title.trim(), url: absoluteUrl(`/game/${g.slug}/`) })) },
    breadcrumbJsonLd([{ name: topic.name, path: `/topic/${slug}/` }]),
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mx-auto max-w-[1440px] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <header className="max-w-3xl space-y-3">
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-ink">Free {topic.name} Online</h1>
          <p className="text-base leading-relaxed text-ink-2">{topic.intro}</p>
        </header>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {shown.map((g) => (
            <GameCard key={g.slug} game={g} />
          ))}
        </div>
      </div>
      <FaqSection title={`Questions about ${topic.name.toLowerCase()}`} faqs={[...topic.faqs, best]} skip={slug} />
    </>
  );
}
