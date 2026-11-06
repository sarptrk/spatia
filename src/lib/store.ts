"use client";

// Fake "backend": registrations and emails are saved in localStorage.
// Emails are never really sent. They are stored with a send time and
// appear in the demo inbox once the prototype clock passes that time.

import { useSyncExternalStore } from "react";
import { getSession, reminderTime, type ProfileId, type SupportId } from "./data";

export type Registration = {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  phone: string;
  age: string;
  profiles: ProfileId[];
  support: SupportId[];
  notes: string;
  vr: string;
  motion: string;
  sessionId: string;
};

export type Email = {
  id: string;
  regId: string;
  kind: "confirmation" | "reminder";
  to: string;
  subject: string;
  sendAt: string;
  read: boolean;
};

type State = { registrations: Registration[]; emails: Email[]; clock: string };

const KEY = "spatia-prototype-v1";
/** The prototype pretends today is 6 November 2026, 14:00. */
export const START_CLOCK = "2026-11-06T14:00:00";
const EMPTY: State = { registrations: [], emails: [], clock: START_CLOCK };

let cacheRaw: string | null = null;
let cache: State = EMPTY;
const listeners = new Set<() => void>();

function read(): State {
  const raw = typeof window === "undefined" ? null : localStorage.getItem(KEY);
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    try {
      cache = raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
    } catch {
      cache = EMPTY;
    }
  }
  return cache;
}

function write(next: State) {
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

/** Returns the stored state, or null during server render / before hydration. */
export function useStore(): State | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

const rid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

export function register(data: Omit<Registration, "id" | "createdAt">): Registration {
  const s = read();
  const session = getSession(data.sessionId);
  if (!session) throw new Error("Unknown session");
  const reg: Registration = { ...data, id: rid("FG"), createdAt: s.clock };

  const confirmation: Email = {
    id: rid("M"),
    regId: reg.id,
    kind: "confirmation",
    to: reg.email,
    subject: `You're booked: SPATIA focus group, ${new Date(session.start).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}`,
    sendAt: s.clock,
    read: false,
  };
  // If the session is less than a day away, send the reminder straight away.
  const remindAt = reminderTime(session);
  const reminder: Email = {
    id: rid("M"),
    regId: reg.id,
    kind: "reminder",
    to: reg.email,
    subject: `Reminder: your VR session is tomorrow at ${new Date(session.start).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`,
    sendAt: (remindAt > new Date(s.clock) ? remindAt : new Date(s.clock)).toISOString(),
    read: false,
  };

  write({ ...s, registrations: [...s.registrations, reg], emails: [...s.emails, confirmation, reminder] });
  return reg;
}

export function cancelRegistration(regId: string) {
  const s = read();
  write({
    ...s,
    registrations: s.registrations.filter((r) => r.id !== regId),
    emails: s.emails.filter((e) => !(e.regId === regId && new Date(e.sendAt) > new Date(s.clock))),
  });
}

export function markRead(emailId: string) {
  const s = read();
  write({ ...s, emails: s.emails.map((e) => (e.id === emailId ? { ...e, read: true } : e)) });
}

export function setClock(d: Date) {
  write({ ...read(), clock: d.toISOString() });
}

export function resetDemo() {
  localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

export const isSent = (e: Email, clock: string) => new Date(e.sendAt) <= new Date(clock);
