import type { Metadata } from "next";
import { absoluteUrl, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `Privacy Policy for ${SITE.name} (${SITE.domainName}).`,
  alternates: { canonical: absoluteUrl("/privacy/") },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6">
      <div className="card-elevation rounded-3xl border border-line bg-surface p-8 space-y-4 text-sm leading-relaxed text-ink-2">
        <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest text-[#FF1E42]">Legal</p>
        <h1 className="font-heading text-3xl font-bold text-ink">Privacy Policy</h1>
        <p>
          {SITE.name} stores your Favorites, Recently Played game slugs, and Recent Searches strictly in your own browser&apos;s <code className="text-ink">localStorage</code>. We do not require user accounts or store personal profiles on our servers.
        </p>
        <p>
          When you click &ldquo;Play Now&rdquo; on a game, the game opens inside an embedded Playgama or GameMonetize iframe. Playgama, GameMonetize and embedded game providers may use cookies or local storage inside the iframe to save game progress, process optional in-game purchases, and serve in-game advertising in accordance with their privacy policies.
        </p>
        <p>
          If you send a message from the contact page, we store your name, email address and message in Google Firebase so we can read it and reply. We use it only for that. To have a message deleted, email us.
        </p>
        <p>
          Questions? Contact us at{" "}
          <a href={`mailto:${SITE.email}`} className="text-[#FF1E42] hover:underline">
            {SITE.email}
          </a>
          .
        </p>
      </div>
    </div>
  );
}
