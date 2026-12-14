"use client";

import { useEffect, useRef, useState } from "react";
import { DitherShader } from "@/lib/dither";
import { GLOW_COLOR, GLOW_FIELD, PLATE_COLOR, PLATE_FIELD } from "./glsl";

/** Paper is the page itself; the inks are the page's own Print tokens. */
export const PRINT_PALETTE = ["transparent", "--dot-blue", "--dot-aqua", "--dot-mint"] as const;

export type Partner = "aqua" | "mint";
const PARTNER: Record<Partner, number> = { aqua: 0.5, mint: 1 };

/** A layout in CSS px from the box's top left, measured by the host page. */
export interface PlateLayout {
  centre: [number, number];
  radius: number;
  /** text to keep clear, [x0, y0, x1, y1]; omit for none */
  clear?: [number, number, number, number];
}

export interface PrintPlateProps {
  /** where the plate sits, measured against the box (re-run on resize) */
  measure: (box: DOMRect) => PlateLayout;
  partner?: Partner;
  /** lattice pitch in CSS px (Print tokens: fine 5, stamp 6, corner 7, hero 9) */
  pitch?: number;
  /** tone shape: gain at the core, falloff power, partner band centre, band width */
  shape?: [number, number, number, number];
  /** L1 distance (0..1) kept clear at the centre, for a mark or a phone */
  hole?: number;
  /** 0..1, how far the plate has printed in */
  ink?: number;
  /** plate B's slip in px, on top of the loop */
  slip?: number;
  /** whether the 9 s press loop (swell and slip) runs */
  loop?: boolean;
  /** the light under the print */
  glow?: number;
  /** bump to re-measure (e.g. while the plate rises) */
  version?: number;
  className?: string;
  style?: React.CSSProperties;
}

/** cells per CSS px: the engine snaps a cell to whole device pixels */
function cellsPerPx() {
  const dpr = window.devicePixelRatio || 1;
  return dpr / Math.max(1, Math.round(dpr));
}

export function PrintPlate({
  measure,
  partner = "aqua",
  pitch = 9,
  shape = [1.15, 1.35, 0.55, 0.2],
  hole = 0,
  ink = 1,
  slip = 0,
  loop = true,
  glow = 0.42,
  version = 0,
  className,
  style,
}: PrintPlateProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [lay, setLay] = useState<{ c: [number, number]; r: number; clear: [number, number, number, number]; k: number } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const k = cellsPerPx();
      const L = measure(box);
      const H = box.height;
      const cl = L.clear ?? [-9999, -9999, -9998, -9998];
      // to cells, y up
      setLay({
        c: [L.centre[0] * k, (H - L.centre[1]) * k],
        r: L.radius * k,
        clear: [cl[0] * k, (H - cl[3]) * k, cl[2] * k, (H - cl[1]) * k],
        k,
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [measure, version]);

  const motion = loop ? 1 : 0;
  return (
    <div ref={ref} className={className} style={{ position: "absolute", inset: 0, ...style }} aria-hidden="true">
      {lay && glow > 0 && (
        <DitherShader
          className="absolute inset-0"
          field={GLOW_FIELD}
          colorField={GLOW_COLOR}
          palette={PRINT_PALETTE}
          matrix="blue-noise"
          cell={2}
          stillTime={2}
          uniforms={{
            /* this layer's cells are 2 px: halve the positions */
            glCentre: [lay.c[0] / 2, lay.c[1] / 2],
            glRadius: (lay.r * 0.85) / 2,
            glStrength: glow * Math.min(1, ink * 1.4),
            glSpread: 1.1,
            glMotion: motion,
            glTextRect: [lay.clear[0] / 2, lay.clear[1] / 2, lay.clear[2] / 2, lay.clear[3] / 2],
          }}
        />
      )}
      {lay && (
        <DitherShader
          className="absolute inset-0"
          field={PLATE_FIELD}
          colorField={PLATE_COLOR}
          palette={PRINT_PALETTE}
          matrix="bayer4"
          cell={1}
          stillTime={2}
          uniforms={{
            prCentre: lay.c,
            prRadius: lay.r,
            prPitch: pitch * lay.k,
            prShape: shape,
            prHole: hole,
            prInk: ink,
            prSlipBase: slip * lay.k,
            prLoop: motion,
            prMotion: motion,
            prPartner: PARTNER[partner],
            prTextRect: lay.clear,
          }}
        />
      )}
    </div>
  );
}
