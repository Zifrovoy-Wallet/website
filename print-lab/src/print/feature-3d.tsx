"use client";

import { useEffect, useRef, useState } from "react";
import { DitherShader } from "@/lib/dither";
import { THREE_COLOR, THREE_FIELD } from "./glsl-3d";
import type { Partner } from "./print-plate";

/** Paper is the page; inks: Blue, Aqua, Mint, then the page's text colour for highlights. */
const PALETTE_3D = ["transparent", "--dot-blue", "--art-aqua", "--art-mint", "--art-glint"] as const;

export interface Feature3DProps {
  /** which scene (see glsl-3d.ts) */
  scene: number;
  partner?: Partner;
  /** lattice pitch in CSS px */
  pitch?: number;
}

/**
 * A 3D object for a feature card, printed as Print halftone. It turns slowly
 * while on screen, prints in when it first comes into view (and again on
 * hover), and shows a finished, composed frame under reduced motion.
 */
export function Feature3D({ scene, partner = "aqua", pitch = 4 }: Feature3DProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [size, setSize] = useState<{ w: number; h: number; k: number } | null>(null);
  const [ink, setInk] = useState(reduced ? 1 : 0);
  const [slip, setSlip] = useState(reduced ? 0 : 6);
  const [light, setLight] = useState(() => typeof document !== "undefined" && document.documentElement.getAttribute("data-theme") === "light");
  useEffect(() => {
    const root = document.documentElement;
    const mo = new MutationObserver(() => setLight(root.getAttribute("data-theme") === "light"));
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const dpr = window.devicePixelRatio || 1;
    const k = dpr / Math.max(1, Math.round(dpr));
    const ro = new ResizeObserver(() => {
      const b = el.getBoundingClientRect();
      if (b.width && b.height) setSize({ w: b.width, h: b.height, k });
    });
    ro.observe(el);
    if (reduced) return () => ro.disconnect();
    let raf = 0;
    const play = () => {
      cancelAnimationFrame(raf);
      const t0 = performance.now();
      const step = (t: number) => {
        const e = Math.min(1, (t - t0) / 700);
        setInk(1 - Math.pow(1 - e, 3));
        const s = Math.min(1, Math.max(0, (t - t0 - 500) / 700));
        setSlip(s === 0 ? 6 : 6 * Math.exp(-6.5 * s) * Math.cos(9 * s));
        if (s < 1) raf = requestAnimationFrame(step);
        else setSlip(0);
      };
      raf = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { play(); io.disconnect(); } }), { threshold: 0.35 });
    io.observe(el);
    const card = el.closest(".feat");
    const again = () => { setInk(0); setSlip(6); play(); };
    card?.addEventListener("pointerenter", again);
    return () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); card?.removeEventListener("pointerenter", again); };
  }, [reduced]);

  // the object sits in a square at the art's start edge, sized to its height
  const rtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";
  const h = size?.h ?? 140, w = size?.w ?? 300, k = size?.k ?? 1;
  const half = Math.min(h * 0.5, w * 0.44);
  const cx = rtl ? w - Math.min(h * 0.62, w * 0.5) : Math.min(h * 0.62, w * 0.5);
  return (
    <div ref={ref} style={{ position: "absolute", inset: 0 }} aria-hidden="true">
      {size && (
        <DitherShader
          className="absolute inset-0"
          field={THREE_FIELD}
          colorField={THREE_COLOR}
          palette={PALETTE_3D}
          cell={1}
          fps={30}
          stillTime={2.2}
          uniforms={{
            thSceneId: scene,
            thCentre: [cx * k, (h - h * 0.48) * k],
            thScale: half * k,
            thPitch: pitch * k,
            thInk: ink,
            thSlip: slip * k,
            thPartner: partner === "mint" ? 2 / 3 : 1 / 3,
            thLight: light ? 1 : 0,
          }}
        />
      )}
    </div>
  );
}
