/** Global site identity, SEO metadata, and CodeLove Community Network links. */
export const SITE = {
  name: "VOLTARC",
  shortName: "VOLTARC",
  domainName: "voltarc.codelove.in",
  tagline: "Instant-Play Cloud Arcade",
  description:
    "Play 40,000+ instant HTML5, 3D WebGL, puzzle, action, and mobile browser games with zero downloads. Pure dark & light theater mode, smart discovery, and cross-device play.",
  keywords: [
    "voltarc",
    "voltarc games",
    "free browser games",
    "instant play games online",
    "free html5 games",
    "3d webgl browser games",
    "play online games no download",
    "mobile browser games",
    "codelove games",
    "voltarc.codelove.in",
  ],
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://voltarc.codelove.in").replace(/\/$/, ""),
  email: "support@codelove.in",
  author: "Gowtham",
  authorUrl: "https://gowtham.codelove.in",
  publisher: "CodeLove",
  publisherUrl: "https://codelove.in",
  locale: "en_US",
  themeColor: "#000000",
} as const;

export const CODELOVE_NETWORK = {
  name: "CodeLove",
  url: "https://codelove.in",
  tools: [
    { name: "CodeLove Hub", url: "https://codelove.in", desc: "Free creator & developer tools" },
    { name: "Free 3D Games", url: "https://games.codelove.in", desc: "Browser 3D games by CodeLove" },
    { name: "Free 3D Models", url: "https://models.codelove.in", desc: "Free GLB & glTF 3D model library" },
    { name: "Satisfying Video Maker", url: "https://satisfying-video-maker.codelove.in", desc: "Browser physics & ASMR video studio" },
    { name: "Toolkit – Free Online Tools", url: "https://toolkit.codelove.in", desc: "Free online file & image converters" },
    { name: "Insta Downloader", url: "https://downloader.codelove.in", desc: "Instagram & Pinterest media saver" },
    { name: "Link in Bio", url: "https://linkinbio.codelove.in", desc: "Creator bio link builder" },
    { name: "Video to GIF", url: "https://videotogif.codelove.in", desc: "Convert & compress GIFs in browser" },
    { name: "Video to Images", url: "https://videotoimages.codelove.in", desc: "Extract frames & MP3 audio" },
    { name: "Video Cut", url: "https://videocut.codelove.in", desc: "Shorts cutter & clip splitter" },
    { name: "Free AI Video Maker", url: "https://videomaker.codelove.in", desc: "AI voice & talking cartoon videos" },
    { name: "UTubeFlow", url: "https://utubeflow.codelove.in", desc: "Free YouTube upload automation" },
    { name: "JavaPlay", url: "https://javaplay.codelove.in", desc: "Classic Java J2ME games online" },
    { name: "Webly – Website Tools", url: "https://webly.codelove.in", desc: "Free website tools: analytics, SEO audit & site checks" },
    { name: "Minisites – Small Website", url: "https://minisites.codelove.in", desc: "Free small website builder" },
    { name: "Noise Remover", url: "https://noiseremover.codelove.in", desc: "Free AI noise remover & audio tools" },
    { name: "Audio to Text", url: "https://audiototext.codelove.in", desc: "Free audio & video to text with timestamps: Tamil, Tanglish, English" },
    { name: "Audio Translator", url: "https://audiotranslator.codelove.in", desc: "Free Tamil audio & video to English text, subtitles and voice" },
    { name: "CodeLove Apps", url: "https://apps.codelove.in", desc: "Free Android apps & games" },
    { name: "Gowtham Portfolio", url: "https://gowtham.codelove.in", desc: "Creative developer portfolio" },
  ],
} as const;

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Prefix an internal asset path with NEXT_PUBLIC_BASE_PATH when hosted under a subpath. */
export function withBasePath(path: string): string {
  if (!path.startsWith("/")) return path;
  return `${BASE_PATH}${path}`;
}

/** Build an absolute canonical URL for SEO metadata and sitemaps. */
export function absoluteUrl(path = "/"): string {
  return new URL(path, `${SITE.url}/`).toString();
}
