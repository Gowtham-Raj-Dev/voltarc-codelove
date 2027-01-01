import Link from "next/link";
import { faqJsonLd, TOPICS } from "@/lib/topics";

/** Questions with short answers, and links to the topic pages. Rendered on the server. */
export function FaqSection({ title, faqs, skip }: { title: string; faqs: readonly { q: string; a: string }[]; skip?: string }) {
  return (
    <section className="mx-auto max-w-[1440px] space-y-5 px-4 pb-12 sm:px-6 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(faqs)) }} />
      <h2 className="font-heading text-xl sm:text-2xl font-bold text-ink">{title}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {faqs.map((f) => (
          <div key={f.q} className="rounded-2xl border border-line bg-surface p-5">
            <h3 className="font-heading text-base font-bold text-ink">{f.q}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-2">{f.a}</p>
          </div>
        ))}
      </div>
      <nav aria-label="Game topics" className="flex flex-wrap gap-2 pt-2">
        {TOPICS.filter((t) => t.slug !== skip).map((t) => (
          <Link key={t.slug} href={`/topic/${t.slug}/`} prefetch={false} className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-ink-2 hover:border-[#FF1E42]/50 hover:text-ink">
            {t.name}
          </Link>
        ))}
      </nav>
    </section>
  );
}
