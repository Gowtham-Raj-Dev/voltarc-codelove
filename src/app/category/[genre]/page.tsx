import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryView } from "@/components/category-view";
import { FaqSection } from "@/components/faq-section";
import { CATALOG_META, getGenreMeta } from "@/lib/catalog";
import { getGamesByGenre } from "@/lib/catalog-server";
import { breadcrumbJsonLd, clampDescription, ROBOTS } from "@/lib/seo";
import { absoluteUrl, SITE } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return CATALOG_META.genres.map((g) => ({ genre: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ genre: string }>;
}): Promise<Metadata> {
  const { genre: genreSlug } = await params;
  const genre = getGenreMeta(genreSlug);
  if (!genre) return { title: "Category Not Found" };

  const title = `Free ${genre.label} Games Online — Play ${genre.count.toLocaleString()} Unblocked (No Download)`;
  const description = clampDescription(
    `Play ${genre.count.toLocaleString()} free ${genre.label.toLowerCase()} games online right in your browser — no download, no login, works on mobile & PC.`
  );

  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(`/category/${genre.slug}/`) },
    robots: ROBOTS,
    openGraph: {
      type: "website",
      siteName: SITE.name,
      title: `${title} | ${SITE.name}`,
      description,
      url: absoluteUrl(`/category/${genre.slug}/`),
      images: genre.preview ? [{ url: genre.preview, alt: `${genre.label} games` }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE.name}`,
      description,
      images: genre.preview ? [genre.preview] : undefined,
    },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ genre: string }>;
}) {
  const { genre: genreSlug } = await params;
  const genre = getGenreMeta(genreSlug);
  if (!genre) notFound();

  const games = getGamesByGenre(genre.slug);
  if (games.length === 0) notFound();

  const relatedFreq = new Map<string, number>();
  for (const g of games.slice(0, 120)) {
    for (const other of g.genres) {
      if (other !== genre.slug) {
        relatedFreq.set(other, (relatedFreq.get(other) ?? 0) + 1);
      }
    }
  }
  const relatedGenres = [...relatedFreq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([slug]) => getGenreMeta(slug))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  const name = `${genre.label.toLowerCase()} games`, mobile = games.filter((g) => g.mobile).length;
  const faqs = [
    { q: `Which ${name} can I play for free?`, a: `VOLTARC has ${games.length.toLocaleString()} free ${name}. Popular ones are ${games.slice(0, 5).map((g) => g.title.trim()).join(", ")}.` },
    { q: `Do I have to download ${name}?`, a: `No. They run in the browser, without an installation and without an account.${mobile ? ` ${mobile.toLocaleString()} of them also work on a phone.` : ""}` },
  ];

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${genre.label} Games`,
      url: absoluteUrl(`/category/${genre.slug}/`),
      numberOfItems: games.length,
      description: `Play ${games.length} free ${genre.label.toLowerCase()} browser games.`,
    },
    breadcrumbJsonLd([
      { name: "Categories", path: "/categories/" },
      { name: `${genre.label} Games`, path: `/category/${genre.slug}/` },
    ]),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <CategoryView
        genre={genre}
        initialGames={games.slice(0, 48)}
        totalCount={games.length}
        mobileCount={games.filter((g) => g.mobile).length}
        relatedGenres={relatedGenres}
      />
      <FaqSection title={`Questions about ${genre.label.toLowerCase()} games`} faqs={faqs} />
    </>
  );
}
