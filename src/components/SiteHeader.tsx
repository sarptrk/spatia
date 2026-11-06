"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Each page is a "sheet" in the drawing set; the title block shows which one you're on.
const SHEETS = [
  { href: "/", n: "A-01", t: "Introduction" },
  { href: "/studio", n: "A-02", t: "Architect studio" },
  { href: "/app", n: "A-03", t: "Mobile app" },
  { href: "/join", n: "A-04", t: "Join a focus group" },
  { href: "/inbox", n: "A-05", t: "Email inbox" },
  { href: "/moderator", n: "A-06", t: "Sign-up list" },
] as { href: string; n: string; t: string; external?: boolean }[];

export default function SiteHeader() {
  const path = usePathname();
  const current =
    SHEETS.find((s) => s.href !== "/" && path.startsWith(s.href)) ?? (path === "/" ? SHEETS[0] : undefined);

  return (
    <div>
      <header className="titleblock">
        <div>
          <Link href="/" className="brand" aria-label="SPATIA home">
            SPATI<span>A</span>
          </Link>
          <p className="tagline">Walk the unbuilt. Test accessibility before you build.</p>
        </div>
        <dl className="tb-meta" style={{ margin: 0 }}>
          <dt>Sheet</dt>
          <dd style={{ margin: 0 }}>
            <b>{current ? `${current.n} ${current.t}` : "—"}</b>
          </dd>
          <dt>Discipline</dt>
          <dd style={{ margin: 0 }}>
            <b>Spatial design</b>
          </dd>
          <dt>Standard</dt>
          <dd style={{ margin: 0 }}>
            <b>DIN 18040</b>
          </dd>
        </dl>
      </header>
      <nav className="sitenav" aria-label="Sheets">
        {SHEETS.map((s) => {
          const inner = (
            <>
              <span className="n">{s.n}</span>
              <span className="t">{s.t}</span>
            </>
          );
          const active = current?.href === s.href;
          return s.external ? (
            <a key={s.href} href={s.href}>
              {inner}
            </a>
          ) : (
            <Link key={s.href} href={s.href} aria-current={active ? "page" : undefined}>
              {inner}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
