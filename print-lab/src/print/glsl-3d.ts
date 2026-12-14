/**
 * Print illustrations in 3D: a small raymarched scene per feature, lit, then
 * printed as Print's halftone, round dots on a 45° lattice whose size carries
 * the light. Plate A (Blue) carries the form, plate B (the partner) the rim
 * light, slipping out of register while the art prints in. The brightest
 * highlights print in the page's ink (white on dark, deep ink on light).
 *
 * Scenes (thScene): 0 coin into tray, 1 arrow, 2 two coins orbiting,
 * 3 coin stack, 4 moving bars, 5 columns, 6 a die, 7 chain links,
 * 8 gear, 9 an article card, 10 padlock, 11 key, 12 covered card, 13 speech bubble.
 */
export const THREE_LIB = `
vec2 thRot(vec2 v) { return vec2(v.x + v.y, v.y - v.x) * 0.70710678; }
vec2 thUnrot(vec2 v) { return vec2(v.x - v.y, v.x + v.y) * 0.70710678; }
mat2 thR(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

float thBox(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float thCyl(vec3 p, float r, float h) { vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }
float thTorus(vec3 p, float R, float r) { vec2 q = vec2(length(p.xz) - R, p.y); return length(q) - r; }
float thCaps(vec3 p, vec3 a, vec3 b, float r) { vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }
float thSmin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }

// a coin: a short cylinder lying on its face, with a rim
float thCoin(vec3 p) { float c = thCyl(p, 0.42, 0.06) - 0.02; float face = thCyl(p - vec3(0.0, 0.07, 0.0), 0.3, 0.02); return max(c, -face); }

// scenes whose parts take a second ink: x distance, y material (1 = the part printed in Blue)
vec2 thDie(vec3 p, float t) {
  vec3 q = p; q.xz = thR(t * 0.35) * q.xz; q.xy = thR(0.35 + 0.15 * sin(t * 0.4)) * q.xy;
  float cube = thBox(q, vec3(0.42), 0.12);
  float f = 0.44, o = 0.2, r = 0.1;
  float pips = length(q - vec3(0.0, f, 0.0)) - r;
  pips = min(pips, min(length(q - vec3(f, o, o)), length(q - vec3(f, -o, -o))) - r);
  pips = min(pips, min(min(length(q - vec3(o, o, f)), length(q - vec3(0.0, 0.0, f))), length(q - vec3(-o, -o, f))) - r);
  pips = min(pips, min(min(length(q - vec3(o, o, -f)), length(q - vec3(-o, o, -f))), min(length(q - vec3(o, -o, -f)), length(q - vec3(-o, -o, -f)))) - r);
  pips = min(pips, min(min(min(length(q - vec3(-f, o, o)), length(q - vec3(-f, -o, o))), min(length(q - vec3(-f, o, -o)), length(q - vec3(-f, -o, -o)))), length(q - vec3(-f, 0.0, 0.0))) - r);
  pips = min(pips, min(min(min(length(q - vec3(o, -f, o)), length(q - vec3(-o, -f, o))), min(length(q - vec3(o, -f, -o)), length(q - vec3(-o, -f, -o)))), min(length(q - vec3(o, -f, 0.0)), length(q - vec3(-o, -f, 0.0)))) - r);
  float d = max(cube, -pips);
  return vec2(d, 1.0 - step(0.02, pips));   // inside a pip's hollow: the Blue ink
}
vec2 thNews(vec3 p, float t) {
  vec3 q = p - vec3(0.0, 0.04 * sin(t * 0.9), 0.0);
  q.xz = thR(-0.6 + 0.35 * sin(t * 0.5)) * q.xz; q.yz = thR(0.42) * q.yz;
  float card = thBox(q, vec3(0.46, 0.6, 0.045), 0.06);
  float head = thBox(q - vec3(-0.06, 0.42, 0.06), vec3(0.3, 0.06, 0.035), 0.02);
  float img = thBox(q - vec3(-0.17, 0.1, 0.06), vec3(0.19, 0.17, 0.035), 0.03);
  float l1 = thBox(q - vec3(0.25, 0.18, 0.06), vec3(0.11, 0.035, 0.03), 0.015);
  float l2 = thBox(q - vec3(0.25, 0.04, 0.06), vec3(0.11, 0.035, 0.03), 0.015);
  float l3 = thBox(q - vec3(0.0, -0.22, 0.06), vec3(0.36, 0.035, 0.03), 0.015);
  float l4 = thBox(q - vec3(-0.08, -0.36, 0.06), vec3(0.28, 0.035, 0.03), 0.015);
  float parts = min(min(head, img), min(min(l1, l2), min(l3, l4)));
  return vec2(min(card, parts), step(parts, card));
}

float thScene(vec3 p, float t) {
  float s = thSceneId;
  float spin = t * 0.5;
  if (s < 0.5) {            // 0: a coin drops into a tray
    vec3 q = p; q.xz = thR(0.6) * q.xz;
    float tray = max(thBox(q - vec3(0.0, -0.45, 0.0), vec3(0.6, 0.14, 0.42), 0.06), -thBox(q - vec3(0.0, -0.34, 0.0), vec3(0.5, 0.14, 0.32), 0.04));
    float drop = 0.55 - 0.65 * fract(t * 0.22);
    vec3 c = p - vec3(0.0, drop, 0.0); c.xy = thR(1.2) * c.xy; c.xz = thR(spin) * c.xz;
    return min(tray, thCoin(c));
  } else if (s < 1.5) {     // 1: an arrow, up and to the right
    vec3 q = p; q.xz = thR(spin * 0.6) * q.xz;
    float shaft = thCaps(q, vec3(-0.5, -0.5, 0.0), vec3(0.42, 0.42, 0.0), 0.1);
    float h1 = thCaps(q, vec3(0.5, 0.5, 0.0), vec3(0.02, 0.48, 0.0), 0.1);
    float h2 = thCaps(q, vec3(0.5, 0.5, 0.0), vec3(0.48, 0.02, 0.0), 0.1);
    return thSmin(shaft, min(h1, h2), 0.06);
  } else if (s < 2.5) {     // 2: two coins orbit each other
    float a = t * 0.7;
    vec3 c1 = p - vec3(0.36 * cos(a), 0.12 * sin(a * 2.0), 0.36 * sin(a)); c1.xy = thR(1.25) * c1.xy;
    vec3 c2 = p + vec3(0.36 * cos(a), -0.12 * sin(a * 2.0), 0.36 * sin(a)); c2.xy = thR(1.25) * c2.xy; c2.xz = thR(0.6) * c2.xz;
    return min(thCoin(c1 * 1.25) / 1.25, thCoin(c2 * 1.25) / 1.25);
  } else if (s < 3.5) {     // 3: a stack of coins
    vec3 q = p; q.xz = thR(spin * 0.5) * q.xz;
    float d = 1e3;
    for (int i = 0; i < 5; i++) { float fi = float(i); d = min(d, thCoin(q - vec3(0.05 * sin(fi * 2.1), -0.55 + fi * 0.15, 0.05 * cos(fi * 1.7)))); }
    return d;
  } else if (s < 4.5) {     // 4: bars that move, like a market
    vec3 q = p; q.xz = thR(-0.6) * q.xz;
    float d = 1e3;
    for (int i = 0; i < 4; i++) { float fi = float(i); float h = 0.22 + 0.18 * (1.0 + sin(t * 0.9 + fi * 1.4)) + fi * 0.06;
      d = min(d, thBox(q - vec3(-0.48 + fi * 0.32, -0.6 + h, 0.0), vec3(0.11, h, 0.11), 0.03)); }
    return d;
  } else if (s < 5.5) {     // 5: a column building (stocks)
    vec3 q = p; q.xz = thR(-0.6 + 0.3 * sin(t * 0.4)) * q.xz;
    float base = thBox(q - vec3(0.0, -0.58, 0.0), vec3(0.62, 0.06, 0.4), 0.02);
    float roof = thBox(q - vec3(0.0, 0.5, 0.0), vec3(0.62, 0.07, 0.4), 0.02);
    float cols = 1e3;
    for (int i = 0; i < 4; i++) { float fi = float(i); cols = min(cols, thCyl(q - vec3(-0.45 + fi * 0.3, -0.04, 0.0), 0.075, 0.48)); }
    return min(min(base, roof), cols);
  } else if (s < 6.5) {     // 6: a die, tumbling slowly (predictions)
    return thDie(p, t).x;
  } else if (s < 7.5) {     // 7: two chain links (copy)
    vec3 q = p; q.xz = thR(spin) * q.xz; q.xy = thR(0.5) * q.xy;
    vec3 a = q - vec3(-0.25, 0.0, 0.0); a = vec3(a.x, a.z, a.y);
    vec3 b = q - vec3(0.25, 0.0, 0.0);
    a.x *= 0.8; b.x *= 0.8;
    return min(thTorus(a, 0.3, 0.085), thTorus(b, 0.3, 0.085));
  } else if (s < 8.5) {     // 8: a gear (strategies)
    vec3 q = p; q.xz = thR(-0.6) * q.xz; q.yz = thR(1.25) * q.yz; q.xz = thR(t * 0.45) * q.xz;
    float ang = atan(q.z, q.x), r = length(q.xz);
    float seg = 6.2831853 / 10.0;
    float a2 = mod(ang + seg * 0.5, seg) - seg * 0.5;
    vec3 tq = vec3(r * cos(a2) - 0.5, q.y, r * sin(a2));
    float tooth = thBox(tq, vec3(0.1, 0.11, 0.07), 0.02);
    float body = thCyl(q, 0.46, 0.11) - 0.015;
    return max(min(body, tooth), -thCyl(q, 0.16, 0.3));
  } else if (s < 9.5) {     // 9: an article card standing up (news)
    return thNews(p, t).x;
  } else if (s < 10.5) {    // 10: a padlock
    vec3 q = p; q.xz = thR(sin(t * 0.6) * 0.6) * q.xz;
    float body = thBox(q - vec3(0.0, -0.22, 0.0), vec3(0.46, 0.34, 0.2), 0.08);
    vec3 sq = q - vec3(0.0, 0.14 + 0.06 * max(sin(t * 0.8), 0.0), 0.0);
    float shackle = max(thTorus(vec3(sq.x, sq.z, sq.y), 0.3, 0.07), -sq.y);
    float legs = min(thCaps(sq, vec3(-0.3, 0.0, 0.0), vec3(-0.3, -0.18, 0.0), 0.07), thCaps(sq, vec3(0.3, 0.0, 0.0), vec3(0.3, -0.18, 0.0), 0.07));
    float hole = thCyl(vec3(q.x, q.z + 0.2, q.y + 0.2) - vec3(0.0, 0.0, 0.0), 0.07, 0.12);
    return max(min(body, min(shackle, legs)), -hole);
  } else if (s < 11.5) {    // 11: a key
    vec3 q = p * 0.68; q.xz = thR(-0.6 + 0.5 * sin(t * 0.5)) * q.xz; q.xy = thR(0.55) * q.xy;
    float ring = thTorus(vec3(q.x + 0.42, q.z, q.y), 0.2, 0.07);
    float shaft = thBox(q - vec3(0.18, 0.0, 0.0), vec3(0.42, 0.055, 0.04), 0.02);
    float t1 = thBox(q - vec3(0.45, -0.1, 0.0), vec3(0.05, 0.08, 0.04), 0.01);
    float t2 = thBox(q - vec3(0.28, -0.08, 0.0), vec3(0.04, 0.06, 0.04), 0.01);
    return min(min(ring, shaft), min(t1, t2));
  } else if (s < 12.5) {    // 12: a phrase card, a cover slides over it
    vec3 q = p; q.xz = thR(-0.6) * q.xz; q.yz = thR(1.3) * q.yz;
    float card = thBox(q, vec3(0.56, 0.035, 0.36), 0.03);
    float lines = 1e3;
    for (int i = 0; i < 3; i++) { float fi = float(i); lines = min(lines, thBox(q - vec3(-0.1, 0.05, -0.2 + fi * 0.17), vec3(0.34, 0.02, 0.035), 0.015)); }
    float slide = 0.5 * smoothstep(-0.6, 0.6, sin(t * 0.7));
    float cover = thBox(q - vec3(-0.6 + slide * 1.2, 0.11, 0.0), vec3(0.6, 0.03, 0.4), 0.03);
    return min(min(card, lines), cover);
  } else {                  // 13: a speech bubble
    vec3 q = p - vec3(0.0, 0.05 * sin(t * 0.9), 0.0); q.xz = thR(sin(t * 0.5) * 0.5) * q.xz;
    float bub = thBox(q - vec3(0.0, 0.08, 0.0), vec3(0.55, 0.32, 0.12), 0.12);
    float tail = thCaps(q, vec3(-0.2, -0.2, 0.0), vec3(-0.38, -0.5, 0.0), 0.08);
    float dots = 1e3;
    for (int i = 0; i < 3; i++) { float fi = float(i); dots = min(dots, length(q - vec3(-0.22 + fi * 0.22, 0.08, 0.14)) - 0.065); }
    return max(thSmin(bub, tail, 0.08), -dots);
  }
}

// light at a screen point: x form (diffuse), y rim, z specular, w hit
vec4 thShade(vec2 P, float t) {
  vec2 sp = (P - thCentre) / thScale;          // object space, ~ -1..1
  // an orthographic camera looking down at 28° and turned 35°: every object shows three faces
  vec3 ro = vec3(sp, 2.6);
  vec3 rd = vec3(0.0, 0.0, -1.0);
  ro.yz = thR(-0.48) * ro.yz; rd.yz = thR(-0.48) * rd.yz;
  ro.xz = thR(0.6) * ro.xz; rd.xz = thR(0.6) * rd.xz;
  float d = 0.0; float hit = 0.0;
  for (int i = 0; i < 44; i++) {
    float h = thScene(ro + rd * d, t);
    if (h < 0.002) { hit = 1.0; break; }
    d += h;
    if (d > 5.0) break;
  }
  if (hit < 0.5) {
    // a printed floor shadow under the object: a flat lattice diamond
    float sh = abs(sp.x) * 0.7 + abs(sp.y + 0.92) * 3.0;
    // a halo of partner dots behind the object: the light of the print, a lattice diamond
    float hd = (abs(sp.x) + abs(sp.y + 0.05)) * 0.95;
    float halo = mix(0.36, 0.26, thLight) * exp(-hd * hd * 1.3) * (1.0 - smoothstep(0.8, 1.3, hd));
    return vec4(0.0, halo, 0.0, -0.32 * (1.0 - smoothstep(0.2, 0.8, sh)));
  }
  vec3 pos = ro + rd * d;
  float mat = 0.0;
  if (abs(thSceneId - 6.0) < 0.5) mat = thDie(pos, t).y;
  if (abs(thSceneId - 9.0) < 0.5) mat = thNews(pos, t).y;
  vec2 e = vec2(0.003, 0.0);
  vec3 n = normalize(vec3(thScene(pos + e.xyy, t) - thScene(pos - e.xyy, t), thScene(pos + e.yxy, t) - thScene(pos - e.yxy, t), thScene(pos + e.yyx, t) - thScene(pos - e.yyx, t)));
  // the light comes from the viewer's upper left, carried through the same camera turn
  vec3 L = normalize(vec3(-0.55, 0.65, 0.75));
  L.yz = thR(-0.48) * L.yz; L.xz = thR(0.6) * L.xz;
  float dif = max(dot(n, L), 0.0);
  float rim = pow(1.0 - max(dot(n, -rd), 0.0), 2.4);
  float spec = pow(max(dot(reflect(-L, n), -rd), 0.0), 20.0);
  float ao = clamp(thScene(pos + n * 0.1, t) / 0.1, 0.0, 1.0);
  // the shadow side prints small dots, the lit side big ones: the form reads in dot size
  // dark ground: light prints as dots, so the lit side is dense and the shadow side still solid.
  // light ground: print as on paper, the shadow side is dense ink and a glint is bare paper.
  // a softer fill from the right, so the side away from the key light still reads
  vec3 L2 = normalize(vec3(0.8, 0.2, 0.55)); L2.yz = thR(-0.48) * L2.yz; L2.xz = thR(0.6) * L2.xz;
  float fill = max(dot(n, L2), 0.0);
  float lit = min(1.15, (pow(dif, 1.3) + 0.38 * fill) * (0.6 + 0.4 * ao));
  float key = pow(dif, 1.3) * (0.6 + 0.4 * ao);
  float onDark = 0.42 + 1.15 * lit + 0.5 * spec;
  float onLight = (0.5 + 1.0 * (1.0 - key)) * (1.0 - smoothstep(0.3, 0.65, spec));
  float tone = mix(onDark, onLight, thLight);
  if (mat > 0.5) tone = mix(1.15, 1.25, thLight);   // the second ink prints dense
  if (mat > 0.5 && thLight > 0.5 && abs(thSceneId - 6.0) < 0.5) tone = 0.0;   // on paper, the die's pips are bare paper
  return vec4(tone, rim, spec, 1.0 + mat);
}

// x in plate A, y in plate B, z highlight, w the light that set A
vec4 thCell(vec2 P, float t) {
  float p = thPitch;
  vec2 n = floor(thRot(P - thCentre) / p + 0.5);
  vec2 nodeP = thCentre + thUnrot(n) * p;
  vec4 la = thShade(nodeP, t);
  float reveal = clamp((thInk * 1.35 - length((nodeP - thCentre) / thScale) * 0.35) / 0.35, 0.0, 1.0);
  float tA = (la.w > 0.0 ? la.x : -la.w) * reveal;
  float rA = 0.445 * p * sqrt(clamp(tA, 0.0, 1.85));
  float inA = (1.0 - smoothstep(rA - 0.55, rA + 0.55, length(P - nodeP))) * step(0.4, rA);

  float s = thSlip;
  vec2 PB = P - vec2(s, s) * 0.70710678;
  vec2 nb = floor(thRot(PB - thCentre) / p) + 0.5;
  vec2 cP = thCentre + thUnrot(nb) * p;
  vec4 lb = thShade(cP, t);
  float tB = clamp(lb.w > 0.0 ? lb.y * 1.4 : lb.y, 0.0, 0.9) * reveal;
  float rB = min(0.26 * p * sqrt(tB), 0.25 * p);
  float inB = (1.0 - smoothstep(rB - 0.55, rB + 0.55, length(PB - cP))) * step(0.4, rB);
  float mat = la.w > 1.5 ? 1.0 : 0.0;
  return vec4(inA, inB, (la.w > 0.0 ? min(la.z, 0.99) : 0.0) + 10.0 * mat, la.x);
}
`;

export const THREE_FIELD = `${THREE_LIB}
float field(vec2 uv, vec2 res, float t) {
  vec4 c = thCell(uv * res, t);
  return max(c.x, c.y);
}
`;

/* paletteColor over [Blue, Aqua, Mint, ink]: 0, 1/3, 2/3, 1 */
export const THREE_COLOR = `${THREE_LIB}
vec3 colorField(vec2 uv, vec2 res, float t) {
  vec4 c = thCell(uv * res, t);
  if (c.y > c.x) return paletteColor(thPartner).rgb;
  float mat = floor(c.z / 10.0); c.z -= mat * 10.0;
  if (mat > 0.5) return paletteColor(0.0).rgb;
  // light carried in colour too: Blue in shadow, the partner in the light, glints white (dark ground only)
  float bright = mix(c.w, 1.9 - c.w, thLight);
  vec3 body = mix(paletteColor(0.0).rgb, paletteColor(thPartner).rgb, smoothstep(0.55, 1.2, bright));
  float glint = max(smoothstep(0.35, 0.75, c.z), smoothstep(1.62, 1.85, bright) * 0.6) * (1.0 - thLight);
  return mix(body, paletteColor(1.0).rgb, glint);
}
`;
