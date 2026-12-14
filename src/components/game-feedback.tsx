"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  Heart,
  ImagePlus,
  MessageSquare,
  Pencil,
  Reply,
  Send,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from "lucide-react";

const PROJECT = "codelove-analytics";
const API_KEY = "AIzaSyDxvgBOnJBPpUNgoYk_8Dpk85ahxMrqv5I";
const BASE_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const SITE_HOST = "voltarc.codelove.in";

export type FeedbackCategory = "feedback" | "suggestion" | "bug" | "question";

interface ReplyItem {
  id: string;
  name: string;
  isAuthor: boolean;
  message: string;
  images: string[];
  ownerHash: string;
  rev: number;
  createdMs: number;
}

interface FeedbackItem {
  id: string;
  name: string;
  category: FeedbackCategory;
  topic: string;
  rating: number;
  message: string;
  images: string[];
  page: string;
  vid: string;
  ownerHash: string;
  rev: number;
  votes: number;
  replyCount: number;
  pinned: boolean;
  status: "open" | "replied" | "planned" | "done";
  createdMs: number;
  reply: string;
  replyBy: string;
  repliedMs: number;
}

const CAT_LABELS: Record<FeedbackCategory, { label: string; badge: string }> = {
  feedback: { label: "Review", badge: "bg-indigo-500/15 text-indigo-300 border-indigo-400/20" },
  suggestion: { label: "Tip / Idea", badge: "bg-emerald-500/15 text-emerald-300 border-emerald-400/20" },
  bug: { label: "Bug", badge: "bg-rose-500/15 text-rose-300 border-rose-400/20" },
  question: { label: "Question", badge: "bg-amber-500/15 text-amber-300 border-amber-400/20" },
};

function genId(prefix = "m"): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
}

function getVid(): string {
  try {
    let v = localStorage.getItem("cl_vid") || "";
    if (!v) {
      v = genId("v");
      localStorage.setItem("cl_vid", v);
    }
    return v;
  } catch {
    return "anon";
  }
}

function getAuthorSecret(): string {
  try {
    let s = localStorage.getItem("cl_comm_secret_v1") || "";
    if (!/^[a-f0-9]{32,64}$/.test(s)) {
      const arr = new Uint8Array(24);
      crypto.getRandomValues(arr);
      s = Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem("cl_comm_secret_v1", s);
    }
    return s;
  } catch {
    return "";
  }
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto === "undefined" || !crypto.subtle) return "";
  const data = new TextEncoder().encode(input);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function makeProof(docId: string, rev: number): Promise<string> {
  return sha256Hex(`${getAuthorSecret()}:${docId}:${rev}`);
}

async function makeOwnerHash(docId: string, rev: number): Promise<string> {
  const proof = await makeProof(docId, rev);
  return proof ? sha256Hex(proof) : "";
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

function relTime(ms: number): string {
  if (!ms) return "just now";
  const diff = Math.max(0, Date.now() - ms);
  const s = Math.floor(diff / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(ms).toLocaleDateString();
}

function parseRating(topic: string): number {
  const m = topic.match(/^★([1-5])\b/);
  return m ? Number(m[1]) : 0;
}

function formatTopic(rating: number, gameTitle: string): string {
  const cleanTitle = gameTitle.replace(/\s+/g, " ").trim();
  const prefix = rating >= 1 && rating <= 5 ? `★${rating} · ` : "";
  return `${prefix}${cleanTitle}`.slice(0, 60);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseDoc(doc: any): FeedbackItem | null {
  if (!doc?.name || !doc?.fields) return null;
  const f = doc.fields;
  const str = (k: string, d = "") => (typeof f[k]?.stringValue === "string" ? f[k].stringValue : d);
  const num = (k: string, d = 0) => (f[k]?.integerValue != null ? Number(f[k].integerValue) : d);
  const bool = (k: string, d = false) => (typeof f[k]?.booleanValue === "boolean" ? f[k].booleanValue : d);
  const ts = (k: string) => (f[k]?.timestampValue ? Date.parse(f[k].timestampValue) : 0);
  const imgs: string[] = Array.isArray(f.images?.arrayValue?.values)
    ? f.images.arrayValue.values
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((v: any) => (typeof v?.stringValue === "string" ? v.stringValue : ""))
        .filter((s: string) => s.startsWith("data:image/"))
    : [];
  const rawCat = str("category", "feedback");
  const category: FeedbackCategory =
    rawCat === "suggestion" || rawCat === "bug" || rawCat === "question" ? rawCat : "feedback";
  const rawStatus = str("status", "open");
  const status =
    rawStatus === "replied" || rawStatus === "planned" || rawStatus === "done" ? rawStatus : "open";
  const topic = str("topic");
  return {
    id: doc.name.split("/").pop() || "",
    name: str("name", "Player"),
    category,
    topic,
    rating: parseRating(topic),
    message: str("message"),
    images: imgs,
    page: str("page"),
    vid: str("vid"),
    ownerHash: str("ownerHash"),
    rev: num("rev", 0),
    votes: num("votes", 0),
    replyCount: num("replyCount", 0),
    pinned: bool("pinned"),
    status,
    createdMs: ts("createdAt") || Date.now(),
    reply: str("reply"),
    replyBy: str("replyBy", "Gowtham"),
    repliedMs: ts("repliedAt"),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseReplyDoc(doc: any): ReplyItem | null {
  if (!doc?.name || !doc?.fields) return null;
  const f = doc.fields;
  const str = (k: string, d = "") => (typeof f[k]?.stringValue === "string" ? f[k].stringValue : d);
  const num = (k: string, d = 0) => (f[k]?.integerValue != null ? Number(f[k].integerValue) : d);
  const bool = (k: string, d = false) => (typeof f[k]?.booleanValue === "boolean" ? f[k].booleanValue : d);
  const ts = (k: string) => (f[k]?.timestampValue ? Date.parse(f[k].timestampValue) : 0);
  const imgs: string[] = Array.isArray(f.images?.arrayValue?.values)
    ? f.images.arrayValue.values
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((v: any) => (typeof v?.stringValue === "string" ? v.stringValue : ""))
        .filter((s: string) => s.startsWith("data:image/"))
    : [];
  return {
    id: doc.name.split("/").pop() || "",
    name: str("name", "Player"),
    isAuthor: bool("isAuthor"),
    message: str("message"),
    images: imgs,
    ownerHash: str("ownerHash"),
    rev: num("rev", 0),
    createdMs: ts("createdAt") || Date.now(),
  };
}

function fsImagesField(imgs: string[]) {
  return {
    arrayValue: imgs.length ? { values: imgs.map((s) => ({ stringValue: s })) } : {},
  };
}

async function compressImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Only image files are supported.");
  if (file.size > 6 * 1024 * 1024) throw new Error("Image must be under 6 MB.");
  const bitmap = await createImageBitmap(file);
  const maxDim = 900;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  let dataUrl = canvas.toDataURL("image/webp", 0.78);
  if (dataUrl.length > 145000) dataUrl = canvas.toDataURL("image/jpeg", 0.72);
  if (dataUrl.length > 180000) throw new Error("Screenshot is too large after compression.");
  return dataUrl;
}

export interface GameFeedbackProps {
  gameSlug: string;
  gameTitle: string;
}

export function GameFeedback({ gameSlug, gameTitle }: GameFeedbackProps) {
  const [mounted, setMounted] = useState(false);
  const [gamePath, setGamePath] = useState(`/game/${gameSlug}/`);
  useEffect(() => {
    setMounted(true);
  }, []);
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [repliesByMsg, setRepliesByMsg] = useState<Record<string, ReplyItem[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [category, setCategory] = useState<FeedbackCategory>("feedback");
  const [message, setMessage] = useState("");
  const [postImgs, setPostImgs] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitNotice, setSubmitNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const [filterCat, setFilterCat] = useState<"all" | "rated" | FeedbackCategory>("all");
  const [sortBy, setSortBy] = useState<"newest" | "liked" | "highest">("newest");

  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [quickLiked, setQuickLiked] = useState(false);
  const [quickLiking, setQuickLiking] = useState(false);
  const [mineIds, setMineIds] = useState<string[]>([]);
  const [ownedMsgs, setOwnedMsgs] = useState<Record<string, boolean>>({});
  const [ownedReplies, setOwnedReplies] = useState<Record<string, boolean>>({});

  const [openReplyId, setOpenReplyId] = useState<string | null>(null);
  const [expandedThreads, setExpandedThreads] = useState<Record<string, boolean>>({});
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [replyName, setReplyName] = useState("");
  const [replyImgs, setReplyImgs] = useState<Record<string, string[]>>({});
  const [replySending, setReplySending] = useState<Record<string, boolean>>({});
  const [replyErr, setReplyErr] = useState<Record<string, string>>({});

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMsg, setEditMsg] = useState("");
  const [editRating, setEditRating] = useState(5);
  const [editSaving, setEditSaving] = useState(false);

  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!sortOpen) return;
    const onDown = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSortOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [sortOpen]);

  // Determine exact canonical path (/game/<slug>/ on dedicated pages, or /play/?g=... when played via dynamic loader).
  useEffect(() => {
    if (typeof window === "undefined") return;
    const p = window.location.pathname || `/game/${gameSlug}/`;
    if (p.startsWith("/play") && window.location.search) {
      setGamePath(`/play/${window.location.search.slice(0, 80)}`);
    } else {
      setGamePath(`/game/${gameSlug}/`);
    }
  }, [gameSlug]);

  useEffect(() => {
    setMineIds(readJson<string[]>(`cl_comm_mine_${SITE_HOST}`, []));
    setLikedIds(readJson<string[]>("cl_comm_votes", []));
    setQuickLiked(Boolean(readJson<boolean>(`cl_game_liked_${gameSlug}`, false)));
    try {
      const saved = localStorage.getItem("cl_comm_name");
      if (saved) {
        setName(saved);
        setReplyName(saved);
      }
    } catch {
      /* ignore */
    }
  }, [gameSlug]);

  async function fetchReplies(msgId: string) {
    try {
      const res = await fetch(`${BASE_URL}/community/${encodeURIComponent(msgId)}:runQuery?key=${API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: "replies" }],
            where: {
              fieldFilter: {
                field: { fieldPath: "hidden" },
                op: "EQUAL",
                value: { booleanValue: false },
              },
            },
            limit: 100,
          },
        }),
      });
      if (!res.ok) return;
      const rows = await res.json();
      const parsed: ReplyItem[] = [];
      for (const r of rows) {
        if (r?.document) {
          const item = parseReplyDoc(r.document);
          if (item) parsed.push(item);
        }
      }
      parsed.sort((a, b) => a.createdMs - b.createdMs);
      setRepliesByMsg((prev) => ({ ...prev, [msgId]: parsed }));
    } catch {
      /* ignore */
    }
  }

  async function loadFeedback() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${BASE_URL}:runQuery?key=${API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: "community" }],
            where: {
              compositeFilter: {
                op: "AND",
                filters: [
                  {
                    fieldFilter: {
                      field: { fieldPath: "page" },
                      op: "EQUAL",
                      value: { stringValue: gamePath },
                    },
                  },
                  {
                    fieldFilter: {
                      field: { fieldPath: "hidden" },
                      op: "EQUAL",
                      value: { booleanValue: false },
                    },
                  },
                ],
              },
            },
            limit: 200,
          },
        }),
      });
      if (!res.ok) throw new Error(`Could not load game comments (${res.status}).`);
      const rows = await res.json();
      const parsed: FeedbackItem[] = [];
      for (const r of rows) {
        if (r?.document) {
          const m = parseDoc(r.document);
          if (m) parsed.push(m);
        }
      }
      parsed.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdMs - a.createdMs);
      setItems(parsed);
      // Pre-load public replies for threads with existing replies.
      await Promise.all(
        parsed
          .filter((m) => m.replyCount > 0)
          .slice(0, 30)
          .map((m) => fetchReplies(m.id))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load ratings and comments.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadFeedback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gamePath]);

  useEffect(() => {
    let alive = true;
    const mineSet = new Set(mineIds);
    const candidates = items.filter((m) => m.ownerHash && (mineSet.has(m.id) || ownedMsgs[m.id]));
    Promise.all(
      candidates.map(async (m) => [m.id, (await makeOwnerHash(m.id, m.rev)) === m.ownerHash] as const)
    ).then((pairs) => {
      if (!alive) return;
      const next: Record<string, boolean> = {};
      for (const [id, ok] of pairs) if (ok) next[id] = true;
      setOwnedMsgs(next);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, mineIds]);

  useEffect(() => {
    let alive = true;
    const allReplies = Object.values(repliesByMsg)
      .flat()
      .filter((r) => !r.isAuthor && r.ownerHash);
    Promise.all(
      allReplies.map(async (r) => [r.id, (await makeOwnerHash(r.id, r.rev)) === r.ownerHash] as const)
    ).then((pairs) => {
      if (!alive) return;
      const next: Record<string, boolean> = {};
      for (const [id, ok] of pairs) if (ok) next[id] = true;
      setOwnedReplies(next);
    });
    return () => {
      alive = false;
    };
  }, [repliesByMsg]);

  async function createComment(opts: {
    authorName: string;
    starRating: number;
    cat: FeedbackCategory;
    body: string;
    imgs: string[];
  }): Promise<FeedbackItem> {
    const id = genId("g");
    const vid = getVid();
    const ownerHash = await makeOwnerHash(id, 0);
    if (!ownerHash) throw new Error("Browser crypto unavailable for posting.");
    const cleanName = (opts.authorName.trim() || "Player").slice(0, 50);
    const topic = formatTopic(opts.starRating, gameTitle);
    const finalBody = opts.body.trim().slice(0, 1500);

    const res = await fetch(`${BASE_URL}:commit?key=${API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        writes: [
          {
            update: {
              name: `projects/${PROJECT}/databases/(default)/documents/community/${id}`,
              fields: {
                site: { stringValue: SITE_HOST },
                name: { stringValue: cleanName },
                category: { stringValue: opts.cat },
                topic: { stringValue: topic },
                message: { stringValue: finalBody },
                images: fsImagesField(opts.imgs),
                page: { stringValue: gamePath },
                vid: { stringValue: vid },
                ownerHash: { stringValue: ownerHash },
                rev: { integerValue: "0" },
                votes: { integerValue: "0" },
                replyCount: { integerValue: "0" },
                hidden: { booleanValue: false },
                pinned: { booleanValue: false },
                status: { stringValue: "open" },
              },
            },
            currentDocument: { exists: false },
            updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }],
          },
        ],
      }),
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || `Could not save comment (${res.status}).`);
    }

    try {
      localStorage.setItem("cl_comm_name", cleanName);
    } catch {
      /* ignore */
    }
    const nextMine = [id, ...mineIds.filter((x) => x !== id)].slice(0, 60);
    setMineIds(nextMine);
    writeJson(`cl_comm_mine_${SITE_HOST}`, nextMine);

    const created: FeedbackItem = {
      id,
      name: cleanName,
      category: opts.cat,
      topic,
      rating: opts.starRating,
      message: finalBody,
      images: opts.imgs,
      page: gamePath,
      vid,
      ownerHash,
      rev: 0,
      votes: 0,
      replyCount: 0,
      pinned: false,
      status: "open",
      createdMs: Date.now(),
      reply: "",
      replyBy: "",
      repliedMs: 0,
    };
    setItems((prev) => [created, ...prev]);
    return created;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitNotice(null);
    const trimmed = message.trim();
    const starToSend = category === "feedback" ? rating : 0;
    const bodyText =
      trimmed ||
      (starToSend > 0
        ? `Rated ${gameTitle} ${starToSend}/5 stars!`
        : postImgs.length > 0
        ? "Shared a screenshot"
        : "");
    if (!bodyText || bodyText.length < 3) {
      setSubmitNotice({ kind: "err", text: "Write a short comment or pick a star rating before posting." });
      return;
    }

    setSubmitting(true);
    try {
      await createComment({
        authorName: name,
        starRating: starToSend,
        cat: category,
        body: bodyText,
        imgs: postImgs,
      });
      setMessage("");
      setPostImgs([]);
      setSubmitNotice({
        kind: "ok",
        text: "Posted! Anyone on VOLTARC can now like or reply publicly, and it is synced to CodeLove Admin.",
      });
    } catch (err) {
      setSubmitNotice({
        kind: "err",
        text: err instanceof Error ? err.message : "Could not post your comment. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickLikeGame() {
    if (quickLiked || quickLiking) return;
    setQuickLiking(true);
    try {
      // If there is a top review we haven't upvoted yet, upvote it; otherwise create a 5-star quick like review.
      const unvoted = items.find((m) => !likedIds.includes(m.id));
      if (items.length > 0 && unvoted) {
        await handleUpvote(unvoted.id);
      } else {
        await createComment({
          authorName: name || "Player",
          starRating: 5,
          cat: "feedback",
          body: `Liked ${gameTitle} ♥ — fun instant browser game!`,
          imgs: [],
        });
      }
      setQuickLiked(true);
      writeJson(`cl_game_liked_${gameSlug}`, true);
    } catch (err) {
      setSubmitNotice({
        kind: "err",
        text: err instanceof Error ? err.message : "Could not record your like right now.",
      });
    } finally {
      setQuickLiking(false);
    }
  }

  async function handleUpvote(id: string) {
    if (likedIds.includes(id)) return;
    const next = [...likedIds, id];
    setLikedIds(next);
    writeJson("cl_comm_votes", next);
    setItems((prev) => prev.map((m) => (m.id === id ? { ...m, votes: m.votes + 1 } : m)));

    try {
      await fetch(`${BASE_URL}:commit?key=${API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          writes: [
            {
              update: {
                name: `projects/${PROJECT}/databases/(default)/documents/community/${id}`,
                fields: {},
              },
              currentDocument: { exists: true },
              updateTransforms: [{ fieldPath: "votes", increment: { integerValue: "1" } }],
            },
          ],
        }),
      });
    } catch {
      /* optimistic state already updated */
    }
  }

  async function handleReplySubmit(e: React.FormEvent, msgId: string) {
    e.preventDefault();
    setReplyErr((p) => ({ ...p, [msgId]: "" }));
    const cleanName = (replyName.trim() || name.trim() || "Player").slice(0, 50);
    const rawMsg = (replyText[msgId] || "").trim();
    const imgs = replyImgs[msgId] || [];
    if (!rawMsg && imgs.length === 0) {
      setReplyErr((p) => ({ ...p, [msgId]: "Write a reply or attach an image." }));
      return;
    }
    const finalMsg = (rawMsg || "Shared an image").slice(0, 1500);
    setReplySending((p) => ({ ...p, [msgId]: true }));
    const rid = genId("r");
    const vid = getVid();

    try {
      const ownerHash = await makeOwnerHash(rid, 0);
      if (!ownerHash) throw new Error("Browser crypto unavailable.");
      const res = await fetch(`${BASE_URL}:commit?key=${API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          writes: [
            {
              update: {
                name: `projects/${PROJECT}/databases/(default)/documents/community/${msgId}/replies/${rid}`,
                fields: {
                  site: { stringValue: SITE_HOST },
                  name: { stringValue: cleanName },
                  isAuthor: { booleanValue: false },
                  message: { stringValue: finalMsg },
                  images: fsImagesField(imgs),
                  vid: { stringValue: vid },
                  ownerHash: { stringValue: ownerHash },
                  rev: { integerValue: "0" },
                  hidden: { booleanValue: false },
                },
              },
              currentDocument: { exists: false },
              updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }],
            },
            {
              update: {
                name: `projects/${PROJECT}/databases/(default)/documents/community/${msgId}`,
                fields: {},
              },
              currentDocument: { exists: true },
              updateTransforms: [{ fieldPath: "replyCount", increment: { integerValue: "1" } }],
            },
          ],
        }),
      });
      if (!res.ok) throw new Error(`Could not post reply (${res.status}).`);
      try {
        localStorage.setItem("cl_comm_name", cleanName);
      } catch {
        /* ignore */
      }
      setRepliesByMsg((prev) => ({
        ...prev,
        [msgId]: [
          ...(prev[msgId] || []),
          { id: rid, name: cleanName, isAuthor: false, message: finalMsg, images: imgs, ownerHash, rev: 0, createdMs: Date.now() },
        ],
      }));
      setItems((prev) => prev.map((m) => (m.id === msgId ? { ...m, replyCount: m.replyCount + 1 } : m)));
      setReplyText((p) => ({ ...p, [msgId]: "" }));
      setReplyImgs((p) => ({ ...p, [msgId]: [] }));
      setOpenReplyId(null);
      setExpandedThreads((p) => ({ ...p, [msgId]: true }));
    } catch (err) {
      setReplyErr((p) => ({ ...p, [msgId]: err instanceof Error ? err.message : "Could not send reply." }));
    } finally {
      setReplySending((p) => ({ ...p, [msgId]: false }));
    }
  }

  async function handleSaveEdit(m: FeedbackItem) {
    const cleanMsg = editMsg.trim();
    if (cleanMsg.length < 3) return;
    setEditSaving(true);
    try {
      const editProof = m.ownerHash ? await makeProof(m.id, m.rev) : getVid();
      const nextRev = m.rev + 1;
      const nextHash = await makeOwnerHash(m.id, nextRev);
      if (!editProof || !nextHash) throw new Error("Browser proof unavailable.");
      const nextTopic = formatTopic(editRating, gameTitle);
      const res = await fetch(`${BASE_URL}:commit?key=${API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          writes: [
            {
              update: {
                name: `projects/${PROJECT}/databases/(default)/documents/community/${m.id}`,
                fields: {
                  category: { stringValue: m.category },
                  topic: { stringValue: nextTopic },
                  message: { stringValue: cleanMsg.slice(0, 1500) },
                  images: fsImagesField(m.images),
                  ownerHash: { stringValue: nextHash },
                  rev: { integerValue: String(nextRev) },
                  editProof: { stringValue: editProof },
                },
              },
              updateMask: {
                fieldPaths: ["category", "topic", "message", "images", "ownerHash", "rev", "editProof"],
              },
              currentDocument: { exists: true },
              updateTransforms: [{ fieldPath: "editedAt", setToServerValue: "REQUEST_TIME" }],
            },
          ],
        }),
      });
      if (!res.ok) throw new Error(`Could not save changes (${res.status}).`);
      setItems((prev) =>
        prev.map((x) =>
          x.id === m.id
            ? { ...x, topic: nextTopic, rating: editRating, message: cleanMsg.slice(0, 1500), ownerHash: nextHash, rev: nextRev }
            : x
        )
      );
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update comment.");
    } finally {
      setEditSaving(false);
    }
  }

  async function handleDeleteMessage(m: FeedbackItem) {
    try {
      const editProof = m.ownerHash ? await makeProof(m.id, m.rev) : getVid();
      if (!editProof) return;
      const res = await fetch(`${BASE_URL}:commit?key=${API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          writes: [
            {
              update: {
                name: `projects/${PROJECT}/databases/(default)/documents/community/${m.id}`,
                fields: {
                  hidden: { booleanValue: true },
                  deletedByOwner: { booleanValue: true },
                  editProof: { stringValue: editProof },
                },
              },
              updateMask: { fieldPaths: ["hidden", "deletedByOwner", "editProof"] },
              currentDocument: { exists: true },
            },
          ],
        }),
      });
      if (!res.ok) return;
      setItems((prev) => prev.filter((x) => x.id !== m.id));
    } catch {
      /* ignore */
    }
  }

  async function handleDeleteReply(msgId: string, r: ReplyItem) {
    try {
      const editProof = await makeProof(r.id, r.rev);
      if (!editProof) return;
      const res = await fetch(`${BASE_URL}:commit?key=${API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          writes: [
            {
              update: {
                name: `projects/${PROJECT}/databases/(default)/documents/community/${msgId}/replies/${r.id}`,
                fields: {
                  hidden: { booleanValue: true },
                  deletedByOwner: { booleanValue: true },
                  editProof: { stringValue: editProof },
                },
              },
              updateMask: { fieldPaths: ["hidden", "deletedByOwner", "editProof"] },
              currentDocument: { exists: true },
            },
          ],
        }),
      });
      if (!res.ok) return;
      setRepliesByMsg((prev) => ({
        ...prev,
        [msgId]: (prev[msgId] || []).filter((x) => x.id !== r.id),
      }));
    } catch {
      /* ignore */
    }
  }

  async function handleImagePick(files: FileList | null, target: "post" | string) {
    if (!files || !files.length) return;
    try {
      const urls = await Promise.all(Array.from(files).slice(0, 2).map(compressImage));
      if (target === "post") {
        setPostImgs((prev) => [...prev, ...urls].slice(0, 2));
      } else {
        setReplyImgs((prev) => ({ ...prev, [target]: [...(prev[target] || []), ...urls].slice(0, 2) }));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not attach image.";
      if (target === "post") setSubmitNotice({ kind: "err", text: msg });
      else setReplyErr((p) => ({ ...p, [target]: msg }));
    }
  }

  const stats = useMemo(() => {
    const rated = items.filter((m) => m.rating >= 1 && m.rating <= 5);
    const totalStars = rated.reduce((s, m) => s + m.rating, 0);
    const avg = rated.length ? totalStars / rated.length : 0;
    const totalLikes = items.reduce((s, m) => s + m.votes + (m.rating >= 4 ? 1 : 0), 0);
    const dist = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: rated.filter((m) => m.rating === star).length,
    }));
    return { ratedCount: rated.length, avg, totalLikes, totalComments: items.length, dist };
  }, [items]);

  const visibleItems = useMemo(() => {
    const filtered = items.filter((m) => {
      if (filterCat === "rated") return m.rating > 0;
      if (filterCat !== "all" && m.category !== filterCat) return false;
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (a.pinned !== b.pinned) return Number(b.pinned) - Number(a.pinned);
      if (sortBy === "liked") return b.votes - a.votes || b.createdMs - a.createdMs;
      if (sortBy === "highest") return b.rating - a.rating || b.votes - a.votes || b.createdMs - a.createdMs;
      return b.createdMs - a.createdMs;
    });
  }, [items, filterCat, sortBy]);

  const activeStar = hoverRating || rating;

  if (!mounted) {
    return (
      <section
        id="game-reviews"
        aria-labelledby="game-reviews-heading"
        className="rounded-[28px] border border-line bg-surface p-5 sm:p-8"
      >
        <h2 id="game-reviews-heading" className="text-xl sm:text-2xl font-extrabold text-ink tracking-tight">
          {gameTitle} — Ratings &amp; Comments
        </h2>
        <p className="mt-1 text-sm text-ink-2">
          Rate this game, drop a like, or join the public conversation.
        </p>
      </section>
    );
  }

  const sortOptions: { id: "newest" | "liked" | "highest"; label: string }[] = [
    { id: "newest", label: "Newest" },
    { id: "liked", label: "Most Liked" },
    { id: "highest", label: "Highest Rated" },
  ];
  const activeSortLabel = sortOptions.find((o) => o.id === sortBy)?.label || "Newest";

  return (
    <section
      id="game-reviews"
      aria-labelledby="game-reviews-heading"
      className="rounded-[28px] border border-line bg-surface p-5 sm:p-8 space-y-6"
    >
      {/* Header & Aggregate Rating / Likes Summary */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-line pb-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/10 border border-amber-400/25 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-500 dark:text-amber-300">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            Player Ratings, Likes & Public Discussion
          </div>
          <h2 id="game-reviews-heading" className="text-xl sm:text-2xl font-extrabold text-ink tracking-tight">
            {gameTitle} — Ratings & Comments
          </h2>
          <p className="text-sm text-ink-2">
            Rate this game, drop a like, or join the public conversation. Anyone can reply publicly!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-elevated px-4 py-3">
            <div className="text-3xl font-black text-amber-400 tabular-nums">
              {stats.ratedCount ? stats.avg.toFixed(1) : "—"}
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`h-4 w-4 ${
                      s <= Math.round(stats.avg) ? "fill-amber-400 text-amber-400" : "text-ink-3/40"
                    }`}
                  />
                ))}
              </div>
              <div className="text-xs text-ink-2">
                {stats.ratedCount} {stats.ratedCount === 1 ? "rating" : "ratings"} · {stats.totalComments} comments
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleQuickLikeGame}
            disabled={quickLiked || quickLiking}
            className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold transition ${
              quickLiked
                ? "border-[#FF1E42]/50 bg-[#FF1E42]/15 text-[#FF1E42]"
                : "border-line bg-elevated text-ink hover:border-[#FF1E42]/50 hover:bg-[#FF1E42]/10"
            }`}
          >
            <Heart className={`h-4 w-4 ${quickLiked ? "fill-[#FF1E42] text-[#FF1E42]" : "text-[#FF1E42]"}`} />
            <span>{quickLiked ? "Liked!" : quickLiking ? "Saving..." : "Like Game"}</span>
            <span className="rounded-full bg-canvas px-2 py-0.5 text-xs text-ink-2 tabular-nums">
              {stats.totalLikes}
            </span>
          </button>
        </div>
      </div>

      {/* Interactive Rate & Comment Form + Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-4 rounded-2xl border border-line bg-elevated p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-2">Your Rating:</span>
              <div className="flex items-center gap-1" onMouseLeave={() => setHoverRating(0)}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-label={`Rate ${s} out of 5 stars`}
                    onMouseEnter={() => setHoverRating(s)}
                    onClick={() => setRating(s)}
                    className="p-1 transition hover:scale-110"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        s <= activeStar ? "fill-amber-400 text-amber-400" : "text-ink-3/40"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <span className="text-xs font-semibold text-amber-500 dark:text-amber-300">{rating}/5</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(CAT_LABELS) as FeedbackCategory[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setCategory(k)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold border transition ${
                    category === k
                      ? "border-[#FF1E42] bg-[#FF1E42]/15 text-ink"
                      : "border-line bg-surface text-ink-2 hover:text-ink"
                  }`}
                >
                  {CAT_LABELS[k].label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={50}
              placeholder="Your name (optional)"
              className="sm:col-span-1 rounded-xl border border-line-strong bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3 focus:border-[#FF1E42] focus:outline-none"
            />
            <div className="sm:col-span-2 flex items-center gap-2 text-xs text-ink-2">
              <span>Posting publicly on VOLTARC for</span>
              <span className="truncate font-semibold text-ink">{gameTitle}</span>
            </div>
          </div>

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={1500}
            rows={3}
            placeholder="Share your review, high score tip, bug report, or question..."
            className="w-full rounded-xl border border-line-strong bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3 focus:border-[#FF1E42] focus:outline-none"
          />

          {postImgs.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {postImgs.map((src, idx) => (
                <div key={idx} className="relative h-16 w-20 overflow-hidden rounded-lg border border-line-strong">
                  <img src={src} alt="Attached screenshot" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    aria-label="Remove image"
                    onClick={() => setPostImgs((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute right-1 top-1 rounded-full bg-black/75 p-0.5 text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <input
                ref={imgInputRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => void handleImagePick(e.target.files, "post")}
              />
              <button
                type="button"
                onClick={() => imgInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink-2 hover:text-ink hover:border-line-strong"
              >
                <ImagePlus className="h-4 w-4" />
                Add Screenshot
              </button>
              <span className="text-xs text-ink-3">{message.length}/1500</span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full bg-[#FF1E42] px-5 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-[#FF1E42]/25 hover:bg-[#FF3355] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Posting..." : "Post Rating & Comment"}
            </button>
          </div>

          {submitNotice && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                submitNotice.kind === "ok"
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-200 border border-emerald-400/25"
                  : "bg-rose-500/15 text-rose-600 dark:text-rose-200 border border-rose-400/25"
              }`}
            >
              {submitNotice.text}
            </div>
          )}
        </form>

        {/* Rating breakdown */}
        <div className="lg:col-span-4 rounded-2xl border border-line bg-elevated p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-ink-2">Rating Breakdown</div>
            {stats.dist.map(({ star, count }) => {
              const pct = stats.ratedCount ? Math.round((count / stats.ratedCount) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-2.5 text-xs">
                  <span className="w-8 font-bold text-amber-500 dark:text-amber-300">{star}★</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-canvas">
                    <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-7 text-right text-ink-2 tabular-nums">{count}</span>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] leading-relaxed text-ink-3">
            All comments, star ratings, likes, and replies sync live with CodeLove Admin so Gowtham &amp; players can respond directly.
          </p>
        </div>
      </div>

      {/* Filters & Custom Sort Dropdown */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: `All (${items.length})` },
            { id: "rated", label: `★ Rated (${stats.ratedCount})` },
            { id: "suggestion", label: "Tips" },
            { id: "bug", label: "Bugs" },
            { id: "question", label: "Questions" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterCat(tab.id as typeof filterCat)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition ${
                filterCat === tab.id
                  ? "border-line-strong bg-elevated text-ink"
                  : "border-line bg-surface text-ink-2 hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Custom VOLTARC Dropdown */}
        <div ref={sortRef} className="relative">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={sortOpen}
            aria-label="Sort comments"
            onClick={() => setSortOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-elevated px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-[#FF1E42]/60"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-[#FF1E42]" />
            <span>Sort: {activeSortLabel}</span>
            <ChevronDown className={`h-3.5 w-3.5 text-ink-3 transition-transform duration-150 ${sortOpen ? "rotate-180" : ""}`} />
          </button>

          {sortOpen && (
            <div
              role="listbox"
              aria-label="Sort comments"
              className="absolute right-0 z-30 mt-2 w-48 overflow-hidden rounded-2xl border border-line-strong bg-surface p-1.5 shadow-2xl"
            >
              {sortOptions.map((opt) => {
                const active = sortBy === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setSortBy(opt.id);
                      setSortOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                      active
                        ? "bg-[#FF1E42]/15 text-[#FF1E42]"
                        : "text-ink-2 hover:bg-elevated hover:text-ink"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {active && <Check className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Comments Feed */}
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-500 dark:text-rose-200">{error}</div>
      )}

      {loading ? (
        <div className="py-8 text-center text-sm text-ink-2">Loading player ratings &amp; comments...</div>
      ) : visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-elevated/60 p-8 text-center space-y-2">
          <MessageSquare className="mx-auto h-7 w-7 text-ink-3" />
          <p className="text-sm font-semibold text-ink">No comments yet for {gameTitle}</p>
          <p className="text-xs text-ink-2">Be the first to rate this game or leave a tip for other players!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleItems.map((m) => {
            const cat = CAT_LABELS[m.category] || CAT_LABELS.feedback;
            const replies = repliesByMsg[m.id] || [];
            const hasReplyThread = Boolean(m.reply) || replies.length > 0 || m.replyCount > 0;
            const showThread = expandedThreads[m.id] ?? true;
            const isMine = Boolean(ownedMsgs[m.id]) || mineIds.includes(m.id);
            const hasLiked = likedIds.includes(m.id);

            return (
              <article
                key={m.id}
                className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
                  m.pinned ? "border-amber-400/40 bg-amber-500/5" : "border-line bg-elevated"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-ink">{m.name}</span>
                    <span className="text-xs text-ink-3">{relTime(m.createdMs)}</span>
                    {m.rating > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 border border-amber-400/25 px-2.5 py-0.5 text-xs font-bold text-amber-500 dark:text-amber-300">
                        {Array.from({ length: m.rating }).map((_, i) => (
                          <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />
                        ))}
                        <span>{m.rating}/5</span>
                      </span>
                    )}
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cat.badge}`}>
                      {cat.label}
                    </span>
                    {m.status !== "open" && (
                      <span className="rounded-full bg-emerald-500/15 border border-emerald-400/25 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                        {m.status === "replied" ? "Author Replied" : m.status}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleUpvote(m.id)}
                      disabled={hasLiked}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        hasLiked
                          ? "border-[#FF1E42]/45 bg-[#FF1E42]/15 text-[#FF1E42]"
                          : "border-line bg-surface text-ink-2 hover:border-[#FF1E42]/45 hover:text-ink"
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${hasLiked ? "fill-[#FF1E42] text-[#FF1E42]" : ""}`} />
                      <span className="tabular-nums">{m.votes}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setOpenReplyId(openReplyId === m.id ? null : m.id);
                        if (!repliesByMsg[m.id] && m.replyCount > 0) void fetchReplies(m.id);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-ink-2 hover:border-line-strong hover:text-ink"
                    >
                      <Reply className="h-3.5 w-3.5" />
                      Reply ({replies.length || m.replyCount})
                    </button>

                    {isMine && (
                      <>
                        <button
                          type="button"
                          aria-label="Edit comment"
                          onClick={() => {
                            setEditingId(editingId === m.id ? null : m.id);
                            setEditMsg(m.message);
                            setEditRating(m.rating || 5);
                          }}
                          className="rounded-full border border-line bg-surface p-1.5 text-ink-3 hover:text-ink"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete comment"
                          onClick={() => void handleDeleteMessage(m)}
                          className="rounded-full border border-line bg-surface p-1.5 text-ink-3 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {editingId === m.id ? (
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setEditRating(s)}
                          className="p-0.5"
                        >
                          <Star
                            className={`h-4 w-4 ${
                              s <= editRating ? "fill-amber-400 text-amber-400" : "text-ink-3/40"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <textarea
                      value={editMsg}
                      onChange={(e) => setEditMsg(e.target.value)}
                      rows={3}
                      className="w-full rounded-xl border border-line-strong bg-canvas p-3 text-sm text-ink"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={editSaving}
                        onClick={() => void handleSaveEdit(m)}
                        className="rounded-full bg-[#FF1E42] px-4 py-1.5 text-xs font-bold text-white"
                      >
                        {editSaving ? "Saving..." : "Save"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-full border border-line px-4 py-1.5 text-xs font-semibold text-ink-2"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm leading-relaxed text-ink whitespace-pre-wrap">{m.message}</p>
                )}

                {m.images.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {m.images.map((src, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setLightboxSrc(src)}
                        className="h-20 w-28 overflow-hidden rounded-xl border border-line-strong hover:opacity-90"
                      >
                        <img src={src} alt="Player screenshot" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Public Replies Thread */}
                {hasReplyThread && showThread && (
                  <div className="mt-3 space-y-2.5 border-l-2 border-line-strong pl-4">
                    {m.reply && (
                      <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3 space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-bold text-emerald-600 dark:text-emerald-300">{m.replyBy || "Gowtham"}</span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-200">
                            <ShieldCheck className="h-3 w-3" /> Author
                          </span>
                          {m.repliedMs > 0 && <span className="text-ink-3">{relTime(m.repliedMs)}</span>}
                        </div>
                        <p className="text-xs sm:text-sm text-ink whitespace-pre-wrap">{m.reply}</p>
                      </div>
                    )}

                    {replies.map((r) => (
                      <div
                        key={r.id}
                        className={`rounded-xl border p-3 space-y-1.5 ${
                          r.isAuthor
                            ? "border-emerald-400/25 bg-emerald-500/10"
                            : "border-line bg-surface"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <span className={`font-bold ${r.isAuthor ? "text-emerald-600 dark:text-emerald-300" : "text-ink"}`}>
                              {r.isAuthor ? "Gowtham" : r.name}
                            </span>
                            {r.isAuthor && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-200">
                                <ShieldCheck className="h-3 w-3" /> Author
                              </span>
                            )}
                            <span className="text-ink-3">{relTime(r.createdMs)}</span>
                          </div>

                          {!r.isAuthor && ownedReplies[r.id] && (
                            <button
                              type="button"
                              aria-label="Delete reply"
                              onClick={() => void handleDeleteReply(m.id, r)}
                              className="text-ink-3 hover:text-rose-500"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-ink whitespace-pre-wrap">{r.message}</p>
                        {r.images.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {r.images.map((src, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setLightboxSrc(src)}
                                className="h-16 w-24 overflow-hidden rounded-lg border border-line-strong"
                              >
                                <img src={src} alt="Reply screenshot" className="h-full w-full object-cover" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Inline Public Reply Composer */}
                {openReplyId === m.id && (
                  <form
                    onSubmit={(e) => void handleReplySubmit(e, m.id)}
                    className="mt-3 space-y-2.5 rounded-xl border border-line bg-canvas p-3"
                  >
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={replyName}
                        onChange={(e) => setReplyName(e.target.value)}
                        maxLength={50}
                        placeholder="Your name (optional)"
                        className="sm:w-44 rounded-lg border border-line bg-elevated px-3 py-1.5 text-xs text-ink placeholder:text-ink-3 focus:border-[#FF1E42] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={replyText[m.id] || ""}
                        onChange={(e) => setReplyText((p) => ({ ...p, [m.id]: e.target.value }))}
                        maxLength={1500}
                        placeholder={`Reply publicly to ${m.name}...`}
                        className="flex-1 rounded-lg border border-line bg-elevated px-3 py-1.5 text-xs text-ink placeholder:text-ink-3 focus:border-[#FF1E42] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={Boolean(replySending[m.id])}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#FF1E42] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#FF3355] disabled:opacity-50"
                      >
                        <Send className="h-3 w-3" />
                        {replySending[m.id] ? "Sending..." : "Send"}
                      </button>
                    </div>
                    {replyErr[m.id] && <p className="text-xs text-rose-500 dark:text-rose-300">{replyErr[m.id]}</p>}
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}

      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxSrc(null)}
        >
          <button
            type="button"
            aria-label="Close image preview"
            onClick={() => setLightboxSrc(null)}
            className="fixed right-5 top-5 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxSrc}
            alt="Full screenshot"
            className="max-h-[88vh] max-w-[92vw] rounded-2xl object-contain"
          />
        </div>
      )}
    </section>
  );
}
