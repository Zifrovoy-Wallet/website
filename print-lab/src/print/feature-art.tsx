"use client";

import { useEffect, useRef, useState } from "react";
import { DitherShader } from "@/lib/dither";
import { ART_COLOR, ART_FIELD } from "./glsl";
import { PRINT_PALETTE, type Partner } from "./print-plate";

export interface FeatureArtProps {
  /** a Print icon id from the page's sprite, drawn inside the outlined slot */
  icon: string;
  /** which slot (0 N, 1 E, 2 S, 3 W) is the outline that holds the icon */
  outline?: number;
  partner?: Partner;
  /** lattice pitch in CSS px (Print's fine token is 5) */
  pitch?: number;
}

const SLOT: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/**
 * Print's empty-state art for a feature card: four small diamonds on a larger
 * one, the feature's icon in the one drawn as an outline. It prints in when
 * the card comes into view (dur.print 520 ms), plate B landing in register.
 */
export function FeatureArt({ icon, outline = 2, partner = "aqua", pitch = 5 }: FeatureArtProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number; k: number } | null>(null);
  const reducedAtStart = typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [ink, setInk] = useState(reducedAtStart ? 1 : 0);
  const [slip, setSlip] = useState(reducedAtStart ? 0 : 6);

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
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const play = () => {
      if (reduced) { setInk(1); setSlip(0); return; }
      cancelAnimationFrame(raf);
      const t0 = performance.now();
      const step = (t: number) => {
        const e = Math.min(1, (t - t0) / 520);
        setInk(1 - Math.pow(1 - e, 3));
        const s = Math.min(1, Math.max(0, (t - t0 - 380) / 700));
        setSlip(s === 0 ? 6 : 6 * Math.exp(-6.5 * s) * Math.cos(9 * s));
        if (s < 1) raf = requestAnimationFrame(step);
        else setSlip(0);
      };
      raf = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { play(); io.disconnect(); } }), { threshold: 0.35 });
    io.observe(el);
    const card = el.closest(".feat");
    const again = () => play();
    card?.addEventListener("pointerenter", again);
    return () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); card?.removeEventListener("pointerenter", again); };
  }, []);

  // the composition: a 2 × 2 of diamonds standing on a larger diamond, at the art's left
  const unit = size ? Math.min(size.h * 0.24, 34) : 30;
  const cx = size ? Math.min(size.w * 0.5, unit * 2.6) : 80;
  const cy = size ? size.h * 0.5 : 66;
  const slot = SLOT[outline] ?? SLOT[2];
  const k = size?.k ?? 1;

  return (
    <div ref={ref} style={{ position: "absolute", inset: 0 }} aria-hidden="true">
      {size && (
        <DitherShader
          className="absolute inset-0"
          field={ART_FIELD}
          colorField={ART_COLOR}
          palette={PRINT_PALETTE}
          cell={1}
          animate={ink < 1 || slip !== 0}
          stillTime={0}
          uniforms={{
            faCentre: [cx * k, (size.h - cy) * k],
            faStep: unit * 1.02 * k,
            faSize: unit * k,
            faPitch: pitch * k,
            faOutline: outline,
            faInk: ink,
            faSlip: slip * k,
            faPartner: partner === "mint" ? 1 : 0.5,
          }}
        />
      )}
      <svg
        viewBox="0 0 24 24"
        style={{
          position: "absolute", width: 22, height: 22,
          left: cx + slot[0] * unit * 1.02 - 11, top: cy + slot[1] * unit * 1.02 - 11,
          color: "var(--ink)", opacity: Math.min(1, ink * 1.5), transition: "opacity .2s",
          ["--zi-dot" as string]: "var(--dot-blue)",
        }}
      >
        <use href={`#${icon}`} />
      </svg>
    </div>
  );
}
