import type { Metadata } from "next";
import { absoluteUrl, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: `Terms of Service for ${SITE.name} (${SITE.domainName}).`,
  alternates: { canonical: absoluteUrl("/terms/") },
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6">
      <div className="card-elevation rounded-3xl border border-line bg-surface p-8 space-y-4 text-sm leading-relaxed text-ink-2">
        <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest text-[#FF1E42]">Legal</p>
        <h1 className="font-heading text-3xl font-bold text-ink">Terms of Service</h1>
        <p>
          All browser games listed on {SITE.name} are provided for personal, non-commercial entertainment directly through embedded Playgama and GameMonetize publisher URLs. Game copyrights, trademarks, and in-game assets belong to their respective developers and publishers.
        </p>
        <p>
          Games are delivered as-is across compatible desktop and mobile browsers. Please do not scrape, redistribute, or bypass publisher attribution links when embedding or sharing content.
        </p>
      </div>
    </div>
  );
}
