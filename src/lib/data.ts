// Mock data for the prototype. No backend: everything lives in this file
// plus the browser's localStorage (see store.ts).

export type ProfileId =
  | "mobility"
  | "vision"
  | "hearing"
  | "neuro"
  | "older"
  | "stroller"
  | "none";

export const PROFILES: { id: ProfileId; label: string; detail: string }[] = [
  { id: "mobility", label: "Wheelchair or mobility aid user", detail: "Wheelchair, walker, crutches or cane" },
  { id: "vision", label: "Blind or low vision", detail: "Including colour blindness" },
  { id: "hearing", label: "Deaf or hard of hearing", detail: "Including hearing aid or implant users" },
  { id: "neuro", label: "Neurodivergent or sensory sensitive", detail: "Autism, ADHD, sensitivity to noise or light" },
  { id: "older", label: "Older adult", detail: "65 or over" },
  { id: "stroller", label: "Parent with a stroller", detail: "Bring your stroller to the session" },
  { id: "none", label: "None of these", detail: "We need everyday users too" },
];

export type SupportId = "companion" | "interpreter" | "audio" | "seated" | "documents" | "quiet" | "transport";

export const SUPPORT: { id: SupportId; label: string }[] = [
  { id: "companion", label: "I will bring a companion or assistant" },
  { id: "interpreter", label: "Sign language interpreter (DGS)" },
  { id: "audio", label: "Audio guidance inside VR" },
  { id: "seated", label: "Seated VR mode" },
  { id: "documents", label: "Large print or screen-reader documents" },
  { id: "quiet", label: "A quiet room for breaks" },
  { id: "transport", label: "Accessible taxi to the studio" },
];

export type Session = {
  id: string;
  start: string; // ISO local time
  durationMin: number;
  project: string;
  space: string;
  focus: ProfileId[]; // empty = open to everyone
  focusLabel: string;
  capacity: number;
  seeded: number; // sign-ups that "already exist"
};

export const LOCATION = {
  name: "SPATIA VR Studio",
  address: "Köpenicker Straße 70, 10179 Berlin",
  access: "Step-free entrance on the courtyard side. Accessible toilet on the same floor.",
};

export const SESSIONS: Session[] = [
  {
    id: "S-1117",
    start: "2026-11-17T10:00:00",
    durationMin: 120,
    project: "Riverside Library",
    space: "Ground floor, entrance and reading room",
    focus: ["mobility"],
    focusLabel: "Wheelchair and mobility aid users",
    capacity: 12,
    seeded: 7,
  },
  {
    id: "S-1119",
    start: "2026-11-19T14:00:00",
    durationMin: 120,
    project: "Riverside Library",
    space: "Stairs, lift and signage",
    focus: ["vision"],
    focusLabel: "Blind and low-vision testers",
    capacity: 10,
    seeded: 4,
  },
  {
    id: "S-1124",
    start: "2026-11-24T10:00:00",
    durationMin: 90,
    project: "Hafen Care Home",
    space: "Residents' corridor and day room",
    focus: ["older", "mobility"],
    focusLabel: "Older adults",
    capacity: 20,
    seeded: 15,
  },
  {
    id: "S-1125",
    start: "2026-11-25T15:00:00",
    durationMin: 120,
    project: "Mitte Primary School",
    space: "Assembly hall and classrooms",
    focus: ["hearing"],
    focusLabel: "Deaf and hard of hearing testers",
    capacity: 12,
    seeded: 3,
  },
  {
    id: "S-1201",
    start: "2026-12-01T10:00:00",
    durationMin: 90,
    project: "Mitte Primary School",
    space: "Canteen and corridors",
    focus: ["neuro"],
    focusLabel: "Neurodivergent and sensory-sensitive testers",
    capacity: 10,
    seeded: 10,
  },
  {
    id: "S-1203",
    start: "2026-12-03T14:00:00",
    durationMin: 120,
    project: "Spree Office Tower",
    space: "Lobby, lifts and meeting floor",
    focus: [],
    focusLabel: "Mixed group, open to everyone",
    capacity: 20,
    seeded: 11,
  },
];

export const COMPENSATION = "€40 voucher per session, plus travel costs";

// ---------- date helpers (fixed locale so server and client render the same) ----------
const L = "en-GB";
export const fmtDay = (d: Date) => d.toLocaleDateString(L, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const fmtShortDay = (d: Date) => d.toLocaleDateString(L, { weekday: "short", day: "numeric", month: "short" });
export const fmtTime = (d: Date) => d.toLocaleTimeString(L, { hour: "2-digit", minute: "2-digit" });
export const fmtMonth = (d: Date) => d.toLocaleDateString(L, { month: "short" });
export const sessionStart = (s: Session) => new Date(s.start);
export const sessionEnd = (s: Session) => new Date(new Date(s.start).getTime() + s.durationMin * 60000);

/** Reminder goes out at 09:00 the day before the session. */
export function reminderTime(s: Session) {
  const d = new Date(s.start);
  d.setDate(d.getDate() - 1);
  d.setHours(9, 0, 0, 0);
  return d;
}

export const getSession = (id: string) => SESSIONS.find((s) => s.id === id);
export const profileLabel = (id: ProfileId) => PROFILES.find((p) => p.id === id)?.label ?? id;
export const supportLabel = (id: SupportId) => SUPPORT.find((p) => p.id === id)?.label ?? id;
