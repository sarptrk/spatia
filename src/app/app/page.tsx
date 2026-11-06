import type { Metadata } from "next";
import Link from "next/link";
import MobileApp from "@/components/mobile/MobileApp";

export const metadata: Metadata = { title: "Architect app" };

export default function AppPage() {
  return (
    <div className="phone-stage">
      <aside className="stage-side">
        <Link href="/" className="brand" style={{ fontSize: 26 }}>SPATI<span>A</span></Link>
        <h1 style={{ fontSize: 30 }}>The architect app</h1>
        <p className="dim measure">
          For architects like Steve: follow every project from upload to report, and join live VR sessions from a phone.
          Everything works, with sample data saved in this browser.
        </p>
        <Link className="btn ghost small" href="/studio">Open the desktop studio</Link>
      </aside>
      <div className="phone" role="application" aria-label="SPATIA mobile app">
        <div className="statusbar" aria-hidden="true"><span>14:02</span><span>5G ▮▮▮ 92%</span></div>
        <MobileApp />
      </div>
      <aside className="stage-side">
        <h2 style={{ fontSize: 18 }}>Try this</h2>
        <ol className="tryit">
          <li>Tap <b>Join live session</b>. Testers walk the 3D building. Jonas, in a wheelchair, gets stuck at door D1.</li>
          <li>Open <b>Edit</b> and widen D1 to 90 cm. Jonas gets through and the issue turns green.</li>
          <li>Tap <b>+</b>, then the floor, to tag a new issue.</li>
          <li>Switch the camera to <b>Jonas&apos;s eyes</b> or try the low-vision filter.</li>
          <li>Press <b>End</b> to see the accessibility report.</li>
          <li>On Home, open <b>Spree Office Tower</b> to upload a model, then book a session for <b>Mitte Primary School</b>.</li>
        </ol>
        <p className="hint">Issues you tag here also appear in the desktop studio.</p>
      </aside>
    </div>
  );
}
