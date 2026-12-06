import type { MetadataRoute } from "next";
import { CATALOG_META } from "@/lib/catalog";
import { getAllGameSlugs } from "@/lib/catalog-server";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticPaths = [
    "/",
    "/games/",
    "/more-games/",
    "/categories/",
    "/trending/",
    "/new-games/",
    "/collections/",
    "/favorites/",
    "/recently-played/",
    "/about/",
    "/privacy/",
    "/terms/",
    "/community/",
    "/contact/",
  ];

  const staticEntries: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: absoluteUrl(path),
    lastModified: now,
    changeFrequency: path === "/" ? "daily" : "weekly",
    priority: path === "/" ? 1.0 : 0.8,
  }));

  const categoryEntries: MetadataRoute.Sitemap = CATALOG_META.genres.map((genre) => ({
    url: absoluteUrl(`/category/${genre.slug}/`),
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const gameEntries: MetadataRoute.Sitemap = getAllGameSlugs().map((slug) => ({
    url: absoluteUrl(`/game/${slug}/`),
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticEntries, ...categoryEntries, ...gameEntries];
}
