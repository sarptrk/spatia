"use client";

import Link from "next/link";
import EmailMessage from "@/components/EmailMessage";
import { downloadIcs } from "@/lib/ics";
import { fmtDay, fmtShortDay, fmtTime, getSession, sessionStart } from "@/lib/data";
import { useStore } from "@/lib/store";

export default function Confirmed({ id }: { id?: string }) {
  const store = useStore();
  if (!store) return null; // waiting for localStorage

  const reg = store.registrations.find((r) => r.id === id);
  if (!reg) {
    return (
      <section className="panel">
        <div className="panel-body">
          <div className="empty">
            We couldn&apos;t find that sign-up in this browser. It may have been cancelled or the demo was reset.
            <div className="row" style={{ justifyContent: "center", marginTop: 12 }}>
              <Link className="btn primary" href="/join">Sign up for a session</Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const s = getSession(reg.sessionId)!;
  const confirmation = store.emails.find((e) => e.regId === reg.id && e.kind === "confirmation")!;
  const reminder = store.emails.find((e) => e.regId === reg.id && e.kind === "reminder");
  const remindAt = reminder ? new Date(reminder.sendAt) : null;

  return (
    <>
      <section className="confirm" aria-live="polite">
        <h1 style={{ fontSize: 32 }}>You&apos;re signed up, {reg.name.split(" ")[0]}.</h1>
        <p>
          {fmtDay(sessionStart(s))} at {fmtTime(sessionStart(s))}, {s.project}. Booking reference{" "}
          <b className="mono">{reg.id}</b>.
        </p>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>What happens next</h2>
        </div>
        <div className="panel-body cols">
          <ol className="stack steps" style={{ margin: 0, paddingLeft: 20 }}>
            <li>
              <b>Confirmation email: sent</b>
              <p className="dim">To {reg.email}. The email is shown on this page.</p>
            </li>
            <li>
              <b>Reminder email: scheduled</b>
              <p className="dim">
                {remindAt ? `${fmtShortDay(remindAt)} at ${fmtTime(remindAt)}, the day before your session.` : "—"}
              </p>
            </li>
            <li>
              <b>Your session</b>
              <p className="dim">{fmtDay(sessionStart(s))}. Please arrive 15 minutes early.</p>
            </li>
          </ol>
          <div className="stack">
            <div className="row">
              <button className="btn primary" type="button" onClick={() => downloadIcs(s, reg.id)}>
                Add to calendar
              </button>
              <Link className="btn ghost" href="/inbox">Open the email inbox demo</Link>
            </div>
            <p className="dim">
              In the inbox demo you can move the prototype clock forward to the day before the session and see the
              reminder arrive.
            </p>
          </div>
        </div>
      </section>

      <section className="stack" aria-labelledby="sent-h">
        <h2 id="sent-h" style={{ fontSize: 22 }}>The confirmation email we just sent</h2>
        <EmailMessage email={confirmation} reg={reg} />
      </section>
    </>
  );
}
