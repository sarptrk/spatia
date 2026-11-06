"use client";

// Shared state for the architect side (mobile app + desktop studio).
// Saved in localStorage, and synced between tabs, so an issue tagged on
// the phone view shows up in the desktop studio.

import { useSyncExternalStore } from "react";
import { PROJECTS, SEED_ISSUES, START_EDITS, type Edits, type Issue, type ProjectId, type Step } from "./building";

export type Booking = { date: string; slot: string; groups: string[]; remote: boolean; price: string };
export type Notice = { id: string; title: string; body: string; at: string; read: boolean };

export type StudioState = {
  edits: Edits;
  issues: Issue[];
  voiceShown: number; // how many scripted voice comments have arrived
  steps: Record<ProjectId, Step>;
  bookings: Partial<Record<ProjectId, Booking>>;
  codes: Partial<Record<ProjectId, string>>;
  notices: Notice[];
};

const KEY = "spatia-studio-v1";
const INITIAL: StudioState = {
  edits: START_EDITS,
  issues: SEED_ISSUES,
  voiceShown: 0,
  steps: Object.fromEntries(PROJECTS.map((p) => [p.id, p.step])) as Record<ProjectId, Step>,
  bookings: { riverside: { date: "2026-11-06", slot: "14:00", groups: ["Wheelchair users", "Blind and low vision", "Older adults"], remote: false, price: "€2,800–€3,360" } },
  codes: { riverside: "SPA-2026-4471", hafen: "SPA-2026-3920", mitte: "SPA-2026-5108" },
  notices: [
    { id: "N-1", title: "Riverside Library session is live", body: "6 testers are walking your design now.", at: "14:02", read: false },
    { id: "N-2", title: "Hafen Care Home report is ready", body: "6 issues, 3 already fixed in VR.", at: "Yesterday", read: true },
  ],
};

let raw: string | null | undefined;
let cache: StudioState = INITIAL;
const subs = new Set<() => void>();

function read(): StudioState {
  const r = localStorage.getItem(KEY);
  if (r !== raw) {
    raw = r;
    try {
      cache = r ? { ...INITIAL, ...JSON.parse(r) } : INITIAL;
    } catch {
      cache = INITIAL;
    }
  }
  return cache;
}

function set(fn: (s: StudioState) => StudioState) {
  localStorage.setItem(KEY, JSON.stringify(fn(read())));
  subs.forEach((l) => l());
}

function subscribe(l: () => void) {
  subs.add(l);
  const on = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener("storage", on);
  return () => {
    subs.delete(l);
    window.removeEventListener("storage", on);
  };
}

export function useStudio(): StudioState {
  return useSyncExternalStore(subscribe, read, () => INITIAL);
}

const rid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
const clock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export const studio = {
  setEdit<K extends keyof Edits>(k: K, v: Edits[K]) {
    set((s) => ({ ...s, edits: { ...s.edits, [k]: v } }));
  },
  resetEdits() {
    set((s) => ({ ...s, edits: START_EDITS }));
  },
  addIssue(i: Omit<Issue, "id">) {
    const issue = { ...i, id: rid("I") };
    set((s) => ({ ...s, issues: [...s.issues, issue] }));
    return issue;
  },
  removeIssue(id: string) {
    set((s) => ({ ...s, issues: s.issues.filter((i) => i.id !== id) }));
  },
  nextVoice() {
    set((s) => ({ ...s, voiceShown: s.voiceShown + 1 }));
  },
  setStep(p: ProjectId, step: Step) {
    set((s) => ({ ...s, steps: { ...s.steps, [p]: step } }));
  },
  uploaded(p: ProjectId) {
    const code = `SPA-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    set((s) => ({
      ...s,
      codes: { ...s.codes, [p]: code },
      steps: { ...s.steps, [p]: Math.max(s.steps[p], 3) as Step },
      notices: [{ id: rid("N"), title: "Model received", body: `Project ID ${code}. Confirmation email sent.`, at: clock(), read: false }, ...s.notices],
    }));
    return code;
  },
  book(p: ProjectId, b: Booking, name: string) {
    set((s) => ({
      ...s,
      bookings: { ...s.bookings, [p]: b },
      steps: { ...s.steps, [p]: Math.max(s.steps[p], 4) as Step },
      notices: [
        { id: rid("N"), title: `${name}: session booked`, body: `${new Date(b.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} at ${b.slot}. We'll remind you the day before.`, at: clock(), read: false },
        ...s.notices,
      ],
    }));
  },
  readNotices() {
    set((s) => ({ ...s, notices: s.notices.map((n) => ({ ...n, read: true })) }));
  },
  reset() {
    localStorage.removeItem(KEY);
    subs.forEach((l) => l());
  },
};
