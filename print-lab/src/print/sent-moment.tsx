"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PrintPlate, type PlateLayout } from "./print-plate";

const MARK = {
  nw: [[63.375, 43.058], [53.816, 33.285], [44.253, 23.513], [34.693, 33.285], [25.131, 43.057], [15.571, 52.828], [6.01, 43.057], [34.694, 52.828], [44.253, 62.6]],
  se: [[84.624, 103.857], [94.185, 113.627], [103.747, 123.4], [113.307, 113.627], [122.869, 103.857], [132.43, 94.085], [141.99, 103.857], [113.307, 94.085], [103.747, 84.313]],
  ne: [[82.499, 45.228], [101.622, 64.77], [111.181, 54.999], [120.743, 45.228], [111.181, 35.455], [101.62, 25.684], [92.06, 15.913], [101.62, 6.142], [92.06, 35.455]],
  sw: [[45.316, 83.228], [35.756, 93], [26.194, 102.772], [35.756, 112.543], [45.316, 122.315], [54.877, 132.087], [45.316, 141.858], [54.877, 112.543], [64.439, 102.772]],
} as const;
const CROSS = "M85.5773 74.3881H109.891V72.9245H86.6467C81.4038 71.2217 77.1442 65.549 75.3302 58.1043V16.3747H73.47V57.9828C71.6729 65.4872 67.3955 71.2124 62.1242 72.9245H39.4629V74.3881H63.1936C67.9702 76.4855 71.7961 81.9318 73.47 88.9219V130.53H75.3302V88.8004C77.0192 81.8688 80.8283 76.4733 85.5773 74.3881Z";
/* crossing order: clusters arrive in pairs across the centre, never as a wheel */
const ORDER = ["nw", "se", "ne", "sw"] as const;
const DIR: Record<(typeof ORDER)[number], [number, number]> = { nw: [-1, -1], se: [1, 1], ne: [1, -1], sw: [-1, 1] };

/**
 * The Sent moment for the closing band: the plate rises and prints in, the
 * mark's clusters slide in along their diagonals in crossing order, plate B
 * snaps into register and the field flares once. Then it presses quietly.
 */
export function SentMoment({ markSize = 128 }: { markSize?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState({ rise: 0, ink: 0, slip: 8, glow: 0, clusters: 0, loop: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { setP({ rise: 1, ink: 1, slip: 0, glow: 0.42, clusters: 4, loop: false }); el.closest(".close-band")?.classList.add("risen"); return; }
    let raf = 0;
    const run = () => {
      el.closest(".close-band")?.classList.add("risen");
      const t0 = performance.now();
      const step = (t: number) => {
        const ms = t - t0;
        const e = Math.min(1, ms / 1400), ease = 1 - Math.pow(1 - e, 3);
        const s = Math.min(1, Math.max(0, (ms - 1000) / 700));
        const flare = ms < 1300 ? 0 : ms < 1600 ? (ms - 1300) / 300 : Math.max(0, 1 - (ms - 1600) / 900);
        setP({
          rise: ease, ink: Math.min(1, e * 1.4),
          slip: s === 0 ? 8 : 8 * Math.exp(-6.5 * s) * Math.cos(9 * s),
          glow: 0.42 + 0.5 * flare,
          clusters: Math.min(4, Math.max(0, Math.floor((ms - 400) / 120) + 1)),
          loop: false,
        });
        if (ms < 2600) raf = requestAnimationFrame(step);
        else setP({ rise: 1, ink: 1, slip: 0, glow: 0.42, clusters: 4, loop: true });
      };
      raf = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { io.disconnect(); run(); } }), { threshold: 0.3 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  const riseRef = useRef(0);
  riseRef.current = p.rise;
  const measure = useCallback((box: DOMRect): PlateLayout => {
    const R = Math.min(box.height * 0.62, box.width * 0.34);
    const restY = box.height * 0.5;
    return { centre: [box.width / 2, restY + (1 - riseRef.current) * (box.height * 0.5 + R * 0.6)], radius: R };
  }, []);

  const box = ref.current?.getBoundingClientRect();
  const H = box?.height ?? 400;
  const yMark = H * 0.5 + (1 - p.rise) * (H * 0.5 + 60);
  return (
    <div ref={ref} style={{ position: "absolute", inset: 0 }} aria-hidden="true">
      <PrintPlate version={p.rise} measure={measure} partner="aqua" pitch={9} hole={0.34} shape={[1.2, 1.1, 0.62, 0.18]} ink={p.ink} slip={p.slip} loop={p.loop} glow={p.glow} />
      <svg
        viewBox="0 0 148 148"
        style={{ position: "absolute", left: "50%", top: yMark, width: markSize, height: markSize, transform: "translate(-50%, -50%)", overflow: "visible" }}
      >
        {ORDER.map((k, i) => {
          const on = p.clusters > i;
          const [dx, dy] = DIR[k];
          return (
            <g key={k} style={{ fill: "var(--mark-dot)", transform: on ? "none" : `translate(${dx * 24}px, ${dy * 24}px)`, opacity: on ? 1 : 0, transition: "transform .28s cubic-bezier(.2,.8,.2,1), opacity .2s" }}>
              {MARK[k].map(([x, y], j) => <circle key={j} cx={x} cy={y} r={6.076} />)}
            </g>
          );
        })}
        <path d={CROSS} style={{ fill: "var(--mark-dot)", opacity: p.clusters >= 4 ? 1 : 0, transition: "opacity .16s .1s" }} />
      </svg>
    </div>
  );
}
