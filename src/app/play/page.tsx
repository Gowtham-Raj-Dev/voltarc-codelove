import { Suspense } from "react";
import type { Metadata } from "next";
import { PlayLoader } from "@/components/play-loader";
import { absoluteUrl } from "@/lib/site";

// One shared page plays any GameMonetize game without a page of its own: /play/?g=<hash>.
// It shows a different game per query string, so search engines are asked not to index it.
export const metadata: Metadata = {
  title: "Play Free Online Game",
  description: "Play a free HTML5 game instantly in your browser on desktop or mobile.",
  alternates: { canonical: absoluteUrl("/more-games/") },
  robots: { index: false, follow: true },
};

export default function PlayPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[1440px] px-4 py-12 text-sm text-ink-2">Loading game…</div>}>
      <PlayLoader />
    </Suspense>
  );
}
