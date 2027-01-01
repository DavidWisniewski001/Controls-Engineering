// ---------- Models. Inputs in, every output out. No drawing code here. ----------
// Polynomial roots (Durand-Kerner). c = coefficients, highest power first.
function roots(c) {
  while (c.length > 1 && Math.abs(c[0]) < 1e-14) c = c.slice(1);
  const n = c.length - 1, a = c.map(v => v / c[0]);
  const s = Math.max(1e-9, ...a.slice(1).map((v, k) => Math.pow(Math.abs(v), 1 / (k + 1))));
  let r = Array.from({ length: n }, (_, k) => [s * Math.cos(2 * Math.PI * k / n + 0.4), s * Math.sin(2 * Math.PI * k / n + 0.4)]);
  const mul = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]];
  const div = (p, q) => { const d = q[0] ** 2 + q[1] ** 2 || 1e-300; return [(p[0] * q[0] + p[1] * q[1]) / d, (p[1] * q[0] - p[0] * q[1]) / d]; };
  for (let it = 0; it < 600; it++) {
    let move = 0;
    r = r.map((z, k) => {
      let f = [1, 0], g = [1, 0];
      for (let j = 1; j <= n; j++) { f = mul(f, z); f[0] += a[j]; }
      r.forEach((w, j) => { if (j !== k) g = mul(g, [z[0] - w[0], z[1] - w[1]]); });
      const d = div(f, g); move = Math.max(move, Math.hypot(...d)); return [z[0] - d[0], z[1] - d[1]];
    });
    if (move < 1e-13 * s) break;
  }
  return r.map(([x, y]) => [x, Math.abs(y) < 1e-6 * s ? 0 : y]).sort((p, q) => p[0] - q[0] || q[1] - p[1]);
}
const maxAbs = a => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
const LIMIT = 1e6;                       // traces are cut here when a loop is unstable
const bound = v => Math.max(-LIMIT, Math.min(LIMIT, v));

// Time from 10 % to 90 % of the final value, with linear interpolation.
function riseTime(t, y, end) {
  const at = f => { for (let k = 1; k < y.length; k++) if (y[k] >= f * end) return t[k - 1] + (t[k] - t[k - 1]) * (f * end - y[k - 1]) / (y[k] - y[k - 1]); return NaN; };
  const r = at(0.9) - at(0.1); return Number.isFinite(r) ? r : null;
}

const MODEL = {
  // P1.1, P1.2, P1.4, P1.5: proportional speed control, J dw/dt = KP (w* - w) - TL - B w
  p1({ KP, TL, J, B }, W = 100) {
    const tau = J / (KP + B), before = KP * W / (KP + B), after = (KP * W - TL) / (KP + B);
    const err = W - after, Tem = KP * err, N = 400, end = 0.2, t0 = 0.02;
    const t = [], w = [], e = [], T = [];
    for (let k = 0; k <= N; k++) {
      const x = end * k / N; t.push(x);
      const v = x < t0 ? before : after + (before - after) * Math.exp(-(x - t0) / tau);
      w.push(v); e.push(W - v); T.push(KP * (W - v));
    }
    return { W, tau, before, after, err, Tem, ia: Tem, wBW: (KP + B) / J, fBW: (KP + B) / J / 2 / Math.PI, t0, t, w, e, T };
  },
  // P2.3, P2.4, P2.5: PI control, zero reference, load ramp TL = R t
  p2({ KP, KI, J, R }, B = 0.001) {
    const wn = Math.sqrt(KI / J), zeta = (KP + B) / (2 * J * wn), poles = roots([J, KP + B, KI]);
    const end = 6, N = 600, sub = 40, h = end / N / sub, t = [], w = [], T = [], L = [], ang = [];
    let x = 0, I = 0, th = 0;
    for (let k = 0; k <= N; k++) {
      const s = end * k / N; t.push(s); w.push(x); T.push(I - KP * x); L.push(R * s); ang.push(th);
      for (let j = 0; j < sub; j++) {
        const f = (x, I, s) => [(I - KP * x - R * s - B * x) / J, -KI * x], s0 = s + j * h;
        const a = f(x, I, s0), b = f(x + h / 2 * a[0], I + h / 2 * a[1], s0 + h / 2);
        th += h * x; x = x + h * b[0]; I = I + h * b[1];
      }
    }
    return { wn, zeta, poles, err: R / KI, B, zero: KP > 0 ? -KI / KP : null, t, w, e: w.map(v => -v), T, L, ang };
  },
  // P3.3, P3.7: torque follows its command with a first-order lag tauTA; KI = 0 is the P controller
  p3({ KP, KI, J, tau }) {
    const T1 = tau / 1000, poles = KI > 0 ? roots([J * T1, J, KP, KI]) : roots([J * T1, J, KP]);
    const end = 0.2, N = 400, sub = 40, h = end / N / sub, t = [], w = [], T = [], C = [];
    let x = 0, q = 0, I = 0;
    for (let k = 0; k <= N; k++) {
      t.push(end * k / N); w.push(x); T.push(q); C.push(KP * (1 - x) + I);
      for (let j = 0; j < sub; j++) {
        const f = (x, q, I) => [q / J, (KP * (1 - x) + I - q) / T1, KI * (1 - x)];
        const a = f(x, q, I), b = f(x + h / 2 * a[0], q + h / 2 * a[1], I + h / 2 * a[2]);
        x = bound(x + h * b[0]); q = bound(q + h * b[1]); I = bound(I + h * b[2]);
      }
    }
    const stable = KI === 0 || KP > KI * T1, peak = Math.max(...w);
    const cplx = poles.filter(p => p[1] > 0)[0];
    return { stable, poles, zeta: cplx ? -cplx[0] / Math.hypot(...cplx) : 1, KPopt: J / (2 * T1), KIopt: J / (8 * T1 * T1),
      over: Math.max(0, peak - 1) * 100, rise: riseTime(t, w, 1), Tpk: maxAbs(T), t, w, T, C };
  },
  // P4.4: discrete PI speed control, proportional gain in the feedback path (book Eq. 4.33 and 4.34)
  p4({ p, i, Ts, J }, N = 50) {
    const T = Ts / 1000, KP = 2 * J * p / T, KI = 2 * J * i / T, poles = roots([1, -(2 - p - i), 1 + i, -p]);
    const k = [], w = [], fb = [], Tq = []; let x = 0, old = 0, I = 0;
    for (let n = 0; n <= N; n++) {
      const m = (x + old) / 2; I = bound(I + KI * (1 - m)); const q = bound(I - KP * m);
      k.push(n); w.push(x); fb.push(m); Tq.push(q); old = x; x = bound(x + T / J * q);
    }
    const rho = Math.max(...poles.map(z => Math.hypot(...z))), stable = rho < 1 - 1e-9;
    const long = N < 400 ? MODEL.p4({ p, i, Ts, J }, 400) : null, src = long || { k, w };
    return { T, KP, KI, poles, rho, stable, over: Math.max(0, Math.max(...src.w) - 1) * 100, rise: riseTime(src.k, src.w, 1), Tpk: maxAbs(Tq), Q: p / i, k, w, fb, Tq,
      get riseMs() { return this.rise * Ts; } };
  },
  // P5.7: braking from w1 with full torque, D radians short of the target
  p5({ w1, D, Tm, J }, stop = 60) {
    const a = Tm / J, wmax = Math.sqrt(2 * a * D), need = w1 * w1 / (2 * a), left = D - need, tb = w1 / a, N = 300;
    const hit = -left > stop, reach = D + stop, te = hit ? (w1 - Math.sqrt(w1 * w1 - 2 * a * reach)) / a : tb;
    const t = [], pos = [], w = [], end = te * 1.25;
    for (let k = 0; k <= N; k++) { const x = end * k / N, y = Math.min(x, te); t.push(x); pos.push(w1 * y - a * y * y / 2); w.push(x > te ? 0 : w1 - a * y); }
    return { a, wmax, need, left, tb, hit, wtarget: left < 0 ? Math.sqrt(Math.max(0, w1 * w1 - 2 * a * D)) : 0, t, pos, w, stop };
  },
  // P6.1, P6.4: discrete PID position control, P and D in the feedback path; i = 0 leaves the PD controller
  p6({ p, d, i, TL }, { J = 0.01, T = 0.001, N = 80 } = {}) {
    const c = 2 * J / (T * T), poles = i > 0 ? roots([1, -(3 - p - i - d), 3 - d + i, -(1 + p + d), d]) : roots([1, -(2 - p - d), 1 + p, -d]);
    const run = (ref, load, n) => {
      const th = [], q = [], w = []; let x = 0, v = 0, old = 0, I = 0;
      for (let k = 0; k <= n; k++) {
        I = bound(I + c * i * (ref - x)); const P = i > 0 ? -c * p * x : c * p * (ref - x), u = bound(I + P - c * d * (x - old));
        th.push(x); q.push(u); w.push(v); old = x;
        const a = (u - load) / J; x = bound(x + v * T + a * T * T / 2); v = bound(v + a * T);
      }
      return { th, q, w };
    };
    const L = run(0, TL, N), S = run(1, 0, 600), k = L.th.map((_, n) => n);
    const rho = Math.max(...poles.map(z => Math.hypot(...z))), stable = rho < 1 - 1e-9;
    return { k, th: L.th.map(v => -v * 1000), q: L.q, sag: maxAbs(L.th) * 1000, final: i > 0 ? 0 : TL / (c * p) * 1000, KP: c * p, KD: c * d, KI: c * i,
      rise: riseTime(S.th.map((_, n) => n), S.th, 1), over: Math.max(0, Math.max(...S.th) - 1) * 100, poles, rho, stable, step: S.th };
  },
  // P7.6 to P7.8: seven setpoints, three ways to fill the gaps, tracked by the PID controller of chapter 6
  p7({ mode, mid, gap, J }) {
    const y = [0, 2, 6, mid, 14, 16, 17], h = gap, T = 0.001, n = Math.round(6 * h) + 60;
    // cubic spline with the not-a-knot end rule (what the book's software uses); m = second derivatives
    const A = [], b = [];
    for (let k = 0; k < 7; k++) { const r = Array(7).fill(0); let v = 0;
      if (k === 0) { r[0] = 1; r[1] = -2; r[2] = 1; } else if (k === 6) { r[4] = 1; r[5] = -2; r[6] = 1; }
      else { r[k - 1] = 1; r[k] = 4; r[k + 1] = 1; v = 6 * (y[k - 1] - 2 * y[k] + y[k + 1]) / (h * h); }
      A.push(r); b.push(v); }
    for (let c = 0; c < 7; c++) {
      let q = c; for (let r = c; r < 7; r++) if (Math.abs(A[r][c]) > Math.abs(A[q][c])) q = r;
      [A[c], A[q]] = [A[q], A[c]]; [b[c], b[q]] = [b[q], b[c]];
      for (let r = 0; r < 7; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let j = c; j < 7; j++) A[r][j] -= f * A[c][j]; b[r] -= f * b[c]; }
    }
    const m = b.map((v, k) => v / A[k][k]);
    const ref = (x, how = mode) => {
      if (x >= 6 * h) return y[6]; const k = Math.min(5, Math.floor(x / h + 1e-9)), u = x - k * h;
      if (how === 0) return y[k];
      if (how === 1) return y[k] + (y[k + 1] - y[k]) * u / h;
      return y[k] + u * ((y[k + 1] - y[k]) / h - h * (2 * m[k] + m[k + 1]) / 6) + u * u * m[k] / 2 + u ** 3 * (m[k + 1] - m[k]) / (6 * h);
    };
    const g = { d: 0.21609, p: 0.0516627, i: 0.0052195 }, c = 2 * J / (T * T), t = [], r = [], th = [], q = [], v = [];
    let x = 0, w = 0, old = 0, I = 0;
    for (let k = 0; k <= n; k++) {
      const s = ref(k) / 1000; I += c * g.i * (s - x); const u = I - c * g.p * x - c * g.d * (x - old);
      t.push(k); r.push(s * 1000); th.push(x * 1000); q.push(u); v.push(w); old = x;
      x += w * T + u / J * T * T / 2; w += u / J * T;
    }
    // slope of the reference just before and just after each inner setpoint, rad/s (mrad per ms)
    const jumps = [1, 2, 3, 4, 5].map(k => mode === 1 ? (y[k + 1] - 2 * y[k] + y[k - 1]) / h : 0);
    return { y, h, ref, t, r, th, q, Tpk: maxAbs(q), jump: maxAbs(jumps), err: Math.max(...r.map((s, k) => Math.abs(s - th[k]))), curv: Math.max(...m.map(Math.abs)) };
  },
  // P8.3: motor and load joined by a flexible shaft, under the chapter 4 PI speed controller
  p8({ KK, KV, JL, g }, { JM = 0.0007, T = 0.0003, N = 100, fine = 12 } = {}) {
    const J = JM + JL, KP = 0.2027 * 2 * J / T * g, KI = 0.03512 * 2 * J / T * g * g;
    const wp = Math.sqrt(KK * J / (JM * JL)), wz = Math.sqrt(KK / JL), zp = Math.sqrt(KV * KV * J / (4 * KK * JM * JL));
    // twist and relative speed form a damped oscillator that is solved exactly between samples
    const s = zp * wp, wd = Math.sqrt(Math.max(1e-9, wp * wp - s * s)), hyper = wp <= s;
    const step = (st, u, dt) => {
      const acc = u / J, V = (JM * st.wm + JL * st.wl) / J, x0 = st.x - (u / JM) / (wp * wp), v0 = st.wm - st.wl;
      let C, S; if (hyper) { const r = Math.sqrt(s * s - wp * wp) || 1e-9; C = Math.cosh(r * dt); S = Math.sinh(r * dt) / r; } else { C = Math.cos(wd * dt); S = Math.sin(wd * dt) / wd; }
      const E = Math.exp(-s * dt), x1 = E * (x0 * C + (v0 + s * x0) * S), v1 = E * (v0 * C - (wp * wp * x0 + s * v0) * S);
      const V1 = V + acc * dt, x = x1 + (u / JM) / (wp * wp), cm = st.cm + V * dt + acc * dt * dt / 2;
      return { cm, x, wm: V1 + JL / J * v1, wl: V1 - JM / J * v1 };
    };
    const pm = st => st.cm - JM / J * st.x;   // the sensor sits on the load, as in the book's Fig. 8.3
    const adv = (st, old, I, ref) => { const th = pm(st), m = (th - old) / T, I1 = I + KI * (ref - m); return [I1 - KP * m, th, I1]; };
    let st = { cm: 0, x: 0, wm: 0, wl: 0 }, old = 0, I = 0; const t = [], wm = [], wl = [], tw = [], q = []; let cut = false;
    for (let n = 0; n < N; n++) {
      const r = adv(st, old, I, 1); old = r[1]; I = r[2]; const u = r[0]; if (Math.abs(u) > LIMIT) cut = true; if (cut) break;
      for (let j = 0; j < fine; j++) { const z = step(st, u, T * j / fine); t.push((n + j / fine) * T * 1000); wm.push(z.wm); wl.push(z.wl); tw.push(z.x * 1000); q.push(u); }
      st = step(st, u, T);
    }
    // stability: the 5 x 5 matrix that carries (twist, twist rate, mean speed, measured speed, integrator) over one sample
    const next = v => {
      const I1 = v[4] - KI * v[3], a0 = { cm: 0, x: v[0], wm: v[2] + JL / J * v[1], wl: v[2] - JM / J * v[1] }, z = step(a0, I1 - KP * v[3], T);
      return [z.x, z.wm - z.wl, (JM * z.wm + JL * z.wl) / J, (pm(z) - pm(a0)) / T, I1];
    };
    const scale = [1 / wp, 1, 1, 1, J / T]; let A = scale.map((_, c) => next(scale.map((q, k) => k === c ? q : 0)).map((v, k) => v / scale[k]));
    let log = 0, pow = 1;                // squaring the matrix 16 times leaves its largest eigenvalue
    for (let n = 0; n < 16; n++) {
      A = A.map(col => A.reduce((sum, c, k) => sum.map((v, r) => v + c[r] * col[k]), [0, 0, 0, 0, 0]));
      const z = Math.max(1e-300, maxAbs(A.flat())); A = A.map(c => c.map(v => v / z)); log = 2 * log + Math.log(z); pow *= 2;
    }
    const rho = Math.exp(log / pow), fTR = wp / 2 / Math.PI, fBW = g / (21 * T);
    return { KP, KI, J, fTR, fZ: wz / 2 / Math.PI, zp, fBW, ratio: fTR / fBW, rho, stable: rho < 1, t, wm, wl, tw, q };
  },
};
if (typeof module !== "undefined") module.exports = { MODEL, roots, riseTime };
