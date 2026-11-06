"use client";

import { useEffect, useRef, useState } from "react";
import Viewer, { type CameraMode, type Layers, type Vision } from "@/components/three/Viewer";
import {
  BookFlow, EditControls, IssueRow, ReportView, SavingsCalc, Segmented, TagForm, UploadFlow, ViewSettings, sortIssues,
} from "@/components/arch/parts";
import {
  HAFEN_REPORT, PROJECTS, SAVE, STEP_NAMES, VOICE_SCRIPT, eur, isFixed, type Issue, type ProjectId,
} from "@/lib/building";
import { studio, useStudio } from "@/lib/studioStore";

type Tab = "home" | "sessions" | "live" | "reports";
type Screen =
  | { kind: "project"; id: ProjectId }
  | { kind: "upload"; id: ProjectId }
  | { kind: "book"; id: ProjectId }
  | { kind: "report"; id: ProjectId }
  | { kind: "notifications" }
  | { kind: "calc" };
type FeedItem = { id: string; kind: "tester" | "voice" | "fix" | "issue"; text: string; by?: string; at: string; voice?: number };


const ICONS: Record<string, string> = {
  home: "M3 11 12 3l9 8v10h-6v-6H9v6H3z",
  sessions: "M4 5h16v16H4zM4 9h16M9 3v4M15 3v4",
  live: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14",
  reports: "M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0",
};
function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

const nowLabel = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export default function MobileApp() {
  const st = useStudio();
  const [tab, setTab] = useState<Tab>("home");
  const [stack, setStack] = useState<Screen[]>([]);
  const [toast, setToast] = useState("");
  const [focusIssue, setFocusIssue] = useState<Issue | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const say = (t: string) => {
    setToast(t);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2800);
  };
  const push = (s: Screen) => setStack((c) => [...c, s]);
  const pop = () => setStack((c) => c.slice(0, -1));
  const goTab = (t: Tab) => { setStack([]); setTab(t); };
  const unread = st.notices.filter((n) => !n.read).length;
  const screen = stack[stack.length - 1];

  return (
    <div className="app">
      {screen ? (
        <ScreenView screen={screen} pop={pop} push={push} say={say} goTab={goTab} setFocusIssue={setFocusIssue} />
      ) : tab === "home" ? (
        <Home push={push} goTab={goTab} unread={unread} />
      ) : tab === "sessions" ? (
        <Sessions push={push} goTab={goTab} />
      ) : tab === "live" ? (
        <Live say={say} focusIssue={focusIssue} clearFocus={() => setFocusIssue(null)} onEnd={() => { setTab("reports"); push({ kind: "report", id: "riverside" }); }} />
      ) : (
        <Reports push={push} />
      )}

      {!screen && (
        <nav className="tabbar" aria-label="App sections">
          {([["home", "Home"], ["sessions", "Sessions"], ["live", "Live"], ["reports", "Reports"]] as [Tab, string][]).map(([t, l]) => (
            <button key={t} type="button" aria-current={tab === t ? "page" : undefined} onClick={() => goTab(t)} className={t === "live" ? "live" : ""}>
              <Icon name={t} />
              {l}
            </button>
          ))}
        </nav>
      )}
      {toast && <div className="app-toast" role="status">{toast}</div>}
    </div>
  );
}

// ---------- shared bits ----------
function TopBar({ title, onBack, right }: { title: string; onBack?: () => void; right?: React.ReactNode }) {
  return (
    <header className="topbar">
      {onBack ? <button type="button" className="iconbtn" onClick={onBack} aria-label="Back">‹</button> : <span />}
      <h1>{title}</h1>
      {right ?? <span />}
    </header>
  );
}

function StepDots({ step }: { step: number }) {
  return (
    <span className="stepdots" aria-label={`Step ${step} of 5: ${STEP_NAMES[step - 1]}`}>
      {STEP_NAMES.map((n, i) => <i key={n} className={i + 1 < step ? "done" : i + 1 === step ? "now" : ""} />)}
    </span>
  );
}

function statusText(id: ProjectId, step: number, booked?: { date: string; slot: string }) {
  if (id === "riverside") return "Live session now";
  if (step === 2) return "Waiting for your model";
  if (step === 3) return "Model checked. Book a session";
  if (step === 4 && booked) return `Session ${new Date(booked.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, ${booked.slot}`;
  return "Report ready";
}

// ---------- home ----------
function Home({ push, goTab, unread }: { push: (s: Screen) => void; goTab: (t: Tab) => void; unread: number }) {
  const st = useStudio();
  const saved = st.issues.reduce((a, i) => a + SAVE[i.sev], 0) + HAFEN_REPORT.reduce((a, i) => a + SAVE[i.sev], 0);
  const fixed = st.issues.filter((i) => isFixed(i, st.edits)).length + 3;
  return (
    <div className="screen">
      <header className="hello">
        <div>
          <span className="brand-sm">SPATI<span>A</span></span>
          <h1>Good afternoon, Steve</h1>
        </div>
        <button type="button" className="iconbtn bell" onClick={() => push({ kind: "notifications" })} aria-label={`Notifications, ${unread} new`}>
          <Icon name="bell" />{unread > 0 && <span className="badge">{unread}</span>}
        </button>
      </header>

      <button type="button" className="livecard" onClick={() => goTab("live")}>
        <span className="livedot">Live now</span>
        <b>Riverside Library</b>
        <span>Focus group of 6 testers is walking your ground floor.</span>
        <span className="go">Join live session</span>
      </button>

      <div className="stats">
        <div><b>{eur(saved)}</b><span>rework avoided</span></div>
        <div><b>{fixed}</b><span>issues fixed in VR</span></div>
      </div>

      <section className="stack" style={{ gap: 8 }}>
        <h2 className="sect">Projects</h2>
        {PROJECTS.map((p) => {
          const step = st.steps[p.id];
          return (
            <button type="button" key={p.id} className="projcard" onClick={() => push({ kind: "project", id: p.id })}>
              <span className="pc-main">
                <b>{p.name}</b>
                <span className="hint">{p.type}, {p.city}</span>
                <span className="pc-status">{statusText(p.id, step, st.bookings[p.id])}</span>
              </span>
              <StepDots step={step} />
            </button>
          );
        })}
      </section>

      <button type="button" className="btn ghost" onClick={() => push({ kind: "calc" })}>Estimate savings for a new project</button>
    </div>
  );
}

// ---------- sessions ----------
function Sessions({ push, goTab }: { push: (s: Screen) => void; goTab: (t: Tab) => void }) {
  const st = useStudio();
  const booked = PROJECTS.filter((p) => st.bookings[p.id]);
  const needs = PROJECTS.filter((p) => st.steps[p.id] === 3);
  return (
    <div className="screen">
      <TopBar title="Sessions" />
      <section className="stack" style={{ gap: 8 }}>
        <h2 className="sect">Booked</h2>
        {booked.map((p) => {
          const b = st.bookings[p.id]!;
          const d = new Date(b.date);
          const live = p.id === "riverside";
          return (
            <button type="button" key={p.id} className="sesscard" onClick={() => (live ? goTab("live") : push({ kind: "project", id: p.id }))}>
              <span className="sc-date"><b>{d.getDate()}</b>{d.toLocaleDateString("en-GB", { month: "short" })}</span>
              <span className="pc-main">
                <b>{p.name}</b>
                <span className="hint">{b.slot}, {b.remote ? "remote" : "Berlin studio"}</span>
                <span className="hint">{b.groups.join(", ")}</span>
              </span>
              {live && <span className="livedot small">Live</span>}
            </button>
          );
        })}
      </section>
      {needs.length > 0 && (
        <section className="stack" style={{ gap: 8 }}>
          <h2 className="sect">Ready to book</h2>
          {needs.map((p) => (
            <div className="card" key={p.id}>
              <b>{p.name}</b>
              <span className="hint">Your model passed the file check.</span>
              <button type="button" className="btn primary small" onClick={() => push({ kind: "book", id: p.id })}>Book a session</button>
            </div>
          ))}
        </section>
      )}
      <div className="card">
        <b>Reminders</b>
        <span className="hint">We send you and every tester an email the day before each session, and a push notification an hour before.</span>
      </div>
    </div>
  );
}

// ---------- live session ----------
function Live({ say, focusIssue, clearFocus, onEnd }: { say: (t: string) => void; focusIssue: Issue | null; clearFocus: () => void; onEnd: () => void }) {
  const st = useStudio();
  const [camera, setCamera] = useState<CameraMode>("orbit");
  const [layers, setLayers] = useState<Layers>({ heat: false, turning: false, testers: true, labels: true });
  const [vision, setVision] = useState<Vision>("normal");
  const [sheet, setSheet] = useState<"feed" | "issues" | "edit" | "view">("feed");
  const [open, setOpen] = useState(false);
  const [tagging, setTagging] = useState(false);
  const [pending, setPending] = useState<{ x: number; y: number } | null>(null);
  const [selected, setSelected] = useState<string | null>(focusIssue?.id ?? null);
  const [focus, setFocus] = useState<{ x: number; y: number } | null>(focusIssue ? { x: focusIssue.x, y: focusIssue.y } : null);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [elapsed, setElapsed] = useState(42 * 60 + 13);
  const seen = useRef<Record<string, number>>({});
  const fixedBefore = useRef<Set<string> | null>(null);

  const addFeed = (f: Omit<FeedItem, "id" | "at">) => setFeed((c) => [{ ...f, id: Math.random().toString(36).slice(2), at: nowLabel() }, ...c].slice(0, 40));

  useEffect(() => { if (focusIssue) clearFocus(); }, [focusIssue, clearFocus]);
  useEffect(() => {
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, []);
  // scripted voice comments arrive during the session
  useEffect(() => {
    if (st.voiceShown >= VOICE_SCRIPT.length) return;
    const t = setTimeout(() => {
      const v = VOICE_SCRIPT[st.voiceShown];
      studio.nextVoice();
      addFeed({ kind: "voice", text: v.text, by: v.by, voice: st.voiceShown });
    }, st.voiceShown === 0 ? 5000 : 14000);
    return () => clearTimeout(t);
  }, [st.voiceShown]);
  // announce when an edit fixes or reopens an issue
  useEffect(() => {
    const now = new Set(st.issues.filter((i) => isFixed(i, st.edits)).map((i) => i.id));
    const before = fixedBefore.current;
    if (before) {
      st.issues.forEach((i) => {
        if (now.has(i.id) && !before.has(i.id)) { addFeed({ kind: "fix", text: `Fixed: ${i.text}` }); say("Fix applied. Testers can try again now."); }
        if (!now.has(i.id) && before.has(i.id)) addFeed({ kind: "issue", text: `Reopened: ${i.text}` });
      });
    }
    fixedBefore.current = now;
  }, [st.edits, st.issues]); // eslint-disable-line react-hooks/exhaustive-deps

  const onTesterEvent = (text: string) => {
    const last = seen.current[text] ?? 0;
    if (Date.now() - last < 25000) return;
    seen.current[text] = Date.now();
    addFeed({ kind: "tester", text });
  };

  const hms = (s: number) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":");
  const sorted = sortIssues(st.issues);

  return (
    <div className="live">
      <div className="live-view">
        <Viewer edits={st.edits} issues={st.issues} camera={camera} layers={layers} vision={vision}
          tagging={tagging} pending={pending} selected={selected} focus={focus}
          onSelect={(id) => { setSelected(id); setSheet("issues"); setOpen(true); }}
          onFloorTap={(x, y) => { setPending({ x, y }); setTagging(false); setOpen(true); }}
          onTesterEvent={onTesterEvent} />
      </div>

      <div className="live-top">
        <span className="livedot">Live {hms(elapsed)}</span>
        <span className="pillbtn">6 testers</span>
        <button type="button" className="pillbtn end" onClick={onEnd}>End</button>
      </div>
      <div className="live-cam">
        <Segmented label="Camera" value={camera} onChange={(c) => { setCamera(c); setFocus(null); }}
          options={[["orbit", "3D"], ["top", "Plan"], ["pov", "Jonas's eyes"]]} />
      </div>
      <div className="fabs">
        <button type="button" className={`fab${tagging ? " on" : ""}`} onClick={() => { setTagging((t) => !t); setPending(null); setOpen(false); }}
          aria-pressed={tagging} aria-label="Tag an issue">+</button>
        <button type="button" className={`fab${layers.heat ? " on" : ""}`} onClick={() => setLayers({ ...layers, heat: !layers.heat })}
          aria-pressed={layers.heat} aria-label="Heatmap">◍</button>
        <button type="button" className={`fab${vision === "low" ? " on" : ""}`} onClick={() => setVision(vision === "low" ? "normal" : "low")}
          aria-pressed={vision === "low"} aria-label="Low-vision filter">◐</button>
      </div>
      {tagging && <div className="tagbanner">Tap the floor where the problem happened</div>}

      <section className={`sheet${open ? " open" : ""}`} aria-label="Session panel">
        <button type="button" className="handle" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? "Collapse panel" : "Expand panel"}>
          <i />
        </button>
        {pending ? (
          <div className="sheet-body">
            <h2 className="sect">New issue</h2>
            <TagForm source="phone" onCancel={() => setPending(null)} onSave={(d) => {
              const i = studio.addIssue({ ...d, ...pending });
              setPending(null);
              setSelected(i.id);
              setSheet("issues");
              addFeed({ kind: "issue", text: `Tagged: ${i.text}` });
              say("Issue saved and pinned to the model");
            }} />
          </div>
        ) : (
          <>
            <div className="sheet-tabs" role="tablist">
              {([["feed", "Feed"], ["issues", `Issues ${st.issues.length}`], ["edit", "Edit"], ["view", "View"]] as const).map(([k, l]) => (
                <button key={k} type="button" role="tab" aria-selected={sheet === k} onClick={() => { setSheet(k); setOpen(true); }}>{l}</button>
              ))}
            </div>
            <div className="sheet-body">
              {sheet === "feed" && (
                feed.length === 0 ? <p className="hint">Comments from testers appear here as they speak. Changes you make in Edit show up too.</p> : (
                  <ul className="feed">
                    {feed.map((f) => (
                      <li key={f.id} className={f.kind}>
                        <span className="hint mono">{f.at}{f.by ? `, ${f.by}` : ""}</span>
                        <span>{f.kind === "voice" ? `“${f.text}”` : f.text}</span>
                        {f.kind === "voice" && f.voice !== undefined && (
                          <button type="button" className="btn ghost small" onClick={() => {
                            const v = VOICE_SCRIPT[f.voice!];
                            const i = studio.addIssue({ x: v.x, y: v.y, sev: v.sev, rule: v.rule, by: v.by, text: v.text.replace(/\.$/, ""), at: "now", source: "phone" });
                            setFeed((c) => c.map((x) => (x.id === f.id ? { ...x, voice: undefined } : x)));
                            setSelected(i.id); setFocus({ x: v.x, y: v.y });
                            say("Comment turned into an issue");
                          }}>Make it an issue</button>
                        )}
                      </li>
                    ))}
                  </ul>
                )
              )}
              {sheet === "issues" && (
                <div className="issues">
                  {sorted.map((i) => (
                    <IssueRow key={i.id} issue={i} n={st.issues.indexOf(i) + 1} edits={st.edits} selected={selected === i.id}
                      onSelect={() => { setSelected(i.id); setFocus({ x: i.x, y: i.y }); setCamera("orbit"); }} />
                  ))}
                </div>
              )}
              {sheet === "edit" && (
                <>
                  <p className="hint" style={{ marginBottom: 10 }}>Changes appear in the testers&apos; headsets straight away. They keep them on.</p>
                  <EditControls edits={st.edits} />
                </>
              )}
              {sheet === "view" && (
                <ViewSettings camera={camera} setCamera={setCamera} layers={layers} setLayers={setLayers} vision={vision} setVision={setVision} />
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

// ---------- reports ----------
function Reports({ push }: { push: (s: Screen) => void }) {
  const st = useStudio();
  return (
    <div className="screen">
      <TopBar title="Reports" />
      <button type="button" className="projcard" onClick={() => push({ kind: "report", id: "riverside" })}>
        <span className="pc-main">
          <b>Riverside Library</b>
          <span className="hint">Draft, updating live. {st.issues.length} issues</span>
        </span>
        <span className="livedot small">Live</span>
      </button>
      <button type="button" className="projcard" onClick={() => push({ kind: "report", id: "hafen" })}>
        <span className="pc-main">
          <b>Hafen Care Home</b>
          <span className="hint">Final, 5 November. 6 issues</span>
        </span>
        <span className="pill">PDF</span>
      </button>
    </div>
  );
}

// ---------- stacked screens ----------
function ScreenView({ screen, pop, push, say, goTab, setFocusIssue }: {
  screen: Screen; pop: () => void; push: (s: Screen) => void; say: (t: string) => void; goTab: (t: Tab) => void; setFocusIssue: (i: Issue) => void;
}) {
  const st = useStudio();
  if (screen.kind === "notifications") return <Notifications pop={pop} />;
  if (screen.kind === "calc") {
    return (
      <div className="screen">
        <TopBar title="Savings estimate" onBack={pop} />
        <SavingsCalc />
      </div>
    );
  }
  const p = PROJECTS.find((x) => x.id === screen.id)!;
  if (screen.kind === "upload") {
    return (
      <div className="screen">
        <TopBar title="Upload model" onBack={pop} />
        <p className="hint">{p.name}</p>
        <UploadFlow projectId={p.id} onDone={() => say("Model received. Confirmation email sent")} />
      </div>
    );
  }
  if (screen.kind === "book") {
    return (
      <div className="screen">
        <TopBar title="Book a session" onBack={pop} />
        <p className="hint">{p.name}</p>
        <BookFlow projectId={p.id} onDone={() => say("Session booked. We'll remind you the day before")} />
      </div>
    );
  }
  if (screen.kind === "report") {
    return (
      <div className="screen">
        <TopBar title="Accessibility report" onBack={pop} />
        <p className="hint">{p.name}{p.id === "riverside" ? ". Tap an issue to see it in the model." : ""}</p>
        <ReportView projectId={p.id} onShowInModel={(i) => { setFocusIssue(i); goTab("live"); }} />
        <div className="row">
          <button type="button" className="btn primary" onClick={() => say("In the real app this saves the report as a PDF")}>Export PDF</button>
          <button type="button" className="btn ghost" onClick={() => say("Share link copied for your client")}>Share with client</button>
        </div>
      </div>
    );
  }

  // project detail
  const step = st.steps[p.id];
  const booking = st.bookings[p.id];
  return (
    <div className="screen">
      <TopBar title={p.name} onBack={pop} />
      <div className="preview3d">
        {p.id === "riverside" ? (
          <Viewer edits={st.edits} issues={st.issues} autoRotate layers={{ testers: true, labels: false }} />
        ) : (
          <div className="noprev">
            <b>{p.name.split(" ").map((w) => w[0]).join("")}</b>
            <span>{step === 2 ? "Upload a model to see it in 3D" : "3D preview ready for the session"}</span>
          </div>
        )}
      </div>
      <ol className="timeline">
        {STEP_NAMES.map((n, i) => (
          <li key={n} className={i + 1 < step ? "done" : i + 1 === step ? "now" : ""}>
            <b>{n}</b>
            <span className="hint">
              {i === 0 && "Savings estimated"}
              {i === 1 && (st.codes[p.id] ? `Model checked, ${st.codes[p.id]}` : "Waiting for your model")}
              {i === 2 && (booking ? `${new Date(booking.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} at ${booking.slot}` : "Not booked yet")}
              {i === 3 && (p.id === "riverside" ? "In progress now" : step > 4 ? "Done" : "After booking")}
              {i === 4 && (step === 5 ? "Report ready" : "After the session")}
            </span>
          </li>
        ))}
      </ol>
      <dl className="facts">
        <dt>Client</dt><dd>{p.client}</dd>
        <dt>Size</dt><dd>{p.area.toLocaleString("en-US")} m²</dd>
        <dt>Standard</dt><dd>DIN 18040-1</dd>
      </dl>
      {step === 2 && <button type="button" className="btn primary" onClick={() => push({ kind: "upload", id: p.id })}>Upload model</button>}
      {step === 3 && <button type="button" className="btn primary" onClick={() => push({ kind: "book", id: p.id })}>Book a session</button>}
      {step === 4 && p.id === "riverside" && <button type="button" className="btn primary" onClick={() => goTab("live")}>Join live session</button>}
      {step === 4 && p.id !== "riverside" && <p className="hint">Session booked. We&apos;ll remind you the day before.</p>}
      {step === 5 && <button type="button" className="btn primary" onClick={() => push({ kind: "report", id: p.id })}>Open report</button>}
    </div>
  );
}

function Notifications({ pop }: { pop: () => void }) {
  const st = useStudio();
  useEffect(() => { studio.readNotices(); }, []);
  return (
    <div className="screen">
      <TopBar title="Notifications" onBack={pop} />
      <ul className="feed">
        {st.notices.map((n) => (
          <li key={n.id}>
            <span className="hint mono">{n.at}</span>
            <b>{n.title}</b>
            <span>{n.body}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
