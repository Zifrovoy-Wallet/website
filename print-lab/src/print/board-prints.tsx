"use client";

import { useEffect, useRef, useState } from "react";
import { DitherShader } from "@/lib/dither";

/**
 * One shader over the whole "Коротко" board: a corner print on each tile,
 * Print's G9 corner stamp, grown into a lit quarter diamond from the tile's
 * top-end corner. Blue at the corner, the tile's partner (Aqua or Mint) on
 * its band, white glints at the core. Seven tiles, one WebGL context.
 */
const BOARD_LIB = `
vec2 bpRot(vec2 v) { return vec2(v.x + v.y, v.y - v.x) * 0.70710678; }
vec2 bpUnrot(vec2 v) { return vec2(v.x - v.y, v.x + v.y) * 0.70710678; }

// tile i: corner (x, y) in cells, y up; radius; partner (0 aqua, 1 mint)
vec4 bpTile(float i) {
  if (i < 0.5) return bpT0; if (i < 1.5) return bpT1; if (i < 2.5) return bpT2;
  if (i < 3.5) return bpT3; if (i < 4.5) return bpT4; if (i < 5.5) return bpT5; return bpT6;
}
// the tile's own rect (x0, y0, x1, y1 in cells, y up): a print never leaves its tile
vec4 bpRect(float i) {
  if (i < 0.5) return bpR0; if (i < 1.5) return bpR1; if (i < 2.5) return bpR2;
  if (i < 3.5) return bpR3; if (i < 4.5) return bpR4; if (i < 5.5) return bpR5; return bpR6;
}
float bpInside(vec2 Q, vec4 r) { return step(r.x, Q.x) * step(Q.x, r.z) * step(r.y, Q.y) * step(Q.y, r.w); }
// x: plate A in, y: plate B in, z: which partner, w: core tone
vec4 bpCell(vec2 P, float t) {
  float p = bpPitch;
  vec2 n = floor(bpRot(P) / p + 0.5);
  vec2 nodeP = bpUnrot(n) * p;
  vec2 nb = floor(bpRot(P) / p) + 0.5;
  vec2 cP = bpUnrot(nb) * p;
  float tA = 0.0, tB = 0.0, part = 0.0, core = 0.0;
  for (int k = 0; k < 7; k++) {
    vec4 T = bpTile(float(k));
    if (T.z < 1.0) continue;
    vec4 Rr = bpRect(float(k));
    float wave = 1.0 + 0.12 * sin(t * 0.8 - float(k) * 0.9);
    float dA = (abs(nodeP.x - T.x) + abs(nodeP.y - T.y)) / T.z;
    float dB = (abs(cP.x - T.x) + abs(cP.y - T.y)) / T.z;
    float a = bpInk * 1.25 * pow(max(1.0 - dA, 0.0), 1.15) * wave * bpInside(nodeP, Rr);
    float b = bpInk * 0.9 * exp(-pow((dB - 0.58) / 0.17, 2.0)) * (2.0 - wave) * bpInside(cP, Rr);
    if (a > tA) { tA = a; core = max(1.0 - dA * 2.6, 0.0); }
    if (b > tB) { tB = b; part = T.w; }
  }
  float rA = 0.445 * p * sqrt(clamp(tA, 0.0, 1.85));
  float inA = (1.0 - smoothstep(rA - 0.55, rA + 0.55, length(P - nodeP))) * step(0.4, rA);
  float rB = min(0.26 * p * sqrt(clamp(tB, 0.0, 0.9)), 0.25 * p);
  float inB = (1.0 - smoothstep(rB - 0.55, rB + 0.55, length(P - cP))) * step(0.4, rB);
  return vec4(inA, inB, part, core);
}
`;
const BOARD_FIELD = `${BOARD_LIB}
float field(vec2 uv, vec2 res, float t) { vec4 c = bpCell(uv * res, t); return max(c.x, c.y); }
`;
const BOARD_COLOR = `${BOARD_LIB}
vec3 colorField(vec2 uv, vec2 res, float t) {
  vec4 c = bpCell(uv * res, t);
  vec3 partner = mix(paletteColor(1.0 / 3.0).rgb, paletteColor(2.0 / 3.0).rgb, c.z);
  if (c.y > c.x) return partner;
  return mix(paletteColor(0.0).rgb, paletteColor(1.0).rgb, smoothstep(0.35, 0.9, c.w) * 0.85);
}
`;
const PALETTE = ["transparent", "--dot-blue", "--dot-aqua", "--dot-mint", "--dot-glint"] as const;

export function BoardPrints({ board }: { board: HTMLElement }) {
  const ref = useRef<HTMLDivElement>(null);
  const [u, setU] = useState<Record<string, number | number[]> | null>(null);
  const [ink, setInk] = useState(0);

  useEffect(() => {
    const el = ref.current!;
    const dpr = window.devicePixelRatio || 1;
    const k = dpr / Math.max(1, Math.round(dpr));
    const rtl = document.documentElement.dir === "rtl";
    const update = () => {
      const box = el.getBoundingClientRect();
      const tiles = [...board.querySelectorAll<HTMLElement>(".tile")].slice(0, 7);
      const next: Record<string, number | number[]> = { bpPitch: 6 * k };
      for (let i = 0; i < 7; i++) {
        const t = tiles[i];
        if (!t) { next[`bpT${i}`] = [0, 0, 0, 0]; next[`bpR${i}`] = [0, 0, 0, 0]; continue; }
        const r = t.getBoundingClientRect();
        const x = (rtl ? r.left + 2 : r.right - 2) - box.left, y = r.top + 2 - box.top;
        const inset = 10; /* clear of the rounded corner's edge */
        next[`bpR${i}`] = [(r.left - box.left + inset) * k, (box.height - (r.bottom - box.top) + inset) * k, (r.right - box.left - inset) * k, (box.height - (r.top - box.top) - inset) * k];
        const R = Math.min(135, Math.max(100, r.height * 0.6));
        next[`bpT${i}`] = [x * k, (box.height - y) * k, R * k, i % 2];
      }
      setU(next);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(board);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (reduced) { setInk(1); return; }
      const t0 = performance.now();
      const step = (t: number) => { const e2 = Math.min(1, (t - t0) / 900); setInk(1 - Math.pow(1 - e2, 3)); if (e2 < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    }), { threshold: 0.2 });
    io.observe(board);
    return () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); };
  }, [board]);

  return (
    <div ref={ref} style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 1 }} aria-hidden="true">
      {u && (
        <DitherShader className="absolute inset-0" field={BOARD_FIELD} colorField={BOARD_COLOR} palette={PALETTE} cell={1} fps={30} stillTime={1} uniforms={{ ...u, bpInk: ink }} />
      )}
    </div>
  );
}
