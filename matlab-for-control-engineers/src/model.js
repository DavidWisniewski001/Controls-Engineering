// Pure maths. No drawing, no text.
export const PI = Math.PI;
export const C = (re, im = 0) => [re, im];
export const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const csub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
export const cabs = (a) => Math.hypot(a[0], a[1]);
export const carg = (a) => Math.atan2(a[1], a[0]);
export const polyval = (p, s) => p.reduce((acc, c) => cadd(cmul(acc, s), [c, 0]), [0, 0]);
export const conv = (a, b) => { const o = Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { o[i + j] += x * y; })); return o; };
export const padd = (a, b) => { const n = Math.max(a.length, b.length), o = Array(n).fill(0); a.forEach((x, i) => { o[n - a.length + i] += x; }); b.forEach((x, i) => { o[n - b.length + i] += x; }); return o; };
export const pder = (p) => p.slice(0, -1).map((c, i) => c * (p.length - 1 - i));

export function roots(poly) {
  let p = [...poly]; while (p.length > 1 && Math.abs(p[0]) < 1e-14) p.shift();
  const n = p.length - 1; if (n < 1) return [];
  p = p.map((c) => c / p[0]);
  const R = 1 + Math.max(...p.slice(1).map(Math.abs));
  const rad = Math.min(R, 2 * Math.max(...p.slice(1).map((c, i) => Math.abs(c) ** (1 / (i + 1))), 1e-6));
  let z = Array.from({ length: n }, (_, i) => [rad * Math.cos(2 * PI * i / n + 0.4), rad * Math.sin(2 * PI * i / n + 0.4)]);
  for (let it = 0; it < 500; it++) {
    let move = 0;
    z = z.map((zi, i) => {
      let d = [1, 0];
      for (let j = 0; j < n; j++) if (j !== i) d = cmul(d, csub(zi, z[j]));
      if (cabs(d) < 1e-300) d = [1e-300, 0];
      const step = cdiv(polyval(p, zi), d); move = Math.max(move, cabs(step)); const nz = csub(zi, step);
      z[i] = nz; return nz;
    });
    if (move < 1e-13 * rad) break;
  }
  return z.map(([a, b]) => [a, Math.abs(b) < 1e-7 * (1 + Math.abs(a)) ? 0 : b]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

// matrices
export const mm = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
export const mv = (A, x) => A.map((r) => r.reduce((s, v, k) => s + v * x[k], 0));
export const eye = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j)));
export const madd = (A, B, k = 1) => A.map((r, i) => r.map((v, j) => v + k * B[i][j]));
export const mscale = (A, k) => A.map((r) => r.map((v) => v * k));
export function expm(A) {
  const norm = Math.max(...A.map((r) => r.reduce((s, v) => s + Math.abs(v), 0)));
  const q = Math.max(0, Math.ceil(Math.log2(norm || 1e-9)) + 2), M = mscale(A, 2 ** -q);
  let E = eye(A.length), T = eye(A.length);
  for (let k = 1; k < 14; k++) { T = mscale(mm(T, M), 1 / k); E = madd(E, T); }
  for (let i = 0; i < q; i++) E = mm(E, E);
  return E;
}
export function inv(A) {
  const n = A.length, M = A.map((r, i) => [...r, ...eye(n)[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]]; const d = M[c][c]; M[c] = M[c].map((v) => v / d);
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c]; if (f) M[r] = M[r].map((v, j) => v - f * M[c][j]); }
  }
  return M.map((r) => r.slice(n));
}
const CAP = 1e9;
// free response of x' = Ax
export function initial(A, x0, T, N = 400) {
  const E = expm(mscale(A, T / N)), t = [0], x = [x0];
  for (let i = 1; i <= N; i++) { t.push(i * T / N); x.push(mv(E, x[i - 1]).map((v) => Math.max(-CAP, Math.min(CAP, v)))); }
  return { t, x };
}
// unit-step response of num/den (proper or strictly proper, first sample at t = 0)
export function step(num, den, T, N = 400, gain = 1) {
  const a = den.map((c) => c / den[0]), n = a.length - 1, b = padd(Array(n + 1).fill(0), num.map((c) => c / den[0] * gain));
  const d = b[0], c = b.slice(1).map((v, i) => v - a[i + 1] * d);
  // augmented companion form with the unit input as an extra constant state
  const A = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));
  for (let j = 0; j < n; j++) A[0][j] = -a[j + 1];
  A[0][n] = 1; for (let i = 1; i < n; i++) A[i][i - 1] = 1;
  const { t, x } = initial(A, [...Array(n).fill(0), 1], T, N);
  return { t, y: x.map((s) => d + c.reduce((q, v, i) => q + v * s[i], 0)) };
}
export function stepinfo(t, y, final) {
  let pk = 0; y.forEach((v, i) => { if (v / final > y[pk] / final) pk = i; });
  let s = y.length - 1; while (s > 0 && Math.abs(y[s] - final) < 0.02 * Math.abs(final)) s--;
  const r1 = y.findIndex((v) => v / final >= 0.1), r2 = y.findIndex((v) => v / final >= 0.9);
  return { peak: y[pk], tp: t[pk], over: Math.max(0, (y[pk] / final - 1) * 100), settle: s >= y.length - 1 ? null : t[s], rise: r1 < 0 || r2 < 0 ? null : t[r2] - t[r1] };
}
const maxRe = (p) => Math.max(...p.map((z) => z[0]));

// ---------- P0  plotting with vectors (sec 1-6)
export function pendulum({ th, L, da }) {
  const r = th * PI / 180, xp = [0, L * Math.sin(r)], yp = [0, L * Math.cos(r)], n = Math.floor(2 * PI / da + 1e-9) + 1, a = Array.from({ length: n }, (_, i) => i * da);
  const circ = (cx, cy) => a.map((q) => [cx + 0.5 * Math.cos(q), cy + 0.5 * Math.sin(q)]);
  const paths = [xp.map((v, i) => [v, yp[i]]), circ(xp[1], yp[1]), [[-3, -3], [3, -3], [3, 0], [-3, 0], [-3, -3]], circ(2, -3.5), circ(-2, -3.5)];
  const flat = 0.5 * (1 - Math.cos(Math.min(da, PI) / 2)), gap = cabs([paths[1][0][0] - paths[1][n - 1][0], paths[1][0][1] - paths[1][n - 1][1]]);
  return { xp, yp, n, paths, flat, gap, clipped: xp[1] + 0.5 > 6 || xp[1] - 0.5 < -6 || yp[1] + 0.5 > 8 };
}
// ---------- P1  Example 2-4 / 3-2
export function hang({ m, b2, k1, k2, p }) {
  const den = [m * b2, m * k2, (k1 + k2) * b2, k1 * k2], numX = [b2, k2], numY = [k2], T = 5;
  const x = step(numX, den, T, 500, p), y = step(numY, den, T, 500, p), poles = roots(den);
  const full = [...den, 0], allp = [...poles, [0, 0]], res = allp.map((s) => cdiv(cmul(polyval(numX, s), [p, 0]), polyval(pder(full), s)));
  const osc = poles.filter((z) => z[1] > 0)[0] || null, info = stepinfo(x.t, x.y, p / k1);
  return { den, numX, t: x.t, x: x.y, y: y.y, T, poles, res, final: p / k1, peak: info.peak, tp: info.tp, sigma: osc ? -osc[0] : -maxRe(poles), wd: osc ? osc[1] : 0, zeta: osc ? -osc[0] / cabs(osc) : 1, force: p };
}
// ---------- P2  Example 3-1
export function cart({ m, b, k, u }) {
  const T = 8, s = step([b, k], [m, b, k], T, 800, u), i = stepinfo(s.t, s.y, u), wn = Math.sqrt(k / m), zeta = b / (2 * Math.sqrt(k * m));
  return { t: s.t, y: s.y, T, wn, zeta, wd: zeta < 1 ? wn * Math.sqrt(1 - zeta * zeta) : 0, ...i, final: u, poles: roots([m, b, k]) };
}
// ---------- P3  Example 4-10
export function plane({ K, a, b }) {
  const wn = 4, z = 0.5, D = conv([1, -b, 0], [1, 2 * z * wn, wn * wn]), ch = (q) => padd(D, [q, q * a]), stable = (q) => maxRe(roots(ch(q))) < 0;
  // Routh, s^4 + a3 s^3 + a2 s^2 + (a1+K) s + K a
  const a3 = D[1], a2 = D[2], a1 = D[3]; let lo = null, hi = null;
  // (a3 a2 - (a1+K))(a1+K) - a3^2 a K > 0  →  -K^2 + (a3a2 - 2a1 - a3^2 a)K + (a3a2 a1 - a1^2) > 0
  const B = a3 * a2 - 2 * a1 - a3 * a3 * a, G = a3 * a2 * a1 - a1 * a1, disc = B * B + 4 * G;
  if (disc > 0 && a3 > 0) { const r1 = (B - Math.sqrt(disc)) / 2, r2 = (B + Math.sqrt(disc)) / 2; if (r2 > 0 && stable((Math.max(r1, 0) + r2) / 2)) { lo = Math.max(r1, 0); hi = r2; } }
  const wAt = (q) => Math.sqrt(Math.max(0, (a1 + q) / a3)), poles = roots(ch(K)), T = 20, s = step([K, K * a], ch(K), T, 800);
  return { poles, lo, hi, wlo: lo === null ? null : wAt(lo), whi: hi === null ? null : wAt(hi), margin: -maxRe(poles), ok: maxRe(poles) < 0, t: s.t, y: s.y, T, open: roots(D), zero: -a, D, ch: ch(K) };
}
export function locus(D, N, kmax = 400, n = 260) {
  let prev = roots(D); const br = prev.map((r) => [r]);
  for (let i = 1; i <= n; i++) {
    const q = kmax * (i / n) ** 3, now = roots(padd(D, N.map((c) => c * q))), used = new Set();
    prev = prev.map((r, j) => { let best = -1; now.forEach((z, m) => { if (!used.has(m) && (best < 0 || cabs(csub(z, r)) < cabs(csub(now[best], r)))) best = m; }); used.add(best); br[j].push(now[best]); return now[best]; });
  }
  return br;
}
// ---------- P4  sec 4-6 and Example 4-11
export function critDelay(T) { // w T + atan w = pi
  let lo = 0, hi = PI / T; for (let i = 0; i < 80; i++) { const w = (lo + hi) / 2; if (w * T + Math.atan(w) < PI) lo = w; else hi = w; }
  return { w: lo, K: Math.sqrt(1 + lo * lo) };
}
export function critPade(T) { // (s+1)(T²s²+6Ts+12)+K(T²s²-6Ts+12)
  const f = (K) => (6 * T + T * T * (1 + K)) * (12 + 6 * T - 6 * K * T) - T * T * 12 * (1 + K);
  let lo = 0, hi = 1; while (f(hi) > 0 && hi < 1e5) hi *= 2; for (let i = 0; i < 80; i++) { const q = (lo + hi) / 2; if (f(q) > 0) lo = q; else hi = q; } return lo;
}
export function furnace({ K, L, v }) {
  const T = L / v, dt = 0.01, Tend = 20, n = Math.round(Tend / dt), d = T / dt, h = [0], t = [0], c = [0], e = Math.exp(-dt);
  const at = (q) => { if (q <= 0) return 0; const i = Math.floor(q), f = q - i; return i + 1 < h.length ? h[i] * (1 - f) + h[i + 1] * f : h[h.length - 1]; };
  for (let i = 0; i < n; i++) { const m = at(i + 0.5 - d); h.push(Math.max(-1e4, Math.min(1e4, h[i] * e + (1 - e) * K * (1 - m)))); t.push((i + 1) * dt); c.push(at(i + 1 - d)); }
  const x = critDelay(T);
  return { T, t, h, c, Tend, dt, Kc: x.K, wc: x.w, Kp: critPade(T), final: K / (1 + K), err: 100 / (1 + K), ok: K < x.K, ratio: x.K / K, peak: Math.max(...c) };
}
export const airAt = (o, time, x, v) => { const q = (time - x / v) / o.dt; if (q <= 0) return 0; const i = Math.min(o.h.length - 1, Math.floor(q)); return o.h[i]; };
// ---------- P5  Example 4-12
const deg = 180 / PI;
export function bisector(wn, zeta) { // zero, pole by the bisector construction for G = 4/(s(s+2))
  const s1 = [-zeta * wn, wn * Math.sqrt(1 - zeta * zeta)], g = -(carg(s1) + carg(cadd(s1, [2, 0]))) * deg; // angle of G
  let phi = (((-180 - g) % 360) + 360) % 360; if (phi > 180) phi -= 360;
  const tO = carg([-s1[0], -s1[1]]) * deg + 360, mid = (180 + tO) / 2, hit = (th) => { const r = th / deg; return s1[0] - s1[1] * Math.cos(r) / Math.sin(r); };
  if (!(phi > 0 && phi < 100)) return { phi, z: null, p: null };
  const z = -hit(mid + phi / 2), p = -hit(mid - phi / 2);
  return z > 0 && p > 0 ? { phi, z, p } : { phi, z: null, p: null };
}
export function lead({ wn, zeta, z, p }) {
  const s1 = [-zeta * wn, wn * Math.sqrt(1 - zeta * zeta)], A = (q) => carg(cadd(s1, [q, 0])) * deg, M = (q) => cabs(cadd(s1, [q, 0]));
  const a0 = A(0), a2 = A(2), ap = A(p), az = A(z), total = az - a0 - a2 - ap; let miss = (((total + 180) % 360) + 360) % 360; if (miss > 180) miss -= 360;
  const K = M(0) * M(2) * M(p) / M(z), D = conv([1, 2, 0], [1, p]), ch = padd(D, [K, K * z]), poles = roots(ch), T = 5;
  const s = step([K, K * z], ch, T, 500), u = step([4], [1, 2, 4], T, 500);
  return { s1, a0, a2, ap, az, total, miss, need: bisector(wn, zeta).phi, on: Math.abs(miss) < 0.75, K, Kc: K / 4, Kv: K * z / (2 * p), poles, D, t: s.t, y: s.y, y0: u.y, T, ...stepinfo(s.t, s.y, 1), ok: maxRe(poles) < 0, base: stepinfo(u.t, u.y, 1) };
}
// ---------- P6  Example 5-19
export function servo({ K, p1, p2 }) {
  const mag = (w) => K / (w * Math.hypot(w, p1) * Math.hypot(w, p2)), ph = (w) => -90 - Math.atan(w / p1) * deg - Math.atan(w / p2) * deg;
  let lo = 1e-5, hi = 1e4; for (let i = 0; i < 100; i++) { const q = Math.sqrt(lo * hi); if (mag(q) > 1) lo = q; else hi = q; }
  const wg = lo, wp = Math.sqrt(p1 * p2), Kc = p1 * p2 * (p1 + p2), GM = 20 * Math.log10(Kc / K), PM = 180 + ph(wg), ch = [1, p1 + p2, p1 * p2, K], T = 15, s = step([K], ch, T, 750);
  const w = Array.from({ length: 160 }, (_, i) => 10 ** (-1 + 3 * i / 159));
  return { wg, wp, Kc, GM, PM, ok: K < Kc, poles: roots(ch), t: s.t, y: s.y, T, w, dB: w.map((q) => 20 * Math.log10(mag(q))), ph: w.map(ph), Kv: K / (p1 * p2), over: K < Kc ? stepinfo(s.t, s.y, 1).over : null };
}
// ---------- P7  Example 6-9
export function acker(A, B, poles) {
  const n = A.length, phi = poles.reduce((q, z) => { const o = Array(q.length + 1).fill(0).map(() => [0, 0]); q.forEach((c, i) => { o[i] = cadd(o[i], c); o[i + 1] = csub(o[i + 1], cmul(c, z)); }); return o; }, [[1, 0]]).map((c) => c[0]);
  let pA = mscale(eye(n), 0); phi.forEach((c) => { pA = madd(mm(pA, A), mscale(eye(n), c)); });
  const cols = [B]; for (let i = 1; i < n; i++) cols.push(mm(A, cols[i - 1]));
  const M = A.map((_, r) => cols.map((c) => c[r][0]));
  return mm(mm([[...Array(n - 1).fill(0), 1]], inv(M)), pA)[0];
}
export function twoCarts({ k, b, m2, fast, obs, on }) {
  const m1 = 1, A = [[0, 0, 1, 0], [0, 0, 0, 1], [-k / m1, k / m1, -b / m1, b / m1], [k / m2, -k / m2, b / m2, -b / m2]], B = [[0], [0], [1 / m1], [0]];
  const want = [[-2, 2 * Math.sqrt(3)], [-2, -2 * Math.sqrt(3)], [-10, 0], [-10, 0]].map((q) => [q[0] * fast, q[1] * fast]), L = [15 * obs, 16 * obs];
  const K = acker(A, B, want), Abb = [[A[2][2], A[2][3]], [A[3][2], A[3][3]]], Ke = [[Abb[0][0] + L[0], Abb[0][1]], [Abb[1][0], Abb[1][1] + L[1]]], g = on ? 1 : 0;
  // states x (4), observer error e (2)
  const AA = Array.from({ length: 6 }, () => Array(6).fill(0));
  for (let i = 0; i < 4; i++) { for (let j = 0; j < 4; j++) AA[i][j] = A[i][j] - g * B[i][0] * K[j]; AA[i][4] = g * B[i][0] * K[2]; AA[i][5] = g * B[i][0] * K[3]; }
  AA[4][4] = -L[0]; AA[5][5] = -L[1];
  const T = 4, r = initial(AA, [0.1, 0, 0, 0, 0.1, 0.05], T, 800), u = r.x.map((s) => (g ? -(K[0] * s[0] + K[1] * s[1] + K[2] * (s[2] - s[4]) + K[3] * (s[3] - s[5])) : 0));
  let s = r.x.length - 1; while (s > 0 && Math.abs(r.x[s][0]) < 0.002 && Math.abs(r.x[s][1]) < 0.002) s--;
  return { A, K, Ke, want, L, t: r.t, x: r.x, u, T, umax: Math.max(...u.map(Math.abs)), settle: s >= r.x.length - 1 ? null : r.t[s], y2max: Math.max(...r.x.map((q) => Math.abs(q[1]))), free: Math.sqrt(k * (1 / m1 + 1 / m2)), xhat: r.x.map((q) => [q[2] - q[4], q[3] - q[5]]) };
}
// ---------- P8  Examples 7-1, 7-3
export const GRID = { K: Array.from({ length: 11 }, (_, i) => +(3 + 0.2 * i).toFixed(1)), a: Array.from({ length: 30 }, (_, i) => +(0.1 * (i + 1)).toFixed(1)) };
export const pidDen = (K, a) => [1, 6, 8 + 4 * K, 4 + 8 * K * a, 4 * K * a * a];
export const pid = (K, a, T = 8, N = 800) => { const s = step([4 * K, 8 * K * a, 4 * K * a * a], pidDen(K, a), T, N); return s; };
let gridCache = null;
export function pidGrid() { return gridCache || (gridCache = GRID.K.map((K) => GRID.a.map((a) => Math.max(...pid(K, a).y)))); }
export function search({ K, a, lo, hi }) {
  const g = pidGrid(), hits = []; let first = null, order = 0, firstOrder = null;
  GRID.K.forEach((Kq, i) => GRID.a.forEach((aq, j) => { const m = g[i][j]; if (m > 1 + lo / 100 && m < 1 + hi / 100) { hits.push([i, j, m]); if (!first) { first = [i, j, m]; firstOrder = order; } } order++; }));
  const i = Math.max(0, Math.min(10, Math.round((K - 3) / 0.2))), j = Math.max(0, Math.min(29, Math.round(a * 10) - 1)), s = pid(GRID.K[i], GRID.a[j]), poles = roots(pidDen(GRID.K[i], GRID.a[j]));
  return { hits, first, firstOrder, i, j, m: g[i][j], t: s.t, y: s.y, T: 8, inSpec: g[i][j] > 1 + lo / 100 && g[i][j] < 1 + hi / 100, ...stepinfo(s.t, s.y, 1), poles, ok: maxRe(poles) < 0 };
}
// ---------- P9  Example 7-6
export function lqr({ mu, R, x0, v0 }) {
  const p12 = Math.sqrt(R), p22 = Math.sqrt(R * (mu + 2 * p12)), p11 = p12 * p22 / R, K = [p12 / R, p22 / R], T = 10, A = [[0, 1], [-K[0], -K[1]]];
  const r = initial(A, [x0, v0], T, 1000), u = r.x.map((s) => -K[0] * s[0] - K[1] * s[1]), dt = T / 1000, cum = [[0, 0, 0]];
  for (let i = 1; i < r.x.length; i++) { const f = (q) => [r.x[q][0] ** 2, mu * r.x[q][1] ** 2, R * u[q] ** 2], f0 = f(i - 1), f1 = f(i); cum.push(cum[i - 1].map((c, j) => c + (f0[j] + f1[j]) * dt / 2)); }
  const J = p11 * x0 * x0 + 2 * p12 * x0 * v0 + p22 * v0 * v0; let s = r.x.length - 1; while (s > 0 && Math.abs(r.x[s][0]) < 0.02) s--;
  return { P: [[p11, p12], [p12, p22]], K, poles: roots([1, K[1], K[0]]), zeta: K[1] / (2 * Math.sqrt(K[0])), t: r.t, x: r.x, u, cum, J, T, umax: Math.max(...u.map(Math.abs)), settle: s >= r.x.length - 1 ? null : r.t[s], end: cum[cum.length - 1] };
}
