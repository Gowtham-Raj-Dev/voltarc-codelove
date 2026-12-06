import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CATALOG_META } from "@/lib/catalog";
import { absoluteUrl, CODELOVE_NETWORK, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: `Learn about ${SITE.name} (${SITE.domainName}) — an instant-play HTML5 & WebGL browser gaming portal in the CodeLove network.`,
  alternates: { canonical: absoluteUrl("/about/") },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6">
      <div className="card-elevation rounded-3xl border border-line bg-surface p-8 space-y-5">
        <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest text-[#FF1E42]">About {SITE.name}</p>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-ink">
          Instant-Play Cloud Arcade
        </h1>
        <p className="text-sm sm:text-base leading-relaxed text-ink-2">
          {SITE.name} ({SITE.domainName}) brings together {CATALOG_META.totalGames.toLocaleString()} HTML5 and WebGL games across {CATALOG_META.totalGenres} genres—from 3D action worlds and obby courses to cozy merge adventures and portrait mobile puzzles—streamed directly in your browser with zero installs.
        </p>
        <p className="text-sm sm:text-base leading-relaxed text-ink-2">
          Built as part of the{" "}
          <a href={CODELOVE_NETWORK.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#FF1E42] hover:underline">
            CodeLove
          </a>{" "}
          community ecosystem by{" "}
          <a href={SITE.authorUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink hover:text-[#FF1E42]">
            {SITE.author}
          </a>
          . Game delivery and runtime hosting are powered by the Playgama and GameMonetize catalogs, while discovery, filtering, orientation-aware stages, favorites, and play history run cleanly in your browser.
        </p>
        <div className="pt-2">
          <Link
            href="/games/"
            className="inline-flex rounded-full bg-[#FF1E42] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#FF3355]"
          >
            Explore All Games
          </Link>
        </div>
      </div>

      <div className="card-elevation rounded-3xl border border-line bg-surface p-8 space-y-4">
        <h2 className="font-heading text-xl font-bold text-ink">CodeLove Community &amp; Sibling Tools</h2>
        <p className="text-sm text-ink-2">Explore more free web apps, video studios, converters, and games across our network:</p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
          {CODELOVE_NETWORK.tools.map((tool) => (
            <a
              key={tool.url}
              href={tool.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-2 rounded-xl border border-line bg-elevated px-3.5 py-2.5 text-xs transition hover:border-[#FF1E42]/50"
            >
              <div>
                <p className="font-semibold text-ink group-hover:text-[#FF1E42]">{tool.name}</p>
                <p className="text-[11px] text-ink-3">{tool.desc}</p>
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-3 group-hover:text-[#FF1E42]" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
