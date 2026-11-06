"use client";

import Link from "next/link";
import { useState } from "react";
import EmailMessage from "@/components/EmailMessage";
import { fmtDay, fmtShortDay, fmtTime } from "@/lib/data";
import { START_CLOCK, isSent, markRead, setClock, useStore, type Email } from "@/lib/store";

export default function Inbox() {
  const store = useStore();
  const [openId, setOpenId] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  if (!store) return null;

  const clock = new Date(store.clock);
  const byTime = (a: Email, b: Email) => +new Date(b.sendAt) - +new Date(a.sendAt);
  const sent = store.emails.filter((e) => isSent(e, store.clock)).sort(byTime);
  const scheduled = store.emails.filter((e) => !isSent(e, store.clock)).sort((a, b) => -byTime(a, b));
  const open = sent.find((e) => e.id === openId) ?? sent[0];
  const openReg = open && store.registrations.find((r) => r.id === open.regId);
  const next = scheduled[0];

  function select(e: Email) {
    setOpenId(e.id);
    if (!e.read) markRead(e.id);
  }

  function skipTo(e: Email) {
    setClock(new Date(e.sendAt));
    setOpenId(e.id);
    markRead(e.id);
    setToast(`Clock moved to ${fmtShortDay(new Date(e.sendAt))}, ${fmtTime(new Date(e.sendAt))}. The reminder was sent.`);
    setTimeout(() => setToast(""), 3200);
  }

  return (
    <>
      <section className="clock" aria-label="Prototype clock">
        <div>
          <span className="lbl">Prototype clock</span>
          <div className="time" aria-live="polite">
            {fmtDay(clock)}, {fmtTime(clock)}
          </div>
        </div>
        <div className="row">
          {next && (
            <button className="btn primary small" type="button" onClick={() => skipTo(next)}>
              Skip to {fmtShortDay(new Date(next.sendAt))}, {fmtTime(new Date(next.sendAt))}
            </button>
          )}
          {store.clock !== START_CLOCK && (
            <button className="btn ghost small" type="button" onClick={() => setClock(new Date(START_CLOCK))}>
              Reset clock to today
            </button>
          )}
        </div>
      </section>

      {store.emails.length === 0 ? (
        <section className="panel">
          <div className="panel-body">
            <div className="empty">
              The inbox is empty. Sign up for a focus group and your confirmation email will show up here.
              <div className="row" style={{ justifyContent: "center", marginTop: 12 }}>
                <Link className="btn primary" href="/join">Sign up for a session</Link>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="inbox" aria-label="Email inbox">
          <div className="inbox-list">
            <h2>Inbox ({sent.length})</h2>
            {sent.map((e) => (
              <button key={e.id} type="button" className={`mitem${e.read ? "" : " unread"}`}
                aria-current={open?.id === e.id} onClick={() => select(e)}>
                <span className="from">
                  <span>SPATIA Focus Groups</span>
                  <time dateTime={e.sendAt}>{fmtShortDay(new Date(e.sendAt))}</time>
                </span>
                <span className="s">{e.read ? "" : "New: "}{e.subject}</span>
                <span className="dim">To {e.to}</span>
              </button>
            ))}
            {scheduled.length > 0 && (
              <>
                <h2>Scheduled, not sent yet ({scheduled.length})</h2>
                {scheduled.map((e) => (
                  <div key={e.id} className="mitem sched">
                    <span className="from">
                      <span>{e.kind === "reminder" ? "Reminder" : "Email"}</span>
                      <time dateTime={e.sendAt}>{fmtShortDay(new Date(e.sendAt))}, {fmtTime(new Date(e.sendAt))}</time>
                    </span>
                    <span className="s">{e.subject}</span>
                  </div>
                ))}
              </>
            )}
          </div>
          <div className="inbox-read">
            {open && openReg ? <EmailMessage email={open} reg={openReg} /> : <div className="empty">Choose an email to read it.</div>}
          </div>
        </section>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
