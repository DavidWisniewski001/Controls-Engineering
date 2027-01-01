// Isometric figures. k is the anatomy kit, G its lathe module.
// Each figure: { svg: static markup with <g data-l="name"> layers, draw(root, values, out, clock) }.
const FIG = (() => {
  const W = 640, H = 380;
  const S = k.solidSvg, L = k.lineSvg, D = k.dotsSvg;
  const layer = (n, html = "") => `<g data-l="${n}">${html}</g>`;
  const put = (root, n, html) => { const g = root.querySelector(`[data-l="${n}"]`); if (g._h !== html) { g.innerHTML = html; g._h = html; } };
  const shift = (root, n, P, by) => root.querySelector(`[data-l="${n}"]`).setAttribute("transform", k.translateAlong(P, by));
  const wrap = (label, body, view) => k.figureSvg({ width: W, height: H, label, body }).replace(/viewBox="[^"]*"/, `viewBox="${view}"`);
  const lim = (x, a, b) => Math.min(b, Math.max(a, x));
  const box = (P, x, y, z, w, d, h, o = {}) => S(k.slabOf({ x, y, w, d, r: o.r ?? 1.5 }, z, h, P, 4, o.b ?? 0.5), o);
  const can = (P, x, y, z, r, h, o = {}) => S(k.cylinder(x, y, r, z, h, P, o.n ?? 28, o.b ?? 0), o);
  const screws = (P, pts, z, r = 2) => L(pts.map(([x, y]) => k.ring(x, y, r, z, P, 14)).join(""), { tone: "lo" }) + D(pts.map(([x, y]) => k.iso([x, y, z], P)), { size: 0.7 });
  const text = (P, at, z, s, o = {}) => k.faceTextSvg(k.topMatrix(at, z, P, "x"), s, { size: 7, tone: "mid", ...o });

  // Base plate on feet, with groove, corner screws and a maker's label plate
  function base(P, B, h = 12, label = [B.x + B.w - 52, B.y + 10]) {
    const by = [...k.corners(B, 18)].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
    let s = `<path class="iso-halo" d="${k.haloOf(B, -h - 6, h, P)}"/>`;
    for (const [x, y] of by) s += can(P, x, y, -h - 6, 8, 2, { tone: "lo" }) + can(P, x, y, -h - 4, 6, 4, { tone: "mid" });
    s += S(k.slabOf(B, -h, h, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(B, -h + 3, P, 8), { tone: "faint" }) });
    s += L(k.planOutline(k.insetPlan(B, 4.5), 0, P), { tone: "lo" }) + screws(P, k.corners(B, 11), 0, 2.6);
    if (label) {
      const q = { x: label[0], y: label[1], w: 34, d: 13, r: 2 };
      s += S(k.slabOf(q, 0, 0.8, P, 4), { tone: "mid" }) + L(k.planOutline(k.insetPlan(q, 1.6), 0.8, P), { tone: "faint" });
      s += L([[6, 24, 4], [6, 28, 6.5], [6, 18, 9]].map(([a, b, y]) => k.lineOnTop([q.x + a, q.y + y], [q.x + b, q.y + y], 0.8, P)).join(""), { tone: "lo", free: true });
    }
    return s;
  }
  function ruler(P, x, y, w, step, every, d = 8) {
    const t = k.topTicks(x + 4, x + w - 4, step, every, y + 0.8, 0.8, [2.4, 4.6], P);
    return S(k.slabOf({ x, y, w, d, r: 1 }, 0, 0.8, P, 3), { tone: "lo", crease: "none" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" });
  }
  const knob = (P, x, y, z, r = 5, h = 4) => can(P, x, y, z, r, h) + L(k.knurl(x, y, r, z, z + h, 26, P), { tone: "lo" }) + L(k.lineOnTop([x, y], [x + r, y], z + h, P), { tone: "hi" }) + D([k.iso([x, y, z + h], P)], { size: 0.7, tone: "hi" });

  // ---------------------------------------------------------------- 1. air track
  const track = (() => {
    const B = { x: -156, y: -52, w: 312, d: 128, r: 9 }, V = 9, ROW = [36, 56];
    const P = k.fitProjection([...k.boxCorners(B, -18, 0), [-150, -40, 62], [60, -10, 62]], W, 318, { pad: 16, azimuth: 58, elevation: 33 });
    let s = base(P, B, 12, [104, -44]);
    // blower: feeds the hollow beam
    s += box(P, -148, -46, 0, 44, 25, 4, { tone: "lo" }) + box(P, -146, -44, 4, 40, 21, 22, { r: 3, b: 0.8 });
    s += L(k.planOutline({ x: -142, y: -40, w: 22, d: 13, r: 2 }, 26, P), { tone: "faint" }) + knob(P, -113, -33, 26, 4.4, 4);
    s += L([-139, -134, -129, -124].map((x) => k.lineOnTop([x, -40], [x, -27], 26, P)).join(""), { tone: "lo" });
    s += box(P, -132, -23, 8, 12, 9, 9, { tone: "mid", r: 1 });
    // beam on three saddles
    for (const x of [-122, -8, 106]) s += box(P, x, -20, 0, 16, 40, 5, { tone: "mid", r: 2 }) + screws(P, [[x + 8, -16.5], [x + 8, 16.5]], 5, 1.5);
    s += box(P, -140, -12, 5, 280, 24, 13, { tone: "mid", r: 1 });
    s += L(k.lineOnTop([-140, -5], [140, -5], 18, P) + k.lineOnTop([-140, 5], [140, 5], 18, P), { tone: "faint" });
    s += L(k.segment([-140, 12, 11], [140, 12, 11], P), { tone: "faint" });
    const holes = [];
    for (let x = -132; x <= 132; x += 8) holes.push(k.iso([x, 0, 18], P), k.iso([x + 4, -8.5, 18], P), k.iso([x + 4, 8.5, 18], P));
    s += D(holes, { size: 0.75, tone: "mid" });
    // end stops
    s += box(P, -146, -14, 0, 7, 28, 33, { r: 1.2 }) + screws(P, [[-142.5, -9], [-142.5, 9]], 33, 1.4);
    s += L(k.coil(-139, -131, [0, 26], 3.6, 3, "x", P).back, { tone: "lo" }) + L(k.coil(-139, -131, [0, 26], 3.6, 3, "x", P).front, { tone: "mid" });
    const stop2 = L(k.coil(131, 139, [0, 26], 3.6, 3, "x", P).back, { tone: "lo" }) + L(k.coil(131, 139, [0, 26], 3.6, 3, "x", P).front, { tone: "mid" }) + box(P, 139, -14, 0, 7, 28, 33, { r: 1.2 }) + screws(P, [[142.5, -9], [142.5, 9]], 33, 1.4);
    // two velocity scales on the deck, zero in the middle
    let g = "";
    ROW.forEach((y, i) => {
      g += S(k.slabOf({ x: -138, y: y - 6, w: 276, d: 13, r: 1.4 }, 0, 2.4, P, 3), { tone: "mid" });
      const t = k.topTicks(-126, 126, V, 5, y - 5.4, 2.4, [2.4, 2.4], P);
      const majors = [-10, -5, 0, 5, 10].map((v) => k.lineOnTop([v * V, y - 6], [v * V, y - 1], 2.4, P)).join("");
      g += L(t.minor + t.major, { tone: "lo" }) + L(majors, { tone: "hi" });
      g += L(k.lineOnTop([-138, y + 2.6], [138, y + 2.6], 2.4, P), { tone: "faint" });
      g += D([k.iso([134, y, 2.4], P)], { size: 0.7 }) + text(P, [-136, y + 4], 2.4, String(i + 1), { size: 9, tone: "hi" });
    });
    const HL = 19;
    function cart(m, square) {
      const half = 17;
      let c = box(P, -half, -17, 9, half * 2, 5, 11, { r: 1 });
      c += S(k.slabOf({ x: -half, y: -17, w: half * 2, d: 34, r: 2 }, 20, 4, P, 4, 0.6), { tone: "hi" });
      c += S(k.slabOf({ x: -half, y: 12, w: half * 2, d: 5, r: 1 }, 9, 11, P, 3), { tone: "hi" });
      c += D([-13, -4.5, 4.5, 13].map((x) => k.iso([x, 17, 14], P)), { size: 0.7 });
      c += screws(P, [[-13.5, -13], [13.5, -13], [-13.5, 13], [13.5, 13]], 24, 1.4);
      const side = square ? -1 : 1; // spring bumper faces the other cart
      const bump = box(P, side > 0 ? 17 : -19, -4, 14, 2, 8, 7, { r: 0.6, b: 0 });
      let z = 24;
      let pile = can(P, 0, 0, z, 3, 1.6);
      z += 1.6;
      for (let left = m; left > 0.01; left -= 1) {
        const h = 3 * Math.min(1, left);
        pile += square ? S(k.slabOf({ x: -10, y: -10, w: 20, d: 20, r: 2 }, z, h, P, 4), { tone: "hi", crease: "lo" }) : S(k.cylinder(0, 0, 11, z, h, P, 32), { tone: "hi", crease: "lo" });
        z += h;
      }
      pile += can(P, 0, 0, z, 1.8, 4, { n: 14 }) + can(P, 0, 0, z + 4, 3, 2, { n: 18 }) + L(k.knurl(0, 0, 3, z + 4, z + 6, 14, P), { tone: "lo" });
      return side > 0 ? c + bump + pile : bump + c + pile;
    }
    const pointer = (v, y, lit) => {
      const x = lim(v * V, -122, 122);
      return lit
        ? S(k.slabOf({ x: x - 3, y: y - 2.5, w: 6, d: 10, r: 1 }, 2.4, 7, P, 3, 0.4), { lit: true, className: "pin" }) + L(k.lineOnTop([x, y - 2.5], [x, y + 7.5], 9.4, P), { tone: "lit" })
        : S(k.slabOf({ x: x - 3, y: y - 0.5, w: 6, d: 7, r: 1 }, 2.4, 2.4, P, 3), { tone: "mid" });
    };
    return {
      dur: 4.4,
      svg: wrap("Two carts on an air track. A blower feeds a drilled beam. Weights stacked on each cart show its mass. Two scales on the deck carry a flat marker for the starting velocity and a tall marker for the final velocity of each cart.", [s, layer("c1"), layer("c2"), stop2, g, layer("ptr")], "80 44 480 272"),
      draw(root, v, o, t) {
        put(root, "c1", cart(v.m1, false)); put(root, "c2", cart(v.m2, true));
        put(root, "ptr", pointer(v.v1, ROW[0], false) + pointer(v.v2, ROW[1], false) + pointer(o.v1f, ROW[0], true) + pointer(o.v2f, ROW[1], true));
        const HIT = 1.8, vm = Math.max(Math.abs(v.v1), Math.abs(v.v2), Math.abs(o.v1f), Math.abs(o.v2f), 0.01);
        const q = 92 / vm / HIT;
        let x1, x2;
        if (o.meet) {
          const u = lim(t, 0, HIT * 2) - HIT;
          x1 = -HL + (u < 0 ? v.v1 : o.v1f) * u * q; x2 = HL + (u < 0 ? v.v2 : o.v2f) * u * q;
        } else { // they never touch: both just keep going
          const u = lim(t, 0, HIT * 2) / 2;
          x1 = -HL - 6 + v.v1 * u * q * 0.9; x2 = HL + 6 + v.v2 * u * q * 0.9;
        }
        shift(root, "c1", P, [lim(x1, -113, 113), 0, 0]); shift(root, "c2", P, [lim(x2, -113, 113), 0, 0]);
      },
      phase: (t, o) => (!o.meet ? "carts never meet" : t < 1.8 ? "before" : "after"),
    };
  })();

  // ---------------------------------------------------------------- 2. shelf of cartons
  const shelf = (() => {
    const B = { x: -172, y: -40, w: 344, d: 92, r: 9 }, HZ = 0.112, TH = 1.2, LX = (i) => -140 + i * 77;
    const P = k.fitProjection([...k.boxCorners(B, -18, 0), [-160, -26, 130]], W, 340, { pad: 14, azimuth: 62, elevation: 28 });
    let s = base(P, B, 12, null);
    // price mast at the left end
    s += box(P, -166, -34, 0, 20, 20, 5, { r: 2 }) + screws(P, [[-162, -30], [-150, -18]], 5, 1.5) + box(P, -160, -28, 5, 9, 9, 121, { r: 0.6 });
    let a = "", b = "";
    for (let p = 0; p <= 1000; p += 100) { const z = 8 + p * HZ; (p % 500 ? (a += k.segment([-160, -19, z], [-156, -19, z], P)) : (b += k.segment([-160, -19, z], [-151, -19, z], P))); }
    s += L(a, { tone: "lo" }) + L(b, { tone: "hi" });
    s += box(P, -161.5, -29.5, 126, 12, 12, 3, { r: 1 });
    // back rail ties the lanes together
    s += box(P, -150, -30, 0, 316, 4, 5, { tone: "lo", r: 0.8 });
    let pal = "";
    for (let i = 0; i < 4; i++) {
      const x = LX(i);
      for (const y of [-22, -3, 16]) pal += box(P, x - 2, y, 0, 74, 6, 3, { tone: "lo", r: 0.6, b: 0 });
      for (let j = 0; j < 9; j++) pal += box(P, x - 2 + j * 8.4, -24, 3, 6.8, 48, 2.4, { tone: "mid", r: 0.5, b: 0 });
      pal += D([-19, 0, 19].flatMap((y) => [0, 8].map((j) => k.iso([x + 1.4 + j * 8.4, y, 5.4], P))), { size: 0.6 });
    }
    for (let i = 0; i < 4; i++) pal += text(P, [LX(i) + 32, 36.5], 0, String(i + 1), { size: 11, tone: "hi" });
    s += pal + ruler(P, -146, 40, 310, 6, 5, 6);
    function lane(i, n, p, c, on) {
      const x = LX(i), z = 5.4, h = Math.max(0.6, p * HZ), w = n * TH, y0 = -18, d = 34;
      let g = "";
      if (n > 0) {
        let lines = "";
        for (let j = 1; j < n; j++) lines += k.segment([x + j * TH, y0 + d, z], [x + j * TH, y0 + d, z + h], P) + k.lineOnTop([x + j * TH, y0], [x + j * TH, y0 + d], z + h, P);
        const hc = Math.min(h, c * HZ);
        const seam = c < p && c > 0 ? L(k.segment([x, y0 + d, z + hc], [x + w, y0 + d, z + hc], P) + k.segment([x + w, y0, z + hc], [x + w, y0 + d, z + hc], P), { tone: "hi" }) : "";
        const tape = k.lineOnTop([x, -1], [x + w, -1], z + h, P);
        const gain = c < p ? `<path class="gain" d="${k.pathOf([[x, y0 + d, z + hc], [x + w, y0 + d, z + hc], [x + w, y0 + d, z + h], [x, y0 + d, z + h]].map((q) => k.iso(q, P)), true)}"/>` : "";
        g += S(k.slabOf({ x, y: y0, w, d, r: 0 }, z, h, P, 1), { tone: "hi", crease: "lo", lit: on, inner: gain + L(lines, { tone: "lo" }) + L(tape, { tone: "faint" }) + seam });
      }
      // cost gauge: a bar across the lane, set at the cost
      const zc = z + c * HZ, yb = 21;
      g += box(P, x - 3.4, yb - 0.5, 0, 4, 5, 4, { r: 0.8, b: 0 }) + box(P, x + 71, yb - 0.5, 0, 4, 5, 4, { r: 0.8, b: 0 });
      g += box(P, x - 2.6, yb + 0.6, 4, 2.4, 2.8, Math.max(1, zc - 2), { r: 0.5, b: 0 }) + box(P, x + 71.8, yb + 0.6, 4, 2.4, 2.8, Math.max(1, zc - 2), { r: 0.5, b: 0 });
      g += box(P, x - 4, yb, zc, 80, 4, 1.8, { r: 0.6, b: 0, tone: on ? "hi" : "mid" });
      g += D([k.iso([x - 1.4, yb + 2, zc + 1.8], P), k.iso([x + 73, yb + 2, zc + 1.8], P)], { size: 0.7 });
      return g;
    }
    return {
      svg: wrap("Four pallets of cartons on a long base. Every thin carton is one bedroom set sold, as tall as its price. A bar across each pallet stands at the cost, and the tinted part of the cartons above the bar is profit.", [s, layer("lanes")], "78 3 484 334"),
      draw(root, v) { put(root, "lanes", [0, 1, 2, 3].map((i) => lane(i, v.N[i], v.P[i], v.C[i], i === v.i)).join("")); },
    };
  })();

  // ---------------------------------------------------------------- 3. water model of the circuit
  const water = (() => {
    const B = { x: -146, y: -50, w: 292, d: 160, r: 9 }, Z0 = 16, VZ = 8.6, X = { a: -104, c: 0, b: 104 }, RB = 13, GY = 82;
    const P = k.fitProjection([...k.boxCorners(B, -18, 0), [-104, -24, Z0 + 12 * VZ + 26], [104, -24, Z0 + 12 * VZ + 12]], W, 356, { pad: 14, azimuth: 60, elevation: 30 });
    const zOf = (u) => Z0 + u * VZ;
    let s = base(P, B, 12, [-20, -44]);
    // return channels cut in the deck, ground sump back to both pumps
    const ch = [{ x: X.a - 4, y: GY - 4, w: X.b - X.a + 8, d: 8, r: 3 }, { x: X.a - 4, y: 14, w: 8, d: GY - 10, r: 3 }, { x: X.b - 4, y: 14, w: 8, d: GY - 10, r: 3 }];
    s += L(k.onTop([[X.a - 4, 14], [X.a - 4, GY + 4], [X.b + 4, GY + 4], [X.b + 4, 14], [X.b - 4, 14], [X.b - 4, GY - 4], [X.a + 4, GY - 4], [X.a + 4, 14]], 0, P, true), { tone: "mid" });
    s += L(k.onTop([[X.a, 16], [X.a, GY], [X.b, GY], [X.b, 16]], 0, P), { tone: "lo", flow: true, free: true });
    s += text(P, [X.a + 20, 30], 0, "v1", { size: 12, tone: "hi" }) + text(P, [X.c + 14, 34], 0, "v3", { size: 12, tone: "hi" }) + text(P, [X.b - 32, 34], 0, "v2", { size: 12, tone: "hi" }) + text(P, [26, GY - 10], 0, "0 V", { size: 12, tone: "hi" });
    function mast(x, top) { // scale post behind each basin
      let m = box(P, x - 9, -36, 0, 18, 18, 5, { r: 2 }) + screws(P, [[x - 5.5, -32], [x + 5.5, -22]], 5, 1.3) + box(P, x - 4, -31, 5, 8, 7, top - 5, { r: 0.6 });
      let lo = "", hi = "";
      for (let u = 0; u <= 12; u++) { const z = zOf(u); const l = k.segment([x - 4, -24, z], [x + (u % 6 ? -0.5 : 4), -24, z], P); u % 6 ? (lo += l) : (hi += l); }
      return m + L(lo, { tone: "lo" }) + L(hi, { tone: "hi" }) + box(P, x - 5, -32, top, 10, 9, 2.4, { r: 1 });
    }
    function pump(x) {
      return box(P, x - 17, -14, 0, 34, 28, 4, { tone: "lo", r: 3 }) + box(P, x - 15, -12, 4, 30, 24, 11, { r: 3, b: 0.8 }) + L(k.planOutline({ x: x - 12, y: -9, w: 24, d: 18, r: 2 }, 15, P), { tone: "faint" })
        + D([k.iso([x - 11, 12, 9], P), k.iso([x - 7, 12, 9], P), k.iso([x - 3, 12, 9], P)], { size: 0.8 });
    }
    function basin(x, y, z, lit, foot) {
      let g = foot;
      g += can(P, x, y, z - 9, RB - 5, 3, { n: 26 }) + S(k.cylinder(x, y, RB, z - 6, 10, P, 40, 0.6), { tone: "hi", crease: "lo", lit });
      g += L(k.sideArc(x, y, RB, z - 2.5, P), { tone: "faint" });
      g += `<path class="pool" d="${k.ring(x, y, RB - 2.4, z + 4, P, 40)}"/>` + L(k.ring(x, y, RB - 2.4, z + 4, P, 40), { tone: "mid" });
      return g;
    }
    const riser = (x, y, z, r = 3) => (z > 16 ? can(P, x, y, 15, r, z - 9 - 15, { n: 18, crease: "none" }) + (z > 45 ? L(k.sideArc(x, y, r, 30, P, 12), { tone: "lo" }) : "") : "");
    const arm = (x, z) => box(P, x - 2.5, -26, z - 6, 5, 14, 5, { r: 0.8, b: 0 });
    function pipe(a, b, r) { // a, b: basin centres; ends sit on the basin walls
      const f = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / f, (b[1] - a[1]) / f];
      const p = [a[0] + u[0] * RB, a[1] + u[1] * RB, a[2]], q = [b[0] - u[0] * RB, b[1] - u[1] * RB, b[2]];
      const len = G.len3(G.sub3(q, p)), F = G.frameAlong(p, G.unit3(G.sub3(q, p)));
      const near = G.dot3(F.a, G.viewOf(P)) > 0;
      const c1 = S(G.disc(0, 4, r + 2.2, F, P), { tone: "mid" }), c2 = S(G.disc(len - 4, len, r + 2.2, F, P), { tone: "mid" });
      const body = S(G.disc(4, len - 4, r, F, P), { tone: "hi", crease: "none", inner: L([0.25, 0.5, 0.75].map((h) => G.arcOf(F, len * h, r, P)).join(""), { tone: "faint" }) });
      return { html: near ? c1 + body + c2 : c2 + body + c1, p, q, r, len };
    }
    const beads = (pp, i, t) => { // spacing 14 units; speed follows the current, sign and all
      if (Math.abs(i) < 1e-6) return "";
      const V = G.viewOf(P), gap = 14, off = (((i * 9 * t) % gap) + gap) % gap, pts = [];
      for (let q = 6 + off; q < pp.len - 5; q += gap) { const h = q / pp.len, c = G.lerp3(pp.p, pp.q, h); pts.push(k.iso(G.add3(c, G.mul3(V, pp.r)), P)); }
      return `<g class="beads">${pts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.9"/>`).join("")}</g>`;
    };
    const rOf = (R) => 5.6 * R ** -0.33;
    let keep = null;
    return {
      dur: 1e9,
      svg: wrap("A water model of the circuit. Three round basins hang on scale posts at heights equal to the node voltages. Pumps lift water to basins 1 and 2. Sloping pipes for R1, R2 and R3 join them to basin 3 in the middle and to the ground sump in front.", [s, layer("m1", mast(X.a, zOf(12) + 8)), layer("m3", mast(X.c, zOf(12) + 8)), layer("m2", mast(X.b, zOf(12) + 8)), layer("all"), layer("flow1"), layer("mid"), layer("flow2"), layer("flow3"), layer("end")], "98 14 444 340"),
      draw(root, v, o, t) {
        const A = [X.a, 0, zOf(v.Va)], C = [X.c, 0, zOf(o.v3)], Bn = [X.b, 0, zOf(v.Vb)], Gd = [0, GY, zOf(0)];
        const p1 = pipe(A, C, rOf(v.R1)), p2 = pipe(Bn, C, rOf(v.R2)), p3 = pipe(C, Gd, rOf(v.R3));
        const stand = box(P, -11, -11, 0, 22, 22, 4, { r: 3 }) + (C[2] - 9 > 5 ? can(P, 0, 0, 4, 3, C[2] - 13, { n: 18, crease: "none" }) : "");
        put(root, "all", pump(X.a) + arm(X.a, A[2]) + basin(X.a, 0, A[2], false, riser(X.a, 0, A[2])) + p1.html);
        put(root, "flow1", beads(p1, o.I1, t));
        put(root, "mid", arm(X.c, C[2]) + basin(X.c, 0, C[2], true, stand) + p2.html + pump(X.b) + arm(X.b, Bn[2]) + basin(X.b, 0, Bn[2], false, riser(X.b, 0, Bn[2])));
        put(root, "flow2", beads(p2, o.I2, t));
        put(root, "flow3", p3.html + beads(p3, o.I3, t));
        put(root, "end", box(P, -20, GY - 17, 0, 40, 34, 3, { r: 4, tone: "lo" }) + can(P, 0, GY, 3, 9, 4) + basin(0, GY, Gd[2], false, ""));
      },
    };
  })();

  // ---------------------------------------------------------------- 4. point dropper over a tray
  const tray = (() => {
    const B = { x: -112, y: -100, w: 224, d: 200, r: 10 }, HZ = 58, half = (R) => 36 + 9 * R, FL = 5;
    const P = k.fitProjection([...k.boxCorners(B, -18, 0), [-98, -80, HZ + 14], [98, 80, HZ + 14]], W, H, { pad: 16, azimuth: 45, elevation: 44 });
    let s = base(P, B, 12, null);
    const rail = (x) => box(P, x - 6, -90, 0, 12, 180, 5, { r: 1.5 }) + L(k.lineOnTop([x, -90], [x, 90], 5, P), { tone: "lo" }) + screws(P, [[x - 3, -82], [x - 3, 82], [x + 3, 0]], 5, 1.4);
    s += rail(-98);
    const dots = (list, hit) => { let d = ""; for (const [x, y] of list) d += `M${x.toFixed(1)} ${y.toFixed(1)}h.01`; return d ? `<path class="${hit ? "in" : "out"}" d="${d}"/>` : ""; };
    return {
      svg: wrap("A square tray with a round rim fixed inside it, touching all four walls. A gantry carries a drop tube over the tray and drops points at random places. Points inside the rim and outside it have different colours.", [s, layer("tray"), layer("pts"), layer("ball"), layer("rail2", rail(98)), layer("gan")], "104 54 432 320"),
      head: [0, 0, 1],
      draw(root, v, o) {
        const h = half(v.R), key = `${v.R}|${v.seed}|${o.shown}`;
        if (key !== root._k) {
          root._k = key;
          const T = { x: -h - 4, y: -h - 4, w: 2 * h + 8, d: 2 * h + 8, r: 3 };
          let g = S(k.slabOf(T, 0, FL, P, 4, 0.5), { tone: "hi" }) + L(k.planOutline(k.insetPlan(T, 4), FL, P, 1), { tone: "mid" });
          const step = h / v.R; let tk = "";
          for (let u = -Math.floor(v.R); u <= v.R; u++) tk += k.lineOnTop([u * step, h + 4], [u * step, h], FL, P) + k.lineOnTop([h + 4, u * step], [h, u * step], FL, P);
          g += L(tk, { tone: "mid" });
          const f = G.frameAlong([0, 0, FL], [0, 0, 1]);
          g += L(k.ring(0, 0, h, FL, P, 90), { tone: "hi" }) + L(k.ring(0, 0, h - 2, FL, P, 90), { tone: "lo" });
          g += D([k.iso([0, 0, FL], P)], { size: 1, tone: "hi" });
          put(root, "tray", g);
          const a = [], b = [];
          for (let i = 0; i < o.shown; i++) { const q = o.pts[i]; (q[2] ? a : b).push(k.iso([q[0] * h, q[1] * h, FL], P)); }
          root.querySelector('[data-l="pts"]').innerHTML = dots(b, false) + dots(a, true);
        }
        const [hx, hy, fall] = this.head, x = hx * h, y = hy * h;
        const leg = (lx) => box(P, lx - 5, y - 9, 5, 10, 18, 4, { r: 1.5 }) + box(P, lx - 3, y - 4, 9, 6, 8, HZ - 9, { r: 0.8, b: 0 }) + D([k.iso([lx + 3, y, 16], P), k.iso([lx + 3, y, HZ - 6], P)], { size: 0.8 });
        const car = box(P, x - 9, y - 8, HZ - 2, 18, 16, 10, { r: 2 }) + can(P, x, y, HZ - 12, 4, 10, { n: 20 }) + can(P, x, y, HZ + 8, 5, 6, { n: 24 }) + L(k.knurl(x, y, 5, HZ + 8, HZ + 14, 22, P), { tone: "lo" }) + screws(P, [[x - 6.5, y + 5], [x + 6.5, y + 5]], HZ + 8, 1.2);
        put(root, "gan", leg(-98) + leg(98) + box(P, -102, y - 6, HZ, 204, 3.4, 5, { r: 0.8, b: 0 }) + box(P, -102, y + 2.6, HZ, 204, 3.4, 5, { r: 0.8, b: 0 }) + car);
        const c = k.iso([x, y, FL + (HZ - 12 - FL) * (1 - fall)], P);
        put(root, "ball", o.shown ? `<circle class="fall ${o.last ? "in" : "out"}" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="3"/>` : "");
      },
    };
  })();

  // ---------------------------------------------------------------- 5. two spring rigs
  const spring = (() => {
    const B = { x: -152, y: -72, w: 304, d: 144, r: 9 }, SC = 170, Y = [-36, 30], ZR = 24, STOP = 0.5;
    const P = k.fitProjection([...k.boxCorners(B, -18, 0), [-140, -36, 60]], W, 330, { pad: 14, azimuth: 58, elevation: 34 });
    const s = base(P, B, 12, null);
    const post = (x, y) => box(P, x - 7, y - 14, 0, 14, 28, 5, { r: 2 }) + screws(P, [[x, y - 10.5], [x, y + 10.5]], 5, 1.4) + box(P, x - 4.5, y - 9, 5, 9, 18, 31, { r: 1.2, b: 0.6 }) + screws(P, [[x, y - 5], [x, y + 5]], 36, 1.3);
    const rig = (y) => {
      let g = box(P, -110, y - 16, 0, 220, 5, 4, { r: 1 }) + box(P, -110, y + 11, 0, 220, 5, 4, { r: 1 });
      return g + D([-100, -50, 0, 50, 100].map((x) => k.iso([x, y + 13.5, 4], P)), { size: 0.7 });
    };
    const scale = (y) => {
      const e = y + 19;
      let g = S(k.slabOf({ x: -110, y: e, w: 220, d: 10, r: 1 }, 0, 0.9, P, 3), { tone: "mid" });
      const t = k.topTicks(-85, 85, SC * 0.05, 5, e + 0.4, 0.9, [3, 5.5], P);
      return g + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" }) + L(k.lineOnTop([0, e], [0, e + 8], 0.9, P), { tone: "hi" });
    };
    function cart(m, lit, name) {
      let g = box(P, -13, -17, 4, 26, 7, 5, { r: 1, b: 0 }) + box(P, -13, 10, 4, 26, 7, 5, { r: 1, b: 0 });
      g += S(k.slabOf({ x: -14, y: -17, w: 28, d: 34, r: 2.5 }, 9, 23, P, 4, 0.7), { tone: "hi", lit, inner: L(k.sideSeam({ x: -14, y: -17, w: 28, d: 34, r: 2.5 }, 14, P, 4), { tone: "faint" }) });
      g += k.faceTextSvg(k.sideMatrix([-12, 17], 20, P, "left"), name, { size: 6.6, tone: "hi" });
      g += screws(P, [[-10.5, -13], [10.5, -13], [-10.5, 13], [10.5, 13]], 32, 1.4);
      const n = Math.max(1, Math.round(m / 0.05)), h = 2.2; let z = 32;
      for (let i = 0; i < n; i++) { g += S(k.cylinder(0, 0, 9, z, h, P, 28), { tone: "hi", crease: "lo" }); z += h; }
      g += can(P, 0, 0, z, 2.6, 3.4, { n: 16 }) + L(k.knurl(0, 0, 2.6, z, z + 3.4, 12, P), { tone: "lo" });
      return g + box(P, -1.4, 17, 10, 2.8, 9, 3, { r: 0.6, b: 0, lit }) ;
    }
    const flags = (y, x0) => [-1, 1].map((q) => box(P, q * x0 * SC - 0.9, y + 25, 0.9, 1.8, 4, 9, { r: 0.4, b: 0, tone: "mid" })).join("");
    const coil = (a, b, y, th) => { const c = k.coil(a, b, [y, ZR], 6.5, 9, "x", P, 14); return `<g class="wire" style="--w:${th}">` + L(c.back, { tone: "lo" }) + S(G.disc(0, b - a, 1.5, G.frameAlong([a, y, ZR], [1, 0, 0]), P), { tone: "mid", crease: "none" }) + L(c.front, { tone: "hi" }) + "</g>"; };
        return {
      dur: 11.5, SPEED: 0.5, STOP,
      svg: wrap("Two identical rigs, one behind the other. In each, a cart runs on rails between two springs. The back rig moves as the Euler method computes, the front rig as the Verlet method computes. Short pegs on each scale mark the starting distance.", [s, ...[0, 1].flatMap((i) => [post(-122, Y[i]) + rig(Y[i]), layer("l" + i), layer("cart" + i), layer("r" + i), post(122, Y[i]), scale(Y[i]), layer("f" + i)])], "60 32 522 296"),
      draw(root, v, o, t) {
        const n = Math.min(o.n, Math.floor(Math.min(5, t * this.SPEED) / v.dt + 1e-6));
        const th = (0.8 + v.k / 40).toFixed(2);
        if (o._stop === undefined) o._stop = o.xe.findIndex((x) => Math.abs(x) >= STOP);
        [o.xe, o.xv].forEach((xs, i) => {
          const j = i === 0 && o._stop >= 0 ? Math.min(n, o._stop) : n;
          const x = lim(xs[j], -STOP, STOP) * SC;
          put(root, "cart" + i, cart(v.m, i === 0, i ? "Verlet" : "Euler")); put(root, "f" + i, flags(Y[i], v.x0));
          put(root, "l" + i, coil(-117.5, x - 14, Y[i], th)); put(root, "r" + i, coil(x + 14, 117.5, Y[i], th));
          shift(root, "cart" + i, P, [x, Y[i], 0]);
        });
        return n;
      },
    };
  })();

  return { track, shelf, water, tray, spring };
})();
