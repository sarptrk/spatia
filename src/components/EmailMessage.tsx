import { LOCATION, fmtDay, fmtTime, getSession, sessionEnd, sessionStart, supportLabel } from "@/lib/data";
import type { Email, Registration } from "@/lib/store";

export const FROM = "SPATIA Focus Groups <focusgroups@spatia.example>";

/** The email exactly as the tester would receive it. */
export default function EmailMessage({ email, reg }: { email: Email; reg: Registration }) {
  const s = getSession(reg.sessionId)!;
  const start = sessionStart(s);
  const first = reg.name.split(" ")[0];
  const sent = new Date(email.sendAt);

  return (
    <article className="mail" aria-label={`Email: ${email.subject}`}>
      <div className="mail-head">
        <span><b>From</b> {FROM}</span>
        <span><b>To</b> {email.to}</span>
        <span><b>Sent</b> {fmtDay(sent)}, {fmtTime(sent)}</span>
        <span className="subj">{email.subject}</span>
      </div>
      <div className="mail-body">
        <span className="mail-brand">SPATI<span>A</span></span>
        {email.kind === "confirmation" ? (
          <>
            <p>Hi {first},</p>
            <p>Thank you for signing up. Your place in the focus group is confirmed.</p>
          </>
        ) : (
          <>
            <p>Hi {first},</p>
            <p>Your VR session is <b>tomorrow</b>. Here is everything you need.</p>
          </>
        )}

        <div className="mail-card">
          <div className="date">
            <span>{start.toLocaleDateString("en-GB", { month: "short" })}</span>
            <b>{start.getDate()}</b>
            <span>{start.toLocaleDateString("en-GB", { weekday: "short" })}</span>
          </div>
          <div className="info">
            <b>{fmtDay(start)}</b>
            <span>{fmtTime(start)} to {fmtTime(sessionEnd(s))}. Please arrive 15 minutes early.</span>
            <span>{LOCATION.name}, {LOCATION.address}</span>
            <span>Project: {s.project}, {s.space.toLowerCase()}</span>
          </div>
        </div>

        {email.kind === "confirmation" ? (
          <>
            <p><b>What happens in the session</b></p>
            <ul>
              <li>A moderator helps you put on the headset and explains everything first.</li>
              <li>You walk through a building that hasn&apos;t been built yet and use it as you normally would.</li>
              <li>Say out loud what feels difficult. The design team may change things while you are inside.</li>
              <li>There is a break every 20 minutes, and you can stop whenever you like.</li>
            </ul>
          </>
        ) : (
          <>
            <p><b>Before you leave</b></p>
            <ul>
              <li>Bring a photo ID. If you wear glasses, bring them, as they fit under the headset.</li>
              <li>{LOCATION.access}</li>
              <li>Eat something light beforehand. It helps if you are prone to motion sickness.</li>
            </ul>
          </>
        )}

        {reg.support.length > 0 && (
          <>
            <p><b>We have arranged</b></p>
            <ul>
              {reg.support.map((id) => <li key={id}>{supportLabel(id)}</li>)}
            </ul>
          </>
        )}

        <p>
          Can&apos;t make it any more? Reply to this email or call +49 30 1234 5678 so we can offer your place to
          someone else.
        </p>
        <p>
          <span className="mbtn">{email.kind === "confirmation" ? "Add to calendar" : "Get directions"}</span>
        </p>
        <p>See you there,<br />The SPATIA focus group team</p>
        <p className="foot">
          Booking reference {reg.id}. You get this email because you signed up for a SPATIA focus group.
          {email.kind === "confirmation" && " We will send a reminder the day before your session."}
        </p>
      </div>
    </article>
  );
}
