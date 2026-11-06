"use client";

import { useState } from "react";
import Viewer, { type CameraMode, type Layers, type Vision } from "@/components/three/Viewer";
import { BookFlow, EditControls, IssueRow, ReportView, SavingsCalc, Segmented, TagForm, UploadFlow, ViewSettings, sortIssues } from "./parts";
import { PROJECTS, RULES, STEP_NAMES, deskFreeSpaceCm, isFixed, type ProjectId } from "@/lib/building";
import { studio, useStudio } from "@/lib/studioStore";

const STEP_SUB = ["Savings calculator", "Send your model", "Focus group session", "Live 3D session", "Accessibility report"];

export default function Studio() {
  const st = useStudio();
  const [step, setStep] = useState(4);
  const [camera, setCamera] = useState<CameraMode>("orbit");
  const [layers, setLayers] = useState<Layers>({ heat: false, turning: true, testers: true, labels: true });
  const [vision, setVision] = useState<Vision>("normal");
  const [panel, setPanel] = useState<"issues" | "edit" | "view">("issues");
  const [tagging, setTagging] = useState(false);
  const [pending, setPending] = useState<{ x: number; y: number } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ x: number; y: number } | null>(null);
  const [events, setEvents] = useState<string[]>([]);
  const [uploadFor, setUploadFor] = useState<ProjectId>("spree");
  const [bookFor, setBookFor] = useState<ProjectId>("mitte");
  const sel = st.issues.find((i) => i.id === selected);
  const nFixed = st.issues.filter((i) => isFixed(i, st.edits)).length;

  return (
    <>
      <nav className="rail" aria-label="Project steps">
        {STEP_NAMES.map((n, i) => (
          <button key={n} type="button" aria-current={step === i + 1 ? "step" : undefined} onClick={() => setStep(i + 1)}>
            <span className="n">Step {i + 1}</span>
            <span className="t">{n}</span>
            <span className="s">{STEP_SUB[i]}</span>
          </button>
        ))}
      </nav>

      {step === 1 && (
        <section className="panel">
          <div className="panel-head"><h2>How much rework could you avoid?</h2><p className="aside">Compare the cost of a VR test with fixing problems after construction.</p></div>
          <div className="panel-body cols">
            <SavingsCalc />
            <div className="stack">
              <h3 style={{ fontSize: 20 }}>Why not a normal 3D walkthrough?</h3>
              <p className="measure">A walkthrough shows how a building looks. A SPATIA session shows how people use it: a wheelchair user stuck at a door, a low-vision tester missing the stairs, a deaf tester who can&apos;t follow the room. Those are the problems that cost money later.</p>
              <button type="button" className="btn primary" style={{ justifySelf: "start" }} onClick={() => setStep(2)}>Start with your model</button>
            </div>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="panel">
          <div className="panel-head"><h2>Upload your model</h2><p className="aside">We check format, size and missing materials before anything goes to VR.</p></div>
          <div className="panel-body cols">
            <div className="stack">
              <div className="field">
                <label htmlFor="up-proj">Project</label>
                <select id="up-proj" value={uploadFor} onChange={(e) => setUploadFor(e.target.value as ProjectId)}>
                  {PROJECTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <UploadFlow key={uploadFor} projectId={uploadFor} />
            </div>
            <div className="stack">
              <h3 style={{ fontSize: 20 }}>Your projects</h3>
              {PROJECTS.map((p) => (
                <div key={p.id} className="file">
                  <span className="ext">{st.codes[p.id] ? "OK" : "—"}</span>
                  <span className="name">{p.name}</span>
                  <span className="hint">{st.codes[p.id] ?? "No model yet"}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="panel">
          <div className="panel-head"><h2>Book a VR focus group</h2><p className="aside">The price is an estimate until a free 15-minute call.</p></div>
          <div className="panel-body cols">
            <div className="stack">
              <div className="field">
                <label htmlFor="bk-proj">Project</label>
                <select id="bk-proj" value={bookFor} onChange={(e) => setBookFor(e.target.value as ProjectId)}>
                  {PROJECTS.filter((p) => p.id !== "riverside").map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <BookFlow key={bookFor} projectId={bookFor} />
            </div>
            <div className="stack">
              <h3 style={{ fontSize: 20 }}>What happens after booking</h3>
              <ol className="steps" style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 8 }}>
                <li>We recruit testers from the groups you choose through the SPATIA sign-up page.</li>
                <li>Every tester gets a confirmation email and a reminder the day before.</li>
                <li>You get a reminder too, with a link to watch live from your desk or phone.</li>
              </ol>
            </div>
          </div>
        </section>
      )}

      {step === 4 && (
        <section className="panel">
          <div className="panel-head">
            <h2>Riverside Library, live session</h2>
            <p className="aside"><span className="livedot">Live</span> 3 testers shown. {st.issues.length} issues, {nFixed} fixed in VR.</p>
          </div>
          <div className="studio">
            <div className="studio-view">
              <div className="studio-tools">
                <Segmented label="Camera" value={camera} onChange={(c) => { setCamera(c); setFocus(null); }}
                  options={[["orbit", "3D"], ["top", "Plan"], ["pov", "Jonas's eyes"]]} />
                <button type="button" className={`btn small ${tagging ? "primary" : "ghost"}`} aria-pressed={tagging}
                  onClick={() => { setTagging(!tagging); setPending(null); }}>
                  {tagging ? "Click the floor to place the issue" : "Tag an issue"}
                </button>
              </div>
              <div className="studio-canvas">
                <Viewer edits={st.edits} issues={st.issues} camera={camera} layers={layers} vision={vision}
                  tagging={tagging} pending={pending} selected={selected} focus={focus}
                  onSelect={(id) => { setSelected(id); setPanel("issues"); }}
                  onFloorTap={(x, y) => { setPending({ x, y }); setTagging(false); }}
                  onTesterEvent={(t) => setEvents((c) => (c[0] === t ? c : [t, ...c].slice(0, 4)))} />
              </div>
              {events.length > 0 && (
                <ul className="eventlog" aria-live="polite">
                  {events.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              )}
            </div>
            <aside className="studio-side">
              {pending ? (
                <>
                  <h3 style={{ fontSize: 18 }}>New issue</h3>
                  <TagForm source="desktop" onCancel={() => setPending(null)} onSave={(d) => {
                    const i = studio.addIssue({ ...d, ...pending });
                    setPending(null); setSelected(i.id);
                  }} />
                </>
              ) : (
                <>
                  <div className="sheet-tabs" role="tablist" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
                    {([["issues", `Issues ${st.issues.length}`], ["edit", "Edit design"], ["view", "View"]] as const).map(([k, l]) => (
                      <button key={k} type="button" role="tab" aria-selected={panel === k} onClick={() => setPanel(k)}>{l}</button>
                    ))}
                  </div>
                  <div className="studio-panel">
                    {panel === "issues" && (
                      <>
                        {sel && (
                          <div className="callout">
                            <b>{sel.text}</b>
                            <span className="hint">{RULES[sel.rule].std}</span>
                            <span>{RULES[sel.rule].rec}</span>
                            <div className="row">
                              {sel.source !== "session" && <button type="button" className="btn ghost small" onClick={() => { studio.removeIssue(sel.id); setSelected(null); }}>Remove</button>}
                              {["door", "ramp", "turn"].includes(sel.rule) && <button type="button" className="btn primary small" onClick={() => setPanel("edit")}>Fix it in the design</button>}
                            </div>
                          </div>
                        )}
                        <div className="issues">
                          {sortIssues(st.issues).map((i) => (
                            <IssueRow key={i.id} issue={i} n={st.issues.indexOf(i) + 1} edits={st.edits} selected={selected === i.id}
                              onSelect={() => { setSelected(i.id); setFocus({ x: i.x, y: i.y }); setCamera("orbit"); }} />
                          ))}
                        </div>
                      </>
                    )}
                    {panel === "edit" && (
                      <>
                        <p className="hint" style={{ marginBottom: 12 }}>Testers keep their headsets on. Watch Jonas try door D1 again after you widen it. Free space at the desk now: {deskFreeSpaceCm(st.edits.deskShiftCm)} cm.</p>
                        <EditControls edits={st.edits} />
                      </>
                    )}
                    {panel === "view" && <ViewSettings camera={camera} setCamera={setCamera} layers={layers} setLayers={setLayers} vision={vision} setVision={setVision} />}
                  </div>
                </>
              )}
            </aside>
          </div>
          <div className="nav-row">
            <a className="btn ghost small" href="/architect-app.html">Classic 2D version</a>
            <button type="button" className="btn primary" onClick={() => setStep(5)}>End session and view report</button>
          </div>
        </section>
      )}

      {step === 5 && (
        <section className="panel">
          <div className="panel-head"><h2>Accessibility report, Riverside Library</h2><p className="aside">Sorted by priority. Savings compare fixing now with rebuilding after construction.</p></div>
          <div className="panel-body">
            <ReportView projectId="riverside" onShowInModel={(i) => { setStep(4); setSelected(i.id); setFocus({ x: i.x, y: i.y }); }} />
            <div className="row">
              <button type="button" className="btn primary" onClick={() => window.print()}>Print or save as PDF</button>
              <button type="button" className="btn ghost" onClick={() => setStep(2)}>Upload a revised design</button>
              <button type="button" className="btn ghost" onClick={() => { studio.reset(); setStep(4); }}>Reset the demo</button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
