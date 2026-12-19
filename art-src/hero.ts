import { rng, sample, type Ctx, type Env, type Layer, type P } from "./core";
import type { Film } from "./film";
import { carved, fillAll, gouged, grain, path, rubMask, rubPath, washi } from "./woodcutKit";

// THE BOND · Kizuna README hero, ukiyo-e colour woodblock (nishiki-e).
//
// IDEA: a novel and a manga volume, tied together with one red cord whose tail runs on and loops
// round a phone. Kizuna (絆) is a bond: the cord is the picture's point. FOCAL: the bow on top
// of the books and the cord running to the phone. LIGHT: night, flat moonlight; the only warm
// light is the phone's screen, printed as a kihada bokashi pooled on the table in front of it.
//
// MEDIUM (the woodcut plate): keyblock first (carved sumi line, gouged solids), then the colour
// blocks lightest to darkest, then the bokashi wipes. Colour flats are cut away where another
// subject owns the area (white is bare paper), each block lands a hair off register.
//
// REFERENCE (from knowledge): ukiyo-e still lifes (surimono) of books, writing boxes and cords;
// kasumi mist bands with rounded ends crossing the sky; a plum branch entering from a corner;
// a hardcover lying flat with its spine to us (cloth spine, two gilt bands, a title label, the
// page block showing on the side between the boards); a tankōbon on top, smaller and thinner;
// a phone standing, leaning back a little, rounded corners, a manga page of three panels on it.

const W0 = 1600, H0 = 640, M = 30, IN = { x0: M, y0: M, x1: W0 - M, y1: H0 - M };
const SUMI = "#1f1b18", SKY = "#c6c1b0", YELLOW = "#d49c3a", FAR = "#8d98a0", WOOD = "#a77a4a", AI = "#2c4a78", INDIGO = "#3a4557",
  BENI = "#b8322a", KASUMI = "#d9a28c", CELADON = "#9fb8b0", SHADE = "#3f3a3c", MOONLIGHT = "#e9dcae", TEA_C = "#8a7a3a";

const box = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const ell = (cx: number, cy: number, rx: number, ry: number, n = 48, a0 = 0, a1 = Math.PI * 2): P[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as P; });
const inside = (b: P[], x: number, y: number) => { let c = false; for (let a = 0, j = b.length - 1; a < b.length; j = a++) if (b[a][1] > y !== b[j][1] > y && x < ((b[j][0] - b[a][0]) * (y - b[a][1])) / (b[j][1] - b[a][1]) + b[a][0]) c = !c; return c; };
// a ribbon of width w along a centreline: its polygon and its two edge lines
const ribbon = (ctrl: P[], w: number) => {
  const c = sample(ctrl, false, 10), L: P[] = [], R: P[] = [];
  c.forEach((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; L.push([p[0] - (dy / l) * w / 2, p[1] + (dx / l) * w / 2]); R.push([p[0] + (dy / l) * w / 2, p[1] - (dx / l) * w / 2]); });
  return { poly: [...L, ...[...R].reverse()], L, R };
};
// a rounded rectangle from four corners (TL, TR, BR, BL), corner radius r
const roundQuad = (q: P[], r: number): P[] => {
  const out: P[] = [];
  for (let i = 0; i < 4; i++) {
    const p = q[i], a = q[(i + 3) % 4], b = q[(i + 1) % 4], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const pa: P = [p[0] + ((a[0] - p[0]) / la) * r, p[1] + ((a[1] - p[1]) / la) * r], pb: P = [p[0] + ((b[0] - p[0]) / lb) * r, p[1] + ((b[1] - p[1]) / lb) * r];
    for (let t = 0; t <= 1.0001; t += 0.125) { const u = 1 - t; out.push([u * u * pa[0] + 2 * u * t * p[0] + t * t * pb[0], u * u * pa[1] + 2 * u * t * p[1] + t * t * pb[1]]); }
  }
  return out;
};
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const quadAt = (q: P[], u: number, v: number): P => lerp(lerp(q[0], q[1], u), lerp(q[3], q[2], u), v);

// ---------------------------------------------------------------- the table and the room
const BACK = 452, FRONT = 590;
const TABLE = box(IN.x0, BACK, IN.x1, FRONT), APRON = box(IN.x0, FRONT, IN.x1, IN.y1);
const HILL_TOP: P[] = (() => { const top: P[] = []; for (let x = IN.x0 - 10; x <= IN.x1 + 10; x += 8) top.push([x, 404 - 26 * Math.sin(x * 0.0042 + 0.6) - 14 * Math.sin(x * 0.011 + 2.1) - 6 * Math.sin(x * 0.031)]); return top; })();
const HILLS: P[] = [...HILL_TOP, [IN.x1 + 10, BACK], [IN.x0 - 10, BACK]];
const MOON: P = [1395, 150], MOON_R = 66;
const band = (x0: number, x1: number, y: number, h: number, roundLeft: boolean, roundRight: boolean): P[] => {
  const r = h / 2, pts: P[] = [];
  if (roundLeft) pts.push(...ell(x0 + r, y + r, r, r, 16, Math.PI / 2, Math.PI * 1.5)); else pts.push([x0, y + h], [x0, y]);
  if (roundRight) pts.push(...ell(x1 - r, y + r, r, r, 16, -Math.PI / 2, Math.PI / 2)); else pts.push([x1, y], [x1, y + h]);
  return pts;
};
const KASUMI_BANDS = [band(IN.x0 - 4, 760, 292, 34, false, true), band(980, IN.x1 + 4, 236, 30, true, false), band(560, 1120, 118, 22, true, true)];

// ---------------------------------------------------------------- the books
// the novel, spine to us: F = spine, T = top board, R = the side with the page block
const F1 = box(600, 470, 1000, 535), T1: P[] = [[600, 470], [1000, 470], [1044, 436], [644, 436]], R1: P[] = [[1000, 470], [1044, 436], [1044, 501], [1000, 535]];
// the manga volume on top of it
const F2 = box(640, 422, 930, 462), T2: P[] = [[640, 422], [930, 422], [966, 394], [676, 394]], R2: P[] = [[930, 462], [966, 434], [966, 394], [930, 422]];
const BOOKS = [F1, T1, R1, F2, T2, R2];
const LABEL = box(752, 487, 850, 518), MLABEL = box(700, 428, 770, 456);
const GILT = [box(630, 470, 644, 535), box(956, 470, 970, 535)];

// ---------------------------------------------------------------- the phone
const PQ: P[] = [[1124, 300], [1268, 304], [1254, 584], [1104, 580]];
const PHONE = roundQuad(PQ, 20);
const SQ: P[] = [quadAt(PQ, 0.06, 0.035), quadAt(PQ, 0.94, 0.035), quadAt(PQ, 0.94, 0.965), quadAt(PQ, 0.06, 0.965)];
const SCREEN = roundQuad(SQ, 12);
const sq = (u: number, v: number) => quadAt(SQ, u, v);
const PANELS: P[][] = [
  [sq(0.07, 0.06), sq(0.93, 0.06), sq(0.93, 0.38), sq(0.07, 0.38)],
  [sq(0.07, 0.42), sq(0.47, 0.42), sq(0.47, 0.94), sq(0.07, 0.94)],
  [sq(0.52, 0.42), sq(0.93, 0.42), sq(0.93, 0.94), sq(0.52, 0.94)],
];

// ---------------------------------------------------------------- the cord (beni)
const CW = 9;
const KNOT: P = [810, 407];
const CORD_PATHS: P[][] = [
  [[791, 536], [791, 500], [791, 470], [791, 440], [791, 422]],
  [[791, 422], [800, 415], [809, 408]],
  [[808, 410], [790, 426], [772, 446], [764, 470], [768, 492]],
  [[1260, 506], [1286, 494], [1302, 516], [1272, 546], [1190, 556], [1120, 548], [1096, 538]],   // from behind the phone, round its right side, across its front
];
// the long tail leaves the books and goes in behind the phone's left edge (cut off by the phone)
const TAIL_IN: P[] = [[812, 410], [870, 420], [940, 430], [1010, 446], [1062, 470], [1090, 492], [1113, 503]];
const LOOPS: P[][] = [
  [[810, 407], [782, 386], [748, 374], [726, 384], [732, 404], [766, 414], [810, 407]],
  [[810, 407], [840, 388], [878, 378], [898, 390], [888, 408], [846, 414], [810, 407]],
];
const RIBBONS = [...CORD_PATHS.map((p) => ribbon(p, CW)), ...LOOPS.map((p) => ribbon(p, CW - 1))];
const IN_RIBBON = ribbon(TAIL_IN, CW);
const CORDS = RIBBONS.map((r) => r.poly);                 // the cord in front of everything
const ALL_CORDS = [...CORDS, IN_RIBBON.poly];

// ---------------------------------------------------------------- the teacup and the plum branch
const CUP_TOP: P = [372, 476], CUP_RX = 44, CUP_RY = 10, CUP_BOT = 552, CUP_BRX = 36;
const CUP: P[] = [...ell(CUP_TOP[0], CUP_TOP[1], CUP_RX, CUP_RY, 24, Math.PI, Math.PI * 2), [CUP_TOP[0] + CUP_BRX, CUP_BOT - 6], ...ell(CUP_TOP[0], CUP_BOT - 6, CUP_BRX, 8, 24, 0, Math.PI)];
const TEA = ell(CUP_TOP[0], CUP_TOP[1] + 2, CUP_RX - 6, CUP_RY - 3, 32);
const STEAM: P[][] = [[[360, 462], [350, 440], [366, 418], [354, 392], [364, 368]], [[384, 464], [394, 444], [380, 424], [392, 402]]];
const BRANCH: P[] = [[IN.x0 - 6, 96], [80, 92], [150, 76], [230, 70], [300, 58], [372, 54], [440, 44]];
const TWIG: P[] = [[196, 73], [220, 104], [236, 140], [262, 168]];
const TWIG2: P[] = [[318, 57], [340, 32]];
const BLOSSOMS: [P, number][] = [[[120, 84], 1], [[176, 98], 0.9], [[262, 66], 1.05], [[238, 146], 0.95], [[270, 172], 0.85], [[352, 48], 0.9], [[420, 40], 0.8]];
const BUDS: P[] = [[96, 74], [210, 60], [300, 44], [452, 48], [228, 120]];
const petals = (c: P, s: number): P[][] => Array.from({ length: 5 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI * 2) / 5; return ell(c[0] + Math.cos(a) * 7 * s, c[1] + Math.sin(a) * 7 * s, 6.4 * s, 6.4 * s, 18); });
const FLOWERS = BLOSSOMS.map(([c, s]) => petals(c, s));
const BRANCH_POLY = [carved(BRANCH, 11, 71, { tail: 0.55, wander: 0.3 }), carved(TWIG, 6, 72, { tail: 0.5 }), carved(TWIG2, 4, 73, { tail: 0.5 })];

// three geese crossing toward the moon, each a carved wing-stroke pair (wings up, wings level, wings down)
const GEESE: [P, number, number][] = [[[1150, 196], 1.0, 0], [[1214, 168], 0.85, 1], [[1262, 200], 0.75, 2]];
const goose = ([x, y]: P, s: number, phase: number): P[][] => { const up = [-12, -4, 6][phase] * s; return [[[x - 22 * s, y + up], [x - 10 * s, y + up * 0.3 - 2 * s], [x, y]], [[x, y], [x + 10 * s, y + up * 0.3 - 2 * s], [x + 22 * s, y + up]]]; };
// the seal: a cinnabar square with two linked rings cut white in it (a bond)
const SEAL = box(1514, 46, 1552, 84);

const FOREGROUND: P[][] = [...BOOKS, PHONE, CUP, ...ALL_CORDS];
const SKYCUT: P[][] = [...FOREGROUND, SEAL, ...BRANCH_POLY, ...FLOWERS.flat(), ell(MOON[0], MOON[1], MOON_R, MOON_R, 64)];

// ---------------------------------------------------------------- the blocks
type Block = { id: string; color: string; alpha: number; reg: P; grain: number; seed: number; cut: (c: Ctx) => void };
// bokashi without column seams: 2 px columns, abutting, the damp cloth's edge wavering slowly across
const wipe = (c: Ctx, x0: number, x1: number, yFull: number, yGone: number, color: string, seed: number, clip: P[]) => {
  c.save(); path(c, clip); c.clip(); const span = yGone - yFull;
  for (let x = x0; x < x1; x += 2) { const wob = (Math.sin(x * 0.011 + seed) * 0.6 + Math.sin(x * 0.037 + seed * 2) * 0.4) * span * 0.18, g = c.createLinearGradient(0, yFull, 0, yGone + wob); g.addColorStop(0, color); g.addColorStop(0.45, color + "b0"); g.addColorStop(1, color + "00"); c.fillStyle = g; c.fillRect(x, yFull, 2, yGone + Math.abs(wob) - yFull + 20); }
  c.restore();
};
const knock = (c: Ctx, shapes: P[][]) => { c.save(); c.globalCompositeOperation = "destination-out"; fillAll(c, shapes, "#000"); c.restore(); };

const BLOCKS: Block[] = [
  { id: "key", color: SUMI, alpha: 0.95, reg: [0, 0], grain: 0.05, seed: 1, cut: (c) => {
    const k = (pts: P[], w: number, s: number, o = {}) => fillAll(c, [carved(pts, w, s, o)], SUMI);
    const outline = (q: P[], w: number, s: number) => q.forEach((p, i) => k([p, q[(i + 1) % q.length]], w, s + i, { smooth: false }));
    k([[IN.x0, IN.y0], [IN.x1, IN.y0]], 3.2, 11, { smooth: false }); k([[IN.x1, IN.y0], [IN.x1, IN.y1]], 3.2, 12, { smooth: false }); k([[IN.x1, IN.y1], [IN.x0, IN.y1]], 3.2, 13, { smooth: false }); k([[IN.x0, IN.y1], [IN.x0, IN.y0]], 3.2, 14, { smooth: false });
    c.save(); path(c, box(IN.x0, IN.y0, IN.x1, IN.y1)); c.clip();
    // the hills' ridge; the table's back and front edges and its grain
    k(HILL_TOP.filter((_, i) => i % 3 === 0), 1.8, 20, { tail: 0.5 });
    k([[IN.x0, BACK], [IN.x1, BACK]], 2.4, 21, { smooth: false }); k([[IN.x0, FRONT], [IN.x1, FRONT]], 3.0, 22, { smooth: false });
    const r = rng(30); for (let i = 0; i < 26; i++) { const y = BACK + 14 + r() * (FRONT - BACK - 24), x0 = IN.x0 + r() * 1400, L = 80 + r() * 260; if (FOREGROUND.some((f) => inside(f, x0, y) || inside(f, x0 + L / 2, y) || inside(f, x0 + L, y)) || inside(SEAL, x0, y)) continue; k([[x0, y], [x0 + L * 0.5, y + (r() - 0.5) * 3], [x0 + L, y + (r() - 0.5) * 2]], 1.1, 31 + i, { tail: 0.4 }); }
    // the novel: board edges, page lines on the side, gilt bands and the title label on the spine
    [F1, T1, R1].forEach((q, i) => outline(q, 2.6, 100 + i * 10));
    for (let i = 1; i < 9; i++) { const t = 0.12 + i * 0.085; k([lerp(lerp(R1[0], R1[3], t), lerp(R1[1], R1[2], t), 0.04), lerp(lerp(R1[0], R1[3], t), lerp(R1[1], R1[2], t), 0.96)], 0.9, 140 + i, { smooth: false, tail: 0.5 }); }
    GILT.forEach((g, i) => { k([g[0], g[3]], 1.6, 160 + i * 2, { smooth: false }); k([g[1], g[2]], 1.6, 161 + i * 2, { smooth: false }); });
    outline(LABEL, 1.6, 170); [[766, 498, 836, 498], [772, 507, 828, 507]].forEach(([x0, y0, x1, y1], i) => k([[x0, y0], [x1, y1]], 1.5, 176 + i, { smooth: false }));
    // the manga volume (it hides the novel's top board where it sits)
    knock(c, [F2, T2, R2]);
    [F2, T2, R2].forEach((q, i) => outline(q, 2.3, 200 + i * 10));
    for (let i = 1; i < 6; i++) { const t = 0.14 + i * 0.13; k([lerp(lerp(R2[0], R2[3], t), lerp(R2[1], R2[2], t), 0.06), lerp(lerp(R2[0], R2[3], t), lerp(R2[1], R2[2], t), 0.94)], 0.8, 240 + i, { smooth: false, tail: 0.5 }); }
    outline(MLABEL, 1.4, 250); fillAll(c, [gouged(box(712, 436, 758, 439.5), 255, true, 0.4), gouged(box(712, 446, 744, 449.5), 256, true, 0.4)], SUMI);
    // the phone: a solid black body, the screen cut away, the camera; panels, a balloon, a figure on the screen
    fillAll(c, [gouged(PHONE, 300, true, 0.6)], SUMI); knock(c, [SCREEN]);
    const cam = quadAt(PQ, 0.5, 0.018); c.save(); c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000"; c.beginPath(); c.arc(cam[0], cam[1] + 1, 2.4, 0, Math.PI * 2); c.fill(); c.restore();
    PANELS.forEach((q, i) => outline(q, 1.7, 310 + i * 6));
    const bc = sq(0.72, 0.17); fillAll(c, [carved(ell(bc[0], bc[1], 24, 14, 30), 1.4, 330, { tail: 1 })], SUMI);
    k([sq(0.6, 0.155), sq(0.84, 0.155)], 1.2, 331, { smooth: false }); k([sq(0.63, 0.19), sq(0.8, 0.19)], 1.2, 332, { smooth: false });
    k([sq(0.07, 0.36), sq(0.2, 0.3), sq(0.34, 0.31), sq(0.5, 0.27), sq(0.62, 0.3), sq(0.93, 0.29)], 1.4, 333);   // a far shore line
    const sun = sq(0.3, 0.12); fillAll(c, [gouged(ell(sun[0], sun[1], 6, 6, 20), 334)], SUMI);
    const rr = rng(340); for (let i = 0; i < 9; i++) { const a = sq(0.1 + rr() * 0.26, 0.46 + rr() * 0.44); k([a, [a[0] + 14 + rr() * 10, a[1] - 3]], 0.9, 341 + i, { smooth: false, tail: 0.4 }); }
    { const h = sq(0.725, 0.6); fillAll(c, [carved(ell(h[0], h[1], 13, 15, 26), 1.5, 360, { tail: 1 })], SUMI); fillAll(c, [gouged([sq(0.6, 0.6), sq(0.66, 0.53), sq(0.75, 0.5), sq(0.86, 0.55), sq(0.88, 0.66), sq(0.84, 0.6), sq(0.72, 0.555), sq(0.63, 0.62)], 361)], SUMI);   // a face under dark hair
      k([sq(0.53, 0.94), sq(0.56, 0.76), sq(0.64, 0.705), sq(0.7, 0.69)], 1.5, 362); k([sq(0.755, 0.69), sq(0.82, 0.705), sq(0.89, 0.76), sq(0.92, 0.94)], 1.5, 363); k([sq(0.7, 0.645), sq(0.7, 0.69)], 1.4, 364, { smooth: false }); k([sq(0.755, 0.645), sq(0.755, 0.69)], 1.4, 365, { smooth: false }); }   // shoulders
    // the teacup and its steam
    fillAll(c, [carved([...CUP, CUP[0]], 2.2, 400, { tail: 1 })], SUMI); fillAll(c, [carved(TEA, 1.4, 401, { tail: 1 })], SUMI);
    STEAM.forEach((s, i) => k(s, 1.3, 410 + i, { tail: 0.35 }));
    // the plum: a dark gouged branch, petals keylined, stamens
    fillAll(c, BRANCH_POLY.map((p, i) => gouged(p, 500 + i, true, 0.9)), SUMI);
    FLOWERS.forEach((f, i) => f.forEach((p, j) => fillAll(c, [carved(p, 1.1, 520 + i * 7 + j, { tail: 1 })], SUMI)));
    BLOSSOMS.forEach(([p, s], i) => { const r2 = rng(560 + i); for (let j = 0; j < 6; j++) { const a = r2() * 6.283, L = 4 + r2() * 4; k([p, [p[0] + Math.cos(a) * L * s, p[1] + Math.sin(a) * L * s]], 0.8, 570 + i * 8 + j, { smooth: false, tail: 0.6 }); } });
    GEESE.forEach(([p, sc, ph], i) => { goose(p, sc, ph).forEach((w, j) => k(w, 2.6 * sc, 700 + i * 4 + j, { tail: 0.5 })); fillAll(c, [gouged(ell(p[0], p[1] + 1, 3.4 * sc, 2.4 * sc, 12), 720 + i)], SUMI); });
    // the cord: the phone's black and every line under it cut away where it passes in front; both edges carved
    knock(c, CORDS);
    RIBBONS.forEach((rb, i) => [rb.L, rb.R].forEach((e, j) => k(e, 1.3, 600 + i * 4 + j, { tail: 0.8, smooth: false })));
    { c.save(); c.globalCompositeOperation = "destination-out"; const inr = IN_RIBBON.poly; fillAll(c, [inr], "#000"); c.restore(); }
    [IN_RIBBON.L, IN_RIBBON.R].forEach((e, j) => { const out = e.filter((p) => !inside(PHONE, p[0], p[1])); if (out.length > 2) k(out, 1.3, 680 + j, { tail: 0.8, smooth: false }); });
    { c.save(); c.beginPath(); [PHONE, SCREEN].forEach((q) => q.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))); c.clip("evenodd"); fillAll(c, [IN_RIBBON.poly], SUMI); c.restore(); }   // under the bezel: the body's black covers it   // behind the phone: the body's black covers it
    fillAll(c, [gouged(ell(KNOT[0], KNOT[1], 7, 6, 20), 640)], SUMI);
    c.restore();
  } },
  { id: "sky", color: SKY, alpha: 0.85, reg: [1.5, -1], grain: 0.13, seed: 2, cut: (c) => { fillAll(c, [box(IN.x0, IN.y0, IN.x1, BACK)], SKY); knock(c, [...SKYCUT, ...KASUMI_BANDS, HILLS]); } },
  { id: "moon", color: MOONLIGHT, alpha: 0.7, reg: [-1, 1], grain: 0.1, seed: 13, cut: (c) => { fillAll(c, [ell(MOON[0], MOON[1], MOON_R - 1, MOON_R - 1, 64)], MOONLIGHT); knock(c, FOREGROUND); } },
  { id: "kasumi", color: KASUMI, alpha: 0.8, reg: [-1.5, 1], grain: 0.1, seed: 3, cut: (c) => { fillAll(c, KASUMI_BANDS, KASUMI); knock(c, SKYCUT); } },
  { id: "yellow", color: YELLOW, alpha: 0.92, reg: [-1, 1.5], grain: 0.12, seed: 4, cut: (c) => { fillAll(c, [F2, ...GILT], YELLOW); knock(c, [MLABEL, ...ALL_CORDS]); } },
  { id: "celadon", color: CELADON, alpha: 0.9, reg: [1, 1.5], grain: 0.15, seed: 5, cut: (c) => { fillAll(c, [CUP], CELADON); knock(c, [TEA]); } },
  { id: "hills", color: FAR, alpha: 0.85, reg: [-1.5, 0.5], grain: 0.1, seed: 6, cut: (c) => { fillAll(c, [HILLS], FAR); knock(c, [...FOREGROUND, ...KASUMI_BANDS]); } },
  { id: "wood", color: WOOD, alpha: 0.9, reg: [1, 2], grain: 0.2, seed: 7, cut: (c) => { fillAll(c, [TABLE, APRON], WOOD); knock(c, [...FOREGROUND, SEAL]); } },
  { id: "tea", color: TEA_C, alpha: 0.75, reg: [0.5, 0.5], grain: 0.1, seed: 14, cut: (c) => fillAll(c, [TEA], TEA_C) },
  { id: "indigo", color: AI, alpha: 0.92, reg: [1.5, -1.5], grain: 0.18, seed: 8, cut: (c) => {
    fillAll(c, [F1, T1], AI); knock(c, [F2, R2]); fillAll(c, [T2], AI);   // the novel's cloth; the manga's top board is its dark cover
    fillAll(c, [[R1[0], R1[1], lerp(R1[1], R1[2], 0.1), lerp(R1[0], R1[3], 0.1)], [lerp(R1[0], R1[3], 0.9), lerp(R1[1], R1[2], 0.9), R1[2], R1[3]]], AI);   // the boards either side of the page block
    knock(c, [LABEL, ...GILT, ...ALL_CORDS]);
  } },
  { id: "beni", color: BENI, alpha: 0.95, reg: [-1, -1], grain: 0.1, seed: 9, cut: (c) => {
    fillAll(c, [IN_RIBBON.poly], BENI); knock(c, [PHONE]); fillAll(c, [...CORDS, SEAL], BENI);
    c.save(); c.globalCompositeOperation = "destination-out"; c.lineWidth = 3.2; c.strokeStyle = "#000"; [1527, 1539].forEach((x) => { c.beginPath(); c.arc(x, 65, 8, 0, Math.PI * 2); c.stroke(); }); c.restore();
    c.fillStyle = BENI; BLOSSOMS.forEach(([p, s]) => { c.beginPath(); c.arc(p[0], p[1], 2.6 * s, 0, Math.PI * 2); c.fill(); }); BUDS.forEach((p) => { c.beginPath(); c.arc(p[0], p[1], 4.2, 0, Math.PI * 2); c.fill(); });
  } },
  { id: "bokSky", color: INDIGO, alpha: 0.92, reg: [0, 0], grain: 0.1, seed: 10, cut: (c) => { wipe(c, IN.x0, IN.x1, IN.y0, 250, INDIGO, 841, box(IN.x0, IN.y0, IN.x1, 330)); knock(c, [...SKYCUT, ...KASUMI_BANDS]); } },
  { id: "glow", color: YELLOW, alpha: 0.55, reg: [0, 0], grain: 0.12, seed: 15, cut: (c) => {
    c.save(); path(c, TABLE); c.clip(); const g = c.createRadialGradient(1180, 590, 10, 1180, 590, 230); g.addColorStop(0, YELLOW); g.addColorStop(0.5, YELLOW + "80"); g.addColorStop(1, YELLOW + "00"); c.fillStyle = g; c.fillRect(900, BACK, 600, FRONT - BACK); c.restore(); knock(c, FOREGROUND);
  } },
  { id: "shade", color: SHADE, alpha: 0.8, reg: [1, 1], grain: 0.2, seed: 12, cut: (c) => {
    fillAll(c, [APRON], SHADE);
    c.save(); path(c, TABLE); c.clip();
    const g = c.createLinearGradient(0, 535, 0, 556); g.addColorStop(0, SHADE + "b0"); g.addColorStop(1, SHADE + "00"); c.fillStyle = g; c.beginPath(); c.moveTo(600, 535); c.lineTo(1000, 535); c.lineTo(990, 554); c.lineTo(578, 554); c.closePath(); c.fill();
    const g2 = c.createRadialGradient(372, 552, 4, 372, 552, 60); g2.addColorStop(0, SHADE + "aa"); g2.addColorStop(1, SHADE + "00"); c.fillStyle = g2; c.fillRect(300, 530, 150, 50);
    c.restore(); knock(c, [...FOREGROUND, SEAL]);
  } },
];

const blockLayer = (env: Env, b: Block): Layer => {
  const key = `hero:block:${b.id}:${env.W}x${env.H}@${env.scale}`; let L = env.cache.get(key) as Layer | undefined; if (L) return L;
  const k = env.scale, s = (env.W / W0) * k; L = env.canvas(Math.round(env.W * k), Math.round(env.H * k)); const c = L.ctx;
  c.setTransform(s, 0, 0, s, b.reg[0] * s, b.reg[1] * s); c.save(); c.beginPath(); c.rect(IN.x0 - 2 - b.reg[0], IN.y0 - 2 - b.reg[1], IN.x1 - IN.x0 + 4, IN.y1 - IN.y0 + 4); c.clip(); b.cut(c); c.restore();
  grain(c, env, b.grain, [b.seed * 97 % 512, b.seed * 211 % 512], ((b.seed % 3) - 1) * 0.004);
  env.cache.set(key, L); return L;
};

const draw = (ctx: Ctx, _f: number, env: Env) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(washi(env).canvas, 0, 0);
  for (const b of BLOCKS) { ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = b.alpha; ctx.drawImage(blockLayer(env, b).canvas, 0, 0); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
};

export const hero: Film = {
  meta: { title: "The bond · Kizuna README hero, ukiyo-e woodblock", W: W0, H: H0, fps: 30, bpm: 60, durationFrames: 1, raster: "cpu" },
  assets: { images: {} },
  shots: [{ id: "hero", start: 0, end: 1, draw }],
};

// ---------------------------------------------------------------- the print being pulled (README animation)
// Each block is a PULL: the baren works over the back of the sheet in zig-zag rows and the colour
// comes through where it has passed, only over that block's area; a breath between pulls while
// the next block is inked. The last pull lands and the finished print is held.
const BOX: Record<string, [number, number, number, number]> = {
  key: [IN.x0, IN.y0, IN.x1, IN.y1], sky: [IN.x0, IN.y0, IN.x1, BACK], moon: [MOON[0] - 80, MOON[1] - 80, MOON[0] + 80, MOON[1] + 80],
  kasumi: [IN.x0, 110, IN.x1, 330], yellow: [600, 420, 1000, 540], celadon: [320, 460, 430, 560], hills: [IN.x0, 360, IN.x1, BACK],
  wood: [IN.x0, BACK, IN.x1, IN.y1], tea: [320, 465, 430, 490], indigo: [590, 390, 1050, 540], beni: [700, 370, 1320, 570],
  bokSky: [IN.x0, IN.y0, IN.x1, 280], glow: [950, 470, 1420, FRONT], shade: [IN.x0, 520, IN.x1, IN.y1],
};
const RUBF: Record<string, number> = { key: 40, sky: 22, moon: 8, kasumi: 12, yellow: 8, celadon: 6, hills: 12, wood: 22, tea: 4, indigo: 10, beni: 12, bokSky: 16, glow: 8, shade: 10 };
const GAP = 4, PULLS = (() => { let t = 6; return BLOCKS.map((b) => { const p = { b, start: t, end: t + RUBF[b.id] }; t = p.end + GAP; return p; }); })();
const DONE = PULLS[PULLS.length - 1].end, PRINT_N = DONE + 60;
const sheetAfter = (env: Env, n: number): Layer => {
  const key = `hero:sheet:${n}:${env.W}x${env.H}@${env.scale}`; let L = env.cache.get(key) as Layer | undefined; if (L) return L;
  const DW = Math.round(env.W * env.scale), DH = Math.round(env.H * env.scale); L = env.canvas(DW, DH); const c = L.ctx; c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(n > 0 ? sheetAfter(env, n - 1).canvas : washi(env).canvas, 0, 0);
  if (n > 0) { const b = BLOCKS[n - 1]; c.globalCompositeOperation = "multiply"; c.globalAlpha = b.alpha; c.drawImage(blockLayer(env, b).canvas, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
  env.cache.set(key, L); return L;
};
const drawPrint = (ctx: Ctx, f: number, env: Env) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  let n = 0; while (n < PULLS.length && f >= PULLS[n].end) n++;
  ctx.drawImage(sheetAfter(env, n).canvas, 0, 0);
  const p = PULLS[n]; if (!p || f < p.start) return;
  const u = (f - p.start) / (p.end - p.start), s = (env.W / W0) * env.scale, DW = Math.round(env.W * env.scale), DH = Math.round(env.H * env.scale);
  const mk = `hero:mask:${DW}x${DH}`, m = (env.cache.get(mk) as Layer | undefined) ?? (() => { const t = env.canvas(DW, DH); env.cache.set(mk, t); return t; })(), c = m.ctx;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, DW, DH);
  const [x0, y0, x1, y1] = BOX[p.b.id], pad = Math.max(60, Math.min(220, (y1 - y0) / 2.2));
  c.setTransform(s, 0, 0, s, 0, 0); rubMask(c, rubPath({ x0, y0, x1, y1 }, pad), u, pad, p.b.seed * 7);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-in"; c.drawImage(blockLayer(env, p.b).canvas, 0, 0); c.globalCompositeOperation = "source-over";
  ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = p.b.alpha; ctx.drawImage(m.canvas, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
};
export const print: Film = {
  meta: { title: "The bond, being printed · Kizuna README", W: W0, H: H0, fps: 30, bpm: 120, durationFrames: PRINT_N, raster: "cpu", kind: "drawing", holds: [[DONE, PRINT_N]] },
  assets: { images: {} },
  shots: [{ id: "pulls", start: 0, end: PRINT_N, draw: drawPrint }],
};
