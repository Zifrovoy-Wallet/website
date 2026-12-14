import { createRoot } from "react-dom/client";
import "./print.css";
import { Feature3D } from "./feature-3d";
import { PrintPlate, type PlateLayout, type Partner } from "./print-plate";
import { SentMoment } from "./sent-moment";
import { BoardPrints } from "./board-prints";

/* Mounts the Print dithers into the static landing (halo/print.html). */

function rel(el: Element | null, box: DOMRect) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x0: r.left - box.left, y0: r.top - box.top, x1: r.right - box.left, y1: r.bottom - box.top, w: r.width, h: r.height };
}

function host(parent: Element, before?: Element | null, z = 0) {
  const d = document.createElement("div");
  d.className = "pl-host";
  d.style.cssText = `position:absolute;inset:0;z-index:${z};pointer-events:none;`;
  parent.insertBefore(d, before ?? parent.firstChild);
  return d;
}

/* ---------- hero: the plate stands behind the phones; the headline keeps clear ground */
const hero = document.querySelector(".hero");
if (hero) {
  const phone = hero.querySelector(".hero-phone");
  const copy = hero.querySelector(".hero-grid > div");
  const measure = (box: DOMRect): PlateLayout => {
    const p = rel(phone, box), c = rel(copy, box);
    const wide = box.width > 860;
    const centre: [number, number] = p ? [p.x0 + p.w * 0.5, p.y0 + p.h * 0.5] : [box.width * 0.72, box.height * 0.5];
    const radius = wide ? Math.max(box.height * 0.62, (p?.w ?? 300) * 1.6) : Math.max(box.width * 0.62, 260);
    return { centre, radius, clear: c ? [c.x0 - 8, c.y0 - 8, c.x1 + 8, c.y1 + 8] : undefined };
  };
  createRoot(host(hero)).render(<PrintPlate measure={measure} partner="aqua" pitch={9} />);
}

/* ---------- the copy and agent stages: a plate under the phone */
document.querySelectorAll("canvas.stage-art").forEach((cv, i) => {
  const stage = cv.parentElement!;
  const partner: Partner = stage.classList.contains("agent-stage") ? "aqua" : "mint";
  let sx = 0.5;
  try { sx = JSON.parse(cv.getAttribute("data-args") || "{}").sx ?? 0.5; } catch { /* default */ }
  const text = stage.querySelector(".chat");
  const measure = (box: DOMRect): PlateLayout => {
    const t = rel(text, box);
    return { centre: [box.width * sx, box.height * 1.02], radius: Math.max(box.width * 0.42, box.height * 0.8), clear: t ? [t.x0 - 8, t.y0 - 8, t.x1 + 8, t.y1 + 8] : undefined };
  };
  const h = host(stage, cv, 0);
  cv.remove();
  createRoot(h).render(<PrintPlate measure={measure} partner={partner} pitch={7} shape={[1.1, 1.25, 0.55, 0.2]} glow={0.34} key={i} />);
});

/* ---------- closing: the Sent moment */
const rise = document.querySelector(".close-band canvas[data-rise]");
if (rise) {
  const band = rise.parentElement!;
  const h = host(band, rise, 0);
  rise.remove();
  createRoot(h).render(<SentMoment markSize={band.clientWidth < 600 ? 92 : 128} />);
}

/* ---------- feature cards: a 3D object per feature, printed as halftone */
const SCENES: Record<string, number> = {
  received: 0, plane: 1, swap: 2, stack: 3, perpetual: 4, target: 6, links: 7, gears: 8, feed: 9,
  padlock: 10, key: 11, shield: 12, handset: 13,
};
let stacks = 0;
document.querySelectorAll("canvas[data-art]:not([data-art='horizon'])").forEach((cv, i) => {
  const art = cv.getAttribute("data-art") || "";
  let scene = SCENES[art] ?? 3;
  if (art === "stack" && stacks++ > 0) scene = 5;
  const box = document.createElement("div");
  box.className = "pl-art";
  cv.replaceWith(box);
  createRoot(box).render(<Feature3D scene={scene} partner={i % 2 ? "mint" : "aqua"} />);
});

/* ---------- the board: one corner print per tile, one shader for all of them */
const board = document.querySelector<HTMLElement>(".board");
if (board) {
  board.style.position = "relative";
  const h = document.createElement("div");
  h.className = "pl-board";
  board.appendChild(h);
  createRoot(h).render(<BoardPrints board={board} />);
}
