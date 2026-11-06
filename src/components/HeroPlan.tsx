// Floor plan of the sample project. A tester's walking route draws itself once
// on load, ending in the 150 cm wheelchair turning area required by DIN 18040.
export default function HeroPlan() {
  const route =
    "M275 374 V300 C275 284 215 292 215 266 V200 C215 176 214 158 194 158 H150 C124 158 116 146 116 126";
  return (
    <figure className="hero-plan" style={{ margin: 0 }}>
      <svg
        viewBox="0 0 520 390"
        role="img"
        aria-label="Floor plan of a library. A wheelchair tester's route runs from the entrance ramp, through the corridor and door D1, into the reading room, where a 150 centimetre turning circle is marked."
      >
        <defs>
          <mask id="walk-reveal">
            <path d={route} className="walk-mask" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1 }} />
          </mask>
        </defs>
        {/* walls */}
        <path className="plan-wall" d="M40 40 H480 V340 H300 M250 340 H40 Z" />
        <path className="plan-wall" d="M200 40 V140 M200 175 V220 H40" />
        <path className="plan-wall" d="M330 40 V120 M330 160 V220 H480" />
        <path className="plan-wall" d="M330 220 V260 M330 300 V340" />
        {/* doors */}
        <path className="plan-door" d="M200 140 A35 35 0 0 1 235 175" />
        <path className="plan-door" d="M330 120 A40 40 0 0 0 290 160" />
        <path className="plan-door" d="M250 340 A50 50 0 0 1 300 290" />
        {/* ramp */}
        <g className="plan-thin">
          <rect x="240" y="344" width="70" height="30" />
          <path d="M248 344 V374 M258 344 V374 M268 344 V374 M278 344 V374 M288 344 V374 M298 344 V374" />
        </g>
        {/* stairs, lift, shelves, desk */}
        <g className="plan-thin">
          <rect x="360" y="240" width="90" height="80" />
          <path d="M360 250 H450 M360 260 H450 M360 270 H450 M360 280 H450 M360 290 H450 M360 300 H450 M360 310 H450" />
          <rect x="345" y="60" width="40" height="40" />
          <path d="M345 60 L385 100 M385 60 L345 100" />
          <rect x="70" y="250" width="110" height="10" />
          <rect x="70" y="280" width="110" height="10" />
          <rect x="70" y="310" width="110" height="10" />
          <rect x="230" y="230" width="70" height="26" />
        </g>
        <text className="plan-txt" x="60" y="66">READING ROOM</text>
        <text className="plan-txt" x="215" y="66">CORRIDOR</text>
        <text className="plan-txt" x="395" y="160">WC</text>
        <text className="plan-txt" x="70" y="243">STACKS</text>
        <text className="plan-txt" x="232" y="248">DESK</text>
        <text className="plan-txt" x="392" y="80">LIFT</text>
        <text className="plan-txt" x="368" y="235">STAIRS</text>
        <text className="plan-dim" x="316" y="364">RAMP 6%</text>
        <text className="plan-dim" x="206" y="134">D1 90</text>

        {/* turning area Ø150 */}
        <circle className="turn" cx="116" cy="126" r="30" />
        <g className="turn-label">
          <path className="plan-thin" d="M86 172 H146 M86 167 V177 M146 167 V177" />
          <text className="plan-dim" x="116" y="190" textAnchor="middle">Ø 150 TURNING</text>
        </g>

        {/* tester route */}
        <path d={route} className="walk" mask="url(#walk-reveal)" />
        <circle className="tester" cx="275" cy="374" r="6" />
      </svg>
      <figcaption>Tester route, Riverside Library ground floor</figcaption>
    </figure>
  );
}
