"use client";

import { useMemo, useState } from "react";
import {
  HAFEN_FIXED, HAFEN_REPORT, PROJECTS, RULES, SAVE, SEV_ORDER, SLOTS, TESTER_GROUPS, TODAY,
  deskFreeSpaceCm, eur, isBookable, isFixed, priceEstimate,
  type Edits, type Issue, type ProjectId, type Rule, type Sev,
} from "@/lib/building";
import { studio, useStudio } from "@/lib/studioStore";
import type { CameraMode, Layers, Vision } from "@/components/three/Viewer";

// ---------- on-the-fly edits ----------
export function EditControls({ edits }: { edits: Edits }) {
  const free = deskFreeSpaceCm(edits.deskShiftCm);
  const rows = [
    { k: "doorCm" as const, label: "Door D1 width", min: 80, max: 110, step: 5, unit: "cm", ok: edits.doorCm >= 90, need: "90 cm or more" },
    { k: "rampPct" as const, label: "Entrance ramp slope", min: 4, max: 10, step: 1, unit: "%", ok: edits.rampPct <= 6, need: "6 % or less" },
    { k: "deskShiftCm" as const, label: "Move info desk left", min: 0, max: 100, step: 10, unit: "cm", ok: free >= 150, need: `${free} cm free, needs 150` },
  ];
  return (
    <div className="edits">
      {rows.map((r) => (
        <div className="edit-row" key={r.k}>
          <div className="edit-top">
            <label htmlFor={`ed-${r.k}`}>{r.label}</label>
            <output htmlFor={`ed-${r.k}`}>{edits[r.k]} {r.unit}</output>
          </div>
          <input id={`ed-${r.k}`} type="range" min={r.min} max={r.max} step={r.step} value={edits[r.k]}
            onChange={(e) => studio.setEdit(r.k, Number(e.target.value))} />
          <span className={`edit-status ${r.ok ? "ok" : "bad"}`}>{r.ok ? "Meets DIN 18040" : "Fails"}: {r.need}</span>
        </div>
      ))}
      <button type="button" className="btn ghost small" onClick={() => studio.resetEdits()}>Undo all edits</button>
    </div>
  );
}

// ---------- view settings ----------
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

export function ViewSettings({ camera, setCamera, layers, setLayers, vision, setVision }: {
  camera: CameraMode; setCamera: (c: CameraMode) => void;
  layers: Layers; setLayers: (l: Layers) => void;
  vision: Vision; setVision: (v: Vision) => void;
}) {
  const toggle = (k: keyof Layers) => setLayers({ ...layers, [k]: !layers[k] });
  return (
    <div className="stack" style={{ gap: 12 }}>
      <div className="field">
        <span className="legend">Camera</span>
        <Segmented label="Camera" value={camera} onChange={setCamera}
          options={[["orbit", "3D"], ["top", "Plan"], ["pov", "Jonas's eyes"]]} />
      </div>
      <div className="field">
        <span className="legend">Layers</span>
        <div className="chips">
          {([["heat", "Heatmap"], ["turning", "Turning circles"], ["testers", "Testers"], ["labels", "Labels"]] as [keyof Layers, string][]).map(([k, l]) => (
            <button key={k} type="button" className="chip" aria-pressed={layers[k]} onClick={() => toggle(k)}>{l}</button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="legend">See it as</span>
        <Segmented label="Vision simulation" value={vision} onChange={setVision}
          options={[["normal", "Normal"], ["low", "Low vision"], ["macular", "Macular"], ["colour", "Colour blind"]]} />
      </div>
    </div>
  );
}

// ---------- issues ----------
export function IssueRow({ issue, n, edits, selected, onSelect, report }: { issue: Issue; n: number; edits: Edits; selected?: boolean; onSelect?: () => void; report?: boolean }) {
  const fixed = isFixed(issue, edits);
  return (
    <button type="button" className={`issue ${issue.sev}${fixed ? " isfixed" : ""}`} aria-pressed={selected} onClick={onSelect}>
      <span className="num">{fixed ? "✓" : `#${n}`}</span>
      <span className="body">
        <span className="tags">
          <span className={`pill ${issue.sev}`}>{issue.sev}</span>
          {fixed && <span className="pill fixedvr">fixed in VR</span>}
          {issue.source !== "session" && <span className="pill">tagged on {issue.source}</span>}
        </span>
        <span className="ttl">{issue.text}</span>
        {report && <span className="rec">{RULES[issue.rule].rec}</span>}
        <span className="std">{report ? RULES[issue.rule].std : `${issue.by}, at ${issue.at}`}</span>
      </span>
      {report && <span className="save">{eur(SAVE[issue.sev])}<small>saved</small></span>}
    </button>
  );
}

export const sortIssues = (list: Issue[]) => [...list].sort((a, b) => SEV_ORDER[a.sev] - SEV_ORDER[b.sev]);

export function TagForm({ onSave, onCancel, source }: { onSave: (i: Omit<Issue, "id" | "x" | "y">) => void; onCancel: () => void; source: Issue["source"] }) {
  const [text, setText] = useState("");
  const [sev, setSev] = useState<Sev>("important");
  const [by, setBy] = useState("Wheelchair user");
  const [err, setErr] = useState("");
  const guess = (t: string): Rule => {
    t = t.toLowerCase();
    if (/door|narrow|width/.test(t)) return "door";
    if (/ramp|slope|steep/.test(t)) return "ramp";
    if (/turn|desk|counter/.test(t)) return "turn";
    if (/echo|loud|noise|hear/.test(t)) return "acoustic";
    if (/see|sign|contrast|light|dark|blind/.test(t)) return "contrast";
    return "generic";
  };
  return (
    <form className="tagform" onSubmit={(e) => {
      e.preventDefault();
      if (!text.trim()) { setErr("Describe what happened."); return; }
      onSave({ text: text.trim(), sev, by, rule: guess(text), at: "now", source });
    }}>
      <div className="field">
        <label htmlFor="tag-text">What happened?</label>
        <input id="tag-text" type="text" autoFocus value={text} onChange={(e) => { setText(e.target.value); setErr(""); }}
          placeholder="e.g. Tester couldn't reach the light switch" aria-invalid={!!err} />
        {err && <span className="err">{err}</span>}
      </div>
      <div className="field">
        <span className="legend">Priority</span>
        <Segmented label="Priority" value={sev} onChange={setSev}
          options={[["critical", "Critical"], ["important", "Important"], ["minor", "Minor"]]} />
      </div>
      <div className="field">
        <label htmlFor="tag-by">Reported by</label>
        <select id="tag-by" value={by} onChange={(e) => setBy(e.target.value)}>
          {["Wheelchair user", "Low-vision tester", "Hard-of-hearing tester", "Older adult", "Moderator"].map((o) => <option key={o}>{o}</option>)}
        </select>
      </div>
      <div className="row">
        <button className="btn primary" type="submit">Save issue</button>
        <button className="btn ghost" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

// ---------- upload ----------
const OK_EXT = ["obj", "mtl", "rvt", "ifc", "dwg", "png", "jpg"];
type F = { name: string; size: number };

export function UploadFlow({ projectId, onDone }: { projectId: ProjectId; onDone?: (code: string) => void }) {
  const [files, setFiles] = useState<F[]>([]);
  const [over, setOver] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const exts = files.map((f) => f.name.split(".").pop()!.toLowerCase());
  const msgs: [string, string][] = [];
  files.forEach((f, i) => {
    if (!OK_EXT.includes(exts[i])) msgs.push(["bad", `${f.name}: this format isn't supported. Export as OBJ, RVT, IFC or DWG.`]);
    else if (f.size > 500 * 1048576) msgs.push(["bad", `${f.name} is over 500 MB. Split the model or send a link.`]);
  });
  if (exts.includes("obj") && !exts.includes("mtl")) msgs.push(["warn", "OBJ without its .mtl file. The model would load without materials."]);
  const valid = exts.some((e) => ["obj", "rvt", "ifc", "dwg"].includes(e)) && !msgs.some((m) => m[0] === "bad");
  if (files.length && valid) msgs.unshift(["ok", "Model format recognised and ready for VR."]);
  if (files.length && !valid && !msgs.length) msgs.push(["bad", "No 3D model found. Add an OBJ, RVT, IFC or DWG file."]);
  const name = PROJECTS.find((p) => p.id === projectId)!.name;
  const sample: Record<ProjectId, F[]> = {
    spree: [{ name: "spree_tower_L00-L03.rvt", size: 212e6 }],
    mitte: [{ name: "mitte_school.ifc", size: 96e6 }],
    riverside: [{ name: "riverside_GF.obj", size: 84e6 }, { name: "riverside_GF.mtl", size: 42e3 }],
    hafen: [{ name: "hafen_carehome.ifc", size: 120e6 }],
  };

  if (code) {
    return (
      <div className="confirm">
        <strong>Model received</strong>
        <span className="mono" style={{ fontSize: 13 }}>Project ID {code}, {name}</span>
        <span style={{ fontSize: 14 }}>We emailed a confirmation to steve.minining@example.com. Next, book a session.</span>
      </div>
    );
  }
  return (
    <div className="stack">
      <label className={`drop${over ? " over" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); setFiles([...e.dataTransfer.files].map((f) => ({ name: f.name, size: f.size }))); }}>
        <strong>Drop your model here or tap to choose</strong>
        <span className="hint">OBJ with MTL, RVT, IFC or DWG, up to 500 MB</span>
        <input type="file" multiple className="sr-only" onChange={(e) => setFiles([...(e.target.files ?? [])].map((f) => ({ name: f.name, size: f.size })))} />
      </label>
      <button type="button" className="btn ghost small" onClick={() => setFiles(sample[projectId])}>Use sample files</button>
      {files.length > 0 && (
        <div className="files">
          {files.map((f, i) => (
            <div className="file" key={f.name + i}>
              <span className="ext">{exts[i].toUpperCase()}</span>
              <span className="name">{f.name}</span>
              <span className="hint mono">{f.size > 1048576 ? `${(f.size / 1048576).toFixed(0)} MB` : `${(f.size / 1024).toFixed(0)} KB`}</span>
              <span className="bar"><i style={{ animationDelay: `${i * 0.2}s` }} /></span>
            </div>
          ))}
        </div>
      )}
      {msgs.map(([k, m]) => <p key={m} className={`msg ${k}`}>{m}</p>)}
      <button type="button" className="btn primary" disabled={!valid}
        onClick={() => { const c = studio.uploaded(projectId); setCode(c); onDone?.(c); }}>
        Send model
      </button>
    </div>
  );
}

// ---------- booking ----------
export function BookFlow({ projectId, onDone }: { projectId: ProjectId; onDone?: () => void }) {
  const project = PROJECTS.find((p) => p.id === projectId)!;
  const st = useStudio();
  const existing = st.bookings[projectId];
  const days = useMemo(() => Array.from({ length: 34 }, (_, i) => new Date(2026, 10, 9 + i)), []);
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [groups, setGroups] = useState<string[]>(["Wheelchair users", "Blind and low vision"]);
  const [remote, setRemote] = useState(false);
  const [err, setErr] = useState("");
  const pr = priceEstimate(groups.length, project.area, remote);
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  if (existing && projectId !== "riverside") {
    return (
      <div className="confirm">
        <strong>Session booked</strong>
        <span>{new Date(existing.date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })} at {existing.slot}</span>
        <span style={{ fontSize: 14 }}>{existing.groups.join(", ")}. Estimated {existing.price}. You&apos;ll get a reminder the day before.</span>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="field">
        <span className="legend">Date</span>
        <div className="daystrip" role="radiogroup" aria-label="Date">
          {days.map((d) => {
            const k = key(d);
            const free = isBookable(d, TODAY);
            return (
              <button key={k} type="button" role="radio" aria-checked={date === k} disabled={!free}
                onClick={() => { setDate(k); setSlot(null); setErr(""); }}>
                <span>{d.toLocaleDateString("en-GB", { weekday: "short" })}</span>
                <b>{d.getDate()}</b>
                <span>{d.toLocaleDateString("en-GB", { month: "short" })}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="field">
        <span className="legend">Time</span>
        {date ? (
          <div className="chips">
            {SLOTS.map((s) => <button key={s} type="button" className="chip" aria-pressed={slot === s} onClick={() => { setSlot(s); setErr(""); }}>{s}</button>)}
          </div>
        ) : <span className="hint">Pick a date first.</span>}
      </div>
      <div className="field">
        <span className="legend">Tester groups</span>
        <div className="chips">
          {TESTER_GROUPS.map((g) => (
            <button key={g} type="button" className="chip" aria-pressed={groups.includes(g)}
              onClick={() => setGroups((c) => (c.includes(g) ? c.filter((x) => x !== g) : [...c, g]))}>{g}</button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="legend">Where</span>
        <Segmented label="Session type" value={remote ? "remote" : "studio"} onChange={(v) => setRemote(v === "remote")}
          options={[["studio", "Our Berlin studio"], ["remote", "Remote, headsets shipped"]]} />
      </div>
      <div className="price">
        <div className="line"><span>Base session, 2 hours, report included</span><span>{eur(pr.base)}</span></div>
        <div className="line"><span>Extra tester groups ({Math.max(0, groups.length - 1)})</span><span>{eur(pr.grp)}</span></div>
        <div className="line"><span>Model size ({project.area.toLocaleString("en-US")} m²)</span><span>{eur(pr.size)}</span></div>
        <div className="line"><span>Remote headsets</span><span>{eur(pr.mode)}</span></div>
        <div className="line total"><span>Estimate</span><span>{eur(pr.low)}–{eur(pr.high)}</span></div>
        <p className="hint">Final price confirmed in a free 15-minute call after we look at your model.</p>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <button type="button" className="btn primary" onClick={() => {
        if (!date || !slot) return setErr("Pick a date and a time.");
        if (!groups.length) return setErr("Choose at least one tester group.");
        studio.book(projectId, { date, slot, groups, remote, price: `${eur(pr.low)}–${eur(pr.high)}` }, project.name);
        onDone?.();
      }}>Book session</button>
    </div>
  );
}

// ---------- report ----------
export function ReportView({ projectId, onShowInModel }: { projectId: ProjectId; onShowInModel?: (i: Issue) => void }) {
  const st = useStudio();
  const live = projectId === "riverside";
  const fixedEdits = { doorCm: 0, rampPct: 99, deskShiftCm: 0 };
  const list: Issue[] = live
    ? st.issues
    : HAFEN_REPORT.map((h) => ({ ...h, x: 0, y: 0, source: "session" as const }));
  const fixedOf = (i: Issue) => (live ? isFixed(i, st.edits) : HAFEN_FIXED.includes(i.id));
  const sorted = sortIssues(list);
  const count = (s: Sev) => list.filter((i) => i.sev === s).length;
  const saved = list.reduce((a, i) => a + SAVE[i.sev], 0);
  const openCritical = list.filter((i) => i.sev === "critical" && !fixedOf(i)).length;
  const nFixed = list.filter(fixedOf).length;

  return (
    <div className="stack">
      <div className="summary">
        <div><span className="hint">Critical</span><b className="c">{count("critical")}</b></div>
        <div><span className="hint">Important</span><b className="i">{count("important")}</b></div>
        <div><span className="hint">Minor</span><b className="m">{count("minor")}</b></div>
        <div><span className="hint">Saved</span><b>{eur(saved)}</b></div>
      </div>
      <div className={`cert ${openCritical ? "" : "pass"}`}>
        <span className="cert-badge" aria-hidden="true">{openCritical ? "!" : "✓"}</span>
        <span>
          <b>{openCritical ? `${openCritical} critical issue${openCritical > 1 ? "s" : ""} still open` : "Ready for the SPATIA accessibility certificate"}</b>
          <span className="hint" style={{ display: "block" }}>
            {nFixed} of {list.length} issues fixed in VR during the session.{openCritical ? " Fix the critical issues to get the certificate." : ""}
          </span>
        </span>
      </div>
      <div className="issues">
        {sorted.map((i) => (
          <IssueRow key={i.id} issue={i} n={list.indexOf(i) + 1} edits={live ? st.edits : fixedEdits} report
            onSelect={live && onShowInModel ? () => onShowInModel(i) : undefined} />
        ))}
      </div>
      {!live && <p className="hint">Fixed items in this archived report are marked by the moderator.</p>}
    </div>
  );
}

// ---------- savings calculator ----------
export function SavingsCalc() {
  const [area, setArea] = useState(2400);
  const [cpm, setCpm] = useState(2900);
  const [phase, setPhase] = useState(0.8);
  const cost = area * cpm;
  return (
    <div className="stack">
      <div className="field">
        <label htmlFor="sc-area">Project size: {area.toLocaleString("en-US")} m²</label>
        <input id="sc-area" type="range" min={500} max={20000} step={100} value={area} onChange={(e) => setArea(+e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="sc-type">Building type</label>
        <select id="sc-type" value={cpm} onChange={(e) => setCpm(+e.target.value)}>
          <option value={2900}>Library or cultural building</option>
          <option value={3100}>School</option>
          <option value={4200}>Hospital or care home</option>
          <option value={2600}>Office</option>
          <option value={2300}>Housing</option>
        </select>
      </div>
      <div className="field">
        <span className="legend">Design phase</span>
        <Segmented label="Design phase" value={String(phase)} onChange={(v) => setPhase(+v)}
          options={[["1", "Concept"], ["0.8", "Detailed"], ["0.5", "Construction docs"]]} />
      </div>
      <div className="callout" aria-live="polite">
        <span className="hint">Estimated rework avoided</span>
        <b style={{ font: "800 40px/1 var(--display)" }}>{eur(cost * 0.025 * phase)}</b>
        <span className="dimline">construction cost {eur(cost)}</span>
        <span className="hint">Assumes about 2.5 % of construction cost goes on accessibility fixes after completion. A SPATIA test starts at €1,500.</span>
      </div>
    </div>
  );
}
