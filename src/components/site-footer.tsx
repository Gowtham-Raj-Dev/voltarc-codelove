import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { CATALOG_META } from "@/lib/catalog";
import { CODELOVE_NETWORK, SITE } from "@/lib/site";

export function SiteFooter() {
  const popularCategories = CATALOG_META.genres.slice(0, 8);
  const recentlyAdded = CATALOG_META.sections.newNoteworthy.slice(0, 6);

  return (
    <footer className="mt-20 border-t border-line bg-footer transition-colors">
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo />
            <p className="max-w-sm text-sm leading-relaxed text-ink-2">
              {SITE.description}
            </p>
            <div className="flex flex-wrap gap-2 pt-1 font-mono-tech text-[11px] text-ink-2">
              <span className="rounded-full border border-line bg-surface px-3 py-1">
                {CATALOG_META.totalGames.toLocaleString()} Games
              </span>
              <span className="rounded-full border border-line bg-surface px-3 py-1">
                {CATALOG_META.totalGenres} Genres
              </span>
              <span className="rounded-full border border-line bg-surface px-3 py-1">
                No Downloads
              </span>
            </div>
          </div>

          <div className="lg:col-span-2">
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-ink">
              Explore Games
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-2">
              <li>
                <Link href="/" className="hover:text-[#FF1E42] transition-colors">
                  Discover
                </Link>
              </li>
              <li>
                <Link href="/games/" className="hover:text-[#FF1E42] transition-colors">
                  All Games Explorer
                </Link>
              </li>
              <li>
                <Link href="/more-games/" className="hover:text-[#FF1E42] transition-colors">
                  More Free Games
                </Link>
              </li>
              <li>
                <Link href="/trending/" className="hover:text-[#FF1E42] transition-colors">
                  Trending Now
                </Link>
              </li>
              <li>
                <Link href="/new-games/" className="hover:text-[#FF1E42] transition-colors">
                  New Games
                </Link>
              </li>
              <li>
                <Link href="/collections/" className="hover:text-[#FF1E42] transition-colors">
                  Curated Collections
                </Link>
              </li>
              <li>
                <Link href="/favorites/" className="hover:text-[#FF1E42] transition-colors">
                  Favorites
                </Link>
              </li>
              <li>
                <Link href="/recently-played/" className="hover:text-[#FF1E42] transition-colors">
                  Recently Played
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-ink">
              Popular Categories
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-2">
              {popularCategories.map((genre) => (
                <li key={genre.slug}>
                  <Link
                    href={`/category/${genre.slug}/`}
                    className="flex items-center justify-between gap-2 hover:text-[#FF1E42] transition-colors"
                  >
                    <span>{genre.label}</span>
                    <span className="font-mono-tech text-xs text-ink-3">{genre.count}</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/categories/" className="font-semibold text-[#FF1E42] hover:underline transition-colors">
                  All {CATALOG_META.totalGenres} Categories →
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-ink">
              Recently Added
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-2">
              {recentlyAdded.map((game) => (
                <li key={game.slug}>
                  <Link
                    href={`/game/${game.slug}/`}
                    className="block truncate hover:text-[#FF1E42] transition-colors"
                  >
                    {game.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-ink">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-2">
              <li>
                <Link href="/about/" className="hover:text-[#FF1E42] transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link href="/privacy/" className="hover:text-[#FF1E42] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms/" className="hover:text-[#FF1E42] transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/community/" className="hover:text-[#FF1E42] transition-colors">
                  Community
                </Link>
              </li>
              <li>
                <Link href="/contact/" className="hover:text-[#FF1E42] transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* CodeLove Community & Ecosystem Network */}
        <nav aria-label="CodeLove Network" className="mt-12 border-t border-line pt-8">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="font-heading text-xs font-bold uppercase tracking-widest text-ink">
              CodeLove Community &amp; Tools
            </h3>
            <p className="text-xs text-ink-3">
              Free web tools, apps, and browser games by{" "}
              <a
                href={SITE.authorUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-ink-2 hover:text-[#FF1E42]"
              >
                {SITE.author}
              </a>
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8">
            {CODELOVE_NETWORK.tools.map((site) => (
              <a
                key={site.url}
                href={site.url}
                target="_blank"
                rel="noopener noreferrer"
                title={site.desc}
                className="group flex items-center justify-between gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-medium text-ink-2 transition hover:border-[#FF1E42]/50 hover:text-ink"
              >
                <span className="truncate">{site.name}</span>
                <ArrowUpRight className="h-3 w-3 shrink-0 text-ink-3 group-hover:text-[#FF1E42]" />
              </a>
            ))}
          </div>
        </nav>

        <div className="mt-10 flex flex-col gap-3 border-t border-line pt-6 text-xs text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {SITE.name} ({SITE.domainName}). Part of{" "}
            <a
              href={SITE.publisherUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-ink-2 hover:text-[#FF1E42]"
            >
              {SITE.publisher}
            </a>{" "}
            · Game catalog powered by Playgama and GameMonetize.
          </p>
          <p>Instant HTML5 &amp; WebGL games streamed directly in your browser.</p>
        </div>
      </div>
    </footer>
  );
}
