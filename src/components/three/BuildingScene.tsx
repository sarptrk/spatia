"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  D1, DESK, FIXED_WALLS, HEAT, RAMP_RISE, ROOMS, TESTERS, TURN_CHECKS, UNIT, WALL_H,
  d1Walls, deskFreeSpaceCm, isFixed, rampLength, toWorld,
  type Edits, type Issue, type Seg, type Tester,
} from "@/lib/building";

export type CameraMode = "orbit" | "top" | "pov";
export type Vision = "normal" | "low" | "macular" | "colour";
export type Layers = { heat: boolean; turning: boolean; testers: boolean; labels: boolean };

export type ViewerProps = {
  edits: Edits;
  issues: Issue[];
  camera?: CameraMode;
  layers?: Partial<Layers>;
  vision?: Vision;
  tagging?: boolean;
  pending?: { x: number; y: number } | null;
  onFloorTap?: (x: number, y: number) => void;
  selected?: string | null;
  onSelect?: (id: string) => void;
  focus?: { x: number; y: number } | null;
  autoRotate?: boolean;
  onTesterEvent?: (text: string) => void;
};

const C = {
  bg: "#e7e9e4", ground: "#cfd2ca", slab: "#dfe1db", wall: "#f7f8f5", wallTop: "#141614",
  desk: "#8d6b4b", shelf: "#b9a58a", stair: "#e4e5e0", lift: "#4b504b",
  accent: "#c4f03a", crit: "#c8382b", warn: "#d99a1c", ok: "#2f9d55", ink: "#141614",
};
const SEV_COLOR = { critical: C.crit, important: C.warn, minor: C.ok };

const box = (s: Seg, t = 0.22) => {
  const [a, b] = [toWorld(s[0], s[1]), toWorld(s[2], s[3])];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) + t;
  return { pos: [(a[0] + b[0]) / 2, WALL_H / 2, (a[1] + b[1]) / 2] as const, len, rot: -Math.atan2(b[1] - a[1], b[0] - a[0]) };
};

function Wall({ seg }: { seg: Seg }) {
  const { pos, len, rot } = box(seg);
  if (len < 0.25) return null;
  return (
    <group position={[pos[0], 0, pos[2]]} rotation={[0, rot, 0]}>
      <mesh position={[0, WALL_H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[len, WALL_H, 0.22]} />
        <meshStandardMaterial color={C.wall} roughness={0.9} />
      </mesh>
      {/* dark cap, like a cut line on a section drawing */}
      <mesh position={[0, WALL_H + 0.01, 0]}>
        <boxGeometry args={[len, 0.02, 0.22]} />
        <meshBasicMaterial color={C.wallTop} />
      </mesh>
    </group>
  );
}

function Block({ x1, y1, x2, y2, h, color, y0 = 0 }: { x1: number; y1: number; x2: number; y2: number; h: number; color: string; y0?: number }) {
  const [a, b] = [toWorld(x1, y1), toWorld(x2, y2)];
  return (
    <mesh position={[(a[0] + b[0]) / 2, y0 + h / 2, (a[1] + b[1]) / 2]} castShadow receiveShadow>
      <boxGeometry args={[Math.abs(b[0] - a[0]), h, Math.abs(b[1] - a[1])]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}

// ---------- DOM labels ----------
// Plain DOM spans positioned over the canvas each frame. (A React root per label
// throws when labels unmount during a render, so these stay outside React.)
const OverlayCtx = createContext<HTMLDivElement | null>(null);

function DomLabel({ pos, text, className, visible = true }: { pos: [number, number, number]; text: string; className: string; visible?: boolean }) {
  const overlay = useContext(OverlayCtx);
  const anchor = useRef<THREE.Object3D>(null);
  const el = useRef<HTMLSpanElement | null>(null);
  const show = useRef(visible);
  const v = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (!overlay) return;
    const span = document.createElement("span");
    overlay.appendChild(span);
    el.current = span;
    return () => {
      span.remove();
      el.current = null;
    };
  }, [overlay]);
  useEffect(() => {
    if (!el.current) return;
    el.current.textContent = text;
    el.current.className = className;
    show.current = visible;
  }, [text, className, visible, overlay]);

  useFrame(({ camera, size }) => {
    const span = el.current;
    if (!span || !anchor.current) return;
    anchor.current.getWorldPosition(v);
    v.project(camera);
    const off = !show.current || v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2;
    span.style.display = off ? "none" : "";
    if (!off) span.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -50%)`;
  });

  return <object3D ref={anchor} position={pos} />;
}

const textOf = (c: React.ReactNode) => [c].flat().join("");

function Label({ x, y, h = 0.3, children, tone = "plain" }: { x: number; y: number; h?: number; children: React.ReactNode; tone?: "plain" | "bad" | "good" }) {
  const [wx, wz] = toWorld(x, y);
  return <DomLabel pos={[wx, h, wz]} text={textOf(children)} className={`lbl3d ${tone}`} />;
}

function DoorD1({ doorCm, labels }: { doorCm: number; labels: boolean }) {
  const w = doorCm / 100;
  const ok = doorCm >= 90;
  const [hx, hz] = toWorld(D1.x, D1.center - doorCm / 100 / UNIT / 2);
  return (
    <>
      {/* door leaf, swung fully open and lying flat against the corridor wall */}
      <mesh position={[hx + 0.14, 1.05, hz - w / 2]} castShadow>
        <boxGeometry args={[0.05, 2.1, w]} />
        <meshStandardMaterial color={ok ? C.ok : C.crit} transparent opacity={0.55} />
      </mesh>
      {/* opening width on the floor */}
      <mesh position={[toWorld(D1.x, 0)[0], 0.015, toWorld(0, D1.center)[1]]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.3, w]} />
        <meshBasicMaterial color={ok ? C.ok : C.crit} transparent opacity={0.5} />
      </mesh>
      {labels && <Label x={D1.x - 26} y={D1.center} h={2.4} tone={ok ? "good" : "bad"}>D1 {doorCm} cm</Label>}
    </>
  );
}

function Ramp({ pct, labels }: { pct: number; labels: boolean }) {
  const L = rampLength(pct);
  const [x0, z0] = toWorld(275, 340);
  const ang = Math.atan(RAMP_RISE / L);
  const ok = pct <= 6;
  return (
    <group>
      <mesh position={[x0, -RAMP_RISE / 2 - 0.02, z0 + L / 2 + 0.1]} rotation={[ang, 0, 0]} receiveShadow castShadow>
        <boxGeometry args={[2, 0.08, Math.hypot(L, RAMP_RISE)]} />
        <meshStandardMaterial color={ok ? "#d8e9c8" : "#efd3cd"} roughness={0.8} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[x0 + s * 1.02, -RAMP_RISE / 2 + 0.5, z0 + L / 2 + 0.1]} rotation={[ang, 0, 0]}>
          <boxGeometry args={[0.04, 0.04, Math.hypot(L, RAMP_RISE)]} />
          <meshStandardMaterial color={C.ink} />
        </mesh>
      ))}
      {labels && (
        <Label x={340} y={340 + L / UNIT / 2} h={0.4} tone={ok ? "good" : "bad"}>
          Ramp {pct} %, {L.toFixed(1)} m
        </Label>
      )}
    </group>
  );
}

function Stairs() {
  const steps = 8;
  return (
    <>
      {Array.from({ length: steps }, (_, i) => {
        const y1 = 240 + (i * 80) / steps;
        return <Block key={i} x1={360} x2={450} y1={y1} y2={320} h={0.17 * (i + 1)} color={C.stair} />;
      })}
    </>
  );
}

// ---------- overlays ----------
function useRadialTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
}

function Heat() {
  const tex = useRadialTexture();
  return (
    <>
      {HEAT.map(([x, y, w], i) => {
        const [wx, wz] = toWorld(x, y);
        const r = 0.9 + w * 1.6;
        return (
          <mesh key={i} position={[wx, 0.02 + i * 0.001, wz]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[r * 2, r * 2]} />
            <meshBasicMaterial map={tex} color={w > 0.6 ? "#e8372a" : "#f29b1d"} transparent opacity={0.35 + w * 0.5} depthWrite={false} />
          </mesh>
        );
      })}
    </>
  );
}

function TurningCircles({ edits, labels }: { edits: Edits; labels: boolean }) {
  return (
    <>
      {TURN_CHECKS.map((t) => {
        const ok = t.id === "desk" ? deskFreeSpaceCm(edits.deskShiftCm) >= 150 : t.id === "d1" ? edits.doorCm >= 90 : true;
        const [wx, wz] = toWorld(t.x, t.y);
        return (
          <group key={t.id} position={[wx, 0.03, wz]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.7, 0.75, 48]} />
              <meshBasicMaterial color={ok ? C.ok : C.crit} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.7, 48]} />
              <meshBasicMaterial color={ok ? C.ok : C.crit} transparent opacity={0.14} depthWrite={false} />
            </mesh>
            {labels && t.id === "desk" && (
              <DomLabel pos={[0, 0.2, 0.95]} className={`lbl3d ${ok ? "good" : "bad"}`} text={`${deskFreeSpaceCm(edits.deskShiftCm)} cm free, needs 150`} />
            )}
          </group>
        );
      })}
    </>
  );
}

function Pin({ issue, n, fixed, selected, onSelect }: { issue: Issue; n: number; fixed: boolean; selected: boolean; onSelect?: (id: string) => void }) {
  const [wx, wz] = toWorld(issue.x, issue.y);
  const head = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (head.current) head.current.scale.setScalar(selected ? 1.25 + Math.sin(clock.elapsedTime * 5) * 0.12 : 1);
  });
  const color = fixed ? C.ok : SEV_COLOR[issue.sev];
  return (
    <group position={[wx, 0, wz]} onClick={(e) => { e.stopPropagation(); onSelect?.(issue.id); }}>
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 2.2]} />
        <meshStandardMaterial color={C.ink} />
      </mesh>
      <mesh ref={head} position={[0, 2.35, 0]} castShadow>
        <sphereGeometry args={[0.26, 24, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected ? 0.5 : 0.15} transparent opacity={fixed ? 0.6 : 1} />
      </mesh>
      <DomLabel pos={[0, 2.35, 0]} className="pin3d" text={fixed ? "✓" : String(n)} />
    </group>
  );
}

// ---------- testers ----------
type Track = { pts: THREE.Vector3[]; cum: number[]; total: number };
function track(route: [number, number][]): Track {
  const pts = route.map(([x, y]) => {
    const [wx, wz] = toWorld(x, y);
    return new THREE.Vector3(wx, 0, wz);
  });
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  return { pts, cum, total: cum[cum.length - 1] };
}
function at(t: Track, d: number) {
  let i = 1;
  while (i < t.cum.length - 1 && t.cum[i] < d) i++;
  const a = t.pts[i - 1], b = t.pts[i];
  const f = Math.min(1, Math.max(0, (d - t.cum[i - 1]) / (t.cum[i] - t.cum[i - 1] || 1)));
  return { pos: a.clone().lerp(b, f), dir: b.clone().sub(a).normalize(), seg: i - 1 };
}

export type Pov = { pos: THREE.Vector3; dir: THREE.Vector3 };

function Avatar({ tester, edits, pov, onEvent, showLabel, hidden }: { tester: Tester; edits: Edits; pov?: React.MutableRefObject<Pov>; onEvent?: (t: string) => void; showLabel: boolean; hidden?: boolean }) {
  const tr = useMemo(() => track(tester.route), [tester.route]);
  const g = useRef<THREE.Group>(null);
  const dist = useRef(tester.route.length * 0.4); // stagger start positions
  const wait = useRef(0);
  const [bubble, setBubble] = useState<string | null>(null);
  const bubbleRef = useRef<string | null>(null);
  const editsRef = useRef(edits);
  useEffect(() => { editsRef.current = edits; }, [edits]);
  const blockAt = tester.seated ? tr.cum[5] - 0.35 : Infinity; // just before door D1

  useFrame((_, dt) => {
    const e = editsRef.current;
    let speed = tester.seated ? 0.75 : 0.95;
    let msg: string | null = null;
    const here = at(tr, dist.current);
    if (tester.seated && here.seg === 0 && dist.current > tr.cum[1] - 3.2 && e.rampPct > 6) {
      speed = 0.18;
      msg = `Ramp ${e.rampPct} % is too steep`;
    }
    if (wait.current > 0) {
      wait.current -= dt;
      if (wait.current <= 0) dist.current = 0;
    } else if (tester.seated && e.doorCm < 90 && dist.current >= blockAt) {
      dist.current = blockAt;
      msg = `Door D1 is ${e.doorCm} cm. My chair can't fit`;
      wait.current = 3.5;
    } else {
      dist.current += speed * dt;
      if (dist.current >= tr.total) {
        dist.current = tr.total;
        wait.current = 1.5;
      }
    }
    if (wait.current > 0 && msg === null && bubbleRef.current?.startsWith("Door")) msg = bubbleRef.current;
    const p = at(tr, dist.current);
    if (g.current) {
      g.current.position.copy(p.pos);
      g.current.rotation.y = Math.atan2(p.dir.x, p.dir.z);
      // walk down/up the ramp outside the entrance
      const edge = toWorld(0, 340)[1];
      if (p.pos.z > edge) g.current.position.y = -RAMP_RISE * Math.min(1, (p.pos.z - edge) / rampLength(e.rampPct));
    }
    if (pov) {
      pov.current.pos.copy(p.pos);
      pov.current.dir.copy(p.dir);
    }
    if (msg !== bubbleRef.current) {
      bubbleRef.current = msg;
      setBubble(msg);
      if (msg) onEvent?.(`${tester.name} (${tester.profile.toLowerCase()}): ${msg}`);
    }
  });

  return (
    <group ref={g}>
      <group visible={!hidden}>
      {tester.seated ? (
        <>
          {[-0.3, 0.3].map((s) => (
            <mesh key={s} position={[s, 0.32, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[0.3, 0.035, 8, 24]} />
              <meshStandardMaterial color={C.ink} />
            </mesh>
          ))}
          <mesh position={[0, 0.5, 0]} castShadow>
            <boxGeometry args={[0.5, 0.08, 0.45]} />
            <meshStandardMaterial color={C.ink} />
          </mesh>
          <mesh position={[0, 0.85, -0.05]} castShadow>
            <capsuleGeometry args={[0.18, 0.4, 4, 12]} />
            <meshStandardMaterial color={tester.color} />
          </mesh>
          <mesh position={[0, 1.28, -0.05]} castShadow>
            <sphereGeometry args={[0.14, 16, 12]} />
            <meshStandardMaterial color={tester.color} />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[0, 0.85, 0]} castShadow>
            <capsuleGeometry args={[0.2, 0.9, 4, 12]} />
            <meshStandardMaterial color={tester.color} />
          </mesh>
          <mesh position={[0, 1.62, 0]} castShadow>
            <sphereGeometry args={[0.15, 16, 12]} />
            <meshStandardMaterial color={tester.color} />
          </mesh>
          {/* VR headset */}
          <mesh position={[0, 1.64, 0.12]}>
            <boxGeometry args={[0.24, 0.1, 0.08]} />
            <meshStandardMaterial color={C.ink} />
          </mesh>
        </>
      )}
      </group>
      <DomLabel pos={[0, tester.seated ? 1.75 : 2.05, 0]} className={`lbl3d ${bubble ? "bad" : "who"}`}
        text={bubble ?? tester.name} visible={showLabel || !!bubble} />
    </group>
  );
}

// ---------- camera ----------
function CameraRig({ mode, focus, pov, autoRotate }: { mode: CameraMode; focus?: { x: number; y: number } | null; pov: React.MutableRefObject<Pov>; autoRotate?: boolean }) {
  const { camera, size } = useThree();
  // tall, narrow screens (phones) need the camera further back to fit the building
  const fit = Math.min(2, Math.max(0.9, 1.05 / (size.width / size.height)));
  const controls = useRef<OrbitControlsImpl>(null);
  const goal = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; t: number } | null>(null);

  useEffect(() => {
    if (mode === "pov") return;
    if (focus) {
      const [fx, fz] = toWorld(focus.x, focus.y);
      goal.current = { pos: new THREE.Vector3(fx + 4.5 * fit, 6.5 * fit, fz + 6.5 * fit), target: new THREE.Vector3(fx, 0.8, fz), t: 0 };
    } else if (mode === "top") {
      goal.current = { pos: new THREE.Vector3(0, 24 * fit, 2.5), target: new THREE.Vector3(0, 0, 0.8), t: 0 }; // slight tilt keeps north at the top
    } else {
      goal.current = { pos: new THREE.Vector3(11 * fit, 15 * fit, 17 * fit), target: new THREE.Vector3(0, 0, 1), t: 0 };
    }
  }, [mode, focus, fit]);

  useFrame((_, dt) => {
    if (mode === "pov") {
      const eye = pov.current.pos.clone().add(new THREE.Vector3(0, 1.25, 0)).add(pov.current.dir.clone().multiplyScalar(0.1));
      camera.position.lerp(eye, Math.min(1, dt * 6));
      const look = eye.clone().add(pov.current.dir.clone().multiplyScalar(3)).add(new THREE.Vector3(0, -0.15, 0));
      camera.lookAt(look);
      return;
    }
    const g = goal.current;
    const c = controls.current;
    if (g && c) {
      g.t += dt;
      const k = Math.min(1, dt * 4);
      camera.position.lerp(g.pos, k);
      c.target.lerp(g.target, k);
      c.update();
      if (g.t > 2.2) goal.current = null;
    }
  });

  return mode === "pov" ? null : (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      maxPolarAngle={1.4}
      minDistance={3}
      maxDistance={70}
      autoRotate={autoRotate}
      autoRotateSpeed={0.6}
    />
  );
}

// ---------- scene ----------
function Scene(p: ViewerProps & { pov: React.MutableRefObject<Pov>; overlay: HTMLDivElement | null }) {
  const layers: Layers = { heat: false, turning: false, testers: true, labels: true, ...p.layers };
  const { edits } = p;
  const deskShift = edits.deskShiftCm / 100 / UNIT;
  const walls = [...FIXED_WALLS, ...d1Walls(edits.doorCm)];

  function tap(e: ThreeEvent<MouseEvent>) {
    if (!p.tagging || !p.onFloorTap || e.delta > 6) return;
    e.stopPropagation();
    p.onFloorTap(Math.round(e.point.x / UNIT + 260), Math.round(e.point.z / UNIT + 190));
  }

  return (
    <OverlayCtx.Provider value={p.overlay}>
      <color attach="background" args={[C.bg]} />
      <fog attach="fog" args={[C.bg, 35, 70]} />
      <hemisphereLight args={["#ffffff", "#b9bdb3", 1.1]} />
      <directionalLight
        position={[8, 16, 10]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
      />

      {/* ground and floor slab */}
      <mesh position={[0, -RAMP_RISE - 0.01, 4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color={C.ground} roughness={1} />
      </mesh>
      <mesh position={[0, -RAMP_RISE / 2, 0]} receiveShadow onClick={tap}>
        <boxGeometry args={[440 * UNIT + 0.22, RAMP_RISE, 300 * UNIT + 0.22]} />
        <meshStandardMaterial color={C.slab} roughness={0.95} />
      </mesh>
      <gridHelper args={[17.6, 44, "#c3c6be", "#cfd1ca"]} position={[0, 0.006, 0]} />

      {walls.map((s, i) => <Wall key={i} seg={s} />)}
      <DoorD1 doorCm={edits.doorCm} labels={layers.labels} />
      <Ramp pct={edits.rampPct} labels={layers.labels} />

      {/* furniture */}
      <Block x1={DESK.x1 - deskShift} x2={DESK.x2 - deskShift} y1={DESK.y1} y2={DESK.y2} h={1.1} color={C.desk} />
      {[250, 280, 310].map((y) => <Block key={y} x1={70} x2={180} y1={y} y2={y + 10} h={2} color={C.shelf} />)}
      {[80, 150].map((x) => <Block key={x} x1={x} x2={x + 40} y1={110} y2={140} h={0.75} color={C.desk} />)}
      <Stairs />
      <Block x1={345} x2={385} y1={60} y2={100} h={WALL_H} color={C.lift} />

      {layers.labels && ROOMS.map((r) => <Label key={r.name} x={r.x} y={r.y} h={0.1}>{r.name}</Label>)}
      {layers.heat && <Heat />}
      {layers.turning && <TurningCircles edits={edits} labels={layers.labels} />}

      {p.issues.map((i, n) => (
        <Pin key={i.id} issue={i} n={n + 1} fixed={isFixed(i, edits)} selected={p.selected === i.id} onSelect={p.onSelect} />
      ))}
      {p.pending && (
        <group position={[toWorld(p.pending.x, p.pending.y)[0], 0, toWorld(p.pending.x, p.pending.y)[1]]}>
          <mesh position={[0, 1.1, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 2.2]} />
            <meshStandardMaterial color={C.ink} />
          </mesh>
          <mesh position={[0, 2.35, 0]}>
            <sphereGeometry args={[0.28, 24, 16]} />
            <meshStandardMaterial color={C.accent} emissive={C.accent} emissiveIntensity={0.4} />
          </mesh>
        </group>
      )}

      {layers.testers &&
        TESTERS.map((t) => (
          <Avatar key={t.id} tester={t} edits={edits} pov={t.id === "T1" ? p.pov : undefined}
            onEvent={p.onTesterEvent} showLabel={layers.labels && p.camera !== "pov"} hidden={p.camera === "pov" && t.id === "T1"} />
        ))}

      <CameraRig mode={p.camera ?? "orbit"} focus={p.focus} pov={p.pov} autoRotate={p.autoRotate} />
    </OverlayCtx.Provider>
  );
}

export default function BuildingScene(props: ViewerProps) {
  const pov = useRef<Pov>({ pos: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, -1) });
  const vision = props.vision ?? "normal";
  const [overlay, setOverlay] = useState<HTMLDivElement | null>(null);
  return (
    <div className={`viewer3d vision-${vision}${props.tagging ? " tagging" : ""}`}>
      <Canvas shadows={{ type: THREE.PCFShadowMap }} dpr={[1, 2]} camera={{ position: [11, 15, 17], fov: 45, near: 0.1, far: 200 }}>
        <Scene {...props} pov={pov} overlay={overlay} />
      </Canvas>
      <div ref={setOverlay} className="overlay3d" aria-hidden="true" />
      {vision === "macular" && <div className="macular" aria-hidden="true" />}
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <filter id="deuteranopia">
          <feColorMatrix type="matrix" values="0.367 0.861 -0.228 0 0  0.280 0.673 0.047 0 0  -0.012 0.043 0.969 0 0  0 0 0 1 0" />
        </filter>
      </svg>
    </div>
  );
}
