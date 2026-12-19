import { rng, sample, type Ctx, type Env, type Layer, type P } from "./core";
import type { Film } from "./film";
import { carved, fillAll, gouged, grain, path, washi } from "./woodcutKit";

// THE SAME PAGE · Kizuna website, sync. Same plate as the README hero (hero.ts): night, moon, kasumi
// bands, plum branch, geese, the cinnabar seal, the table. On the table: an open laptop and the
// phone, tied by one red cord with a bow at the laptop. Both screens show the same page with the
// same line picked out in kasumi pink: the line you stopped at. FOCAL: the bow and the cord's run
// across the table to the phone. LIGHT: two pools of kihada screen-glow on the table.

const W0 = 1600, H0 = 640, M = 30, IN = { x0: M, y0: M, x1: W0 - M, y1: H0 - M };
const SUMI = "#1f1b18", SKY = "#c6c1b0", YELLOW = "#d49c3a", FAR = "#8d98a0", WOOD = "#a77a4a", AI = "#2c4a78", INDIGO = "#3a4557",
  BENI = "#b8322a", KASUMI = "#d9a28c", CELADON = "#9fb8b0", SHADE = "#3f3a3c", MOONLIGHT = "#e9dcae", TEA_C = "#8a7a3a";

const box = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const ell = (cx: number, cy: number, rx: number, ry: number, n = 48, a0 = 0, a1 = Math.PI * 2): P[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as P; });
const inside = (b: P[], x: number, y: number) => { let c = false; for (let a = 0, j = b.length - 1; a < b.length; j = a++) if (b[a][1] > y !== b[j][1] > y && x < ((b[j][0] - b[a][0]) * (y - b[a][1])) / (b[j][1] - b[a][1]) + b[a][0]) c = !c; return c; };
const ribbon = (ctrl: P[], w: number) => {
  const c = sample(ctrl, false, 10), L: P[] = [], R: P[] = [];
  c.forEach((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; L.push([p[0] - (dy / l) * w / 2, p[1] + (dx / l) * w / 2]); R.push([p[0] + (dy / l) * w / 2, p[1] - (dx / l) * w / 2]); });
  return { poly: [...L, ...[...R].reverse()], L, R };
};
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
const sub = (q: P[], u0: number, v0: number, u1: number, v1: number): P[] => [quadAt(q, u0, v0), quadAt(q, u1, v0), quadAt(q, u1, v1), quadAt(q, u0, v1)];

// ---------------------------------------------------------------- the table and the room (as hero.ts)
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
const KASUMI_BANDS = [band(IN.x0 - 4, 520, 300, 30, false, true), band(1000, IN.x1 + 4, 236, 30, true, false), band(560, 1120, 118, 22, true, true)];

// ---------------------------------------------------------------- the laptop
// the lid stands at the back of the deck, leaning back a little; the deck lies on the table
const LID: P[] = [[586, 236], [946, 236], [960, 494], [572, 494]];
const LIDR = roundQuad(LID, 14);
const DISP: P[] = sub(LID, 0.045, 0.06, 0.955, 0.95);
const DISPR = roundQuad(DISP, 6);
const DECK: P[] = [[572, 494], [960, 494], [1004, 560], [528, 560]];
const LIP: P[] = [[528, 560], [1004, 560], [1000, 572], [532, 572]];
const LAPTOP = [LIDR, DECK, LIP];
const dk = (u: number, v: number) => quadAt(DECK, u, v);
const KEYS: P[][] = (() => { const out: P[][] = []; for (let r = 0; r < 4; r++) for (let k = 0; k < 13; k++) { const u0 = 0.09 + k * 0.064, v0 = 0.12 + r * 0.13; out.push(sub(DECK, u0, v0, u0 + 0.05, v0 + 0.09)); } return out; })();
const PAD: P[] = sub(DECK, 0.4, 0.68, 0.6, 0.94);
// the page on the laptop: a title, then lines; the fifth line is the one you stopped at
const ds = (u: number, v: number) => quadAt(DISP, u, v);
const D_LINES: [number, number, number][] = [[0.14, 0.5, 0.15], ...Array.from({ length: 9 }, (_, i) => [0.14, i === 4 ? 0.8 : 0.86 - (i % 3) * 0.05, 0.27 + i * 0.075] as [number, number, number])];
const D_MARK: P[] = [ds(0.11, 0.27 + 4 * 0.075 - 0.032), ds(0.89, 0.27 + 4 * 0.075 - 0.032), ds(0.89, 0.27 + 4 * 0.075 + 0.032), ds(0.11, 0.27 + 4 * 0.075 + 0.032)];

// ---------------------------------------------------------------- the phone (as hero.ts), showing the same page
const PQ: P[] = [[1124, 300], [1268, 304], [1254, 584], [1104, 580]];
const PHONE = roundQuad(PQ, 20);
const SQ: P[] = [quadAt(PQ, 0.06, 0.035), quadAt(PQ, 0.94, 0.035), quadAt(PQ, 0.94, 0.965), quadAt(PQ, 0.06, 0.965)];
const SCREEN = roundQuad(SQ, 12);
const sq = (u: number, v: number) => quadAt(SQ, u, v);
const P_LINES: [number, number, number][] = [[0.12, 0.6, 0.1], ...Array.from({ length: 11 }, (_, i) => [0.12, i === 5 ? 0.86 : 0.88 - (i % 3) * 0.08, 0.2 + i * 0.065] as [number, number, number])];
const P_MARK: P[] = [sq(0.08, 0.2 + 5 * 0.065 - 0.028), sq(0.92, 0.2 + 5 * 0.065 - 0.028), sq(0.92, 0.2 + 5 * 0.065 + 0.028), sq(0.08, 0.2 + 5 * 0.065 + 0.028)];

// ---------------------------------------------------------------- the cord (beni)
const CW = 9;
const KNOT: P = [980, 470];
const CORD_PATHS: P[][] = [
  [[980, 470], [968, 452], [958, 428], [952, 404]],                                                       // up round the lid's edge
  [[980, 470], [972, 490], [966, 514], [972, 536]],                                                       // the short tail hanging down
  [[1260, 506], [1286, 494], [1302, 516], [1272, 546], [1190, 556], [1120, 548], [1096, 538]],            // round the phone (as hero.ts)
];
// the long tail runs from the bow across the table and in behind the phone's left edge
const TAIL_IN: P[] = [[984, 474], [1012, 500], [1030, 528], [1052, 548], [1078, 546], [1098, 528], [1113, 508]];
const LOOPS: P[][] = [
  [[980, 470], [956, 446], [930, 440], [916, 456], [928, 474], [956, 478], [980, 470]],
  [[980, 470], [1004, 446], [1032, 440], [1046, 456], [1034, 474], [1006, 478], [980, 470]],
];
const RIBBONS = [...CORD_PATHS.map((p) => ribbon(p, CW)), ...LOOPS.map((p) => ribbon(p, CW - 1))];
const IN_RIBBON = ribbon(TAIL_IN, CW);
const CORDS = RIBBONS.map((r) => r.poly);
const ALL_CORDS = [...CORDS, IN_RIBBON.poly];

// ---------------------------------------------------------------- the teacup and the plum branch (as hero.ts)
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
const GEESE: [P, number, number][] = [[[1150, 196], 1.0, 0], [[1214, 168], 0.85, 1], [[1262, 200], 0.75, 2]];
const goose = ([x, y]: P, s: number, phase: number): P[][] => { const up = [-12, -4, 6][phase] * s; return [[[x - 22 * s, y + up], [x - 10 * s, y + up * 0.3 - 2 * s], [x, y]], [[x, y], [x + 10 * s, y + up * 0.3 - 2 * s], [x + 22 * s, y + up]]]; };
const SEAL = box(1514, 46, 1552, 84);

const FOREGROUND: P[][] = [...LAPTOP, PHONE, CUP, ...ALL_CORDS];
const SKYCUT: P[][] = [...FOREGROUND, SEAL, ...BRANCH_POLY, ...FLOWERS.flat(), ell(MOON[0], MOON[1], MOON_R, MOON_R, 64)];

// ---------------------------------------------------------------- the blocks
type Block = { id: string; color: string; alpha: number; reg: P; grain: number; seed: number; cut: (c: Ctx) => void };
const wipe = (c: Ctx, x0: number, x1: number, yFull: number, yGone: number, color: string, seed: number, clip: P[]) => {
  c.save(); path(c, clip); c.clip(); const span = yGone - yFull;
  for (let x = x0; x < x1; x += 2) { const wob = (Math.sin(x * 0.011 + seed) * 0.6 + Math.sin(x * 0.037 + seed * 2) * 0.4) * span * 0.18, g = c.createLinearGradient(0, yFull, 0, yGone + wob); g.addColorStop(0, color); g.addColorStop(0.45, color + "b0"); g.addColorStop(1, color + "00"); c.fillStyle = g; c.fillRect(x, yFull, 2, yGone + Math.abs(wob) - yFull + 20); }
  c.restore();
};
const knock = (c: Ctx, shapes: P[][]) => { c.save(); c.globalCompositeOperation = "destination-out"; fillAll(c, shapes, "#000"); c.restore(); };
const pool = (c: Ctx, x: number, y: number, r: number) => { const g = c.createRadialGradient(x, y, 10, x, y, r); g.addColorStop(0, YELLOW); g.addColorStop(0.5, YELLOW + "80"); g.addColorStop(1, YELLOW + "00"); c.fillStyle = g; c.fillRect(x - r, BACK, r * 2, FRONT - BACK); };

const BLOCKS: Block[] = [
  { id: "key", color: SUMI, alpha: 0.95, reg: [0, 0], grain: 0.05, seed: 1, cut: (c) => {
    const k = (pts: P[], w: number, s: number, o = {}) => fillAll(c, [carved(pts, w, s, o)], SUMI);
    const outline = (q: P[], w: number, s: number) => q.forEach((p, i) => k([p, q[(i + 1) % q.length]], w, s + i, { smooth: false }));
    k([[IN.x0, IN.y0], [IN.x1, IN.y0]], 3.2, 11, { smooth: false }); k([[IN.x1, IN.y0], [IN.x1, IN.y1]], 3.2, 12, { smooth: false }); k([[IN.x1, IN.y1], [IN.x0, IN.y1]], 3.2, 13, { smooth: false }); k([[IN.x0, IN.y1], [IN.x0, IN.y0]], 3.2, 14, { smooth: false });
    c.save(); path(c, box(IN.x0, IN.y0, IN.x1, IN.y1)); c.clip();
    k(HILL_TOP.filter((_, i) => i % 3 === 0), 1.8, 20, { tail: 0.5 });
    k([[IN.x0, BACK], [IN.x1, BACK]], 2.4, 21, { smooth: false }); k([[IN.x0, FRONT], [IN.x1, FRONT]], 3.0, 22, { smooth: false });
    const r = rng(30); for (let i = 0; i < 26; i++) { const y = BACK + 14 + r() * (FRONT - BACK - 24), x0 = IN.x0 + r() * 1400, L = 80 + r() * 260; if (FOREGROUND.some((f) => inside(f, x0, y) || inside(f, x0 + L / 2, y) || inside(f, x0 + L, y)) || inside(SEAL, x0, y)) continue; k([[x0, y], [x0 + L * 0.5, y + (r() - 0.5) * 3], [x0 + L, y + (r() - 0.5) * 2]], 1.1, 31 + i, { tail: 0.4 }); }
    knock(c, LAPTOP);   // the ridge and the table's back edge pass behind the laptop
    // the laptop: lid, display edge, the page on it; the deck, its keys and trackpad, the front lip
    outline(LID, 2.6, 100); outline(DISP, 1.6, 110);
    D_LINES.forEach(([u0, u1, v], i) => k([ds(u0, v), ds(u1, v)], i === 0 ? 2.4 : 1.4, 120 + i, { smooth: false, tail: 0.5 }));
    outline(DECK, 2.4, 140); outline(LIP, 2.0, 150);
    KEYS.forEach((q, i) => outline(q, 0.9, 200 + i * 4));
    outline(PAD, 1.3, 420);
    // the phone: body, screen cut away, camera; the same page as the laptop
    fillAll(c, [gouged(PHONE, 300, true, 0.6)], SUMI); knock(c, [SCREEN]);
    const cam = quadAt(PQ, 0.5, 0.018); c.save(); c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000"; c.beginPath(); c.arc(cam[0], cam[1] + 1, 2.4, 0, Math.PI * 2); c.fill(); c.restore();
    P_LINES.forEach(([u0, u1, v], i) => k([sq(u0, v), sq(u1, v)], i === 0 ? 2.0 : 1.2, 310 + i, { smooth: false, tail: 0.5 }));
    // the teacup and its steam
    fillAll(c, [carved([...CUP, CUP[0]], 2.2, 400, { tail: 1 })], SUMI); fillAll(c, [carved(TEA, 1.4, 401, { tail: 1 })], SUMI);
    STEAM.forEach((s, i) => k(s, 1.3, 410 + i, { tail: 0.35 }));
    // the plum, the geese
    fillAll(c, BRANCH_POLY.map((p, i) => gouged(p, 500 + i, true, 0.9)), SUMI);
    FLOWERS.forEach((f, i) => f.forEach((p, j) => fillAll(c, [carved(p, 1.1, 520 + i * 7 + j, { tail: 1 })], SUMI)));
    BLOSSOMS.forEach(([p, s], i) => { const r2 = rng(560 + i); for (let j = 0; j < 6; j++) { const a = r2() * 6.283, L = 4 + r2() * 4; k([p, [p[0] + Math.cos(a) * L * s, p[1] + Math.sin(a) * L * s]], 0.8, 570 + i * 8 + j, { smooth: false, tail: 0.6 }); } });
    GEESE.forEach(([p, sc, ph], i) => { goose(p, sc, ph).forEach((w, j) => k(w, 2.6 * sc, 700 + i * 4 + j, { tail: 0.5 })); fillAll(c, [gouged(ell(p[0], p[1] + 1, 3.4 * sc, 2.4 * sc, 12), 720 + i)], SUMI); });
    // the cord: lines under it cut away; both edges carved
    knock(c, CORDS);
    RIBBONS.forEach((rb, i) => [rb.L, rb.R].forEach((e, j) => k(e, 1.3, 600 + i * 4 + j, { tail: 0.8, smooth: false })));
    { c.save(); c.globalCompositeOperation = "destination-out"; fillAll(c, [IN_RIBBON.poly], "#000"); c.restore(); }
    [IN_RIBBON.L, IN_RIBBON.R].forEach((e, j) => { const out = e.filter((p) => !inside(PHONE, p[0], p[1])); if (out.length > 2) k(out, 1.3, 680 + j, { tail: 0.8, smooth: false }); });
    { c.save(); c.beginPath(); [PHONE, SCREEN].forEach((q) => q.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))); c.clip("evenodd"); fillAll(c, [IN_RIBBON.poly], SUMI); c.restore(); }
    fillAll(c, [gouged(ell(KNOT[0], KNOT[1], 7, 6, 20), 640)], SUMI);
    c.restore();
  } },
  { id: "sky", color: SKY, alpha: 0.85, reg: [1.5, -1], grain: 0.13, seed: 2, cut: (c) => { fillAll(c, [box(IN.x0, IN.y0, IN.x1, BACK)], SKY); knock(c, [...SKYCUT, ...KASUMI_BANDS, HILLS]); } },
  { id: "moon", color: MOONLIGHT, alpha: 0.7, reg: [-1, 1], grain: 0.1, seed: 13, cut: (c) => { fillAll(c, [ell(MOON[0], MOON[1], MOON_R - 1, MOON_R - 1, 64)], MOONLIGHT); knock(c, FOREGROUND); } },
  { id: "kasumi", color: KASUMI, alpha: 0.8, reg: [-1.5, 1], grain: 0.1, seed: 3, cut: (c) => { fillAll(c, [...KASUMI_BANDS, D_MARK, P_MARK], KASUMI); knock(c, [...SKYCUT.filter((s) => s !== LIDR && s !== PHONE), ...ALL_CORDS]); } },
  { id: "celadon", color: CELADON, alpha: 0.9, reg: [1, 1.5], grain: 0.15, seed: 5, cut: (c) => { fillAll(c, [CUP], CELADON); knock(c, [TEA]); } },
  { id: "hills", color: FAR, alpha: 0.85, reg: [-1.5, 0.5], grain: 0.1, seed: 6, cut: (c) => { fillAll(c, [HILLS], FAR); knock(c, [...FOREGROUND, ...KASUMI_BANDS]); } },
  { id: "wood", color: WOOD, alpha: 0.9, reg: [1, 2], grain: 0.2, seed: 7, cut: (c) => { fillAll(c, [TABLE, APRON], WOOD); knock(c, [...FOREGROUND, SEAL]); } },
  { id: "tea", color: TEA_C, alpha: 0.75, reg: [0.5, 0.5], grain: 0.1, seed: 14, cut: (c) => fillAll(c, [TEA], TEA_C) },
  { id: "indigo", color: AI, alpha: 0.92, reg: [1.5, -1.5], grain: 0.18, seed: 8, cut: (c) => {
    // the laptop's shell: the lid round the display, the deck, the lip
    fillAll(c, [LIDR, DECK, LIP], AI); knock(c, [DISPR, PAD, ...ALL_CORDS]);
  } },
  { id: "keys", color: SHADE, alpha: 0.55, reg: [-0.5, 1], grain: 0.15, seed: 16, cut: (c) => { fillAll(c, [...KEYS, PAD], SHADE); knock(c, ALL_CORDS); } },
  { id: "beni", color: BENI, alpha: 0.95, reg: [-1, -1], grain: 0.1, seed: 9, cut: (c) => {
    fillAll(c, [IN_RIBBON.poly], BENI); knock(c, [PHONE]); fillAll(c, [...CORDS, SEAL], BENI);
    c.save(); c.globalCompositeOperation = "destination-out"; c.lineWidth = 3.2; c.strokeStyle = "#000"; [1527, 1539].forEach((x) => { c.beginPath(); c.arc(x, 65, 8, 0, Math.PI * 2); c.stroke(); }); c.restore();
    c.fillStyle = BENI; BLOSSOMS.forEach(([p, s]) => { c.beginPath(); c.arc(p[0], p[1], 2.6 * s, 0, Math.PI * 2); c.fill(); }); BUDS.forEach((p) => { c.beginPath(); c.arc(p[0], p[1], 4.2, 0, Math.PI * 2); c.fill(); });
  } },
  { id: "bokSky", color: INDIGO, alpha: 0.92, reg: [0, 0], grain: 0.1, seed: 10, cut: (c) => { wipe(c, IN.x0, IN.x1, IN.y0, 250, INDIGO, 841, box(IN.x0, IN.y0, IN.x1, 330)); knock(c, [...SKYCUT, ...KASUMI_BANDS]); } },
  { id: "glow", color: YELLOW, alpha: 0.55, reg: [0, 0], grain: 0.12, seed: 15, cut: (c) => {
    c.save(); path(c, TABLE); c.clip(); pool(c, 1180, 590, 230); pool(c, 766, 600, 300); c.restore(); knock(c, FOREGROUND);
  } },
  { id: "shade", color: SHADE, alpha: 0.8, reg: [1, 1], grain: 0.2, seed: 12, cut: (c) => {
    fillAll(c, [APRON], SHADE);
    c.save(); path(c, TABLE); c.clip();
    const g = c.createLinearGradient(0, 572, 0, 588); g.addColorStop(0, SHADE + "b0"); g.addColorStop(1, SHADE + "00"); c.fillStyle = g; c.beginPath(); c.moveTo(532, 572); c.lineTo(1000, 572); c.lineTo(1010, 588); c.lineTo(520, 588); c.closePath(); c.fill();
    const g2 = c.createRadialGradient(372, 552, 4, 372, 552, 60); g2.addColorStop(0, SHADE + "aa"); g2.addColorStop(1, SHADE + "00"); c.fillStyle = g2; c.fillRect(300, 530, 150, 50);
    c.restore(); knock(c, [...FOREGROUND, SEAL]);
  } },
];

const blockLayer = (env: Env, b: Block): Layer => {
  const key = `sync:block:${b.id}:${env.W}x${env.H}@${env.scale}`; let L = env.cache.get(key) as Layer | undefined; if (L) return L;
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

export const sync: Film = {
  meta: { title: "The same page · Kizuna website, ukiyo-e woodblock", W: W0, H: H0, fps: 30, bpm: 60, durationFrames: 1, raster: "cpu" },
  assets: { images: {} },
  shots: [{ id: "sync", start: 0, end: 1, draw }],
};
