// ---------- Figures. Each scene is a list of parts, painted back to front. Live parts redraw every frame. ----------
const Z = 34;                                             // height of every shaft above the base
const S = (p, o) => k.solidSvg(p, o), L = (d, o) => k.lineSvg(d, o), D = (p, o) => k.dotsSvg(p, o);
const lerp = (a, b, f) => a + (b - a) * f, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const X = (x, z = Z, y = 0) => G.frameOf([x, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);   // a frame along the shaft; angle 0 is +y, 90 deg is up
const byDepth = (pts, P) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const poly = (pts, P, close = true) => "M" + pts.map(p => k.iso(p, P).map(v => v.toFixed(1)).join(" ")).join("L") + (close ? "Z" : "");
const tint = (d, cls) => `<path class="${cls}" d="${d}"/>`;

const part = {
  base(P, B, h = 10, foot = 6) {
    const o = [`<path class="iso-halo" d="${k.haloOf(B, -h - foot, h, P)}"/>`];
    for (const [x, y] of byDepth(k.corners(B, 16), P)) o.push(S(k.cylinder(x, y, 7, -h - foot, 1.6, P, 28), { tone: "lo" }), S(k.cylinder(x, y, 5.2, -h - foot + 1.6, foot - 1.6, P, 28), { tone: "mid" }));
    o.push(S(k.slabOf(B, -h, h, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(B, -h + 2.6, P, 8), { tone: "faint" }) }), L(k.planOutline(k.insetPlan(B, 4), 0, P), { tone: "faint" }));
    const s = k.corners(B, 9); o.push(L(s.map(([x, y]) => k.ring(x, y, 2.1, 0, P, 16)).join(""), { tone: "lo" }), D(s.map(([x, y]) => k.iso([x, y, 0], P)), { size: .5 }));
    return o.join("");
  },
  strip(P, x, w, y, step = 4, every = 5) {
    const t = k.topTicks(x + 3, x + w - 3, step, every, y + .5, .6, [2, 3.8], P);
    return S(k.slabOf({ x, y, w, d: 7, r: 1 }, 0, .6, P, 3), { tone: "lo", crease: "none" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" });
  },
  plate(P, x, y, z = 0) {
    const pl = { x, y, w: 26, d: 14, r: 1.5 };
    return S(k.slabOf(pl, z, .8, P, 4), { tone: "lo" }) + L(k.planOutline(k.insetPlan(pl, 1.5), z + .8, P), { tone: "faint" }) +
      L([18, 14, 10].map((w, n) => k.lineOnTop([x + 4, y + 4 + n * 3], [x + 4 + w, y + 4 + n * 3], z + .8, P)).join(""), { tone: "lo", free: true });
  },
  motor(P, x, { s = 1, z = Z, box = true } = {}) {
    const F = X(x, z), r = 22 * s, o = [];
    for (const fx of [x + 14 * s, x + 42 * s]) { const f = { x: fx, y: -r + 2, w: 9 * s, d: 2 * r - 4, r: 1.2 }; o.push(S(k.slabOf(f, 0, z - r + 7 * s, P, 3, .4), { tone: "mid" })); }
    o.push(S(G.solidOf([[-10 * s, 9 * s], [-9 * s, 10 * s], [0, 10 * s]], F, P), { tone: "mid" }));
    o.push(S(G.solidOf([[0, r - 5], [3 * s, r - 1.5], [10 * s, r - 1.5]], F, P), { tone: "mid" }));
    o.push(S(G.solidOf([[10 * s, r], [50 * s, r]], F, P), { tone: "hi", inner: k.fadedSvg(G.ribsOf(F, 10 * s, 50 * s, r, 34, P, { fade: [.05, .4] }), { tone: "lo" }) }));
    o.push(S(G.solidOf([[50 * s, r + 1.5], [56 * s, r + 1.5]], F, P), { tone: "hi" }), D(G.dotsOf(F, 56 * s, r - 3, 8, P, { all: true, phase: .4 }), { size: .55 }));
    o.push(S(G.solidOf([[56 * s, 9 * s], [60 * s, 8 * s]], F, P), { tone: "mid" }));
    if (box) { const b = { x: x + 18 * s, y: -9 * s, w: 24 * s, d: 18 * s, r: 2 }; o.push(S(k.slabOf(b, z + r - 3, 11 * s, P, 4, .6), { tone: "mid" }), L(k.planOutline(k.insetPlan(b, 2.2), z + r - 3 + 11 * s, P), { tone: "faint" }), D(k.corners(b, 3.4).map(([a, c]) => k.iso([a, c, z + r - 3 + 11 * s], P)), { size: .45 })); }
    return o.join("");
  },
  shaft(P, a, b, r = 3.6, z = Z) { return S(G.solidOf([[0, r], [b - a, r]], X(a, z), P), { tone: "mid" }); },
  coupling(P, x, z = Z) {
    const F = X(x, z), o = [];
    for (const [a, b, r] of [[0, 7, 8], [7, 9, 6], [9, 16, 8]]) o.push(S(G.solidOf([[a, r - .5], [a + .6, r], [b - .6, r], [b, r - .5]], F, P), { tone: "mid" }));
    return o.join("") + D([k.iso(G.pointOf(F, 3.5, 8, .9), P), k.iso(G.pointOf(F, 12.5, 8, .9), P)], { size: .5 });
  },
  bearing(P, x, z = Z, r = 4) {
    const F = X(x, z), h = 12, pts = [[-17, -z], [17, -z], [17, -z + 5], [h, -z + 7]];
    for (let a = 0; a <= 12; a++) pts.push([h * Math.cos(Math.PI * a / 12), h * Math.sin(Math.PI * a / 12)]);
    pts.push([-h, -z + 7], [-17, -z + 5]);
    const flat = { x: x, y: -17, w: 8, d: 34, r: .6 };
    return S(k.slabOf(flat, 0, 5, P, 2), { tone: "mid" }) + S(G.prismOf(F, pts.slice(3, -1).concat([[-h, -z + 5], [h, -z + 5]].reverse()).filter((p, i, a) => i === 0 || p !== a[i - 1]), 0, 8, P), { tone: "mid" }) +
      L(G.circleOf(F, 8, 8, P, 40), { tone: "faint" }) + L(G.circleOf(F, 8, r + 1.2, P, 32), { tone: "mid" }) + D([k.iso([x + 4, 14.5, 5], P)], { size: .5 });
  },
  // a flywheel with six holes and one marked spoke; ang turns it
  wheel(P, x, t, R, ang, { z = Z, lit = false, hub = 7, tone = "hi" } = {}) {
    const F = X(x, z), o = [S(G.solidOf([[0, R - .8], [.8, R], [t - .8, R], [t, R - .8]], F, P), { tone, lit })];
    o.push(L(G.circleOf(F, t, R * .84, P, 72), { tone: "faint" }));
    const cr = R * .15, face = (c, a, r) => { const q = []; for (let j = 0; j < 20; j++) { const b = j * Math.PI / 10, y = c * Math.cos(a) + r * Math.cos(b), h = c * Math.sin(a) + r * Math.sin(b); q.push([x + t, y, z + h]); } return poly(q, P); };
    for (let n = 0; n < 6; n++) o.push(tint(face(R * .56, ang + n * Math.PI / 3, cr), "bore"));
    o.push(L(k.segment(G.pointOf(F, t, R * .84, ang + .52), G.pointOf(F, t, R - .8, ang + .52), P), { tone: "lit", className: "mark" }));
    o.push(S(G.solidOf([[t, hub], [t + 4, hub]], F, P), { tone: "mid" }), S(G.solidOf([[t + 4, 3.6], [t + 9, 3.2]], F, P), { tone: "mid" }));
    return o.join("");
  },
  amp(P, x, y, { w = 58, d = 34, h = 40 } = {}) {
    const b = { x, y, w, d, r: 3 }, o = [];
    o.push(S(k.slabOf(b, 0, h, P, 5, .9), { tone: "mid", inner: L(k.sideSeam(b, 6, P, 5) + k.sideSeam(b, h - 5, P, 5), { tone: "faint" }) }));
    for (let n = 0; n < 7; n++) { const a = y + d, u = x + 8 + n * 4; o.push(tint(poly([[u, a, 14], [u + 1.6, a, 14], [u + 1.6, a, h - 9], [u, a, h - 9]], P), "slot")); }
    for (let n = 0; n < 3; n++) { const u = x + 41 + n * 5; o.push(tint(poly([[u, y + d, 12], [u + 3.4, y + d, 12], [u + 3.4, y + d, 17], [u, y + d, 17]], P), "slot")); }
    return o.join("");
  },
  dial(P, x, y, z, r = 15) {
    const t = k.radialTicks(x, y, r - 2.4, 31, 5, z + 5, [1.2, 2.6], P, -Math.PI * .75, Math.PI * 1.5 * 31 / 30);
    return S(k.cylinder(x, y, r, z, 5, P, 64, .7), { tone: "hi", crease: "lo" }) + L(k.knurl(x, y, r, z, z + 2.4, 60, P, .2), { tone: "lo" }) + L(k.sideArc(x, y, r, z + 2.4, P, 40), { tone: "faint" }) + L(k.ring(x, y, r - 1.8, z + 5, P, 64), { tone: "lo" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" });
  },
  // f from -1 to 1 sweeps 270 degrees
  needle(P, x, y, z, r, f, cls) {
    const a = clamp(f, -1.04, 1.04) * Math.PI * .75, zz = z + 5.3;
    return L(k.lineOnTop([x - Math.sin(a) * 3, y + Math.cos(a) * 3], [x + Math.sin(a) * (r - 3.4), y - Math.cos(a) * (r - 3.4)], zz, P), { tone: "lit", className: cls, free: true }) + D([k.iso([x, y, zz], P)], { size: 1.1, tone: "hi" });
  },
  cable(P, pts, r = 1.5) { return tubePieces(G.fillet(pts, 8, 7, { P, tube: r }), r, P, { maxLength: 400 }).map(p => tubeSvg(p, { tone: "mid" })).join(""); },
  weights(P, x, y, z, n, r = 11, h = 3.2, cls) { let o = ""; for (let j = 0; j < Math.floor(n); j++) o += S(k.cylinder(x, y, r, z + j * h, h - .3, P, 40), { tone: "hi" }); const f = n - Math.floor(n); if (f > .12) o += S(k.cylinder(x, y, r, z + Math.floor(n) * h, h * f, P, 40), { tone: "hi" }); return o; },
};

// bench shared by several figures: base, amplifier with a dial, cable, motor, coupling
const BENCH = { x: -118, y: -56, w: 226, d: 112, r: 7 };
const pts = (B, top) => [...k.boxCorners(B, -16, 0), ...top];

const FIG = {
  p1: {
    pts: pts(BENCH, [[70, 0, 112], [-90, -40, 62]]), az: 52,
    parts(P) {
      const wheelT = J => 6 + 26 * Math.sqrt(J / .5), wx = 46;
      return [
        ["base", () => part.base(P, BENCH) + part.strip(P, -104, 150, 46) + part.plate(P, 62, 36)],
        ["amp", () => part.amp(P, -110, -50) + part.dial(P, -81, -33, 40)],
        ["amp", (v, o, f) => part.needle(P, -81, -33, 40, 15, clamp(o.T[f] / 20, -1, 1), "ndl trq"), 1],
        ["post", () => S(k.slabOf({ x: 50, y: -44, w: 16, d: 12, r: 2 }, 0, 84, P, 4, .6), { tone: "mid" }) + S(k.slabOf({ x: 53, y: -44, w: 10, d: 50, r: 2 }, 84, 6, P, 4, .5), { tone: "mid" })],
        ["motor", () => part.cable(P, [[-52, -33, 14], [-30, -33, 14], [-30, -33, Z + 26], [-26, -9, Z + 26]]) + part.motor(P, -60) + part.shaft(P, 0, 16) + part.coupling(P, 10) + part.bearing(P, 30)],
        ["wheel", (v, o, f, a) => part.wheel(P, wx, wheelT(v.J), 27, a), 1],
        ["load", v => { const cx = wx + wheelT(v.J) / 2, zt = Z + 27; return S(k.slabOf({ x: cx - 5, y: -6, w: 10, d: 12, r: 1.2 }, zt, 4, P, 3), { tone: "hi", lit: true }) + S(k.cylinder(cx, 0, 2, zt + 4, 26, P, 18), { tone: "mid", crease: "none" }) + S(k.cylinder(cx, 0, 13, zt + 4, 2, P, 40), { tone: "mid" }) + part.weights(P, cx, 0, zt + 6, v.TL / 2, 12, 2.6); }],
      ];
    },
    tags: [["amp", [-90, -33, 45], [-44, -40], "middle"], ["motor", [-28, 0, 67], [44, -50], "middle"], ["wheel", [62, 26, 24], [44, 66], "start"], ["load", [66, 10, 76], [40, -26], "start"]],
    angle: (o, f) => o.t[f] * 60,
  },
  p2: {
    pts: [[-118, -46, 0], [-118, 34, -86], [74, 34, -86], [74, -46, 0], [120, 14, -86], [104, 0, 62], [-90, -40, 62]], az: 52,
    parts(P) {
      const T = { x: -118, y: -46, w: 184, d: 80, r: 6 }, dx = 74, r = 14, by = r;
      return [
        ["base", () => { let o = `<path class="iso-halo" d="${k.haloOf(T, -88, 2, P)}"/>`; for (const [x, y] of byDepth(k.corners(T, 9), P)) o += S(k.cylinder(x, y, 6.4, -88, 3, P, 24), { tone: "lo" }) + S(k.cylinder(x, y, 3.8, -85, 76, P, 24), { tone: "mid" }) + L(k.sideArc(x, y, 3.8, -60, P, 14) + k.sideArc(x, y, 3.8, -58, P, 14), { tone: "faint" });
          return o + S(k.slabOf(T, -9, 9, P, 8, 1.2), { tone: "mid", inner: L(k.sideSeam(T, -6, P, 8), { tone: "faint" }) }) + L(k.planOutline(k.insetPlan(T, 4), 0, P), { tone: "faint" }) + part.strip(P, -104, 140, 24) + D(k.corners(T, 9).map(([x, y]) => k.iso([x, y, 0], P)), { size: .55 }); }],
        ["amp", () => part.amp(P, -110, -44, { d: 30 }) + part.dial(P, -81, -29, 40, 14)],
        ["amp", (v, o, f) => part.needle(P, -81, -29, 40, 14, o.T[f] / .3, "ndl trq"), 1],
        ["motor", () => part.cable(P, [[-52, -29, 14], [-34, -29, 14], [-34, -29, Z + 26], [-30, -9, Z + 26]]) + part.motor(P, -64) + part.shaft(P, -4, 12) + part.coupling(P, 6) + part.bearing(P, 34) + part.shaft(P, 42, dx, 3.6)],
        ["drum", (v, o, f, a) => {
          const F = X(dx), fl = 2.4, len = 30;
          const flange = x => S(G.solidOf([[0, r + 6], [fl, r + 6]], X(x), P), { tone: "mid" });
          let g = flange(dx) + S(G.solidOf([[0, r], [len, r]], X(dx + fl), P), { tone: "hi", inner: k.fadedSvg([5, 9, 13, 17, 21, 25].map(s => ({ d: G.arcOf(F, s + fl, r, P), alpha: .9 })), { tone: "lo" }) }) + flange(dx + fl + len);
          const xf = dx + fl * 2 + len; for (let n = 0; n < 5; n++) { const b = a + n * Math.PI * 2 / 5, q = []; for (let j = 0; j < 18; j++) q.push([xf, 11 * Math.cos(b) + 3 * Math.cos(j * Math.PI / 9), Z + 11 * Math.sin(b) + 3 * Math.sin(j * Math.PI / 9)]); g += tint(poly(q, P), "bore"); }
          return g + L(k.segment(G.pointOf(X(xf), 0, 15.5, a + .6), G.pointOf(X(xf), 0, r + 6, a + .6), P), { tone: "lit", className: "mark" }) + S(G.solidOf([[0, 4], [3, 3.6]], X(xf), P), { tone: "mid" });
        }, 1],
        ["load", (v, o, f) => {
          const x = dx + fl2 + 15, sink = clamp(-o.ang[f] * r, -10, 38), top = -8 - sink, h = 34, lvl = clamp(4 + o.L[f] / .3 * 27, 3, 31), y = by, R = 14;
          return L(k.segment([x, y, Z], [x, y, top + 15], P), { tone: "hi" }) + L(k.segment([x, y, top + 15], [x - 14, y, top], P) + k.segment([x, y, top + 15], [x + 14, y, top], P), { tone: "mid" }) + D([k.iso([x, y, top + 15], P), k.iso([x, y, Z], P)], { size: 1.2, tone: "hi" }) +
            S(k.cylinder(x, y, R, top - h, 2, P, 48), { tone: "mid" }) + `<g class="water">${S(k.cylinder(x, y, R - .8, top - h + 2, lvl, P, 48), { tone: "mid" })}</g>` +
            L(k.sideArc(x, y, R, top - h + 2, P, 40) + k.ring(x, y, R, top, P, 56), { tone: "hi" }) + L(sides(x, y, R, top - h, top, P), { tone: "hi" }) + L(k.sideArc(x, y, R, top - h * .5, P, 40), { tone: "faint" });
        }, 1],
      ];
    },
    tags: [["amp", [-90, -29, 45], [-44, -36], "middle"], ["motor", [-30, 0, 67], [44, -44], "middle"], ["drum", [100, 0, 53], [30, -34], "middle"], ["load", [104, 14, -40], [30, 34], "start"]],
    angle: (o, f) => o.ang[f],
  },
  p3: {
    pts: pts(BENCH, [[70, 0, 66], [-90, -40, 62]]), az: 52,
    parts(P) {
      return [
        ["base", () => part.base(P, BENCH) + part.strip(P, -104, 100, 46) + part.plate(P, 70, -48)],
        ["amp", v => { let o = part.amp(P, -110, -50, { w: 72 }); const n = clamp(Math.round(v.tau / 2), 2, 14), c = k.coil(-104, -104 + 4 * n, [-33, 48], 6.5, n, "x", P); return o + L(c.back, { tone: "mid" }) + S(G.solidOf([[0, 3.4], [4 * n + 4, 3.4]], X(-106, 48, -33), P), { tone: "mid" }) + L(c.front, { tone: "hi", className: "coil" }); }],
        ["motor", () => part.cable(P, [[-38, -33, 14], [-22, -33, 14], [-22, -33, Z + 26], [-24, -9, Z + 26]]) + part.motor(P, -60) + part.shaft(P, 0, 16) + part.coupling(P, 10) + part.bearing(P, 30)],
        ["wheel", (v, o, f, a) => part.wheel(P, 46, 6 + 26 * Math.sqrt(v.J / .5), 27, a), 1],
        ["dial", () => S(k.cylinder(12, 38, 8, 0, 10, P, 32), { tone: "mid" }) + part.dial(P, 12, 38, 10, 20)],
        ["dial", (v, o, f) => part.needle(P, 12, 38, 10, 20, o.C[f] / (o.Cmax || 1), "ndl ref") + part.needle(P, 12, 38, 10, 20, o.T[f] / (o.Cmax || 1), "ndl trq"), 1],
      ];
    },
    tags: [["amp", [-92, -33, 54], [-40, -36], "middle"], ["motor", [-28, 0, 67], [40, -44], "middle"], ["wheel", [66, 10, 58], [40, -30], "start"], ["dial", [12, 58, 10], [6, 52], "middle"]],
    angle: (o, f) => o.cum[f] * 100,
  },
  p4: {
    pts: pts({ ...BENCH, d: 128 }, [[70, -30, 66], [-90, -40, 62]]), az: 52,
    parts(P) {
      const B = { ...BENCH, d: 128 }, brd = { x: -104, y: 18, w: 92, d: 44, r: 2 };
      return [
        ["base", () => part.base(P, B) + part.plate(P, 74, 50)],
        ["motor", () => part.motor(P, -100) + part.shaft(P, -40, 6)],
        ["disc", (v, o, f, a) => {     // slotted code disc
          const F = X(6), R = 28; let g = S(G.solidOf([[0, R], [2, R]], F, P), { tone: "hi", lit: true }); const q = [];
          for (let n = 0; n < 24; n++) { const b = a + n * Math.PI / 12, w = Math.PI / 24; q.push(poly([[8, 21 * Math.cos(b), Z + 21 * Math.sin(b)], [8, 26 * Math.cos(b), Z + 26 * Math.sin(b)], [8, 26 * Math.cos(b + w), Z + 26 * Math.sin(b + w)], [8, 21 * Math.cos(b + w), Z + 21 * Math.sin(b + w)]], P)); }
          return g + tint(q.join(""), "bore") + L(G.circleOf(F, 2, 18, P, 60), { tone: "faint" }) + S(G.solidOf([[2, 7], [6, 7]], F, P), { tone: "mid" }) + S(G.solidOf([[6, 3.6], [22, 3.6]], F, P), { tone: "mid" });
        }, 1],
        ["head", () => S(k.slabOf({ x: 0, y: 24, w: 16, d: 8, r: 1 }, 0, Z + 6, P, 3, .4), { tone: "mid" }) + S(k.slabOf({ x: 9.5, y: 17, w: 6.5, d: 10, r: 1 }, Z - 6, 12, P, 3, .4), { tone: "mid" }) + D([k.iso([12, 28, Z + 6], P)], { size: .7 }) + part.cable(P, [[8, 32, 8], [8, 42, 8], [-12, 42, 5]], 1.2)],
        ["wheel", (v, o, f, a) => part.bearing(P, 22) + part.wheel(P, 36, 6 + 22 * Math.sqrt(v.J / .05), 27, a), 1],
        ["chip", () => { let g = S(k.slabOf(brd, 2, 2, P, 3), { tone: "mid" }) + D(k.corners(brd, 4).map(([x, y]) => k.iso([x, y, 4], P)), { size: .8 }); const c = { x: -96, y: 25, w: 24, d: 24, r: 1 };
          g += L(k.lineOnTop([-72, 30], [-64, 30], 4, P) + k.lineOnTop([-72, 37], [-64, 37], 4, P) + k.lineOnTop([-72, 44], [-64, 44], 4, P), { tone: "lo", free: true });
          for (let n = 0; n < 7; n++) g += S(k.slabOf({ x: c.x + 2.4 + n * 3, y: c.y + c.d, w: 1.2, d: 2.4, r: 0 }, 4, 1, P, 1), { tone: "lo", crease: "none" }) + S(k.slabOf({ x: c.x + c.w, y: c.y + 2.4 + n * 3, w: 2.4, d: 1.2, r: 0 }, 4, 1, P, 1), { tone: "lo", crease: "none" });
          return g + S(k.slabOf(c, 4, 4, P, 2, .5), { tone: "hi" }) + L(k.ring(c.x + 4, c.y + c.d - 4, 1.2, 8, P, 12), { tone: "lo" }) + S(k.slabOf({ x: -62, y: 26, w: 48, d: 28, r: 1.5 }, 4, 3, P, 3, .4), { tone: "mid" }); }],
        ["rack", (v, o, f) => { let g = ""; for (let n = 0; n < 12; n++) { const q = f - 11 + n, y = q < 0 ? 0 : clamp(o.fb[q], 0, 1.7), x = -58 + n * 3.6; g += S(k.cylinder(x, 40, 1.35, 7, 2 + y * 24, P, 12), { tone: "hi", lit: n === 11 }); } return g + L(k.segment([-62, 46, 7 + 26], [-14, 46, 7 + 26], P), { tone: "lo", className: "refl" }) + S(k.cylinder(-61, 46, 1, 7, 27, P, 10), { tone: "mid" }) + S(k.cylinder(-15, 46, 1, 7, 27, P, 10), { tone: "mid" }); }, 1],
      ];
    },
    tags: [["motor", [-68, 0, 67], [-10, -38], "middle"], ["disc", [7, 0, 62], [2, -42], "middle"], ["wheel", [58, 0, 60], [44, -26], "start"], ["chip", [-84, 49, 4], [-26, 52], "middle"], ["rack", [-32, 46, 10], [56, 66], "middle"]],
    angle: (o, f) => o.cum[f] * o.T * 60,
  },
  p5: {
    pts: [[-150, -30, -14], [-150, 34, 0], [150, 34, -14], [150, -30, 0], [150, 0, 40], [-140, 0, 60]], az: 66,
    parts(P) {
      const B = { x: -150, y: -32, w: 300, d: 66, r: 6 }, x0 = o => 122 - 60 * U - o.D * U, U = .8, tgt = 122 - 60 * U, z = 22;
      this.map = { U, tgt };
      return [
        ["base", () => part.base(P, B, 9, 5) + part.strip(P, -92, 226, 24, 4, 5)],
        ["zone", (v, o) => { const a = tgt - v.D * U, b = Math.min(a + o.need * U, 124); return `<g class="zone">${S(k.slabOf({ x: a, y: 13, w: Math.max(1, b - a), d: 7, r: 1 }, 0, 1.4, P, 2), { tone: "mid" })}</g>`; }],
        ["rail", () => S(k.slabOf({ x: -92, y: -22, w: 226, d: 6, r: 1 }, 0, 6, P, 3, .4), { tone: "mid" }) + D([-80, -40, 0, 40, 80, 120].map(x => k.iso([x, -19, 6], P)), { size: .5 })],
        ["motor", () => part.motor(P, -146, { s: .62, z, box: true }) + S(k.slabOf({ x: -98, y: -14, w: 8, d: 28, r: 1.5 }, 0, 34, P, 3, .5), { tone: "mid" }) + S(k.slabOf({ x: 128, y: -14, w: 9, d: 28, r: 1.5 }, 0, 34, P, 3, .5), { tone: "mid" })],
        ["screw", (v, o, f) => S(G.solidOf([[0, 3], [218, 3]], X(-90, z), P), { tone: "mid", inner: k.fadedSvg(Array.from({ length: 54 }, (_, n) => ({ d: G.arcOf(X(-90, z), 2 + ((n * 4 + o.pos[f] * .5) % 214), 3, P), alpha: .8 })), { tone: "lo" }) }), 1],
        ["target", () => S(k.cylinder(tgt, 29, 1.4, 0, 46, P, 14), { tone: "hi", lit: true }) + S(k.slabOf({ x: tgt - .5, y: 14, w: 1, d: 15, r: 0 }, 38, 8, P, 1), { tone: "hi", lit: true })],
        ["table", (v, o, f) => { const c = tgt - v.D * U + o.pos[f] * U; const T = { x: c - 15, y: -25, w: 30, d: 40, r: 2.5 };
          return S(k.slabOf({ x: c - 9, y: -9, w: 18, d: 18, r: 2 }, z - 8, 13, P, 3, .4), { tone: "mid" }) + S(k.slabOf(T, z + 5, 6, P, 4, .7), { tone: "hi", lit: true }) + L([-6, 4].map(y => k.lineOnTop([c - 15, y - 4], [c + 15, y - 4], z + 11, P)).join(""), { tone: "lo" }) + D(k.corners(T, 4).map(([x, y]) => k.iso([x, y, z + 11], P)), { size: .6 }) + L(k.segment([c, 15, z + 5], [c, 15, z + 11], P), { tone: "lit" }); }, 1],
        ["stop", () => S(k.slabOf({ x: 124, y: -28, w: 5, d: 52, r: 1 }, 0, 16, P, 3, .4), { tone: "mid" })],
      ];
    },
    tags: [["motor", [-128, 0, 36], [4, -52], "middle"], ["table", null, [0, -46], "middle"], ["zone", null, [-14, 58], "middle"], ["target", [74, 29, 0], [52, 50], "start"]],
    angle: () => 0,
  },
  p6: {
    pts: [[-70, -46, -16], [-70, 74, 0], [56, 74, -16], [56, -46, 0], [30, 60, 100], [30, -30, 108], [30, 66, -10]], az: 26, head: 62,
    parts(P) {
      const B = { x: -72, y: -48, w: 116, d: 128, r: 7 }, z = 62, len = 56;
      const rot = (y, h, a) => [y * Math.cos(a) - h * Math.sin(a), y * Math.sin(a) + h * Math.cos(a)];
      return [
        ["base", () => part.base(P, B) + part.plate(P, -62, 50)],
        ["motor", () => { let g = S(k.slabOf({ x: -58, y: -20, w: 62, d: 40, r: 3 }, 0, 38, P, 4, .8), { tone: "mid", inner: L(k.sideSeam({ x: -58, y: -20, w: 62, d: 40, r: 3 }, 6, P, 4) + k.sideSeam({ x: -58, y: -20, w: 62, d: 40, r: 3 }, 32, P, 4), { tone: "faint" }) }); return g + part.motor(P, -56, { z, box: true }).replace(/^/, ""); }],
        ["scale", () => { // graduated sector behind the arm
          const x = 8, q = [], a0 = -.5, a1 = .3, F = X(x, z); for (let n = 0; n <= 24; n++) { const a = lerp(a0, a1, n / 24); q.push([72 * Math.cos(a), 72 * Math.sin(a)]); } for (let n = 24; n >= 0; n--) { const a = lerp(a0, a1, n / 24); q.push([58 * Math.cos(a), 58 * Math.sin(a)]); }
          const pt = (r, a, s = 3) => G.pointOf(F, s, r, a); let g = S(k.slabOf({ x: x - 1, y: 60, w: 5, d: 8, r: 1 }, 0, z - 24, P, 2, .3), { tone: "mid" });
          g += tint(poly(q.map(([y, h]) => [x, y, z + h]), P), "sector") + tint(poly(q.map(([y, h]) => [x + 3, y, z + h]), P), "sector");
          let t = "", T = ""; for (let n = -12; n <= 7; n++) { const a = n * .04; if (n % 4 === 0) T += k.segment(pt(58, a), pt(65, a), P); else t += k.segment(pt(58, a), pt(61.5, a), P); }
          const arc = r => poly(Array.from({ length: 25 }, (_, n) => pt(r, lerp(a0, a1, n / 24))), P, false);
          return g + L(arc(61.5) + arc(65), { tone: "faint" }) + L(t, { tone: "lo" }) + L(T, { tone: "mid" }) + L(k.segment(pt(58, 0), pt(72, 0), P), { tone: "hi", className: "refl" }); }],
        ["arm", (v, o, f) => { const a = -clamp(o.th[f] * .04, -.5, .5), x = 14, F = X(x, z); const bar = [[-16, -4], [-14, -5.5], [len, -2.6], [len, 2.6], [-14, 5.5], [-16, 4]].map(([y, h]) => rot(y, h, a));
          let g = part.shaft(P, 4, 14, 4.2, z) + S(G.prismOf(F, bar, 0, 5, P), { tone: "hi", lit: true }) + S(G.solidOf([[5, 8], [9, 8]], F, P), { tone: "mid" }) + D(G.dotsOf(F, 9, 5.6, 4, P, { all: true, phase: a }), { size: .6 }) + S(G.solidOf([[9, 4], [12, 3.6]], F, P), { tone: "mid" });
          const tip = rot(len + 14, 0, a), root = rot(len, 0, a); g += L(k.segment([x + 5, root[0], z + root[1]], [x + 5, tip[0], z + tip[1]], P), { tone: "lit", className: "mark", free: true }); return g; }, 1],
        ["load", (v, o, f) => { const a = -clamp(o.th[f] * .04, -.5, .5), x = 14, n = v.TL / 1.25, e = rot(len - 6, 0, a), y = e[0], h = z + e[1], b = h - 46;
          return S(G.solidOf([[5, 2.2], [9, 2.2]], X(x, h, y), P), { tone: "mid" }) + L(k.segment([x + 7, y, h - 2], [x + 7, y, b + 4], P), { tone: "hi" }) + S(k.cylinder(x + 7, y, 11, b - 2, 2, P, 36), { tone: "mid" }) + part.weights(P, x + 7, y, b, n, 10, 3) + L(k.segment([x + 7, y, b + n * 3], [x + 7, y, h - 3], P), { tone: "hi" }); }, 1],
      ];
    },
    tags: [["motor", [-28, 0, 95], [10, -30], "middle"], ["arm", [16, -4, 66], [66, -40], "start"], ["scale", [11, 66, 84], [-52, -36], "middle"], ["load", [32, 50, 20], [44, 52], "start"]],
    angle: () => 0,
  },
  p7: {
    pts: [[-150, -30, -14], [-150, 44, 0], [150, 44, -14], [150, -30, 0], [120, 0, 92]], az: 62,
    parts(P) {
      const B = { x: -150, y: -30, w: 292, d: 74, r: 6 }, x0 = -124, len = 210, H = t => 8 + t * 4;
      this.map = { x0, len, H }; const xt = (o, t) => x0 + clamp(t / (6 * o.h), 0, 1.1) * len;
      return [
        ["base", () => part.base(P, B, 9, 5) + part.strip(P, -128, 220, -28, 7, 5) + S(k.slabOf({ x: -138, y: 24, w: 252, d: 5, r: 1 }, 0, 3.4, P, 3, .4), { tone: "mid" }) + S(k.slabOf({ x: -138, y: 35, w: 252, d: 5, r: 1 }, 0, 3.4, P, 3, .4), { tone: "mid" })],
        ["pegs", (v, o) => o.y.map((y, n) => { const x = x0 + len * n / 6; return S(k.cylinder(x, -8, 5.5, 0, 3, P, 24), { tone: "mid" }) + S(k.cylinder(x, -8, 2.4, 3, H(y) - 5, P, 16), { tone: n === 3 ? "hi" : "mid", crease: "none", lit: n === 3 }) + S(k.cylinder(x, -8, 3.6, H(y) - 3, 2.6, P, 20), { tone: "mid" }); }).join("")],
        ["track", (v, o) => { const N = 180, top = []; for (let n = 0; n <= N; n++) { const t = 6 * o.h * n / N; if (v.mode === 0 && n && Math.floor(t / o.h + 1e-9) !== Math.floor((t - 6 * o.h / N) / o.h + 1e-9)) top.push([x0 + len * n / N, H(top.y)]); top.y = o.ref(t); top.push([x0 + len * n / N, H(top.y)]); }
          const a = -4, b = 5; return `<g class="band"><path class="bt" d="${poly([...top.map(([x, z]) => [x, a, z]), ...[...top].reverse().map(([x, z]) => [x, b, z])], P)}"/><path class="bs" d="${poly([...top.map(([x, z]) => [x, b, z]), ...[...top].reverse().map(([x, z]) => [x, b, z - 2.4])], P)}"/></g>`; }],
        ["cart", (v, o, f) => { const x = xt(o, o.t[f]), h = H(o.th[f]) + 1.6;
          return S(k.slabOf({ x: x - 11, y: 20, w: 22, d: 24, r: 2 }, 3.4, 7, P, 3, .5), { tone: "mid" }) + D([[x - 8, 23], [x + 8, 23], [x - 8, 41], [x + 8, 41]].map(([a, b]) => k.iso([a, b, 10.4], P)), { size: .5 }) + S(k.slabOf({ x: x - 3, y: 25, w: 6, d: 5, r: .8 }, 10.4, 78, P, 2, .3), { tone: "mid" }) + S(k.cylinder(x, 27.5, 6, 88.4, 7, P, 28), { tone: "mid" }) +
            S(k.slabOf({ x: x - 1.6, y: 2, w: 3.2, d: 22, r: .6 }, h - 1, 3, P, 2), { tone: "hi", lit: true }) + S(k.slabOf({ x: x - 5, y: 23, w: 10, d: 9, r: 1 }, h - 4, 9, P, 3, .4), { tone: "hi", lit: true }); }, 1],
        ["dial", () => part.dial(P, 126, 14, 0, 15)],
        ["dial", (v, o, f) => part.needle(P, 126, 14, 0, 15, o.q[f] / (o.scale || 1), "ndl trq"), 1],
      ];
    },
    tags: [["pegs", null, [0, 0], "middle"], ["track", [30, 0, 72], [-34, -40], "middle"], ["cart", null, [0, -26], "middle"], ["dial", [126, 14, 6], [24, -52], "middle"]],
    angle: () => 0,
  },
  p8: {
    pts: pts({ x: -122, y: -50, w: 246, d: 100, r: 7 }, [[100, 0, 70], [-90, 0, 64]]), az: 54,
    parts(P) {
      const B = { x: -122, y: -50, w: 246, d: 100, r: 7 }, R = J => 15 + 17 * Math.pow(J / .003, .3), tw = (o, f) => clamp(o.tw[f] * 4, -1.3, 1.3);
      return [
        ["base", () => part.base(P, B) + part.strip(P, -106, 206, 38) + part.plate(P, 84, -44)],
        ["motor", () => part.motor(P, -114, { s: .95 })],
        ["wheelM", (v, o, f, a) => part.shaft(P, -58, -48) + part.wheel(P, -48, 10, R(.0007), a + tw(o, f) / 2, { hub: 8 }), 1],
        ["shaft", (v, o, f, a) => { const r = 2.6 + 5.2 * Math.pow(v.KK / 40000, .25), F = X(-34), len = 78, q = tw(o, f); return S(G.solidOf([[0, r], [len, r]], F, P), { tone: "hi", lit: true, inner: k.fadedSvg(G.ribsOf(F, 0, len, r, 8, P, { phase: a + q / 2, twist: -q, fade: [.02, .3] }), { tone: "hi" }) }); }, 1],
        ["wheelL", (v, o, f, a) => part.bearing(P, 34) + part.shaft(P, 42, 50) + part.wheel(P, 50, 12, R(v.JL), a - tw(o, f) / 2), 1],
        ["sensor", () => S(G.solidOf([[0, 11], [2, 12], [14, 12], [16, 9]], X(74), P), { tone: "mid" }) + S(k.slabOf({ x: 76, y: -7, w: 12, d: 14, r: 1 }, 0, 24, P, 2, .3), { tone: "mid" }) + part.cable(P, [[84, 12, 30], [84, 26, 30], [84, 26, 2], [84, 34, 2]], 1.3)],
      ];
    },
    tags: [["motor", [-90, 0, 60], [-40, -34], "middle"], ["wheelM", [-43, 0, 57], [44, -40], "middle"], ["shaft", [2, 4, 34], [-14, 78], "middle"], ["wheelL", [58, 0, 62], [6, -44], "middle"], ["sensor", [84, 12, 34], [50, 14], "start"]],
    angle: (o, f) => o.cum[f] * 60,
  },
};
const fl2 = 2.4;
// the two vertical silhouette edges of an upright cylinder
function sides(x, y, r, z0, z1, P) { const [a, b] = k.towardViewer(P); return k.segment([x - b * r, y + a * r, z0], [x - b * r, y + a * r, z1], P) + k.segment([x + b * r, y - a * r, z0], [x + b * r, y - a * r, z1], P); }

class Figure {
  constructor(host, id, narrow) {
    this.id = id; this.def = FIG[id]; this.W = narrow ? 430 : 640; this.H = narrow ? 325 : 375;
    this.P = k.fitProjection(this.def.pts, this.W, this.H, { pad: narrow ? 28 : 44, headroom: (this.def.head || 36) * (narrow ? .8 : 1), azimuth: this.def.az });
    this.narrow = narrow; this.parts = this.def.parts(this.P);
    host.innerHTML = `<svg class="iso-svg" viewBox="0 0 ${this.W} ${this.H}" role="img" aria-label="">${this.parts.map(([n]) => `<g data-part="${n}"></g>`).join("")}<g class="tags"></g></svg>`;
    this.svg = host.firstChild; this.g = [...this.svg.querySelectorAll("[data-part]")]; this.tagG = this.svg.querySelector(".tags"); this.cache = {};
  }
  set(v, o, labels, title) { this.v = v; this.o = o; this.svg.setAttribute("aria-label", title); this.labels = labels; this.parts.forEach(([, draw, live], n) => { if (!live) this.put(n, draw(v, o)); }); this.placed = false; }
  put(n, s) { if (this.cache[n] !== s) { this.cache[n] = s; this.g[n].innerHTML = s; } }
  frame(f, values) {
    const { v, o, def } = this, a = def.angle(o, f); this.parts.forEach(([, draw, live], n) => { if (live) this.put(n, draw(v, o, f, a)); });
    const s = this.narrow ? .8 : 1, fs = this.narrow ? 14.5 : 13;
    this.tagG.innerHTML = def.tags.map(([n, at, [dx, dy], anchor]) => {
      if (!this.labels[n]) return "";
      let p = at;
      if (this.id === "p5") { const { U, tgt } = def.map; if (n === "table") p = [tgt - v.D * U + o.pos[f] * U, 0, 33]; if (n === "zone") p = [tgt - v.D * U + Math.min(o.need * U, 124 - tgt + v.D * U) / 2, 20, 1]; }
      if (this.id === "p7") { const { x0, len, H } = def.map; if (n === "cart") p = [x0 + clamp(o.t[f] / (6 * o.h), 0, 1.1) * len, 27, 95]; if (n === "pegs") return ""; }
      const [x, y] = k.iso(p, this.P), tx = clamp(x + dx * s, anchor === "middle" ? 52 : 4, this.W - (anchor === "middle" ? 52 : 92)), ty = clamp(y + dy * s, 30, this.H - 22), up = ty < y;
      return `<g class="tag"><path d="M${x.toFixed(1)} ${y.toFixed(1)}L${tx.toFixed(1)} ${(up ? ty + 5 : ty - fs - 1).toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.8"/><text x="${tx.toFixed(1)}" y="${(up ? ty - fs - 1 : ty).toFixed(1)}" text-anchor="${anchor}" font-size="${fs}">${this.labels[n]}<tspan x="${tx.toFixed(1)}" dy="${fs + 1}" class="${values[n]?.[1] || ""}">${values[n]?.[0] || ""}</tspan></text></g>`;
    }).join("");
  }
}
