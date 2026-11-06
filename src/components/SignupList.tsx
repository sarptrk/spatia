"use client";

import { useState } from "react";
import {
  SESSIONS,
  SUPPORT,
  fmtDay,
  fmtMonth,
  fmtShortDay,
  fmtTime,
  profileLabel,
  sessionEnd,
  sessionStart,
  supportLabel,
  type ProfileId,
  type Session,
  type SupportId,
} from "@/lib/data";
import { cancelRegistration, isSent, resetDemo, useStore } from "@/lib/store";

type Row = { id: string; name: string; profiles: ProfileId[]; support: SupportId[]; vr: string; reminder: string; isNew: boolean };

// Sample testers who "already signed up", so the list isn't empty in a demo.
const NAMES = ["Lena Hoffmann", "Jonas Weber", "Amira Haddad", "Paul Schneider", "Mia Krüger", "Elif Yılmaz", "Tobias Braun",
  "Sofia Rossi", "Karl Becker", "Hannah Wolf", "Noah Fischer", "Greta Lange", "Yusuf Demir", "Clara Vogel", "Ben Richter"];
const SUP: SupportId[][] = [["companion"], [], ["seated"], ["interpreter"], [], ["audio", "documents"], ["quiet"], [], ["transport"], []];

function sampleRows(s: Session): Row[] {
  const seed = parseInt(s.id.slice(2), 10);
  return Array.from({ length: s.seeded }, (_, i) => {
    const focus: ProfileId[] = s.focus.length ? [s.focus[i % s.focus.length]] : ["none"];
    let support = SUP[(seed + i) % SUP.length];
    if (s.focus.includes("hearing") && i % 2 === 0) support = ["interpreter"];
    if (s.focus.includes("vision") && i % 2 === 0) support = ["audio", "companion"];
    return { id: `${s.id}-${i}`, name: NAMES[(seed + i * 4) % NAMES.length], profiles: focus, support,
      vr: i % 3 ? "Never" : "A few times", reminder: "scheduled", isNew: false };
  });
}

export default function SignupList() {
  const store = useStore();
  const [sel, setSel] = useState(SESSIONS[0].id);
  if (!store) return null;

  const session = SESSIONS.find((s) => s.id === sel)!;
  const real: Row[] = store.registrations
    .filter((r) => r.sessionId === sel)
    .map((r) => {
      const rem = store.emails.find((e) => e.regId === r.id && e.kind === "reminder");
      return { id: r.id, name: r.name, profiles: r.profiles, support: r.support, vr: r.vr, isNew: true,
        reminder: rem ? (isSent(rem, store.clock) ? "sent" : "scheduled") : "—" };
    });
  const rows = [...real, ...sampleRows(session)];
  const count = (id: string) => SESSIONS.find((s) => s.id === id)!.seeded + store.registrations.filter((r) => r.sessionId === id).length;
  const needTotals = SUPPORT.map((s) => ({ ...s, n: rows.filter((r) => r.support.includes(s.id)).length })).filter((s) => s.n);
  const start = sessionStart(session);

  return (
    <>
      <section className="panel">
        <div className="panel-head">
          <h1 style={{ fontSize: 26 }}>Focus group sign-ups</h1>
          <p className="aside">The moderator view. Use it to plan staff, interpreters and headsets for each session.</p>
        </div>
      </section>

      <section className="mod">
        <nav className="mod-list" aria-label="Sessions">
          {SESSIONS.map((s) => {
            const d = sessionStart(s);
            const n = count(s.id);
            return (
              <button key={s.id} type="button" className="mrow" aria-current={sel === s.id} onClick={() => setSel(s.id)}>
                <span className="datebox" style={{ borderLeft: 0, paddingLeft: 0 }}>
                  <span className="d" style={{ display: "block" }}>{d.getDate()}</span>
                  <span className="m">{fmtMonth(d)}</span>
                </span>
                <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                  <b style={{ fontSize: 15 }}>{s.focusLabel}</b>
                  <span className="dim">{s.project}</span>
                  <span className="seats" style={{ textAlign: "left" }}>
                    {n >= s.capacity ? "Full" : `${n} of ${s.capacity} places taken`}
                    <span className="bar" aria-hidden="true"><i style={{ width: `${Math.min(1, n / s.capacity) * 100}%` }} /></span>
                  </span>
                </span>
              </button>
            );
          })}
          <div style={{ padding: 14 }}>
            <button className="btn ghost small" type="button" onClick={() => { if (confirmReset()) resetDemo(); }}>
              Reset demo data
            </button>
          </div>
        </nav>

        <div className="panel-body" style={{ alignContent: "start", minWidth: 0 }}>
          <div className="stack" style={{ gap: 4 }}>
            <h2 style={{ fontSize: 24 }}>{session.focusLabel}</h2>
            <p className="dim">
              {fmtDay(start)}, {fmtTime(start)}–{fmtTime(sessionEnd(session))}. {session.project}: {session.space.toLowerCase()}.
              Reminders go out {fmtShortDay(new Date(start.getTime() - 864e5))} at 09:00.
            </p>
          </div>

          <div className="callout">
            <b>To prepare for this session</b>
            {needTotals.length ? (
              <div className="needs">
                {needTotals.map((s) => <span className="pill" key={s.id}>{s.label}: {s.n}</span>)}
              </div>
            ) : (
              <p className="dim">No extra support requested yet.</p>
            )}
          </div>

          <div style={{ overflowX: "auto" }}>
            <table className="rtable">
              <caption className="sr-only">Testers signed up for this session</caption>
              <thead>
                <tr><th scope="col">Tester</th><th scope="col">Describes themselves as</th><th scope="col">Support</th><th scope="col">VR before</th><th scope="col">Reminder</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {r.name}
                      {r.isNew && <span className="tag-new">Signed up in this browser</span>}
                      {r.isNew && (
                        <div>
                          <button type="button" className="btn ghost small" style={{ marginTop: 6 }}
                            onClick={() => cancelRegistration(r.id)}>Cancel sign-up</button>
                        </div>
                      )}
                    </td>
                    <td>{r.profiles.map(profileLabel).join(", ")}</td>
                    <td>{r.support.length ? r.support.map(supportLabel).join(", ") : <span className="dim">None</span>}</td>
                    <td>{r.vr}</td>
                    <td>{r.reminder === "sent" ? "Sent" : "Scheduled"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="dim">Testers without the “signed up in this browser” label are sample data.</p>
        </div>
      </section>
    </>
  );
}

// Plain confirm is acceptable here: it guards a destructive demo action.
function confirmReset() {
  return window.confirm("Delete all sign-ups and emails made in this browser and reset the clock?");
}
