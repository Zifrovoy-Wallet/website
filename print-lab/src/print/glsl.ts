/**
 * Print, on dither-core. Print's rule is round dots on a 45° lattice, never a
 * square pixel: so the field draws the dots itself, at one CSS pixel per cell,
 * and the engine dithers only their edges, colours them from the page's
 * tokens, and runs the motion, the resizing, the theme and reduced motion.
 *
 * Plate A (Blue) sits on the lattice nodes, plate B (the partner, Aqua or
 * Mint) at the cell centres. Dot radius r = 0.445 · p · √tone. Iso-lines are
 * lattice diamonds (L1 distance), so no print can read as a disc or a sun.
 * Plate B slips along ↗ while something is in progress and lands in register.
 *
 * All positions are in cells (CSS px), y up, as the engine gives them.
 */

/** Shared by the plate's field and colorField: kept word for word identical. */
export const PRINT_LATTICE = `
vec2 prRot(vec2 v) { return vec2(v.x + v.y, v.y - v.x) * 0.70710678; }
vec2 prUnrot(vec2 v) { return vec2(v.x - v.y, v.x + v.y) * 0.70710678; }
float prL1(vec2 a, vec2 b) { return abs(a.x - b.x) + abs(a.y - b.y); }

// plate B's slip: a 9 s loop slips 6 px out and springs back into register
float prSlip(float t) {
  float ph = fract(t / 9.0);
  float out1 = 6.0 * smoothstep(0.0, 0.06, ph);
  float x = max(ph - 0.06, 0.0) / 0.14;
  float landing = 6.0 * exp(-6.5 * x) * cos(9.0 * x);
  float looped = ph < 0.06 ? out1 : landing;
  return prSlipBase + prLoop * looped;
}
// a slow press: tone swells outward from the centre, a few percent
float prBreath(float d, float t) { return 1.0 + prMotion * 0.14 * sin(6.2832 * (t / 9.0 - d * 1.6)); }

// a cleared rect (text sits on clear ground): x0, y0, x1, y1 in cells
float prClearRect(vec2 P) {
  vec4 r = prTextRect;
  float inside = smoothstep(r.x - 40.0, r.x, P.x) * (1.0 - smoothstep(r.z, r.z + 40.0, P.x))
               * smoothstep(r.y - 40.0, r.y, P.y) * (1.0 - smoothstep(r.w, r.w + 40.0, P.y));
  return 1.0 - inside;
}

float prToneA(float d, float t) {
  float ink = clamp((prInk * 1.3 - d) / 0.3, 0.0, 1.0);
  float hole = smoothstep(prHole, prHole + 0.12, d);
  return ink * hole * prShape.x * pow(max(1.0 - d, 0.0), prShape.y) * prBreath(d, t);
}
float prToneB(float d, float t) {
  float ink = clamp((prInk * 1.3 - d) / 0.3, 0.0, 1.0);
  float band = exp(-pow((d - prShape.z) / prShape.w, 2.0));
  return ink * 0.9 * band * (2.0 - prBreath(d, t));
}

// x: in plate A, y: in plate B, z: A's L1 distance, w: B's L1 distance
vec4 prCell(vec2 P, float t) {
  float p = prPitch;
  vec2 n = floor(prRot(P - prCentre) / p + 0.5);
  vec2 nodeP = prCentre + prUnrot(n) * p;
  float dA = prL1(nodeP, prCentre) / prRadius;
  float tA = prToneA(dA, t) * prClearRect(nodeP);
  float rA = 0.445 * p * sqrt(clamp(tA, 0.0, 1.85));
  float inA = (1.0 - smoothstep(rA - 0.55, rA + 0.55, length(P - nodeP))) * step(0.4, rA);

  float s = prSlip(t);
  vec2 PB = P - vec2(s, s) * 0.70710678;
  vec2 nb = floor(prRot(PB - prCentre) / p) + 0.5;
  vec2 cP = prCentre + prUnrot(nb) * p;
  float dB = prL1(cP, prCentre) / prRadius;
  float tB = prToneB(dB, t) * prClearRect(cP);
  float rB = min(0.26 * p * sqrt(clamp(tB, 0.0, 0.9)), 0.25 * p);
  float inB = (1.0 - smoothstep(rB - 0.55, rB + 0.55, length(PB - cP))) * step(0.4, rB);
  return vec4(inA, inB, dA, dB);
}
`;

export const PLATE_FIELD = `${PRINT_LATTICE}
float field(vec2 uv, vec2 res, float t) {
  vec4 c = prCell(uv * res, t);
  return max(c.x, c.y);
}
`;

/* Blue on the nodes, drifting toward Aqua at the plate's outer edge; the
   partner at the cell centres. paletteColor: 0 Blue, 0.5 Aqua, 1 Mint. */
export const PLATE_COLOR = `${PRINT_LATTICE}
vec3 colorField(vec2 uv, vec2 res, float t) {
  vec4 c = prCell(uv * res, t);
  if (c.y > c.x) return paletteColor(prPartner).rgb;
  return paletteColor(0.5 * smoothstep(0.72, 1.0, c.z)).rgb;
}
`;

/* The field's light under a print: a diamond glow, Blue at the core to the
   partner at its edge, dithered with blue noise so it prints as fine grain. */
export const GLOW_LATTICE = `
float glL1(vec2 a, vec2 b) { return abs(a.x - b.x) + abs(a.y - b.y); }
float glClear(vec2 P) {
  vec4 r = glTextRect;
  float inside = smoothstep(r.x - 60.0, r.x, P.x) * (1.0 - smoothstep(r.z, r.z + 60.0, P.x))
               * smoothstep(r.y - 60.0, r.y, P.y) * (1.0 - smoothstep(r.w, r.w + 60.0, P.y));
  return 1.0 - inside;
}
`;
export const GLOW_FIELD = `${GLOW_LATTICE}
float field(vec2 uv, vec2 res, float t) {
  vec2 P = uv * res;
  float d = glL1(P, glCentre) / glRadius;
  float pulse = 1.0 + glMotion * 0.08 * sin(t * 0.7);
  return glStrength * pulse * exp(-d * d * 3.2) * (1.0 - smoothstep(0.55, 1.05, d)) * glClear(P);
}
`;
export const GLOW_COLOR = `${GLOW_LATTICE}
vec3 colorField(vec2 uv, vec2 res, float t) {
  vec2 P = uv * res;
  float d = glL1(P, glCentre) / glRadius;
  float drift = 0.08 * sin(t * 0.25 + (P.x - glCentre.x) * 0.01);
  return paletteColor(clamp(d * glSpread + drift, 0.0, 1.0)).rgb;
}
`;

/* Feature art: Print's empty-state composition. Four small diamonds on a
   larger diamond (N, E, S, W); one of them is an outline of dots, where the
   feature's icon sits. Plate A dots, plate B at the fringe, print-in on view. */
export const ART_LATTICE = `
vec2 faRot(vec2 v) { return vec2(v.x + v.y, v.y - v.x) * 0.70710678; }
vec2 faUnrot(vec2 v) { return vec2(v.x - v.y, v.x + v.y) * 0.70710678; }
float faL1(vec2 a, vec2 b) { return abs(a.x - b.x) + abs(a.y - b.y); }

vec2 faSlot(float i) {
  float k = faStep;
  if (i < 0.5) return faCentre + vec2(0.0, k);
  if (i < 1.5) return faCentre + vec2(k, 0.0);
  if (i < 2.5) return faCentre + vec2(0.0, -k);
  return faCentre + vec2(-k, 0.0);
}
// tone at a dot centre Q: max over the four slots
vec2 faTone(vec2 Q) {
  float best = 0.0; float edge = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 c = faSlot(fi);
    float d = faL1(Q, c) / faSize;
    float arrive = clamp((faInk * 1.6 - fi * 0.18 - d * 0.4) / 0.35, 0.0, 1.0);
    float tone;
    if (abs(fi - faOutline) < 0.5) tone = 0.55 * exp(-pow((d - 0.92) / 0.07, 2.0));
    else tone = 1.1 * pow(max(1.0 - d, 0.0), 0.55);
    tone *= arrive;
    if (tone > best) { best = tone; edge = d; }
  }
  return vec2(best, edge);
}
vec4 faCell(vec2 P, float t) {
  float p = faPitch;
  vec2 n = floor(faRot(P - faCentre) / p + 0.5);
  vec2 nodeP = faCentre + faUnrot(n) * p;
  vec2 ta = faTone(nodeP);
  float rA = 0.445 * p * sqrt(clamp(ta.x, 0.0, 1.85));
  float inA = (1.0 - smoothstep(rA - 0.55, rA + 0.55, length(P - nodeP))) * step(0.4, rA);
  float s = faSlip;
  vec2 PB = P - vec2(s, s) * 0.70710678;
  vec2 nb = floor(faRot(PB - faCentre) / p) + 0.5;
  vec2 cP = faCentre + faUnrot(nb) * p;
  vec2 tb = faTone(cP);
  float fringe = smoothstep(0.45, 0.85, tb.y) * step(0.05, tb.x);
  float rB = min(0.26 * p * sqrt(clamp(fringe * 0.9, 0.0, 0.9)), 0.25 * p);
  float inB = (1.0 - smoothstep(rB - 0.55, rB + 0.55, length(PB - cP))) * step(0.4, rB);
  return vec4(inA, inB, ta.y, tb.y);
}
`;
export const ART_FIELD = `${ART_LATTICE}
float field(vec2 uv, vec2 res, float t) {
  vec4 c = faCell(uv * res, t);
  return max(c.x, c.y);
}
`;
export const ART_COLOR = `${ART_LATTICE}
vec3 colorField(vec2 uv, vec2 res, float t) {
  vec4 c = faCell(uv * res, t);
  if (c.y > c.x) return paletteColor(faPartner).rgb;
  return paletteColor(0.0).rgb;
}
`;
