/* Terms / Privacy: language picker and Day/Dusk toggle (same storage keys and
   values as the landing page), the print behind the title, and the contents
   rail that follows the reading position. */

const root = document.documentElement;
const STORE = "zifra.print.mode";

/* ------------------------------------------------ language
   Same mechanism as index.html: the page is written in Russian and
   /i18n/<lang>.json maps the exact Russian string to the translation. Only the
   nav and footer are Russian; the legal text (<main lang="en">) stays English
   in every language. The choice is shared with the landing page through
   localStorage "zifra.lang". */
const LANGS = ["ru", "uk", "kk", "ky", "uz", "en", "ar"];
const LANG_STORE = "zifra.lang";
const cache: Record<string, Record<string, string>> = {};
let dict: Record<string, string> | null = null;
const T = (ru: string) => (dict && dict[ru]) || ru;
const CYR = /[А-Яа-яЁё]/;

// a unit is an element with Russian text of its own; Day/Dusk and the picker
// are labelled elsewhere, and <main> is English
const units: { el: Element; ru: string }[] = [];
(function collect(el: Element) {
  for (let c = el.firstElementChild; c; c = c.nextElementSibling) {
    if (/^(SCRIPT|STYLE|SVG|IMG|BR|MAIN)$/i.test(c.tagName) || c.matches("#mode, .lang")) continue;
    const own = [...c.childNodes].some((t) => t.nodeType === 3 && CYR.test(t.nodeValue ?? ""));
    if (own) units.push({ el: c, ru: c.innerHTML.trim() });
    else collect(c);
  }
})(document.body);
const attrs: { el: Element; a: string; ru: string }[] = [];
document.querySelectorAll("[aria-label], [title], [alt]").forEach((el) => {
  if (el.closest("main, #mode")) return;
  for (const a of ["aria-label", "title", "alt"]) {
    const v = el.getAttribute(a);
    if (v && CYR.test(v)) attrs.push({ el, a, ru: v });
  }
});

function applyLang(lang: string, d: Record<string, string> | null) {
  dict = lang === "ru" ? null : d;
  for (const u of units) {
    const v = T(u.ru);
    if (u.el.innerHTML.trim() !== v) u.el.innerHTML = v;
  }
  for (const u of attrs) u.el.setAttribute(u.a, T(u.ru));
  root.setAttribute("lang", lang);
  root.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
  const code = document.getElementById("lang-code");
  if (code) code.textContent = lang === "uk" ? "UA" : lang.toUpperCase();
  document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-current", b.getAttribute("data-lang") === lang ? "true" : "false"));
  syncMode();
  try {
    localStorage.setItem(LANG_STORE, lang);
  } catch {
    /* storage blocked: the choice holds for this page only */
  }
}
function setLang(lang: string) {
  if (!LANGS.includes(lang)) lang = "ru";
  if (lang === "ru") return applyLang("ru", null);
  if (cache[lang]) return applyLang(lang, cache[lang]);
  fetch("/i18n/" + lang + ".json")
    .then((r) => r.json())
    .then((d) => {
      cache[lang] = d;
      applyLang(lang, d);
    })
    .catch(() => applyLang("ru", null));
}

const picker = document.getElementById("lang");
if (picker) {
  const btn = picker.querySelector("button")!;
  const close = () => {
    picker.removeAttribute("data-open");
    btn.setAttribute("aria-expanded", "false");
  };
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (picker.hasAttribute("data-open")) return close();
    picker.setAttribute("data-open", "");
    btn.setAttribute("aria-expanded", "true");
  });
  picker.querySelectorAll("[data-lang]").forEach((b) =>
    b.addEventListener("click", () => {
      setLang(b.getAttribute("data-lang")!);
      close();
    })
  );
  document.addEventListener("click", close);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
}

/* ------------------------------------------------ Day / Dusk */
const modeBtn = document.getElementById("mode");
const modeName = document.getElementById("mode-name");
const isDusk = () => root.getAttribute("data-theme") !== "light"; // Dusk is the default

function syncMode() {
  const d = isDusk();
  if (modeName) modeName.textContent = T(d ? "Сумерки" : "День");
  modeBtn?.setAttribute("aria-label", T(d ? "Переключить на «День»" : "Переключить на «Сумерки»"));
}
modeBtn?.addEventListener("click", () => {
  root.setAttribute("data-theme", isDusk() ? "light" : "dark");
  try {
    localStorage.setItem(STORE, root.getAttribute("data-theme") ?? "light");
  } catch {
    /* storage blocked: the switch still works for this page */
  }
});
new MutationObserver(syncMode).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
syncMode();

{
  // same start rule as the landing page: ?lang=, then the saved choice, then the browser
  const q = (location.search.match(/[?&]lang=([a-z]{2})/) || [])[1];
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(LANG_STORE);
  } catch {
    /* storage blocked */
  }
  const nav = (navigator.language || "ru").slice(0, 2).toLowerCase();
  const start = q || saved || (["uk", "kk", "ky", "uz", "ar"].includes(nav) ? nav : "ru");
  if (start !== "ru") setLang(start);
  else applyLang("ru", null);
}

/* ------------------------------------------------ the print behind the title
   The wallet's balance plate on the 45° lattice: a quiet field, then Blue dots
   that grow until they touch, with an Aqua rim. Static (nothing on this page
   moves by itself); drawn again when the size or the theme changes. */
const art = document.querySelector<HTMLCanvasElement>(".legal-art");
function drawArt() {
  const c = art?.getContext("2d");
  if (!art || !c) return;
  const W = art.clientWidth, H = art.clientHeight;
  if (!W || !H) return; // hidden on narrow screens
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  art.width = Math.round(W * dpr);
  art.height = Math.round(H * dpr);
  c.scale(dpr, dpr);
  const css = getComputedStyle(root);
  const ink = (n: string) => css.getPropertyValue(n).trim();
  const field = ink("--rule-2"), blue = ink("--dot-blue"), aqua = ink("--dot-aqua");
  const px = W * 0.8, py = H * 0.5, r = Math.min(W * 0.36, H * 0.72);
  const half = 6; // half the lattice step: rows 6 apart, every second row shifted by 6
  for (let row = 0, y = 0; y < H + half; row++, y += half) {
    for (let x = row % 2 ? half : 0; x < W + half; x += half * 2) {
      // an octagon's distance, as the wallet's plate is cut: 1 in the middle, 0 at the rim
      const dx = Math.abs(x - px), dy = Math.abs(y - py);
      const depth = 1 - Math.max(dx, dy, (dx + dy) * 0.72) / r;
      const plate = depth > 0;
      c.fillStyle = !plate ? field : depth < 0.24 ? aqua : blue;
      c.beginPath();
      c.arc(x, y, plate ? 1 + 3.3 * Math.min(1, depth * 1.6) : 0.8, 0, Math.PI * 2);
      c.fill();
    }
  }
}
if (art) {
  new ResizeObserver(drawArt).observe(art);
  new MutationObserver(drawArt).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
}

/* ------------------------------------------------ contents */
const toc = document.getElementById("toc") as HTMLDetailsElement | null;
const narrow = window.matchMedia("(max-width: 960px)");
function fitToc() {
  if (toc) toc.open = !narrow.matches;
}
fitToc();
narrow.addEventListener("change", fitToc);

const links = new Map<string, HTMLAnchorElement>();
document.querySelectorAll<HTMLAnchorElement>(".toc a[href^='#']").forEach((a) => {
  links.set(a.getAttribute("href")!.slice(1), a);
  a.addEventListener("click", (e) => {
    if (!narrow.matches || !toc) return;
    // on phones the contents fold away first, then the jump, so the
    // collapsing list does not pull the target out from under the nav
    const target = document.getElementById(a.getAttribute("href")!.slice(1));
    if (!target) return;
    e.preventDefault();
    toc.open = false;
    history.pushState(null, "", a.getAttribute("href"));
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

const sections = [...document.querySelectorAll<HTMLElement>(".doc section[id]")];
let current = "";
function mark() {
  // the section whose top has most recently passed a line just under the nav
  const line = 120;
  let id = "";
  for (const s of sections) {
    if (s.getBoundingClientRect().top <= line) id = s.id;
    else break;
  }
  if (id === current) return;
  links.get(current)?.removeAttribute("aria-current");
  current = id;
  const a = links.get(id);
  if (!a) return;
  a.setAttribute("aria-current", "true");
  // keep the active entry in view inside the sticky rail
  const rail = a.closest<HTMLElement>(".toc-col");
  if (rail && !narrow.matches && rail.scrollHeight > rail.clientHeight) {
    const r = a.getBoundingClientRect(), b = rail.getBoundingClientRect();
    if (r.top < b.top + 40 || r.bottom > b.bottom - 40) rail.scrollTop += r.top - b.top - b.height / 2;
  }
}
let ticking = false;
window.addEventListener(
  "scroll",
  () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      mark();
    });
  },
  { passive: true }
);
mark();
