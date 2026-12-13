"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Compass } from "lucide-react";

export function NotFoundRedirect() {
  const router = useRouter();
  const [left, setLeft] = useState(3);

  useEffect(() => {
    const tick = window.setInterval(() => setLeft((p) => (p <= 1 ? 0 : p - 1)), 1000);
    const timer = window.setTimeout(() => router.replace("/"), 3000);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(timer);
    };
  }, [router]);

  return (
    <div className="space-y-4">
      <p className="text-xs text-ink-2" aria-live="polite">
        Redirecting to homepage in {left}s…
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-full bg-[#FF1E42] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#FF3355]"
        >
          Back to Discover
        </Link>
        <Link
          href="/games/"
          className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-6 py-2.5 text-xs font-semibold text-ink hover:bg-elevated"
        >
          <Compass className="h-4 w-4 text-[#FF1E42]" />
          Explore Games
        </Link>
      </div>
    </div>
  );
}
