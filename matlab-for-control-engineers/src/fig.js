// Isometric figures. Every moving position comes from the model output passed in.
import * as k from "../kit/iso-kit.mjs";
import * as G from "../kit/lathe.mjs";
import { airAt, GRID, pidGrid, locus, conv, PI } from "./model.js";
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerpAt = (arr, t, T) => { const q = clamp(t / T, 0, 1) * (arr.length - 1), i = Math.min(arr.length - 2, Math.floor(q)), f = q - i; return arr[i] * (1 - f) + arr[i + 1] * f; };

function kitFor(points, W, H, opt) {
  const P = k.fitProjection(points, W, H, { pad: 16, azimuth: 60, ...opt });
  const at = (p) => k.iso(p, P);
  const S = (paths, tone = "mid", extra = {}) => k.solidSvg(paths, { tone, ...extra });
  const L = (d, tone = "lo", extra = {}) => k.lineSvg(d, { tone, ...extra });
  const D = (pts, size = 0.5, tone = "mid") => k.dotsSvg(pts.map(at), { size, tone });
  const box = (x, y, w, d, z, h, o = {}) => S(k.slabOf({ x, y, w, d, r: o.r ?? 1.5 }, z, h, P, o.steps ?? 4, o.bevel ?? 0.5), o.tone ?? "mid", { lit: o.lit, inner: o.inner, crease: o.crease });
  const cyl = (x, y, r, z, h, o = {}) => S(k.cylinder(x, y, r, z, h, P, o.steps ?? 32, o.bevel ?? 0), o.tone ?? "mid", { lit: o.lit, crease: o.crease });
  const rod = (a, b, r, o = {}) => { const v = G.sub3(b, a), n = G.len3(v); return n < 0.05 ? "" : S(G.disc(0, n, r, G.frameAlong(a, G.unit3(v)), P), o.tone ?? "mid", { lit: o.lit, crease: o.crease }); };
  const seg = (a, b, tone, extra) => L(k.segment(a, b, P), tone, extra);
  const poly = (pts, tone, extra) => L("M" + pts.map((p) => at(p).map((v) => v.toFixed(1)).join(" ")).join("L"), tone, extra);
  const part = (name, svg) => `<g data-part="${name}">${svg}</g>`;
  const text = (x, y, z, str, size = 7, along = "x", tone = "mid") => k.faceTextSvg(k.topMatrix([x, y], z, P, along), str, { size, tone, anchor: "middle" });
  // text on a face whose normal is +y
  const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
  const base = (B, h = 11, foot = 6, bevel = 1.4) => {
    let s = `<path class="iso-halo" d="${k.haloOf(B, -h - foot, h, P)}"/>`;
    for (const [x, y] of byDepth(k.corners(B, 18))) s += cyl(x, y, 7, -h - foot, 1.6, { tone: "lo" }) + cyl(x, y, 5.4, -h - foot + 1.6, foot - 1.6);
    s += S(k.slabOf(B, -h, h, P, 8, bevel)) + L(k.planOutline(k.insetPlan(B, 4), 0, P));
    const c = k.corners(B, 9);
    return s + L(c.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join("")) + D(c.map(([x, y]) => [x, y, 0]));
  };
  const ruler = (x0, x1, y, step, every, z = 0) => { const t = k.topTicks(x0, x1, step, every, y + 0.8, z + 0.6, [2, 4], P); return box(x0 - 4, y, x1 - x0 + 8, 7, z, 0.6, { r: 1, tone: "lo", bevel: 0 }) + L(t.minor) + L(t.major, "mid"); };
  const vcoil = (x, y, z0, z1, r, turns, w) => {
    const v = k.towardViewer(P), n = Math.round(turns * 18), out = { back: "", front: "" }; let run = [], near = null;
    const flush = () => { if (run.length > 1) out[near ? "front" : "back"] += "M" + run.map((p) => p.map((q) => q.toFixed(1)).join(" ")).join("L"); };
    for (let i = 0; i <= n; i++) { const a = i / n * turns * 2 * PI, f = Math.cos(a) * v[0] + Math.sin(a) * v[1] > 0, p = at([x + r * Math.cos(a), y + r * Math.sin(a), z0 + (z1 - z0) * i / n]); if (near === null) near = f; run.push(p); if (f !== near) { flush(); run = [p]; near = f; } }
    flush(); const st = `style="stroke-width:${w}px"`;
    return `<path class="iso-line spring" data-tone="lo" d="${out.back}" ${st}/><path class="iso-line spring" data-tone="hi" d="${out.front}" ${st}/>`;
  };
  const hcoil = (x0, x1, y, z, r, turns, w) => { const c = k.coil(x0, x1, [y, z], r, turns, "x", P), st = `style="stroke-width:${w}px"`; const j = (d) => (Array.isArray(d) ? d.join("") : d); return `<path class="iso-line spring" data-tone="lo" d="${j(c.back)}" ${st}/><path class="iso-line spring" data-tone="hi" d="${j(c.front)}" ${st}/>`; };
  const dial = (x, y, r, z, h, count = 40, tone = "hi") => { const t = k.radialTicks(x, y, r - 2.4, count, 5, z + h, [1.4, 3], P); return cyl(x, y, r, z, h, { tone, steps: 56, bevel: 0.6 }) + L(k.knurl(x, y, r, z + h - 3, z + h, Math.round(r * 3.4), P, 0.3)) + L(k.ring(x, y, r - 1.8, z + h, P, 56)) + L(t.minor) + L(t.major, "mid"); };
  const needle = (x, y, r, z, turn, w = 1.6) => { const a = turn * 2 * PI; return `<path class="iso-line hand" data-tone="lit" data-free="start" style="stroke-width:${w}px" d="${k.lineOnTop([x - Math.sin(a) * r * 0.2, y + Math.cos(a) * r * 0.2], [x + Math.sin(a) * (r - 5), y - Math.cos(a) * (r - 5)], z + 0.2, P)}"/>` + cyl(x, y, 1.8, z, 1.2, { steps: 16 }); };
  const knob = (x, y, r, z, turn) => { const a = turn * 2 * PI; return cyl(x, y, r + 1.6, z, 1, { tone: "lo" }) + cyl(x, y, r, z + 1, 5) + L(k.knurl(x, y, r, z + 1, z + 6, Math.round(r * 4), P)) + L(k.lineOnTop([x, y], [x + Math.sin(a) * r, y - Math.cos(a) * r], z + 6, P), "hi", { free: "start" }); };
  const ringOn = (x, y, r, z, tone = "lo") => L(k.ring(x, y, r, z, P, 48), tone);
  const cable = (pts, r = 9) => { const f = G.fillet(pts, r); return `<path class="iso-cable" d="M${f.map((p) => at(p).map((v) => v.toFixed(1)).join(" ")).join("L")}"/>` + D([pts[0], pts[pts.length - 1]], 1.3, "hi"); };
  // little label plate with printed rules
  const plate = (x, y, w, d, z) => box(x, y, w, d, z, 0.8, { tone: "lo", bevel: 0 }) + [0.3, 0.52, 0.74].map((f, i) => seg([x + 3, y + d * f, z + 0.8], [x + w * [0.85, 0.6, 0.72][i], y + d * f, z + 0.8], "lo", { free: true })).join("");
  return { P, at, S, L, D, box, cyl, rod, seg, poly, part, text, base, ruler, vcoil, hcoil, dial, needle, knob, ringOn, cable, plate, byDepth };
}
const pts = (B, z0, z1) => k.boxCorners(B, z0, z1);

// ---------------- 1 flatbed plotter (sec 1-6)
function plot() {
  const W = 600, H = 400, B = { x: -128, y: -108, w: 256, d: 216, r: 9 }, u = 14, X = (v) => v * u, Y = (v) => (2 - v) * u; // data (-6..6, -4..8) to bed
  const q = kitFor([...pts(B, -17, 0), [-112, 0, 40], [112, 0, 40]], W, H, { azimuth: 62, elevation: 44 }), { P, box, L, D, part } = q;
  const order = (o) => { const all = []; o.paths.forEach((path, i) => { for (let s = 1; s < path.length; s++) all.push([i, path[s - 1], path[s]]); }); return all; };
  const inB = ([x, y]) => x >= -6.001 && x <= 6.001 && y >= -4.001 && y <= 8.001;
  return { W, H, layers: [
    { draw: () => { let s = q.base(B) + box(X(-6.7), Y(8.7), 13.4 * u, 13.4 * u, 0, 1.4, { tone: "hi", bevel: 0 });
      for (let g = -6; g <= 6; g++) s += q.seg([X(g), Y(8), 1.4], [X(g), Y(-4), 1.4], g === 0 ? "mid" : "faint");
      for (let g = -4; g <= 8; g++) s += q.seg([X(-6), Y(g), 1.4], [X(6), Y(g), 1.4], g === 0 ? "mid" : "faint");
      for (let g = -6; g <= 6; g += 2) s += q.text(X(g), Y(-4) + 9, 1.4, String(g), 6.5);
      for (let g = -2; g <= 8; g += 2) s += q.text(X(-6) - 6, Y(g) + 2, 1.4, String(g), 6.5);
      for (const [cx, cy] of [[X(-6.4), Y(8.4)], [X(6.4), Y(8.4)], [X(-6.4), Y(-4.4)], [X(6.4), Y(-4.4)]]) s += D([[cx, cy, 1.4]], 0.8);
      for (const x of [-120, 108]) s += box(x, -100, 12, 200, 0, 5, { r: 1 }) + D([-88, -44, 0, 44, 88].map((y) => [x + 6, y, 5]), 0.6);
      return s; } },
    { dyn: true, draw: (p, o, f) => { const all = order(o), n = Math.round(f * all.length), done = all.slice(0, n), d = {}; done.forEach(([i, a, b]) => { if (inB(a) && inB(b)) d[i] = (d[i] || "") + k.segment([X(a[0]), Y(a[1]), 1.5], [X(b[0]), Y(b[1]), 1.5], P); });
      const ink = (i) => (d[i] ? `<path class="iso-line ink" data-tone="lit" d="${d[i]}"/>` : "");
      const last = done.length ? done[done.length - 1][2] : all[0][1], px = clamp(X(last[0]), -92, 92), py = clamp(Y(last[1]), -88, 92);
      let s = part("rod", ink(0)) + part("circ", ink(1) + ink(3) + ink(4)) + ink(2);
      const bar = (yy) => box(-108, yy, 216, 7, 20, 6, { r: 1 }) + D([-96, -48, 48, 96].map((x) => [x, yy + 3.5, 26]), 0.5);
      for (const x of [-119, 109]) s += box(x, py - 18, 10, 16, 5, 21, { r: 1.5 }) + D([[x + 5, py - 14, 26], [x + 5, py - 6, 26]], 0.6);
      s += bar(py - 13.5) + box(px - 11, py - 16, 22, 13, 17, 13, { tone: "hi", r: 2 }) + D([[px - 7, py - 12, 30], [px + 7, py - 12, 30]], 0.6);
      s += box(px - 5, py - 4, 10, 8, 14, 12, { tone: "hi", r: 1.5 }) + q.rod([px, py, 1.6], [px, py, 5], 0.8, { lit: true }) + q.cyl(px, py, 2.4, 5, 24, { lit: true, tone: "hi", steps: 20 }) + L(k.sideArc(px, py, 2.4, 10, P, 12)) + q.cyl(px, py, 3, 29, 3, { steps: 20 });
      return s; } },
  ] };
}
// ---------------- 2 hanging mass (Ex 2-4)
function hang() {
  const W = 600, H = 460, B = { x: -88, y: -46, w: 176, d: 92, r: 8 }, U = 8, TOP = 250, M0 = 140, J0 = 178, S1 = -26, S2 = 26;
  const q = kitFor([...pts(B, -17, 0), ...pts({ x: -82, y: -24, w: 164, d: 34, r: 0 }, TOP, TOP + 14)], W, H, { azimuth: 58 }), { P, box, cyl, rod, part, L, D } = q;
  const mh = (m) => 20 * Math.cbrt(m / 0.1);
  return { W, H, layers: [
    { draw: () => { let s = q.base(B) + q.plate(-78, 26, 34, 13, 0);
      s += cyl(-70, -14, 9, 0, 4) + cyl(-70, -14, 4.5, 4, TOP - 4, { crease: "none" }) + L([60, 120, 180].map((z) => k.sideArc(-70, -14, 4.5, z, P, 16)).join("")) + cyl(-70, -14, 6.5, TOP - 12, 12);
      return s; } },
    { draw: (p) => part("force", cyl(0, 0, 17, 0, 5, { tone: "lo" }) + cyl(0, 0, 13, 5, 22, { tone: "mid", bevel: 0.6 }) + L([9, 13, 17, 21].map((z) => k.sideArc(0, 0, 13, z, P, 24)).join("")) + cyl(0, 0, 7, 27, 5) + q.cable([[10, 8, 8], [30, 24, 0.2], [70, 24, 0.2], [70, 36, 0.2]], 5)) },
    { dyn: true, draw: (p, o, t) => { const zt = M0 - U * lerpAt(o.x, t, o.T), h = mh(p.m), zb = zt - h, zj = J0 - U * lerpAt(o.y, t, o.T);
      let s = part("force", rod([0, 0, 32], [0, 0, zb], 2.6) + (p.p ? L(k.ring(0, 0, 5, zb - 1, P, 20)) : ""));
      s += part("mass", box(-42, -17, 84, 34, zb, h, { lit: true, tone: "hi", r: 3, bevel: 0.8, inner: L(k.sideSeam({ x: -42, y: -17, w: 84, d: 34, r: 3 }, zb + h * 0.5, P, 4), "faint") }) + D([[-36, -11, zt], [36, -11, zt], [-36, 11, zt], [36, 11, zt]], 0.7));
      s += box(42, 8, 14, 3, zt - 2, 2, { lit: true, r: 0.6, bevel: 0 });
      const wt = (kk) => (0.7 + kk * 0.13).toFixed(2);
      s += part("spring1", cyl(S1, 0, 9, zt, 2.4) + q.vcoil(S1, 0, zt + 2.4, TOP - 3, 7.5, 9, wt(p.k1)) + cyl(S1, 0, 9, TOP - 3, 3));
      s += part("spring2", cyl(S2, 0, 8, zt, 2.4) + q.vcoil(S2, 0, zt + 2.4, zj - 3, 6.5, 5, wt(p.k2)));
      const R = 7 + 2.6 * Math.sqrt(p.b2 / 0.4);
      s += part("damper", rod([S2, 0, zj + 3], [S2, 0, TOP - 58], 2) + cyl(S2, 0, 4, TOP - 60, 3) + cyl(S2, 0, R, TOP - 57, 57, { bevel: 0.6 }) + L([-50, -46, -8].map((d) => k.sideArc(S2, 0, R, TOP + d, P, 24)).join("")));
      s += cyl(S2, 0, 8.5, zj - 3, 6, { tone: "hi" }) + D([[S2, 0, zj + 3]], 0.7);
      return s; } },
    { draw: () => { let s = box(-82, -24, 164, 34, TOP, 13, { r: 3, bevel: 0.8 }) + L(k.planOutline({ x: -78, y: -20, w: 156, d: 26, r: 2 }, TOP + 13, P)) + D([[-70, -14, TOP + 13], [70, -14, TOP + 13], [S1, 0, TOP + 13], [S2, 0, TOP + 13]], 1);
      // scale with one tick per 0.5 m, zero at rest
      const x = 56, y = 12, z0 = 52, z1 = 152; s = cyl(70, -14, 9, 0, 4) + cyl(70, -14, 4.5, 4, TOP - 4, { crease: "none" }) + L([60, 120, 180].map((z) => k.sideArc(70, -14, 4.5, z, P, 16)).join("")) + s;
      let r = box(x - 2, y - 4, 18, 12, 0, 6) + box(x, y, 13, 3.5, 6, z1 - 6, { r: 0.6, tone: "hi" });
      for (let i = 0; i * U / 2 + z0 - 40 < z1 - 12; i++) { const z = M0 - i * U / 2; if (z < 14) break; r += q.seg([x, y + 3.5, z], [x + (i % 2 ? 4 : 8), y + 3.5, z], i === 0 ? "hi" : i % 2 ? "lo" : "mid", { free: "end" }); }
      return s + r; } },
  ] };
}
// ---------------- 3 spring–mass–dashpot on a cart (Ex 3-1)
function cart() {
  const W = 600, H = 330, B = { x: -172, y: -48, w: 330, d: 96, r: 8 }, U = 28;
  const q = kitFor([...pts(B, -17, 0), [-150, -30, 84]], W, H, { azimuth: 62 }), { P, box, cyl, rod, part, L, D } = q;
  const wheel = (x, y, z, r) => q.S(G.disc(-2.5, 2.5, r, G.frameOf([x, y, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]), P), "mid") + L(G.circleOf(G.frameOf([x, y, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]), 2.5, r * 0.62, P)) + D([[x, y + 2.5, z]], 1);
  const size = (m) => ({ w: 30 + 12 * Math.cbrt(m / 10), h: 26 * Math.cbrt(m / 10) + 4 });
  return { W, H, layers: [
    { draw: () => { let s = q.base(B); for (const y of [-34, 22]) s += box(-160, y, 306, 6, 0, 2.4, { r: 1 }) + D([-150, -70, 10, 90, 136].map((x) => [x, y + 3, 2.4]), 0.6); return s + q.ruler(-150, 134, 36, U / 5, 5); } },
    { dyn: true, draw: (p, o, t) => { const on = t >= 0 ? 1 : 0, du = p.u * U * on, dy = on ? lerpAt(o.y, t, o.T) * U : 0, c = (x) => x + du, wl = c(-140), { w, h } = size(p.m), mx = -74 + dy;
      let s = part("cart", [-120, 50].map((x) => wheel(c(x), -31, 10.4, 8)).join("") + rod([c(-120), -28, 10.4], [c(-120), 28, 10.4], 1.6) + rod([c(50), -28, 10.4], [c(50), 28, 10.4], 1.6) + box(c(-150), -26, 232, 52, 15, 5, { r: 2 }) + [-120, 50].map((x) => wheel(c(x), 28, 10.4, 8)).join("") + D([-130, -60, 10, 70].map((x) => [c(x), 22, 20]), 0.6) + box(c(-150), -26, 10, 52, 20, 58, { r: 1.5, tone: "hi" }) + D([[c(-140), -18, 72], [c(-140), 18, 72], [c(-140), -18, 28], [c(-140), 18, 28]], 0.8));
      const zs = 50, zd = 34, R = 4 + 2.2 * Math.sqrt(p.b / 20);
      s += part("mass", [mx + 9, mx + w - 9].map((x) => wheel(x, -13, 24.4, 4.2)).join(""));
      s += part("spring", rod([wl, -11, zs], [wl + 3, -11, zs], 5) + q.hcoil(wl + 3, mx - 1, -11, zs, 6, 7, (0.7 + p.k * 0.006).toFixed(2)));
      const mid = wl + 32; // dashpot body fixed to the wall, rod fixed to the mass
      s += part("damper", rod([wl, 12, zd], [wl + 3, 12, zd], 5) + rod([wl + 3, 12, zd], [Math.min(mid, mx - 2), 12, zd], R) + (mx > mid ? rod([mid, 12, zd], [mx, 12, zd], 1.8) : ""));
      s += part("mass", box(mx, -20, w, 40, 28.6, h, { lit: true, tone: "hi", r: 2, bevel: 0.8, inner: L(k.sideSeam({ x: mx, y: -20, w, d: 40, r: 2 }, 28.6 + h / 2, P, 4), "faint") }) + D([[mx + 5, -14, 28.6 + h], [mx + w - 5, -14, 28.6 + h], [mx + 5, 14, 28.6 + h], [mx + w - 5, 14, 28.6 + h]], 0.7) + [mx + 9, mx + w - 9].map((x) => wheel(x, 14, 24.4, 4.2)).join(""));
      // two pointers on the ruler: cart (plain) and mass (lit)
      s += box(c(-140) - 1, 26, 2, 14, 14, 1.4, { bevel: 0, r: 0.4 }) + rod([c(-140), 39, 1], [c(-140), 39, 14], 0.8);
      s += box(mx - 1, 18, 2, 24, 30, 1.4, { bevel: 0, r: 0.4, lit: true }) + rod([mx, 41, 1], [mx, 41, 30], 0.8, { lit: true });
      return s; } },
  ] };
}
// ---------------- 4 airplane on a pitch stand (Ex 4-10)
function plane() {
  const W = 600, H = 400, B = { x: -104, y: -62, w: 208, d: 124, r: 9 }, Z = 104;
  const q = kitFor([...pts(B, -17, 0), [70, 0, Z + 52], [-95, 0, Z + 52]], W, H, { azimuth: 56 }), { P, box, cyl, rod, part, L, D } = q;
  const PITCH = 6; // degrees drawn per unit of response
  const craft = (th, de) => { const c = Math.cos(th), s = Math.sin(th), f = [c, 0, s], u = [-s, 0, c], v = [0, 1, 0], o = [0, 0, Z], w = (a, b, y) => [o[0] + a * f[0] + b * u[0], y, o[2] + a * f[2] + b * u[2]];
    const fr = (a, b, y, ax) => ({ o: w(a, b, y), a: ax, u: f, v: ax === u ? v : u }), slab = (poly, t, b, tone, lit) => q.S(G.prismOf({ o: w(0, b, 0), a: u, u: f, v }, poly, 0, t, P), tone, { lit });
    const wing = (g) => slab([[26, g * 11], [8, g * 84], [-10, g * 84], [-16, g * 11]], 2.6, -5, "hi"), tail = (g) => slab([[-66, g * 5], [-72, g * 32], [-80, g * 32], [-80, g * 5]], 1.8, 5, "mid");
    const cd = Math.cos(de), sd = Math.sin(de), ef = [f[0] * cd + u[0] * sd, 0, f[2] * cd + u[2] * sd], eu = [-f[0] * sd + u[0] * cd, 0, -f[2] * sd + u[2] * cd];
    const elev = (g) => part("elevator", q.S(G.prismOf({ o: w(-80.5, 5, 0), a: eu, u: ef, v }, [[0, g * 5], [0, g * 32], [-13, g * 30], [-13, g * 5]], 0, 1.8, P), "hi", { lit: true }));
    const body = q.S(G.solidOf([[-92, 2.5], [-84, 4.4, 1], [-60, 7.6, 1], [-30, 11, 1], [0, 12.6, 1], [30, 12, 1], [48, 9.6, 1], [58, 6.4, 1], [63, 3]], G.frameOf(o, f, u, v), P), "hi");
    const pod = (y) => q.S(G.solidOf([[-8, 3], [0, 4.6, 1], [14, 4.6, 1], [20, 3.4]], G.frameOf(w(6, -12, y), f, u, v), P), "mid");
    const fin = q.S(G.prismOf({ o: w(0, 0, -1), a: v, u: f, v: u }, [[-58, 6], [-76, 34], [-88, 34], [-88, 5]], 0, 2, P), "hi");
    const win = [34, 27, 20, 13, 6, -1, -8, -15, -22, -29].map((a) => w(a, 4.5, 11.2));
    const canopy = q.S(G.solidOf([[-9, 0.8], [-5, 3.4, 1], [1, 4.4, 1], [6, 3, 1], [9, 0.8]], G.frameOf(w(42, 7.4, 0), f, u, v), P), "mid");
    return elev(-1) + tail(-1) + wing(-1) + pod(-42) + part("body", body) + canopy + D(win, 1, "hi") + fin + tail(1) + elev(1) + pod(42) + wing(1) + L(G.circleOf(G.frameOf(o, f, u, v), 63, 2, P)); };
  return { W, H, layers: [
    { draw: (p) => { let s = q.base(B) + q.plate(-94, 40, 36, 13, 0);
      s += cyl(0, 0, 24, 0, 4, { tone: "lo", steps: 48 }) + cyl(0, 0, 18, 4, 5, { steps: 40 }) + D([0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * PI / 3) * 21, Math.sin(i * PI / 3) * 21, 4]), 0.8) + cyl(0, 0, 7, 9, 58, { crease: "none" }) + L([24, 40, 56].map((z) => k.sideArc(0, 0, 7, z, P, 20)).join("")) + cyl(0, 0, 10, 67, 8);
      return s; } },
    { draw: (p) => q.cable([[46, 24, 6], [30, 24, 0.2], [20, 8, 0.2], [14, 6, 4]], 5) + part("box", box(46, 12, 44, 40, 0, 20, { r: 3, bevel: 0.8 }) + L(k.planOutline({ x: 49, y: 15, w: 38, d: 34, r: 2 }, 20, P), "faint") + q.knob(60, 32, 6, 20, (p.K - 5) / 55 * 0.75 - 0.375) + q.knob(78, 32, 4, 20, (p.a - 0.2) / 1.8 * 0.75 - 0.375) + D([[52, 18, 20], [84, 18, 20], [52, 46, 20], [84, 46, 20]], 0.7)) },
    { draw: () => { let s = rod([0, 0, 75], [0, 0, 92], 5); return s; } },
    { dyn: true, draw: (p, o, t) => { const y = lerpAt(o.y, t, o.T), th = clamp(y * PITCH, -28, 28) * PI / 180, e = clamp((1 - y) * p.K * 0.35, -25, 25) * PI / 180; return craft(th, -e); } },
  ] };
}
// ---------------- 5 furnace, duct and thermometer (sec 4-6)
function furnace() {
  const W = 600, H = 350, B = { x: -186, y: -62, w: 372, d: 124, r: 9 }, FX = -104, FT = 9;
  const q = kitFor([...pts(B, -17, 0), [-150, -30, 112]], W, H, { azimuth: 64 }), { P, box, cyl, rod, part, L, D } = q, X = (ft) => FX + ft * FT;
  const face = (x0, x1, y, z0, z1) => "M" + [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]].map((a) => q.at(a).map((v) => v.toFixed(1)).join(" ")).join("L") + "Z";
  const heat = (d, v) => `<path class="heat" style="opacity:${clamp(v / 1.4, 0, 1).toFixed(3)}" d="${d}"/>`;
  return { W, H, layers: [
    { draw: () => { let s = q.base(B) + q.plate(-60, 44, 36, 12, 0);
      s += cyl(-150, -34, 9, 62, 40, { crease: "none" }) + cyl(-150, -34, 11.5, 102, 5) + L([74, 88].map((z) => k.sideArc(-150, -34, 9, z, P, 20)).join(""));
      s += box(-172, -46, 68, 60, 0, 66, { r: 3, bevel: 1, tone: "mid" }) + L(k.planOutline({ x: -168, y: -42, w: 60, d: 52, r: 2 }, 66, P), "faint") + D([[-166, -40, 66], [-110, -40, 66], [-166, 8, 66], [-110, 8, 66]], 0.8);
      s += L(face(-162, -128, 14, 10, 40), "mid") + [16, 22, 28, 34].map((z) => L(face(-158, -132, 14, z - 1.4, z + 1.4))).join("") + D([[-160, 14, 12], [-130, 14, 12], [-160, 14, 38], [-130, 14, 38]], 0.7);
      for (const x of [-62, 0, 62]) s += box(x - 4, -28, 8, 24, 0, 3, { r: 1 }) + cyl(x, -16, 3, 3, 23, { crease: "none" });
      return s; } },
    { draw: (p, o) => part("fan", box(FX, -36, 14, 40, 20, 40, { r: 2 }) + L(G.circleOf(G.frameOf([FX + 7, 4, 40], [0, 1, 0], [1, 0, 0], [0, 0, 1]), 0, 5.6, P), "mid") + D([[FX + 7, 4, 40]], 1.4, "hi")) + box(FX + 14, -32, 192, 32, 26, 28, { r: 1, bevel: 0.8, tone: "hi" }) },
    { dyn: true, draw: (p, o, t) => { let s = heat(face(-157, -133, 14, 11, 39), lerpAt(o.h, t, o.Tend)); for (let i = 2; i < 23; i++) { const x0 = X(i) - 3.4; if (x0 + 7 > 100) break; const f = face(x0, x0 + 6.8, 0, 32, 48); s += `<path class="cell" d="${f}"/>` + heat(f, airAt(o, t, i, p.v)); } return s + L([2, 5, 10, 15, 20].map((i) => k.segment([X(i), 0, 28], [X(i), 0, 32], P)).join(""), "mid", { free: true }); } },
    { draw: () => { let s = box(102, -48, 72, 66, 0, 70, { r: 3, bevel: 1 }) + L(k.planOutline({ x: 106, y: -44, w: 64, d: 58, r: 2 }, 70, P), "faint") + D([[108, -42, 70], [168, -42, 70], [108, 12, 70], [168, 12, 70]], 0.8);
      s += L(face(114, 162, 18, 14, 56), "mid") + L(face(118, 158, 18, 18, 52)) + D([[116, 18, 16], [160, 18, 16], [116, 18, 54], [160, 18, 54]], 0.7) + box(163.5, 18, 3, 3, 30, 12, { r: 0.6, bevel: 0 }); return s; } },
    { dyn: true, draw: (p, o, t) => heat(face(118, 158, 18, 18, 52), lerpAt(o.c, t, o.Tend)) },
    { dyn: true, draw: (p, o, t) => { const x = X(p.L); return q.cable([[x, -16, 58], [x, 26, 58], [x > -20 && x < 40 ? x : 10, 26, 58], [10, 26, 18]].filter((a, i, l) => !i || G.len3(G.sub3(a, l[i - 1])) > 1), 5) + part("probe", cyl(x, -16, 4, 54, 5) + cyl(x, -16, 2, 59, 15, { lit: true, crease: "none" }) + q.dial(x, -16, 19, 74, 7, 40) + q.needle(x, -16, 19, 81, clamp(lerpAt(o.c, t, o.Tend), 0, 1.6) / 2 * 1 - 0.4, 1.8)); } },
    { draw: (p) => box(-14, 26, 52, 26, 0, 18, { r: 3, bevel: 0.8, tone: "hi" }) + part("valve", q.knob(12, 39, 6.5, 18, p.K / 4 * 0.75 - 0.375)) + D([[-9, 31, 18], [33, 31, 18], [-9, 47, 18], [33, 47, 18]], 0.7) + q.cable([[-14, 40, 8], [-40, 40, 0.2], [-140, 40, 0.2], [-140, 28, 0.2], [-140, 28, 4]], 5) + part("valve", box(-150, 18, 20, 14, 0, 6, { r: 2 }) + cyl(-140, 25, 4, 6, 5) + q.S(k.cylinder(-140, 25, 8, 11, 2.4, P, 28)) + L(k.knurl(-140, 25, 8, 11, 13.4, 22, P))) },
  ] };
}
// ---------------- 6 s-plane drafting board (Ex 4-12)
function lead() {
  const W = 600, H = 350, u = 17, ox = 116, oy = 58, X = (s) => ox + s * u, Y = (w) => oy - w * u, B = { x: -146, y: -80, w: 292, d: 160, r: 6 };
  const q = kitFor([...pts(B, -16, 0), [0, 0, 24]], W, H, { azimuth: 66, elevation: 42 }), { P, box, cyl, L, D, part } = q;
  const inside = ([a, b]) => a > -14.6 && a < 1.4 && b > -0.02 && b < 7;
  return { W, H, layers: [
    { draw: () => { let s = q.base(B, 10, 6) + box(-140, -74, 280, 146, 0, 1.6, { r: 2, tone: "hi", bevel: 0 });
      for (let g = -14; g <= 1; g++) s += q.seg([X(g), Y(7), 1.6], [X(g), Y(0), 1.6], g === 0 ? "mid" : "faint");
      for (let g = 0; g <= 7; g++) s += q.seg([X(-14.6), Y(g), 1.6], [X(1.2), Y(g), 1.6], g === 0 ? "mid" : "faint");
      for (let g = -14; g <= 0; g += 2) s += q.text(X(g), Y(0) + 11, 1.6, String(g), 7);
      for (let g = 2; g <= 6; g += 2) s += q.text(X(1) + 3, Y(g) + 2, 1.6, "j" + g, 7);
      return s; } },
    { draw: (p, o) => { const br = locus(o.D, [1, p.z], 900, 260); let d = ""; br.forEach((b) => { let pen = false; b.forEach((c) => { if (inside(c)) { const a = q.at([X(c[0]), Y(Math.max(0, c[1])), 1.7]); d += (pen ? "L" : "M") + a.map((v) => v.toFixed(1)).join(" "); pen = true; } else pen = false; }); });
      let s = `<path class="iso-line locus" d="${d}"/>`;
      const T = [X(o.s1[0]), Y(o.s1[1]), 13], thread = (a, name) => { const h = 8; return part(name, L(k.segment([X(a), Y(0), 1.7], [T[0], T[1], 1.7], P), "faint") + `<path class="iso-line thread" data-tone="hi" d="${k.segment([X(a), Y(0), h], T, P)}"/>`); };
      const arc = (a, ang, r, name) => { const n = 24, pt = Array.from({ length: n + 1 }, (_, i) => { const t = ang / 57.29578 * i / n; return [X(a) + r * Math.cos(t), Y(0) - r * Math.sin(t), 1.7]; }); return part(name, `<path class="iso-line arc" d="M${pt.map((c) => q.at(c).map((v) => v.toFixed(1)).join(" ")).join("L")}"/>`); };
      s += arc(0, o.a0, 13, "plant") + arc(-2, o.a2, 13, "plant") + arc(-p.p, o.ap, 15, "pole") + arc(-p.z, o.az, 19, "zero");
      s += part("target", `<path class="iso-line" data-tone="lo" data-dashed d="${k.segment([X(0), Y(0), 1.7], [X(o.s1[0]), Y(o.s1[1]), 1.7], P)}"/>`);
      const peg = (a, lit) => cyl(X(a), Y(0), 4.6, 1.6, 1.6, { tone: "lo", steps: 24 }) + cyl(X(a), Y(0), 2.6, 3.2, 6, { lit, tone: "hi", steps: 20 }) + cyl(X(a), Y(0), 3.6, 9.2, 1.6, { lit, tone: "hi", steps: 20 });
      s += thread(0, "plant") + thread(-2, "plant") + thread(-p.p, "pole") + thread(-p.z, "zero");
      s += part("target", cyl(T[0], T[1], 6, 1.6, 2, { tone: "lo" }) + cyl(T[0], T[1], 3, 3.6, 9, { lit: true, tone: "hi" }) + cyl(T[0], T[1], 4.4, 12.6, 2.4, { lit: true, tone: "hi" }));
      const row = [[-p.p, "pole"], [-p.z, "zero"], [-2, "plant"], [0, "plant"]].sort((a, b) => a[0] - b[0]);
      s += row.map(([a, n]) => part(n, n === "zero" ? cyl(X(a), Y(0), 6.4, 1.6, 2.2, { tone: "hi", steps: 28 }) + q.ringOn(X(a), Y(0), 4, 3.8, "mid") + cyl(X(a), Y(0), 2.2, 3.8, 6, { steps: 18, tone: "hi" }) : peg(a, n === "pole"))).join("");
      o.poles.filter((c) => c[1] >= 0 && inside(c)).forEach((c) => { s += `<path class="mark" d="${k.ring(X(c[0]), Y(c[1]), 4, 1.8, P, 24)}"/>`; });
      return s; } },
    { draw: (p, o) => { const x = -112, y = -46; return cyl(x, y, 25, 1.6, 3, { tone: "lo", steps: 56 }) + q.dial(x, y, 22, 4.6, 7, 36) + L(k.lineOnTop([x, y - 14], [x, y - 20], 11.7, P), "hi") + q.needle(x, y, 22, 11.6, clamp(o.miss, -180, 180) / 360, 2); } },
  ] };
}
// ---------------- 7 servo-driven telescope (Ex 5-19)
function servo() {
  const W = 600, H = 400, B = { x: -128, y: -70, w: 256, d: 140, r: 9 }, CX = 34, CY = -8;
  const q = kitFor([...pts(B, -17, 0), [CX, CY, 128]], W, H, { azimuth: 56 }), { P, box, cyl, rod, part, L, D } = q, UNIT = 60;
  return { W, H, layers: [
    { draw: (p) => { let s = q.base(B) + q.plate(-116, 48, 36, 13, 0);
      s += part("motor", cyl(CX - 56, CY - 26, 13, 0, 3, { tone: "lo" }) + cyl(CX - 56, CY - 26, 10, 3, 34, { bevel: 0.6 }) + L(k.knurl(CX - 56, CY - 26, 10, 8, 30, 26, P)) + L([8, 30].map((z) => k.sideArc(CX - 56, CY - 26, 10, z, P, 24)).join("")) + cyl(CX - 56, CY - 26, 6, 37, 4));
      s += cyl(CX, CY, 55, 0, 4, { tone: "lo", steps: 72 }) + cyl(CX, CY, 47, 4, 13, { steps: 64, bevel: 0.6 }) + L([8, 13].map((z) => k.sideArc(CX, CY, 47, z, P, 48)).join("")) + D(Array.from({ length: 12 }, (_, i) => [CX + 51 * Math.cos(i * PI / 6), CY + 51 * Math.sin(i * PI / 6), 4]), 0.8);
      const t = k.radialTicks(CX, CY, 46, 72, 6, 17, [2, 4.5], P); s += L(k.ring(CX, CY, 46, 17, P, 72)) + L(t.minor) + L(t.major, "mid"); return s; } },
    { draw: (p) => { const x = -92, y = -14; return part("amp", box(x - 26, y - 34, 50, 66, 0, 22, { r: 3, bevel: 0.8 }) + L(k.planOutline({ x: x - 23, y: y - 31, w: 44, d: 60, r: 2 }, 22, P), "faint") + q.knob(x - 1, y + 12, 9, 22, Math.log10(p.K) / 2 * 0.75 - 0.375) + [0, 1, 2, 3, 4].map((i) => L(k.planOutline({ x: x - 16, y: y - 25 + i * 5, w: 30, d: 2, r: 1 }, 22, P))).join("")) + q.cable([[x + 24, y + 14, 8], [CX - 72, y + 14, 0.2], [CX - 62, CY + 22, 0.2], [CX - 46, CY + 10, 6]], 6); } },
    { dyn: true, draw: (p, o, t) => { const ang = clamp(lerpAt(o.y, t, o.T), -1.5, 3) * UNIT * PI / 180, start = -20 * PI / 180, a = start + ang, d = [Math.sin(a), -Math.cos(a)], n = [d[1], -d[0]];
      const cmd = start + UNIT * PI / 180, cp = [CX + Math.sin(cmd) * 44, CY - Math.cos(cmd) * 44];
      let s = cyl(CX, CY, 38, 17, 6, { steps: 60, bevel: 0.6, tone: "hi" }) + L(k.ring(CX, CY, 33, 23, P, 56), "faint");
      s += `<path class="iso-line hand" style="stroke-width:2px" data-tone="lit" d="${k.lineOnTop([CX + d[0] * 24, CY + d[1] * 24], [CX + d[0] * 37.5, CY + d[1] * 37.5], 23.1, P)}"/>`;
      s += `<path class="mark" d="${k.lineOnTop([CX + Math.sin(cmd) * 39, CY - Math.cos(cmd) * 39], cp, 17.2, P)}"/>`;
      const arm = (g) => { const c = [CX + n[0] * 17 * g, CY + n[1] * 17 * g], h = [[-7, -2.6], [7, -2.6], [7, 2.6], [-7, 2.6]].map(([i, j]) => [c[0] + d[0] * i + n[0] * j, c[1] + d[1] * i + n[1] * j]); return { z: k.depthOf([c[0], c[1], 0], P), s: q.S(k.extrude(h, 23, 58, P, {}), "mid") + q.S(G.disc(-3.4, 3.4, 5, G.frameAlong([c[0], c[1], 70], [n[0], n[1], 0]), P), "mid") }; };
      const el = 0.34, ax = [d[0] * Math.cos(el), d[1] * Math.cos(el), Math.sin(el)], F = G.frameAlong([CX, CY, 70], ax);
      const tube = { z: k.depthOf([CX, CY, 0], P), s: part("scope", q.S(G.solidOf([[-46, 5], [-38, 5], [-38, 8], [-28, 8], [-28, 11], [40, 11], [40, 13], [58, 13]], F, P), "hi", { lit: true }) + L([-22, 0, 34].map((v) => G.arcOf(F, v, 11, P)).join(""), "lo") + L(G.circleOf(F, 58, 10.6, P), "mid")) };
      s += [arm(-1), arm(1), tube].sort((x, y) => x.z - y.z).map((e) => e.s).join(""); return s; } },
  ] };
}
// ---------------- 8 two carts held at zero (Ex 6-9)
function carts() {
  const W = 600, H = 330, B = { x: -180, y: -50, w: 360, d: 100, r: 8 }, U = 330; // px per metre
  const q = kitFor([...pts(B, -17, 0), [-150, -30, 74]], W, H, { azimuth: 62 }), { P, box, cyl, rod, part, L, D } = q;
  const car = (x, w, h, lit, name) => part(name, box(x, -26, w, 46, 5, 6, { r: 2 }) + [[x + 4, -22], [x + w - 10, -22], [x + 4, 10], [x + w - 10, 10]].map(([a, b]) => box(a, b, 6, 6, 11, 2, { r: 1, bevel: 0 })).join("") + box(x + 4, -16, w - 8, 26, 11, h, { lit, tone: "hi", r: 2, bevel: 0.8, inner: L(k.sideSeam({ x: x + 4, y: -16, w: w - 8, d: 26, r: 2 }, 11 + h / 2, P, 4), "faint") }) + D([[x + 9, -11, 11 + h], [x + w - 9, -11, 11 + h], [x + 9, 5, 11 + h], [x + w - 9, 5, 11 + h]], 0.7));
  return { W, H, layers: [
    { draw: () => { let s = q.base(B); for (const y of [-24, 12]) s += box(-104, y, 268, 5, 0, 4, { r: 1 }) + D([-94, -30, 34, 98, 156].map((x) => [x, y + 2.5, 4]), 0.6); return s + q.ruler(-104, 160, 34, 6.6, 5) + [-65, 45].map((x) => `<path class="mark" d="${k.lineOnTop([x, 35], [x, 40.6], 0.7, P)}"/>`).join(""); } },
    { dyn: true, draw: (p, o, t) => { const g = (i) => { const c = o.x, z = clamp(t / o.T, 0, 1) * (c.length - 1), n = Math.min(c.length - 2, Math.floor(z)); return c[n][i] + (c[n + 1][i] - c[n][i]) * (z - n); }, y1 = clamp(g(0) * U, -30, 40), y2 = clamp(g(1) * U, -60, 60), uf = lerpAt(o.u, t, o.T);
      const x1 = -86 + y1, w1 = 42, x2 = 24 + y2, w2 = 30 + 12 * Math.cbrt(p.m2 / 2), h2 = 24 * Math.cbrt(p.m2 / 2); let s = "";
      s += part("actuator", box(-172, -22, 52, 40, 0, 6, { r: 2 }) + rod([-168, -3, 22], [-120, -3, 22], 12) + L([-160, -152, -128].map((x) => G.arcOf(G.frameAlong([x, -3, 22], [1, 0, 0]), 0, 12, P)).join("")) + rod([-120, -3, 22], [-115, -3, 22], 6) + (p.on ? rod([-115, -3, 22], [x1 + 4, -3, 22], 2.6, { lit: true }) : rod([-115, -3, 22], [-112, -3, 22], 2.6)));
      s += car(x1, w1, 24, true, "mass1");
      const a = x1 + w1 - 4, b = x2 + 4;
      s += part("spring", q.hcoil(a, b, -10, 28, 5.4, 7, (0.8 + p.k * 0.016).toFixed(2)));
      const R = p.b ? 3 + 2.4 * Math.sqrt(p.b / 0.6) * 0.7 : 0, mid = Math.min(a + 32, b - 3);
      if (p.b) s += part("damper", rod([a, 5, 19], [mid, 5, 19], Math.min(R, 8)) + rod([mid, 5, 19], [b, 5, 19], 1.6));
      s += car(x2, w2, h2, true, "mass2");
      for (const x of [x1 + w1 / 2, x2 + w2 / 2]) s += part("sensor", box(x - 4, 20, 8, 5, 5, 6, { r: 1, bevel: 0 }) + box(x - 5, 25, 10, 13, 2.4, 8, { r: 1.5, tone: "hi" }) + D([[x, 31, 10.4]], 1, "hi"));
      s += cyl(-146, -3, 3, 33, 9) + q.dial(-146, -3, 14, 42, 6, 30) + q.needle(-146, -3, 14, 48, clamp(uf / 20, -1, 1) * 0.4, 1.8);
      return s; } },
  ] };
}
// ---------------- 9 pin map of overshoot (Ex 7-1, 7-3)
function search() {
  const W = 600, H = 400, DX = 8.4, DY = 11, x0 = -122, y0 = -55, B = { x: -142, y: -78, w: 284, d: 156, r: 9 }, PX = (j) => x0 + j * DX, PY = (i) => y0 + i * DY, hOf = (m) => 3 + 44 * (Math.min(m, 2) - 0.6);
  const q = kitFor([...pts(B, -17, 0), [130, -60, 104]], W, H, { azimuth: 118, elevation: 38 }), { P, box, cyl, L, D, part } = q;
  return { W, H, layers: [
    { draw: () => { let s = q.base(B) + box(-132, -64, 264, 124, 0, 2, { r: 2, tone: "hi" }); for (let j = 0; j < 30; j += 1) if ((j + 1) % 5 === 0) s += q.text(PX(j) + 2.6, 72, 0, String(GRID.a[j]), 7.5); s += q.text(PX(12), 72, 0, "a", 9, "x", "hi") + q.text(-137, PY(7), 0, "K", 9, "x", "hi"); s += L(k.topTicks(PX(0) + 2.6, PX(29) + 2.6, DX, 5, 60.2, 0.1, [2, 2], P).minor); for (let i = 0; i < 11; i += 5) s += q.text(-137, PY(i) + 5.5, 0, String(GRID.K[i]), 7); return s; } },
    { draw: (p, o) => { const g = pidGrid(), hit = new Set(o.hits.map(([i, j]) => i * 100 + j)), items = []; for (let i = 0; i < 11; i++) for (let j = 0; j < 30; j++) items.push([k.depthOf([PX(j), PY(i), 0], P), i, j]); items.sort((a, b) => a[0] - b[0]);
      return part("spec", items.map(([, i, j]) => { const f = k.slabOf({ x: PX(j), y: PY(i), w: 5.2, d: 5.2, r: 0.4 }, 2, hOf(g[i][j]), P, 1, 0), on = hit.has(i * 100 + j), sel = i === o.i && j === o.j; return `<g class="pin${on ? " hit" : ""}${sel ? " sel" : ""}"><path class="iso-fill" d="${f.fill}"/>${f.shades.map((d, z) => (d ? `<path class="iso-shade" data-shade="${z}" d="${d}"/>` : "")).join("")}<path class="iso-top" d="${f.top}"/><path class="iso-line iso-edge" data-tone="mid" d="${f.outline}"/></g>`; }).join("")); } },
    { dyn: true, draw: (p, o, t) => { let i = o.i, j = o.j; if (t > -1) { const n = Math.floor(t); i = Math.floor(n / 30); j = n % 30; } const x = PX(j) + 2.6, y = PY(i) + 2.6, z = 2 + hOf(pidGrid()[i][j]);
      return part("pin", cyl(x, y, 1.1, z, 7, { lit: true, steps: 12, crease: "none" }) + cyl(x, y, 3.2, z + 7, 4, { lit: true, steps: 20 }) + cyl(x, y, 5.4, z + 11, 15, { tone: "hi", steps: 28 }) + L(k.knurl(x, y, 5.4, z + 13, z + 19, 20, P)) + cyl(x, y, 6.6, z + 26, 3, { tone: "hi", steps: 28 }) + cyl(x, y, 1.6, z + 29, 5, { steps: 14 })); } },
  ] };
}
// ---------------- 10 air puck and three cost tubes (Ex 7-6)
function lqr() {
  const W = 600, H = 400, B = { x: -150, y: -82, w: 300, d: 164, r: 9 }, U = 58, PYY = 26, TS = 15, TH = 84;
  const q = kitFor([...pts(B, -17, 0), [-80, -58, 104]], W, H, { azimuth: 62 }), { P, box, cyl, rod, part, L, D } = q;
  const tx = [-70, 0, 70];
  return { W, H, layers: [
    { draw: () => { let s = q.base(B); s += box(-104, -74, 208, 32, 0, 6, { r: 3 }) + D([[-98, -68, 6], [98, -68, 6]], 0.8);
      s += ["position", "speed", "effort"].map((w, i) => q.text(tx[i], -30, 0, w, 9.5, "x", "hi")).join("");
      s += box(-134, -14, 268, 80, 0, 5, { r: 3, tone: "hi", bevel: 1 }); const dots = []; for (let x = -124; x <= 124; x += 12) for (const y of [-6, 6, 46, 58]) dots.push([x, y, 5]); s += D(dots, 0.7, "lo");
      s += q.seg([-134, PYY, 5], [134, PYY, 5], "faint") + `<path class="mark" d="${k.ring(0, PYY, 22, 5.1, P, 48)}"/>`; for (let i = -4; i <= 4; i++) s += q.seg([i * U / 2, 66, 5], [i * U / 2, i % 2 ? 62 : 59, 5], "mid", { free: "end" }); for (let i = -2; i <= 2; i++) s += q.text(i * U, 57, 5, String(i), 7.5);
      return s; } },
    { dyn: true, draw: (p, o, t) => { const z = clamp(t / o.T, 0, 1) * (o.x.length - 1), n = Math.round(z), c = o.cum[n]; let s = "";
      tx.forEach((x, i) => { const h = clamp(c[i] * TS, 0, TH), y = -58; let g = cyl(x, y, 13, 6, 4) + `<g class="glass">${cyl(x, y, 9, 10, TH + 4, { tone: "mid" })}</g>`; if (h > 0.4) g += `<g class="cost">${q.S(k.cylinder(x, y, 7.4, 10.5, h, P, 32), "hi")}</g>`;
        let tk = ""; for (let m = 0; m <= 5; m++) { const a = k.towardViewer(P), zt = 10 + m * TS; tk += k.sideArc(x, y, 9, zt, P, 20) ? k.segment([x + a[0] * 9 - a[1] * 3.4, y + a[1] * 9 + a[0] * 3.4, zt], [x + a[0] * 9 + a[1] * 1, y + a[1] * 9 - a[0] * 1, zt], P) : ""; } g += L(tk, "hi", { free: true }) + cyl(x, y, 11, 10 + TH + 4, 4); s += part("tube" + i, g); }); return s; } },
    { dyn: true, draw: (p, o, t) => { const z = clamp(t / o.T, 0, 1) * (o.x.length - 1), n = Math.round(z), x = clamp(o.x[n][0] * U, -108, 108), u = o.u[n], len = clamp(Math.abs(u) * 40, 0, 70); // jet leaves opposite to the push
      const jet = (g) => { const xs = x + g * 27; if (len < 0.6) return ""; const b = g * len; return `<g class="jet">` + [-0.24, -0.12, 0, 0.12, 0.24].map((a) => q.seg([xs, PYY, 15], [xs + b, PYY + b * a, 15], "lit", { free: "end" })).join("") + `</g>`; };
      const left = rod([x - 19, PYY, 15], [x - 27, PYY, 15], 2.6), right = rod([x + 19, PYY, 15], [x + 27, PYY, 15], 2.6);
      return part("puck", (u > 0 ? jet(-1) : "") + left + cyl(x, PYY, 21, 5.8, 2, { tone: "lo", steps: 48 }) + cyl(x, PYY, 18, 7.8, 13, { lit: true, tone: "hi", steps: 48, bevel: 0.7 }) + L(k.sideArc(x, PYY, 18, 11, P, 32), "faint") + right + (u < 0 ? jet(1) : "") + L(k.ring(x, PYY, 14, 20.8, P, 40)) + D([0, 1, 2, 3, 4, 5].map((i) => [x + 16 * Math.cos(i * PI / 3), PYY + 16 * Math.sin(i * PI / 3), 20.8]), 0.7) + q.S(G.sphereOf([x, PYY, 28], 8, P), "hi") + rod([x, PYY, 36], [x, PYY, 39], 2)); } },
  ] };
}
export const FIGS = { plot, hang, cart, plane, furnace, lead, servo, carts, search, lqr };
