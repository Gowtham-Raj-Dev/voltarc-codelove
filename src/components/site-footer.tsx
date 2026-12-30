import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { CATALOG_META } from "@/lib/catalog";
import { CODELOVE_NETWORK, SITE } from "@/lib/site";

export function SiteFooter() {
  const popularCategories = CATALOG_META.genres.slice(0, 6);

  return (
    <footer className="mt-16 border-t border-line bg-footer transition-colors">
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <BrandLogo />
            <p className="max-w-md text-sm leading-relaxed text-ink-2">
              {SITE.description}
            </p>
            <p className="font-mono-tech text-xs text-ink-3">
              {CATALOG_META.totalGames.toLocaleString()} Dedicated Pages · {(CATALOG_META.totalMoreGames || 36000).toLocaleString()}+ Arcade Library · {CATALOG_META.totalGenres} Genres · Free &amp; No Download
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-ink">Explore</h3>
            <ul className="mt-3 space-y-2 text-sm text-ink-2">
              <li><Link href="/games/" className="hover:text-[#FF1E42]">All Games</Link></li>
              <li><Link href="/more-games/" className="hover:text-[#FF1E42]">More Games</Link></li>
              <li><Link href="/trending/" className="hover:text-[#FF1E42]">Trending</Link></li>
              <li><Link href="/new-games/" className="hover:text-[#FF1E42]">New Games</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-ink">Top Categories</h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-ink-2">
              {popularCategories.map((g) => (
                <li key={g.slug}><Link href={`/category/${g.slug}/`} className="hover:text-[#FF1E42]">{g.label}</Link></li>
              ))}
              <li><Link href="/categories/" className="font-semibold text-[#FF1E42] hover:underline">All {CATALOG_META.totalGenres} →</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-ink">VOLTARC</h3>
            <ul className="mt-3 space-y-2 text-sm text-ink-2">
              <li><Link href="/about/" className="hover:text-[#FF1E42]">About</Link></li>
              <li><Link href="/contact/" className="hover:text-[#FF1E42]">Contact</Link></li>
              <li><Link href="/privacy/" className="hover:text-[#FF1E42]">Privacy</Link></li>
              <li><Link href="/terms/" className="hover:text-[#FF1E42]">Terms</Link></li>
            </ul>
          </div>
        </div>

        {/* CodeLove network with the logo beside it, same as every CodeLove site */}
        <div className="grid gap-10 border-t border-line pt-8 lg:grid-cols-[1fr_auto] lg:items-start">
          <nav aria-label="CodeLove network">
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-ink">CodeLove network</h3>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-ink-2 sm:grid-cols-3 lg:grid-cols-4">
              {CODELOVE_NETWORK.tools.map((site) => (
                <li key={site.url}>
                  <a href={site.url} target="_blank" rel="noopener noreferrer" title={site.desc} className="hover:text-[#FF1E42]">
                    {site.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="max-w-[260px] lg:justify-self-end">
            <a
              href="https://codelove.in"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="CodeLove — codelove.in"
              className="block w-fit transition-opacity hover:opacity-85"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/codelove/codelove-footer-on-light.png" alt="CodeLove" width={704} height={144} loading="lazy" className="h-12 w-auto dark:hidden" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/codelove/codelove-footer-on-dark.png" alt="CodeLove" width={704} height={144} loading="lazy" className="hidden dark:block h-12 w-auto" />
            </a>
            {/* What CodeLove is, in one line — same text on every CodeLove site. */}
            <p className="mt-4 text-sm leading-relaxed text-ink-2">
              CodeLove makes free web tools, apps and games for creators, students and developers — simple to use, no hidden fees.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-line pt-5 text-xs text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {SITE.name} ({SITE.domainName}) · Part of <a href={SITE.publisherUrl} target="_blank" rel="noopener noreferrer" className="text-ink-2 hover:text-[#FF1E42]">{SITE.publisher}</a></p>
          <p>Free HTML5 &amp; WebGL games powered by Playgama and GameMonetize.</p>
        </div>
      </div>
    </footer>
  );
}
