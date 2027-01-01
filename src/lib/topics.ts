import topicsJson from "@/data/topics.json";

/** Topic pages (/topic/<slug>/): games picked by words in their title. The sitemap reads the same file. */
export interface Topic {
  slug: string;
  name: string;
  match: string;
  intro: string;
  faqs: { q: string; a: string }[];
}
export const TOPICS: readonly Topic[] = topicsJson;

export function faqJsonLd(faqs: readonly { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}
