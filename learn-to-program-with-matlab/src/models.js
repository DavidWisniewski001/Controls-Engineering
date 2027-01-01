// Pure models: inputs in, every output out. No drawing here.
const M = {
  collide({ m1, m2, v1, v2 }) {
    const s = m1 + m2;
    const v1f = ((m1 - m2) / s) * v1 + ((2 * m2) / s) * v2;
    const v2f = ((2 * m1) / s) * v1 + ((m2 - m1) / s) * v2;
    return { v1f, v2f, ke0: 0.5 * (m1 * v1 ** 2 + m2 * v2 ** 2), ke1: 0.5 * (m1 * v1f ** 2 + m2 * v2f ** 2), p0: m1 * v1 + m2 * v2, p1: m1 * v1f + m2 * v2f, meet: v1 > v2 };
  },
  sales({ N, P, C }) {
    const rev = N.map((n, i) => n * P[i]);
    const prof = N.map((n, i) => n * (P[i] - C[i]));
    const sum = (a) => a.reduce((x, y) => x + y, 0);
    return { rev, prof, sold: sum(N), revenue: sum(rev), profit: sum(prof) };
  },
  // Gaussian elimination with partial pivoting, the job backslash does for a square matrix
  solve(A, b) {
    const n = b.length, a = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
      [a[c], a[p]] = [a[p], a[c]];
      for (let r = c + 1; r < n; r++) {
        const f = a[r][c] / a[c][c];
        for (let j = c; j <= n; j++) a[r][j] -= f * a[c][j];
      }
    }
    const u = Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) {
      let s = a[r][n];
      for (let j = r + 1; j < n; j++) s -= a[r][j] * u[j];
      u[r] = s / a[r][r];
    }
    return u;
  },
  // Resistances in kilohms, so currents come out in milliamps
  circuit({ Va, Vb, R1, R2, R3 }) {
    const A = [[-1, -R1, 0, 0], [-1, 0, -R2, 0], [1, 0, 0, -R3], [0, 1, 1, -1]], b = [-Va, -Vb, 0, 0];
    const [v3, I1, I2, I3] = M.solve(A, b).map((x) => (Math.abs(x) < 1e-12 ? 0 : x));
    return { A, b, v3, I1, I2, I3 };
  },
  // Repeatable random stream (mulberry32)
  rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },
  // Points on the square from -1 to 1; counts at every power of ten up to 1e6
  shower(seed, total, keep) {
    const r = M.rng(seed), pts = [], marks = [];
    let nin = 0, next = 10;
    for (let i = 1; i <= total; i++) {
      const x = 2 * r() - 1, y = 2 * r() - 1, hit = x * x + y * y <= 1;
      if (hit) nin++;
      if (i <= keep) pts.push([x, y, hit, nin]);
      if (i === next) { marks.push({ n: i, nin }); next *= 10; }
    }
    return { pts, marks };
  },
  area(nin, n, R) { return n ? (nin / n) * 4 * R * R : NaN; },
  spring({ k, m, dt, x0 }, Tf = 5) {
    const n = Math.round(Tf / dt), w = Math.sqrt(k / m);
    const t = [0], xe = [x0], xv = [x0], ex = [x0];
    let e = x0, ve = 0, x = x0, v = 0;
    const E0 = 0.5 * k * x0 * x0;
    for (let i = 1; i <= n; i++) {
      const vn = ve - (k * e / m) * dt;
      e += 0.5 * (vn + ve) * dt; ve = vn;
      const h = v - (k * x / m) * dt / 2;
      x += h * dt; v = h - (k * x / m) * dt / 2;
      t.push(i * dt); xe.push(e); xv.push(x); ex.push(x0 * Math.cos(w * i * dt));
    }
    return { t, xe, xv, ex, T: (2 * Math.PI) / w, n, growth: Math.sqrt(1 + (w * dt) ** 2 / 2), peakE: xe.reduce((a, b) => Math.max(a, Math.abs(b)), 0), peakV: xv.reduce((a, b) => Math.max(a, Math.abs(b)), 0), rE: (0.5 * k * e * e + 0.5 * m * ve * ve) / E0, rV: (0.5 * k * x * x + 0.5 * m * v * v) / E0 };
  },
};
