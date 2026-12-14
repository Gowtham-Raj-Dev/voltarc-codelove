import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { JetBrains_Mono, Oxanium, Plus_Jakarta_Sans } from "next/font/google";
import { MotionProvider } from "@/components/motion-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { CATALOG_META } from "@/lib/catalog";
import { DEFAULT_OG_IMAGE, ROBOTS } from "@/lib/seo";
import { absoluteUrl, CODELOVE_NETWORK, SITE } from "@/lib/site";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";
import RouteScrollReset from "@/components/RouteScrollReset";
import { ADMAVEN_SCRIPT } from "@/lib/admaven";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const oxanium = Oxanium({
  subsets: ["latin"],
  variable: "--font-oxanium",
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["500", "700"],
  display: "swap",
});

const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} — ${SITE.tagline} (${CATALOG_META.totalGames.toLocaleString()} Free Online Games)`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: [...SITE.keywords],
  category: "games",
  authors: [{ name: SITE.author, url: SITE.authorUrl }],
  creator: SITE.author,
  publisher: SITE.publisher,
  referrer: "strict-origin-when-cross-origin",
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: SITE.locale,
    title: `${SITE.name} — ${SITE.tagline}`,
    description: SITE.description,
    url: absoluteUrl("/"),
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name} — ${SITE.tagline}`,
    description: SITE.description,
    images: [DEFAULT_OG_IMAGE.url],
  },
  robots: ROBOTS,
  ...(googleVerification ? { verification: { google: googleVerification } } : {}),
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
};

const siteJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${SITE.authorUrl}/#person`,
    name: SITE.author,
    alternateName: ["Gowthamraj", "Gowtham Raj"],
    url: SITE.authorUrl,
  },
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${CODELOVE_NETWORK.url}/#organization`,
    name: CODELOVE_NETWORK.name,
    url: CODELOVE_NETWORK.url,
    founder: { "@id": `${SITE.authorUrl}/#person` },
    sameAs: CODELOVE_NETWORK.tools.map((t) => t.url),
  },
  {
    "@context": "https://schema.org",
    "@type": "Brand",
    "@id": absoluteUrl("/#brand"),
    name: SITE.name,
    alternateName: ["VOLTARC Games", "VOLTARC Cloud Arcade", "voltarc.codelove.in"],
    url: absoluteUrl("/"),
    logo: absoluteUrl("/icon.svg"),
    description: SITE.description,
    sameAs: [SITE.url, CODELOVE_NETWORK.url],
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": absoluteUrl("/#website"),
    name: SITE.name,
    alternateName: [SITE.domainName, "VOLTARC Cloud Arcade", "VOLTARC Free Browser Games", "CodeLove Arcade"],
    url: absoluteUrl("/"),
    description: SITE.description,
    inLanguage: "en",
    creator: { "@id": `${SITE.authorUrl}/#person` },
    publisher: { "@id": `${CODELOVE_NETWORK.url}/#organization` },
    about: { "@id": absoluteUrl("/#brand") },
    potentialAction: {
      "@type": "SearchAction",
      target: `${absoluteUrl("/games/")}?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`dark ${plusJakarta.variable} ${oxanium.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <link rel="sitemap" type="application/xml" href={absoluteUrl("/sitemap.xml")} />
        <meta name="google-adsense-account" content="ca-pub-1282068947061740" />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1282068947061740"
          crossOrigin="anonymous"
        />
        {/* Google Analytics 4 (CodeLove network property) */}
        <script
          async
          src="https://www.googletagmanager.com/gtag/js?id=G-BH4LSNBSZC"
        />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-BH4LSNBSZC');",
          }}
        />
        {/* AdMaven Pop + Floater: switch on or off in src/lib/admaven.ts */}
        {ADMAVEN_SCRIPT ? <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: ADMAVEN_SCRIPT }} /> : null}
      </head>
      <body className="min-h-screen bg-canvas text-ink ambient-backdrop flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }}
        />
        <MotionProvider>
          <RouteScrollReset />
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </MotionProvider>
        {/* CodeLove Analytics + Ecosystem Floater (loaded after React hydration) */}
        <Script src="https://admin.codelove.in/t.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
