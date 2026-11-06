// The sample building (Riverside Library, ground floor) and everything the
// architect side of the prototype knows about it. Plan coordinates match the
// 2D floor plan used on the website: 1 plan unit = 4 cm.

export const UNIT = 0.04; // metres per plan unit
export const WALL_H = 3;
export const toWorld = (x: number, y: number): [number, number] => [(x - 260) * UNIT, (y - 190) * UNIT];

export type Seg = [number, number, number, number];

/** Wall segments that never change. Door D1 (x = 200) is built separately because its width is editable. */
export const FIXED_WALLS: Seg[] = [
  [40, 40, 480, 40],
  [480, 40, 480, 340],
  [480, 340, 300, 340],
  [250, 340, 40, 340],
  [40, 340, 40, 40],
  [200, 220, 40, 220],
  [330, 40, 330, 120],
  [330, 160, 330, 220],
  [330, 220, 480, 220],
  [330, 220, 330, 260],
  [330, 300, 330, 340],
];
export const D1 = { x: 200, center: 157.5, top: 40, bottom: 220 };

export function d1Walls(doorCm: number): Seg[] {
  const half = doorCm / 100 / UNIT / 2;
  return [
    [D1.x, D1.top, D1.x, D1.center - half],
    [D1.x, D1.center + half, D1.x, D1.bottom],
  ];
}

/** Ramp outside the entrance: it always climbs 30 cm, so a gentler slope means a longer ramp. */
export const RAMP_RISE = 0.3;
export const rampLength = (pct: number) => RAMP_RISE / (pct / 100);

/** Info desk. Moving it left frees the turning area between the desk and the wall at x = 330. */
export const DESK = { x1: 222, x2: 310, y1: 228, y2: 256 };
export const deskFreeSpaceCm = (shiftCm: number) => Math.round((330 - (DESK.x2 - shiftCm / 100 / UNIT)) * UNIT * 100);

export const ROOMS = [
  { name: "Reading room", x: 120, y: 120 },
  { name: "Corridor", x: 265, y: 100 },
  { name: "WC", x: 405, y: 140 },
  { name: "Stacks", x: 120, y: 290 },
  { name: "Info desk", x: 266, y: 210 },
  { name: "Stairs", x: 405, y: 280 },
  { name: "Lift", x: 365, y: 80 },
];

// ---------- rules, issues ----------
export type Sev = "critical" | "important" | "minor";
export type Rule = "door" | "ramp" | "turn" | "contrast" | "acoustic" | "generic";

export const RULES: Record<Rule, { std: string; rec: string }> = {
  door: { std: "DIN 18040-1, 4.3.3: door clear width at least 90 cm", rec: "Widen door D1 to at least 90 cm clear width." },
  ramp: { std: "DIN 18040-1, 4.3.8: ramp slope at most 6 %", rec: "Lengthen the ramp so the slope is 6 % or less." },
  turn: { std: "DIN 18040-1, 4.3.2: turning area 150 × 150 cm", rec: "Keep 150 cm of free space beside the info desk." },
  contrast: { std: "DIN 18040-1, 4.4: visual contrast of edges and signs", rec: "Add contrasting stair nosings and tactile floor guidance." },
  acoustic: { std: "DIN 18041: reverberation in rooms for speech", rec: "Add acoustic ceiling panels in the reading room." },
  generic: { std: "DIN 18040-1: general requirement", rec: "Review this area with the design team and test it again in VR." },
};

export const SAVE: Record<Sev, number> = { critical: 9000, important: 3500, minor: 900 };
export const SEV_ORDER: Record<Sev, number> = { critical: 0, important: 1, minor: 2 };

export type Issue = {
  id: string;
  x: number;
  y: number;
  sev: Sev;
  text: string;
  by: string;
  rule: Rule;
  at: string; // session time stamp, e.g. "00:12"
  source: "session" | "phone" | "desktop";
};

export type Edits = { doorCm: number; rampPct: number; deskShiftCm: number };
export const START_EDITS: Edits = { doorCm: 80, rampPct: 8, deskShiftCm: 0 };

/** Whether an issue has been solved by an on-the-fly edit. */
export function isFixed(i: Issue, e: Edits) {
  if (i.rule === "door") return e.doorCm >= 90;
  if (i.rule === "ramp") return e.rampPct <= 6;
  if (i.rule === "turn") return deskFreeSpaceCm(e.deskShiftCm) >= 150;
  return false;
}

export const SEED_ISSUES: Issue[] = [
  { id: "I-1", x: 196, y: 158, sev: "critical", text: "Wheelchair user could not pass door D1 into the reading room", by: "Wheelchair user", rule: "door", at: "00:06", source: "session" },
  { id: "I-2", x: 275, y: 362, sev: "critical", text: "Entrance ramp too steep. Tester needed help to get up", by: "Wheelchair user", rule: "ramp", at: "00:02", source: "session" },
  { id: "I-3", x: 318, y: 242, sev: "important", text: "Not enough room to turn beside the info desk", by: "Wheelchair user", rule: "turn", at: "00:09", source: "session" },
  { id: "I-4", x: 405, y: 246, sev: "minor", text: "Stair edges hard to see for a low-vision tester", by: "Low-vision tester", rule: "contrast", at: "00:14", source: "session" },
];

/** Spoken comments that arrive during the live session, transcribed and pinned in place. */
export const VOICE_SCRIPT: { x: number; y: number; by: string; text: string; sev: Sev; rule: Rule }[] = [
  { x: 120, y: 110, by: "Hard-of-hearing tester", text: "It echoes a lot in here. I can't follow what the librarian says.", sev: "important", rule: "acoustic" },
  { x: 365, y: 104, by: "Wheelchair user", text: "The lift call button is too high for me to reach.", sev: "important", rule: "generic" },
  { x: 268, y: 300, by: "Older adult", text: "There's nowhere to sit while I wait at the desk.", sev: "minor", rule: "generic" },
  { x: 410, y: 120, by: "Low-vision tester", text: "I walked past the WC. The sign is grey on grey.", sev: "important", rule: "contrast" },
];

// ---------- testers walking the building ----------
export type Tester = { id: string; name: string; profile: string; color: string; route: [number, number][]; seated?: boolean };

export const TESTERS: Tester[] = [
  {
    id: "T1", name: "Jonas", profile: "Wheelchair user", color: "#c4f03a", seated: true,
    route: [[275, 480], [275, 345], [275, 300], [215, 280], [215, 200], [215, 158], [190, 158], [150, 158], [120, 120], [90, 90]],
  },
  {
    id: "T2", name: "Amira", profile: "Low-vision tester", color: "#7cc6ff",
    route: [[262, 480], [262, 345], [290, 300], [345, 280], [380, 255], [405, 250], [430, 300]],
  },
  {
    id: "T3", name: "Karl", profile: "Older adult", color: "#ffb36b",
    route: [[288, 480], [288, 345], [320, 300], [318, 262], [300, 200], [310, 140], [345, 140], [410, 120]],
  },
];

/** Where testers lingered or struggled. Weight 0–1. */
export const HEAT: [number, number, number][] = [
  [275, 352, 1], [205, 158, 0.9], [318, 248, 0.7], [400, 250, 0.5], [120, 115, 0.35], [345, 140, 0.4], [270, 300, 0.3],
];

/** Points where a wheelchair needs a full 150 cm turning circle. */
export const TURN_CHECKS = [
  { id: "desk", x: 318, y: 242, label: "Beside info desk" },
  { id: "d1", x: 225, y: 158, label: "In front of door D1" },
  { id: "reading", x: 110, y: 110, label: "Reading room" },
];

// ---------- architect's projects ----------
export type ProjectId = "riverside" | "hafen" | "mitte" | "spree";
export type Step = 1 | 2 | 3 | 4 | 5; // discover, upload, book, test, improve
export const STEP_NAMES = ["Discover", "Upload", "Book", "Test", "Improve"];

export const PROJECTS: { id: ProjectId; name: string; type: string; area: number; city: string; client: string; step: Step }[] = [
  { id: "riverside", name: "Riverside Library", type: "Library", area: 2400, city: "Hamburg", client: "Freie und Hansestadt Hamburg", step: 4 },
  { id: "hafen", name: "Hafen Care Home", type: "Care home", area: 3800, city: "Kiel", client: "Hafen Pflege gGmbH", step: 5 },
  { id: "mitte", name: "Mitte Primary School", type: "School", area: 5200, city: "Berlin", client: "Bezirksamt Mitte", step: 3 },
  { id: "spree", name: "Spree Office Tower", type: "Office", area: 12000, city: "Berlin", client: "Spree Development AG", step: 2 },
];

/** A finished report for the care home, so the report screen has history. */
export const HAFEN_REPORT: Omit<Issue, "x" | "y" | "source">[] = [
  { id: "H-1", sev: "critical", text: "Bathroom door opens inward; a fallen resident would block it", by: "Moderator", rule: "door", at: "00:18" },
  { id: "H-2", sev: "critical", text: "Corridor handrail stops before the day room", by: "Older adult", rule: "generic", at: "00:24" },
  { id: "H-3", sev: "important", text: "Glare from the skylight on the polished floor", by: "Low-vision tester", rule: "contrast", at: "00:31" },
  { id: "H-4", sev: "important", text: "Day room too loud with 12 people talking", by: "Hard-of-hearing tester", rule: "acoustic", at: "00:40" },
  { id: "H-5", sev: "minor", text: "Room numbers too small to read from a wheelchair", by: "Wheelchair user", rule: "contrast", at: "00:44" },
  { id: "H-6", sev: "minor", text: "Light switches placed behind the door swing", by: "Moderator", rule: "generic", at: "00:52" },
];
export const HAFEN_FIXED = ["H-1", "H-2", "H-3"];

// ---------- booking ----------
export const TESTER_GROUPS = ["Wheelchair users", "Blind and low vision", "Deaf and hard of hearing", "Neurodivergent", "Older adults", "Parents with strollers"];
export const SLOTS = ["09:00", "11:30", "14:00", "16:30"];

export function priceEstimate(groups: number, area: number, remote: boolean) {
  const base = 1500;
  const grp = Math.max(0, groups - 1) * 350;
  const size = area > 2000 ? Math.round(((area - 2000) / 1000) * 250) : 0;
  const mode = remote ? 400 : 0;
  const total = base + grp + size + mode;
  return { base, grp, size, mode, low: total, high: Math.round(total * 1.2) };
}

/** Which days have free studio slots (deterministic so it looks the same every time). */
export function isBookable(d: Date, today: Date) {
  const wd = d.getDay();
  return d > today && wd !== 0 && wd !== 6 && (d.getDate() * 7 + d.getMonth()) % 5 !== 0;
}

export const eur = (n: number) => "€" + Math.round(n).toLocaleString("en-US");
export const TODAY = new Date(2026, 10, 6, 14, 0);
