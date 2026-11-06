import Link from "next/link";
import HeroPlan from "@/components/HeroPlan";
import { COMPENSATION } from "@/lib/data";

const JOURNEY = [
  { t: "Discover", you: "Estimate how much rework a VR test could save on your project.", us: "Savings calculator and case studies." },
  { t: "Upload", you: "Export your model as OBJ, RVT, IFC or DWG and drop it in.", us: "We check format, size and missing materials straight away." },
  { t: "Book", you: "Pick a date and the tester groups you need.", us: "We recruit the focus group and send everyone a confirmation and a reminder." },
  { t: "Test", you: "Watch testers walk your design at full scale, live or remotely.", us: "Moderators tag issues on the plan. We change the design while testers keep their headsets on." },
  { t: "Improve", you: "Get a short report with issues ranked by priority.", us: "Each issue links to its place in the model, the DIN 18040 rule and the cost of fixing it later." },
];

const FEATURES: { group: string; items: [string, string][] }[] = [
  {
    group: "Walking the space",
    items: [
      ["1:1 true-walk simulation", "Testers physically walk the space at real scale, tracked in the room, with no joystick teleporting."],
      ["Spatial acoustics", "Sound echoes and dampens according to the layout and the materials you chose."],
      ["Photorealistic materials", "Concrete, glass, wood and fabric rendered closely enough to judge the real look."],
    ],
  },
  {
    group: "Changing the design during a session",
    items: [
      ["On-the-fly editing", "Move walls, raise ceilings and shift doors while testers keep their headsets on."],
      ["Material swapping", "Switch flooring, paint and fixtures instantly when testers react to them."],
      ["Design versions", "Save snapshots of a layout so a group can compare two floor plans side by side."],
    ],
  },
  {
    group: "Accessibility checks",
    items: [
      ["Wheelchair turning radius", "Maps the footprint of a wheelchair so corridors and corners can be checked against DIN 18040."],
      ["Visual impairment filters", "Simulates macular degeneration, astigmatism and colour blindness to test signage and wayfinding."],
      ["Sensory overload check", "Finds harsh reverberation and lighting hotspots for autism-friendly, neuro-inclusive spaces."],
    ],
  },
  {
    group: "Focus group analytics",
    items: [
      ["Shared sessions for up to 20 people", "Testers and stakeholders stand in the same virtual building at the same time."],
      ["Heatmaps", "Show where people crowded, hesitated or got lost."],
      ["Gaze tracking", "Shows which signs, edges and hazards people notice first, and which they miss."],
      ["Comments pinned in place", "Spoken feedback is transcribed and pinned to the spot where it was said."],
      ["Session replay", "Replay the session and follow each tester's route through the building."],
    ],
  },
  {
    group: "Fits your workflow",
    items: [
      ["BIM and CAD live sync", "Works with Revit, AutoCAD, Rhino and SketchUp. Changes made in VR update the source file."],
      ["Spectator mode", "Clients and developers watch the session live on a laptop or tablet."],
    ],
  },
];

const TESTERS = [
  ["Wheelchair and mobility aid users", "Door widths, ramps, turning space, counter heights"],
  ["Blind and low-vision testers", "Wayfinding, contrast, stair edges, tactile guidance"],
  ["Deaf and hard of hearing testers", "Visual alarms, sightlines, echo in large rooms"],
  ["Neurodivergent testers", "Noise, glare, crowding, quiet places to retreat"],
  ["Older adults", "Distances, seating, handrails, lighting"],
  ["Parents with strollers", "Lifts, doors, tight corners"],
];

export default function Home() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-h">
        <div className="hero-copy">
          <h1 id="hero-h">Walk the unbuilt.</h1>
          <p className="lede">
            SPATIA puts real people inside your design before it is built. Testers, including wheelchair users and blind
            and deaf testers, walk through it at full scale in VR. You find the problems while they are still cheap to
            fix.
          </p>
          <div className="row">
            <Link className="btn primary" href="/studio">
              Open the architect studio
            </Link>
            <a className="btn ghost" href="/app">
              See the mobile app
            </a>
            <Link className="btn ghost" href="/join">
              Join a focus group as a tester
            </Link>
          </div>
        </div>
        <HeroPlan />
      </section>

      <section className="panel" aria-labelledby="why-h">
        <div className="panel-head">
          <h2 id="why-h">Why test a building before it exists</h2>
        </div>
        <div className="split">
          <div>
            <h3>The problem</h3>
            <p className="measure">
              Each design round is expensive, and nobody can stand in a drawing. Accessibility problems like a door too
              narrow for a wheelchair, a ramp that is too steep or a sign nobody can read usually show up after
              construction, when fixing them means rebuilding.
            </p>
          </div>
          <div>
            <h3>What SPATIA does</h3>
            <p className="measure">
              We turn your model into a space people can walk through in VR. Focus groups of up to 20 testers use it as
              they would use the real building while you watch. When something fails, the design team changes it on the
              spot and the group tries again. That gives you a full plan, do, check, act cycle in one afternoon instead
              of after construction.
            </p>
          </div>
        </div>
      </section>

      <section className="panel" aria-labelledby="how-h">
        <div className="panel-head">
          <h2 id="how-h">How a project runs</h2>
          <p className="aside">Five steps, from first estimate to an accessibility report you can hand to the city.</p>
        </div>
        <ol className="journey" style={{ margin: 0, padding: 0 }}>
          {JOURNEY.map((j, i) => (
            <li key={j.t}>
              <span className="n">Step {i + 1}</span>
              <h3>{j.t}</h3>
              <p>{j.you}</p>
              <p className="dim">{j.us}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel" aria-labelledby="feat-h">
        <div className="panel-head">
          <h2 id="feat-h">What the platform does</h2>
          <p className="aside">Everything a session can do, grouped by what you use it for.</p>
        </div>
        <table className="schedule">
          <caption className="sr-only">SPATIA features by group</caption>
          <tbody>
            {FEATURES.map((g) => (
              <FeatureGroup key={g.group} {...g} />
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel" aria-labelledby="who-h">
        <div className="panel-head">
          <h2 id="who-h">The people who test your design</h2>
          <p className="aside">
            Each focus group is put together for the project. Testers are paid: {COMPENSATION.toLowerCase()}.
          </p>
        </div>
        <div className="profiles">
          {TESTERS.map(([t, d]) => (
            <div key={t}>
              <b>{t}</b>
              <span>{d}</span>
            </div>
          ))}
        </div>
        <div className="panel-body">
          <div className="callout">
            <h3 style={{ fontSize: 22 }}>Want to test new buildings?</h3>
            <p className="measure">
              Sign up for a two-hour session in our Berlin studio. You don&apos;t need any VR experience. We confirm
              your place by email and send a reminder the day before.
            </p>
            <div className="row">
              <Link className="btn primary" href="/join">
                Sign up for a session
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function FeatureGroup({ group, items }: { group: string; items: [string, string][] }) {
  return (
    <>
      <tr className="group">
        <th colSpan={2} scope="colgroup">
          {group}
        </th>
      </tr>
      {items.map(([name, desc]) => (
        <tr key={name}>
          <th scope="row">{name}</th>
          <td>{desc}</td>
        </tr>
      ))}
    </>
  );
}
