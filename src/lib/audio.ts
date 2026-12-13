"use client";

/**
 * Unlocks WebAudio inside a user gesture handler before mounting or interacting with
 * cross-origin HTML5/WebGL game iframes (helps Chrome, Edge, and Safari audio autoplay).
 */
export function unlockBrowserAudio(): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 300);
  } catch {
    // Ignore restricted audio environments
  }
}

/**
 * Ensures the embedded iframe allow attribute always includes autoplay and speaker-selection
 * permissions without stripping existing Playgama permissions.
 */
export function normalizeGameAllow(allow: string): string {
  const required = [
    "autoplay",
    "fullscreen",
    "speaker-selection",
    "encrypted-media",
    "picture-in-picture",
    "storage-access",
  ];
  const parts = allow
    .split(";")
    .map((p) => p.trim())
    .filter(Boolean);
  const existing = new Set(parts.map((p) => p.toLowerCase()));
  for (const token of required) {
    if (!existing.has(token)) {
      parts.push(token);
    }
  }
  return parts.join("; ");
}
