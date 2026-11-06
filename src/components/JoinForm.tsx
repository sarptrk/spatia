"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  COMPENSATION,
  LOCATION,
  PROFILES,
  SESSIONS,
  SUPPORT,
  fmtMonth,
  fmtTime,
  sessionEnd,
  sessionStart,
  type ProfileId,
  type SupportId,
} from "@/lib/data";
import { register, useStore } from "@/lib/store";

type Errors = Partial<Record<"name" | "email" | "age" | "profiles" | "session" | "consent" | "guardian", string>>;

const AGES = ["Under 18", "18 to 34", "35 to 49", "50 to 64", "65 or over"];

export default function JoinForm() {
  const router = useRouter();
  const store = useStore();
  const summaryRef = useRef<HTMLDivElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [profiles, setProfiles] = useState<ProfileId[]>([]);
  const [support, setSupport] = useState<SupportId[]>([]);
  const [notes, setNotes] = useState("");
  const [vr, setVr] = useState("Never");
  const [motion, setMotion] = useState("Not sure");
  const [sessionId, setSessionId] = useState("");
  const [consent, setConsent] = useState(false);
  const [guardian, setGuardian] = useState(false);
  const [attempted, setAttempted] = useState(false);

  const taken = (id: string) =>
    (SESSIONS.find((s) => s.id === id)?.seeded ?? 0) +
    (store?.registrations.filter((r) => r.sessionId === id).length ?? 0);

  function toggleProfile(id: ProfileId) {
    setProfiles((cur) => {
      if (id === "none") return cur.includes("none") ? [] : ["none"];
      const without = cur.filter((p) => p !== "none");
      return without.includes(id) ? without.filter((p) => p !== id) : [...without, id];
    });
  }
  const toggleSupport = (id: SupportId) =>
    setSupport((cur) => (cur.includes(id) ? cur.filter((p) => p !== id) : [...cur, id]));

  function validate(): Errors {
    const e: Errors = {};
    if (!name.trim()) e.name = "Enter your full name.";
    if (!email.trim()) e.email = "Enter your email address. We send your confirmation there.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Enter an email address like name@example.com.";
    if (!age) e.age = "Choose your age group.";
    if (!profiles.length) e.profiles = "Choose at least one option. Pick “None of these” if nothing applies.";
    if (!sessionId) e.session = "Choose a session.";
    if (age === "Under 18" && !guardian) e.guardian = "Testers under 18 need a parent or guardian with them.";
    if (!consent) e.consent = "Agree to the session recording to take part.";
    return e;
  }

  // After the first submit, errors update live so each one clears as it is fixed.
  const errors: Errors = attempted ? validate() : {};

  function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    const e = validate();
    setAttempted(true);
    if (Object.keys(e).length) {
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    const reg = register({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      age,
      profiles,
      support,
      notes: notes.trim(),
      vr,
      motion,
      sessionId,
    });
    router.push(`/join/confirmed?id=${reg.id}`);
  }

  const errList = Object.entries(errors) as [keyof Errors, string][];
  const anchor: Record<keyof Errors, string> = {
    name: "f-name",
    email: "f-email",
    age: "f-age",
    profiles: "f-profiles",
    session: "f-session",
    guardian: "f-guardian",
    consent: "f-consent",
  };

  return (
    <form className="panel" onSubmit={onSubmit} noValidate>
      <div className="panel-head">
        <h2>Sign up for a VR focus group</h2>
        <p className="aside">
          About 5 minutes. Sessions take place at {LOCATION.name}, Berlin. {COMPENSATION}.
        </p>
      </div>

      {errList.length > 0 && (
        <div style={{ padding: "20px 20px 0" }}>
          <div className="errsummary" ref={summaryRef} tabIndex={-1} role="alert">
            <b>
              {errList.length === 1 ? "One thing needs" : `${errList.length} things need`} fixing before you can sign up
            </b>
            <ul>
              {errList.map(([k, msg]) => (
                <li key={k}>
                  <a href={`#${anchor[k]}`}>{msg}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* 1 about you */}
      <div className="formsection">
        <header>
          <span className="num">Part 1 of 4</span>
          <h3>About you</h3>
          <p>We only use this to organise your session.</p>
        </header>
        <div className="stack">
          <div className="field">
            <label htmlFor="f-name">Full name</label>
            <input id="f-name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)}
              aria-invalid={!!errors.name} aria-describedby={errors.name ? "e-name" : undefined} />
            {errors.name && <span className="err" id="e-name">{errors.name}</span>}
          </div>
          <div className="cols" style={{ gap: 14 }}>
            <div className="field">
              <label htmlFor="f-email">Email</label>
              <input id="f-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!errors.email} aria-describedby={errors.email ? "e-email" : "h-email"} />
              {errors.email ? <span className="err" id="e-email">{errors.email}</span> : <span className="hint" id="h-email">Your confirmation and reminder go here.</span>}
            </div>
            <div className="field">
              <label htmlFor="f-phone">Phone (optional)</label>
              <input id="f-phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} aria-describedby="h-phone" />
              <span className="hint" id="h-phone">Only used if something changes on the day.</span>
            </div>
          </div>
          <div className="field">
            <label htmlFor="f-age">Age group</label>
            <select id="f-age" value={age} onChange={(e) => setAge(e.target.value)} aria-invalid={!!errors.age}
              aria-describedby={errors.age ? "e-age" : undefined}>
              <option value="">Choose…</option>
              {AGES.map((a) => <option key={a}>{a}</option>)}
            </select>
            {errors.age && <span className="err" id="e-age">{errors.age}</span>}
          </div>
          {age === "Under 18" && (
            <label className="check" id="f-guardian">
              <input type="checkbox" checked={guardian} onChange={(e) => setGuardian(e.target.checked)} aria-invalid={!!errors.guardian} />
              <span>
                A parent or guardian will come with me and sign the consent form
                {errors.guardian && <small className="err">{errors.guardian}</small>}
              </span>
            </label>
          )}
        </div>
      </div>

      {/* 2 accessibility */}
      <div className="formsection">
        <header>
          <span className="num">Part 2 of 4</span>
          <h3>Your access needs</h3>
          <p>This helps us match you to the right session and prepare the studio. You can skip the support list.</p>
        </header>
        <div className="stack">
          <fieldset id="f-profiles" aria-describedby={errors.profiles ? "e-profiles" : undefined}>
            <legend className="legend">Which of these describe you?</legend>
            {errors.profiles && <span className="err" id="e-profiles" style={{ display: "block", marginTop: 4 }}>{errors.profiles}</span>}
            <div className="checks">
              {PROFILES.map((p) => (
                <label className="check" key={p.id}>
                  <input type="checkbox" checked={profiles.includes(p.id)} onChange={() => toggleProfile(p.id)} />
                  <span>{p.label}<small>{p.detail}</small></span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="legend">What support should we arrange?</legend>
            <p className="hint">The studio is step-free with an accessible toilet. Tell us about anything else.</p>
            <div className="checks">
              {SUPPORT.map((s) => (
                <label className="check" key={s.id}>
                  <input type="checkbox" checked={support.includes(s.id)} onChange={() => toggleSupport(s.id)} />
                  <span>{s.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="field">
            <label htmlFor="f-notes">Anything else we should know? (optional)</label>
            <textarea id="f-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="For example: I use a guide dog" />
          </div>
        </div>
      </div>

      {/* 3 session */}
      <div className="formsection">
        <header>
          <span className="num">Part 3 of 4</span>
          <h3>Choose a session</h3>
          <p>Sessions marked “Matches you” are looking for people like you. Any session you have time for is welcome.</p>
        </header>
        <fieldset className="stack" id="f-session" aria-describedby={errors.session ? "e-session" : undefined}>
          <legend className="sr-only">Session</legend>
          {errors.session && <span className="err" id="e-session">{errors.session}</span>}
          <div className="sessions">
            {SESSIONS.map((s) => {
              const start = sessionStart(s);
              const t = taken(s.id);
              const left = Math.max(0, s.capacity - t);
              const full = left === 0;
              const matches = profiles.some((p) => s.focus.includes(p)) || (s.focus.length === 0 && profiles.length > 0);
              return (
                <label className={`session${full ? " full" : ""}`} key={s.id}>
                  <input type="radio" name="session" value={s.id} disabled={full} checked={sessionId === s.id}
                    onChange={() => setSessionId(s.id)} />
                  <span className="datebox">
                    <span className="d">{start.getDate()}</span>
                    <span className="m" style={{ display: "block" }}>
                      {fmtMonth(start)} {start.toLocaleDateString("en-GB", { weekday: "short" })}
                    </span>
                  </span>
                  <span className="what">
                    <b>
                      {s.focusLabel}
                      {matches && !full && <span className="match">Matches you</span>}
                    </b>
                    <span>
                      {fmtTime(start)}–{fmtTime(sessionEnd(s))}. {s.project}: {s.space.toLowerCase()}
                    </span>
                  </span>
                  <span className="seats">
                    {full ? "Full" : `${left} of ${s.capacity} places left`}
                    <span className="bar" aria-hidden="true"><i style={{ width: `${(Math.min(t, s.capacity) / s.capacity) * 100}%` }} /></span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </div>

      {/* 4 vr + consent */}
      <div className="formsection">
        <header>
          <span className="num">Part 4 of 4</span>
          <h3>VR comfort and consent</h3>
          <p>Sessions have short breaks every 20 minutes. You can stop at any time.</p>
        </header>
        <div className="stack">
          <div className="cols" style={{ gap: 14 }}>
            <div className="field">
              <label htmlFor="f-vr">Have you used a VR headset before?</label>
              <select id="f-vr" value={vr} onChange={(e) => setVr(e.target.value)}>
                <option>Never</option>
                <option>A few times</option>
                <option>Regularly</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="f-motion">Do you get motion sickness?</label>
              <select id="f-motion" value={motion} onChange={(e) => setMotion(e.target.value)}>
                <option>No</option>
                <option>Sometimes</option>
                <option>Yes</option>
                <option>Not sure</option>
              </select>
            </div>
          </div>
          <label className="check" id="f-consent">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} aria-invalid={!!errors.consent} />
            <span>
              I agree that my movements, gaze and spoken comments are recorded during the session. Recordings are only
              used for the project report and deleted after 12 months.
              {errors.consent && <small className="err">{errors.consent}</small>}
            </span>
          </label>
          <div className="row">
            <button className="btn primary" type="submit">Sign up</button>
            <span className="hint">We email your confirmation right away and a reminder the day before.</span>
          </div>
        </div>
      </div>
    </form>
  );
}
