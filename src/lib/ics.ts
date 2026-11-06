import { LOCATION, sessionEnd, sessionStart, type Session } from "./data";

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Downloads a real calendar file, with a built-in alert the day before. */
export function downloadIcs(s: Session, ref: string) {
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SPATIA//Focus groups//EN",
    "BEGIN:VEVENT",
    `UID:${ref}@spatia.example`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(sessionStart(s))}`,
    `DTEND:${stamp(sessionEnd(s))}`,
    `SUMMARY:SPATIA VR focus group (${s.project})`,
    `LOCATION:${LOCATION.name}\\, ${LOCATION.address.replace(/,/g, "\\,")}`,
    `DESCRIPTION:Booking reference ${ref}. Please arrive 15 minutes early.`,
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    "DESCRIPTION:Your SPATIA session is tomorrow",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `spatia-session-${ref}.ics` });
  a.click();
  URL.revokeObjectURL(url);
}
