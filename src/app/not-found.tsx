import type { Metadata } from "next";
import { Gamepad2 } from "lucide-react";
import { NotFoundRedirect } from "./not-found-redirect";

export const metadata: Metadata = {
  title: "404 — Page Not Found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 text-center space-y-5">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#FF1E42]/40 bg-[#FF1E42]/12 text-[#FF1E42]">
        <Gamepad2 className="h-8 w-8" />
      </div>
      <h1 className="font-heading text-4xl font-bold text-ink">Page Not Found</h1>
      <p className="text-sm sm:text-base text-ink-2">
        That game or category route does not exist. Jump back into the arcade or explore all titles.
      </p>
      <NotFoundRedirect />
    </div>
  );
}
