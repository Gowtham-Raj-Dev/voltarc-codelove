import type { Metadata } from "next";
import ContactPanel from "@/components/contact-panel";
import { absoluteUrl, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: `Contact ${SITE.name} (${SITE.domainName}).`,
  alternates: { canonical: absoluteUrl("/contact/") },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6">
      <div className="card-elevation rounded-3xl border border-line bg-surface p-8 space-y-5">
        <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest text-[#FF1E42]">Contact</p>
        <h1 className="font-heading text-3xl font-bold text-ink">Get in Touch</h1>
        <p className="text-sm sm:text-base text-ink-2">
          Have feedback on a game, broken embed report, or partnership inquiry for {SITE.domainName}? Send us a message.
        </p>
        <ContactPanel
          site="voltarc.codelove.in"
          email={SITE.email}
          accent="#FF1E42"
          accentInk="#ffffff"
          bugHint="Which game? What happened? Add your device and browser."
        />
      </div>
    </div>
  );
}
