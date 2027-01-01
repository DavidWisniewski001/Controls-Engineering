// What each problem shows: controls, outputs, program text and worked steps.
const L = T.en.lessons, U = T.en.ui;
const f = (x, d = 3) => { if (!Number.isFinite(x)) return "–"; const s = Math.abs(x) >= 1e5 ? x.toExponential(2).replace("e+", " × 10^") : String(+x.toFixed(d)); return s.replace("-", "−"); };
const usd = (x) => (x < 0 ? "−$" : "$") + Math.abs(Math.round(x)).toLocaleString("en-US");
const num = (x) => x.toLocaleString("en-US");
const ex = (x, d = 3) => (Math.abs(x) >= 1e5 ? `${(x / 10 ** Math.floor(Math.log10(Math.abs(x)))).toFixed(1)} × 10<sup>${Math.floor(Math.log10(Math.abs(x)))}</sup>` : f(x, d));
const c = (key, sym, unit, min, max, step, show) => ({ key, sym, unit, min, max, step, show });
const o = (key, sym, unit, show, ref) => ({ key, sym, unit, show, ref });
const code = { // {{key|text}} marks a live value
  track: (v) => `%% set parameters
m1 = {{m1|${v.m1}}};      % mass of cart 1 (kg)
m2 = {{m2|${v.m2}}};      % mass of cart 2 (kg)
v1i = {{v1|${v.v1}}};     % initial velocity of cart 1 (m/s)
v2i = {{v2|${v.v2}}};    % initial velocity of cart 2 (m/s)

%% calculate final velocities
v1f = (m1-m2)/(m1+m2)*v1i + 2*m2/(m1+m2)*v2i;
v2f = 2*m1/(m1+m2)*v1i + (m2-m1)/(m1+m2)*v2i;

%% display results
disp(['v1f (m/s) = ', num2str(v1f)]);
disp(['v2f (m/s) = ', num2str(v2f)]);`,
  shelf: (v) => { const a = (q) => v[q].map((x, i) => (i === v.i ? `{{${q}|${x}}}` : x)).join(", "); return `%% set parameters
Cs = [${a("C")}];   % cost of each set ($)
Ps = [${a("P")}];   % selling price ($)
Ns = [${a("N")}];       % number sold

%% calculate
totalSold = sum(Ns);
revenue = sum(Ns.*Ps);
profit  = sum(Ns.*(Ps-Cs));

%% display results
disp(['Sets sold  = ', num2str(totalSold)]);
disp(['Revenue ($) = ', num2str(revenue)]);
disp(['Profit ($)  = ', num2str(profit)]);`; },
  water: (v) => `%% set parameters
v1 = {{Va|${v.Va}}};      % source 1 (volts)
v2 = {{Vb|${v.Vb}}};      % source 2 (volts)
R1 = {{R1|${v.R1}e3}};    % ohms
R2 = {{R2|${v.R2}e3}};
R3 = {{R3|${v.R3}e3}};

%% form matrix and solve A*u = b, u = [v3; I1; I2; I3]
A = [ -1 -R1   0   0; ...
      -1   0 -R2   0; ...
       1   0   0 -R3; ...
       0   1   1  -1 ];
b = [-v1; -v2; 0; 0];
u = A\\b;

%% display results
disp(['v3 (V)  = ', num2str(u(1))]);
disp(['I1 (mA) = ', num2str(1000*u(2))]);
disp(['I2 (mA) = ', num2str(1000*u(3))]);
disp(['I3 (mA) = ', num2str(1000*u(4))]);`,
  tray: (v) => `%% set parameters
R = {{R|${v.R}}};         % radius of the circle
N = {{N|${v.n}}};      % number of points

%% loop version: one point at a time
Nin = 0;
for ip = 1:N
    x = R*(2*rand-1);
    y = R*(2*rand-1);
    if x^2 + y^2 <= R^2
        Nin = Nin + 1;
    end
end
disp(['Area, loop   = ', num2str(Nin/N*4*R^2)]);

%% array version: the same test on whole arrays
x = R*(2*rand(1,N)-1);
y = R*(2*rand(1,N)-1);
Nin = sum(x.^2 + y.^2 <= R^2);
disp(['Area, arrays = ', num2str(Nin/N*4*R^2)]);
disp(['True area    = ', num2str(pi*R^2)]);`,
  spring: (v) => `%% set parameters
k = {{k|${v.k}}};          % spring constant (N/m)
m = {{m|${v.m}}};         % mass (kg)
x0 = {{x0|${v.x0}}};        % starting position (m)
deltat = {{dt|${v.dt}}};  % time step (s)
Tf = 5;          % final time (s)

%% initialize
Nt = round(Tf/deltat) + 1;
t = (0:Nt-1)*deltat;
xE = zeros(1,Nt);  vE = zeros(1,Nt);  xE(1) = x0;
xV = zeros(1,Nt);  vV = zeros(1,Nt);  xV(1) = x0;

%% march forward in time
for it = 1:Nt-1
    % Euler: only the force at the start of the step
    vE(it+1) = vE(it) + (-k*xE(it)/m)*deltat;
    xE(it+1) = xE(it) + 0.5*(vE(it+1)+vE(it))*deltat;
    % Verlet: half a step, move, new force, second half
    vhalf = vV(it) + (-k*xV(it)/m)*deltat/2;
    xV(it+1) = xV(it) + vhalf*deltat;
    vV(it+1) = vhalf + (-k*xV(it+1)/m)*deltat/2;
end

%% plot results
subplot(2,1,1); plot(t, xE); ylabel('x (m)'); title('Euler method');
subplot(2,1,2); plot(t, xV); ylabel('x (m)'); xlabel('t (s)');
title('Verlet method');`,
};
const mm = (x) => f(x, 4);
const LESSONS = [
  { id: "track", run: M.collide, book: { m1: 5, m2: 3, v1: 2, v2: -4 }, anim: true,
    controls: [c("m1", "m1", "kg", 1, 10, 0.5), c("m2", "m2", "kg", 1, 10, 0.5), c("v1", "v1i", "m/s", -5, 5, 0.5), c("v2", "v2i", "m/s", -5, 5, 0.5)],
    outs: [o("v1f", "v1f", "m/s", f), o("v2f", "v2f", "m/s", f), o("ke0", "KEi", "J", f), o("ke1", "KEf", "J", f)],
    steps: (v, r) => [
      `v1f = (${f(v.m1)} − ${f(v.m2)})/${f(v.m1 + v.m2)} × (${f(v.v1)}) + 2 × ${f(v.m2)}/${f(v.m1 + v.m2)} × (${f(v.v2)}) = <b>${f(r.v1f)} m/s</b>`,
      `v2f = 2 × ${f(v.m1)}/${f(v.m1 + v.m2)} × (${f(v.v1)}) + (${f(v.m2)} − ${f(v.m1)})/${f(v.m1 + v.m2)} × (${f(v.v2)}) = <b>${f(r.v2f)} m/s</b>`,
      `Check: momentum ${f(r.p0)} before, ${f(r.p1)} kg·m/s after. Kinetic energy ${f(r.ke0)} before, ${f(r.ke1)} J after.`] },
  { id: "shelf", run: M.sales, book: { N: [35, 25, 20, 10], P: [398, 598, 798, 998], C: [199, 268, 500, 670], i: 0 },
    controls: [c("N", "Ns", "sets", 0, 60, 1), c("P", "Ps", "$", 0, 1000, 1), c("C", "Cs", "$", 0, 1000, 1)],
    outs: [o("sold", "totalSold", "", num), o("revenue", "revenue", "", usd), o("profit", "profit", "", usd)],
    steps: (v, r) => [
      `Ns.*Ps = [${r.rev.map((x) => num(x)).join(", ")}]`, `revenue = ${r.rev.map(num).join(" + ")} = <b>${usd(r.revenue)}</b>`,
      `Ps − Cs = [${v.P.map((p, i) => f(p - v.C[i])).join(", ")}]`, `profit = ${r.prof.map((x) => f(x)).join(" + ").replaceAll("+ −", "− ")} = <b>${usd(r.profit)}</b>`] },
  { id: "water", run: M.circuit, book: { Va: 4, Vb: 6, R1: 1, R2: 2, R3: 3 }, anim: true,
    controls: [c("Va", "v1", "V", 0, 12, 0.5), c("Vb", "v2", "V", 0, 12, 0.5), c("R1", "R1", "kΩ", 0.5, 10, 0.5), c("R2", "R2", "kΩ", 0.5, 10, 0.5), c("R3", "R3", "kΩ", 0.5, 10, 0.5)],
    outs: [o("v3", "v3", "V", f), o("I1", "I1", "mA", f), o("I2", "I2", "mA", f), o("I3", "I3", "mA", f)],
    steps: (v, r) => [
      `Row 1: I1 = (${f(v.Va)} − ${f(r.v3)}) V ÷ ${f(v.R1)} kΩ = <b>${f(r.I1)} mA</b>`, `Row 2: I2 = (${f(v.Vb)} − ${f(r.v3)}) V ÷ ${f(v.R2)} kΩ = <b>${f(r.I2)} mA</b>`,
      `Row 3: I3 = ${f(r.v3)} V ÷ ${f(v.R3)} kΩ = <b>${f(r.I3)} mA</b>`, `Row 4: ${f(r.I1)} + (${f(r.I2)}) − ${f(r.I3)} = ${f(r.I1 + r.I2 - r.I3)}, so what flows in flows out.`] },
  { id: "tray", book: { R: 1, n: 1000, seed: 1 },
    run: (v) => { const KEEP = 1500; const w = shower(v.seed); const m = w.marks.find((q) => q.n === v.n); const nin = v.n === 0 ? 0 : m ? m.nin : w.pts[v.n - 1][3]; const A = M.area(nin, v.n, v.R), tr = Math.PI * v.R * v.R; return { pts: w.pts, marks: w.marks, shown: Math.min(v.n, KEEP), last: v.n ? w.pts[Math.min(v.n, KEEP) - 1][2] : false, nin, share: v.n ? nin / v.n : NaN, A, true: tr, err: Math.abs(A - tr) }; },
    controls: [c("R", "R", "", 1, 5, 0.5), { key: "N", sym: "N", unit: "", min: 1, max: 6, step: 1, show: (x) => num(10 ** x) }],
    outs: [o("nin", "Nin", "", (x) => num(x)), o("share", "Nin/N", "", (x) => f(x, 4)), o("A", "A", "", mm), o("true", "pi*R^2", "", mm), o("err", "the error", "", mm)],
    steps: (v, r) => (v.n ? [`Side of the square: 2R = ${f(2 * v.R)}, so its area is ${f(4 * v.R * v.R)}`, `Share inside: ${num(r.nin)} ÷ ${num(v.n)} = ${f(r.share, 4)}`, `A = ${f(r.share, 4)} × ${f(4 * v.R * v.R)} = <b>${mm(r.A)}</b>`, `True area: π × ${f(v.R)}² = ${mm(r.true)}, so the estimate is off by ${mm(r.err)}`] : ["The tray is empty. Drop a point to start the count."]) },
  { id: "spring", run: M.spring, book: { k: 25, m: 0.1, dt: 0.005, x0: 0.1 }, anim: true,
    controls: [c("k", "k", "N/m", 5, 50, 1), c("m", "m", "kg", 0.05, 0.5, 0.05), c("dt", "deltat", "s", 0.001, 0.02, 0.001), c("x0", "x0", "m", 0.02, 0.2, 0.02)],
    outs: [o("n", "Nt−1", "", num), o("T", "T", "s", f), o("peakE", "max|xE|", "m", ex), o("peakV", "max|xV|", "m", f), o("rE", "Euler energy", "", ex), { ...o("rV", "Verlet energy", "", f), tol: 0.05 }],
    steps: (v, r) => [`ω = √(${f(v.k)}/${f(v.m)}) = ${f(Math.sqrt(v.k / v.m), 2)} rad/s, so one swing takes 2π/ω = ${f(r.T)} s`, `Growth per Euler step: √(1 + ${f(v.k / v.m, 1)} × ${f(v.dt)}²/2) = ${f(r.growth, 6)}`, `After ${num(r.n)} steps: ${f(r.growth, 6)}<sup>${r.n}</sup> × ${f(v.x0)} m = about <b>${ex(r.growth ** r.n * v.x0)} m</b>`, `Verlet’s widest swing over the same time: <b>${f(r.peakV)} m</b>`] },
];
const showers = new Map();
function shower(seed) { if (!showers.has(seed)) { showers.clear(); showers.set(seed, M.shower(seed, 1e6, 1500)); } return showers.get(seed); }
