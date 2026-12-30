// ---------- Page: controls, plots, tables and playback ----------
const T = STR.en, U = T.ui, $ = (q, r = document) => r.querySelector(q), calm = matchMedia("(prefers-reduced-motion: reduce)");
const num = (v, sig = 4) => v == null || !Number.isFinite(v) ? "–" : Math.abs(v) < 1e-9 ? "0" : (Math.abs(v) >= 1e4 ? String(Math.round(v)) : String(+v.toPrecision(sig))).replace("-", "−");
const n3 = v => num(v, 3), cum = (a, dt) => { let c = 0; return a.map(v => c += v * dt); };
const pct = a => a.map(v => v * 100);

// controls: [min, max, step, book value]; seg = named choices
const CFG = {
  p1: { slug: "speed-error", in: { KP: [1, 50, .5, 10], TL: [0, 20, .5, 10], J: [.02, .5, .01, .1], B: [0, 2, .05, 0] },
    rows: o => ({ err: [o.err, "rad/s"], w: [o.after, "rad/s"], Tem: [o.Tem, "N·m"], ia: [o.ia, "A"], tau: [o.tau * 1000, "ms"], fBW: [o.fBW, "Hz"] }),
    tags: (v, o, f) => ({ amp: [n3(o.T[f]) + " A", "trq"], motor: [n3(o.T[f]) + " N·m", "trq"], wheel: [n3(o.w[f]) + " rad/s", "out"], load: [(o.t[f] < o.t0 ? "0" : n3(v.TL)) + " N·m"] }),
    plots: o => [{ x: o.t, s: [["ref", o.t.map(() => 100), "ref"], ["w", o.w, "out", 1]] }, { x: o.t, s: [["T", o.T, "trq", 1]], zero: 1 }] },
  p2: { slug: "integral-action", in: { KP: [0, .2, .005, .03], KI: [.02, 1, .01, .1], J: [.002, .05, .001, .01], R: [0, .05, .002, .02] },
    rows: o => ({ err: [o.err, "rad/s"], wn: [o.wn, "rad/s"], zeta: [o.zeta, ""], Tend: [o.T.at(-1), "N·m"] }),
    tags: (v, o, f) => ({ amp: [U.pi], motor: [n3(o.T[f]) + " N·m", "trq"], drum: [n3(o.w[f]) + " rad/s", "out"], load: [n3(o.L[f]) + " N·m"] }),
    plots: o => [{ x: o.t, s: [["w", o.w, "out", 1]], zero: 1 }, { x: o.t, s: [["L", o.L, "ref"], ["T", o.T, "trq"]], zero: 1 }, { poles: o.poles, plane: "s" }] },
  p3: { slug: "torque-lag", in: { KP: [1, 20, .5, 5], KI: [0, 300, 5, 0], J: [.02, .5, .01, .1], tau: [2, 30, 1, 10] },
    after: o => { o.cum = cum(o.w, .0005); o.Cmax = Math.min(20, Math.max(maxAbs(o.C), .1)); },
    rows: o => ({ over: o.stable ? [o.over, "%"] : [null, U.unstable], rise: o.stable ? [o.rise && o.rise * 1000, "ms"] : [null, U.unstable], zeta: o.stable ? [o.zeta, ""] : [null, U.unstable], KPopt: [o.KPopt, "N·m per rad/s"], Tpk: o.stable ? [o.Tpk, "N·m"] : [null, U.unstable] }),
    tags: (v, o, f) => ({ amp: [n3(v.tau) + " ms"], motor: [cutoff(o.T[f]) + " N·m", "trq"], wheel: [cutoff(o.w[f] * 100) + " %", "out"], dial: [cutoff(o.C[f]) + " N·m"] }),
    plots: o => [{ x: o.t, s: [["ref", o.t.map(() => 100), "ref"], ["w", pct(o.w), "out", 1]], lim: [-60, 220] }, { x: o.t, s: [["C", o.C, "ref"], ["T", o.T, "trq"]], zero: 1, lim: [-20, 20] }, { poles: o.poles, plane: "s" }] },
  p4: { slug: "sampled-control", in: { p: [.05, .6, .0001, .2027], i: [.005, .15, .00001, .03512], Ts: [.3, 10, .1, 1], J: [.002, .05, .001, .01] },
    after: o => { o.cum = cum(o.w, 1); },
    rows: o => ({ over: o.stable ? [o.over, "%"] : [null, U.unstable], rise: o.stable ? [o.rise, ""] : [null, U.unstable], ms: o.stable ? [o.rise && o.rise * o.T * 1000, "ms"] : [null, U.unstable], KP: [o.KP, "N·m per rad/s"], KI: [o.KI, "N·m per rad/s"] }),
    tags: (v, o, f) => ({ motor: [cutoff(o.Tq[f]) + " N·m", "trq"], disc: [U.every(n3(v.Ts))], wheel: [cutoff(o.w[f] * 100) + " %", "out"], chip: [U.sample(o.k[f])], rack: [U.latest(cutoff(o.fb[f] * 100)), "out"] }),
    plots: o => [{ x: o.k, s: [["ref", o.k.map(() => 100), "ref"], ["w", pct(o.w), "out", 1]], dots: 1, lim: [-60, 220] }, { x: o.k, s: [["T", o.Tq, "trq", 1]], step: 1, zero: 1, lim: [-20, 20] }, { poles: o.poles, plane: "z" }] },
  p5: { slug: "braking-distance", in: { w1: [50, 900, 1, 447], D: [20, 200, 5, 100], Tm: [2, 20, .5, 10], J: [.002, .04, .001, .01] },
    rows: o => ({ wmax: [o.wmax, "rad/s"], need: [o.need, "rad"], left: [Math.abs(o.left) < .15 ? 0 : o.left, "rad"], tb: [o.tb * 1000, "ms"] }),
    tags: (v, o, f) => ({ motor: [(o.w[f] > 0 ? "−" + n3(v.Tm) : "0") + " N·m", "trq"], table: [n3(o.w[f]) + " rad/s", "out"], zone: [n3(o.need) + " rad", "trq"], target: [v.D - o.pos[f] < -.2 ? U.past(n3(o.pos[f] - v.D)) : U.toGo(n3(Math.max(0, v.D - o.pos[f])))] }),
    plots: (o, v) => { const X = Array.from({ length: 81 }, (_, k) => v.D * k / 80); return [{ xy: 1, rev: 1, s: [["lim", X.map(x => Math.sqrt(2 * o.a * x)), "trq", 0, X], ["w", o.w, "out", 0, o.pos.map(p => v.D - p)]], xl: T.p5.xPhase }, { x: o.t, s: [["w", o.w, "out", 1]], zero: 1 }]; } },
  p6: { slug: "holding-position", in: { p: [.01, .2, .0001, .0516627], d: [.05, .6, .0001, .21609], i: [0, .03, .0001, .0052195], TL: [0, 10, .25, 5] },
    rows: o => o.stable ? ({ sag: [o.sag, "mrad"], final: [o.final, "mrad"], rise: [o.rise, "samples"], over: [o.over < .05 ? 0 : o.over, "%"], KPr: [o.KP, "N·m/rad"] }) : ({ sag: [null, U.unstable], final: [null, U.unstable], rise: [null, U.unstable], over: [null, U.unstable], KPr: [o.KP, "N·m/rad"] }),
    tags: (v, o, f) => ({ motor: [cutoff(o.q[f]) + " N·m", "trq"], arm: [cutoff(-o.th[f], 3) + " mrad", "out"], scale: [U.mark], load: [n3(v.TL) + " N·m"] }),
    plots: (o, v) => [{ x: o.k, s: [["ref", o.k.map(() => 0), "ref"], ["th", o.th.map(x => -x), "out", 1]], lim: [-40, 40] }, { x: o.k, s: [["L", o.k.map(() => v.TL), "ref"], ["T", o.q, "trq"]], zero: 1, lim: [-40, 40] }, { poles: o.poles, plane: "z" }] },
  p7: { slug: "smooth-paths", in: { mode: [0, 2, 1, 0], mid: [6, 14, .5, 11], gap: [20, 100, 5, 50], J: [.002, .05, .001, .01] },
    after: o => { o.scale = o.Tpk; },
    rows: o => ({ Tpk: [o.Tpk, "N·m"], err: [o.err, "mrad"], jump: o.mode === 0 ? [Math.max(...o.y.slice(1).map((y, k) => Math.abs(y - o.y[k]))), "mrad step"] : [o.jump, "rad/s"], dur: [6 * o.h, "ms"] }),
    tags: (v, o, f) => ({ track: [T.p7.in.mode[3][v.mode], "out"], cart: [n3(o.th[f]) + " mrad", "out"], dial: [n3(o.q[f]) + " N·m", "trq"] }),
    plots: o => [{ x: o.t, refStep: o.mode === 0, s: [["ref", o.r, "ref"], ["th", o.th, "out"]], pts: o.y.map((y, k) => [k * o.h, y]) }, { x: o.t, s: [["T", o.q, "trq"]], zero: 1 }] },
  p8: { slug: "shaft-resonance", in: { KK: [1000, 40000, 100, 5000], KV: [.01, .5, .01, .15], JL: [.0002, .003, .0001, .0007], g: [0, 3, 1, 0] }, fix: v => ({ ...v, g: [1, .5, .25, .125][v.g] }),
    after: o => { o.cum = cum(o.wl, .0003 / 12 * 1.6); },
    rows: o => ({ fTR: [o.fTR, "Hz"], fBW: [o.fBW, "Hz"], ratio: [o.ratio, "times"], grow: o.stable ? [100 * o.rho ** 10, "%"] : [null, U.unstable], KP: [o.KP, "N·m per rad/s"] }),
    tags: (v, o, f) => ({ motor: [cutoff(o.q[f], 2) + " N·m", "trq"], wheelM: [cutoff(o.wm[f] * 100) + " %"], shaft: [cutoff(o.tw[f], 2) + " mrad", "out"], wheelL: [cutoff(o.wl[f] * 100) + " %", "out"], sensor: [n3(o.fTR) + " Hz"] }),
    plots: o => [{ x: o.t, s: [["ref", o.t.map(() => 100), "ref"], ["wm", pct(o.wm), "alt"], ["wl", pct(o.wl), "out"]], lim: [-60, 260] }, { x: o.t, s: [["tw", o.tw, "out"]], zero: 1, lim: [-.5, .5] }] },
};
const cutoff = (v, s = 3) => Math.abs(v) >= 1000 ? (v < 0 ? "< −999" : "> 999") : num(Math.abs(v) < 5e-4 ? 0 : v, s);
const IDS = Object.keys(CFG), state = {}, done = new Set();
const bookOf = id => Object.fromEntries(Object.entries(CFG[id].in).map(([k, a]) => [k, a[3]]));
IDS.forEach(id => state[id] = { v: bookOf(id), pick: {} });
const solve = (id, raw) => { const c = CFG[id], v = c.fix ? c.fix(raw) : raw, o = MODEL[id](v); o.mode = v.mode; c.after?.(o); return { v, o }; };

// ---- plots ----
function ticks(a, b, n) { const r = (b - a) / n, p = 10 ** Math.floor(Math.log10(r)), m = [1, 2, 2.5, 5, 10].find(q => q * p >= r - 1e-12) * p, o = []; for (let k = Math.ceil(a / m - 1e-9); k * m <= b + 1e-9 * m; k++) o.push(+(k * m).toPrecision(10)); return o; }
function drawPlot(host, p, ghost, title, xl, names) {
  const w = Math.max(240, host.clientWidth), h = 212, m = { l: 46, r: 12, t: 10, b: 38 }, iw = w - m.l - m.r, ih = h - m.t - m.b;
  const head = s => `<h4>${title}</h4><p class="key">${s}</p>`;
  if (p.poles) {
    const z = p.plane === "z", all = [...p.poles, ...(ghost?.poles || [])], cy = m.t + ih / 2; let sx, sy, g = "";
    if (z) { const R = Math.min(ih / 2, iw / 2.6), k = 1.15, cx = m.l + iw / 2; sx = x => cx + x * R / k; sy = y => cy - y * R / k; g = `<circle class="unit" cx="${cx}" cy="${cy}" r="${R / k}"/><path class="axis" d="M${cx - R} ${cy}H${cx + R}M${cx} ${cy - R}V${cy + R}"/><text x="${sx(1) + 5}" y="${cy + 14}">1</text>`; }
    else { const reach = Math.max(...all.map(q => Math.max(-q[0], Math.abs(q[1]) * 1.1))) * 1.15 || 1, right = Math.max(reach * .25, ...all.map(q => q[0] * 1.2)), kx = iw / (reach + right), ky = Math.min(kx, ih / 2 / Math.max(1e-9, ...all.map(q => Math.abs(q[1]) * 1.15))); sx = x => m.l + (x + reach) * kx; sy = y => cy - y * ky; const zx = sx(0);
      g = `<rect class="bad" x="${zx}" y="${m.t}" width="${m.l + iw - zx}" height="${ih}"/><path class="axis" d="M${m.l} ${cy}H${m.l + iw}M${zx} ${m.t}V${m.t + ih}"/>` + ticks(-reach, 0, 3).filter(t => t < 0).map(t => `<path class="axis" d="M${sx(t)} ${cy - 3}v6"/><text x="${sx(t)}" y="${cy + 17}" text-anchor="middle">${num(t)}</text>`).join(""); const top = ih / 2 / ky; g += ticks(0, top, 2).filter(t => t > 0 && t < top * .95).map(t => `<path class="axis" d="M${zx - 3} ${sy(t)}h6"/><text x="${zx + 7}" y="${sy(t) + 4}">j${num(t)}</text>`).join(""); }
    const cross = (q, c) => { const X = clamp(sx(q[0]), 6, w - 6), Y = clamp(sy(q[1]), 6, h - 6); return `<path class="${c}" d="M${X - 5} ${Y - 5}l10 10m0 -10l-10 10"/>`; };
    host.innerHTML = head(`<b class="out">×</b> ${U.yours}` + (ghost ? ` <b class="gh">×</b> ${U.ghost}` : "")) + `<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="${title}: ${p.poles.map(q => num(q[0], 3) + (q[1] ? " + j" + num(q[1], 3) : "")).join(", ")}">${g}${(ghost?.poles || []).map(q => cross(q, "gh")).join("")}${p.poles.map(q => cross(q, "out")).join("")}<text x="${m.l + iw / 2}" y="${h - 4}" text-anchor="middle">${z ? U.inZ : U.inS}</text></svg>`;
    return null;
  }
  const gs = ghost ? ghost.s.filter(s => s[3]) : [], xs = p.xy ? p.s.flatMap(s => s[4]) : p.x, x0 = Math.min(...xs), x1 = Math.max(...xs);
  let vals = [...p.s.flatMap(s => s[1]), ...gs.flatMap(s => s[1])]; if (p.lim) vals = vals.map(v => clamp(v, ...p.lim)); if (p.zero) vals.push(0);
  let y0 = Math.min(...vals), y1 = Math.max(...vals); if (y1 - y0 < 1e-9) { y0 -= 1; y1 += 1; } const pad = (y1 - y0) * .08; y0 = p.zero && y0 === 0 ? 0 : y0 - pad; y1 += pad;
  const sx = x => p.rev ? m.l + (x1 - x) / (x1 - x0 || 1) * iw : m.l + (x - x0) / (x1 - x0 || 1) * iw, sy = y => m.t + (y1 - y) / (y1 - y0) * ih;
  const path = (X, Y, stp = p.step) => { let d = ""; const jump = Math.max(1, Math.floor(Y.length / 1300)); for (let k = 0; k < Y.length; k += jump) { const a = sx(X[k]), b = sy(clamp(Y[k], y0 - (y1 - y0), y1 + (y1 - y0))); d += stp && k ? `H${a.toFixed(1)}V${b.toFixed(1)}` : `${k ? "L" : "M"}${a.toFixed(1)} ${b.toFixed(1)}`; } return d; };
  const yt = ticks(y0, y1, 4), xt = ticks(x0, x1, w < 330 ? 4 : 5), id = "c" + Math.random().toString(36).slice(2, 8);
  host.innerHTML = head(p.s.map(s => `<b class="${s[2]}">—</b> ${names[s[0]]}`).join(" ") + (gs.length ? ` <b class="gh">—</b> ${U.ghost}` : "")) + `<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="${title}"><clipPath id="${id}"><rect x="${m.l}" y="${m.t}" width="${iw}" height="${ih}"/></clipPath>` +
    yt.map(t => `<path class="grid" d="M${m.l} ${sy(t)}h${iw}"/><text x="${m.l - 6}" y="${sy(t) + 4}" text-anchor="end">${num(t)}</text>`).join("") + xt.map(t => `<text x="${sx(t)}" y="${m.t + ih + 16}" text-anchor="middle">${num(t)}</text>`).join("") +
    `<text x="${m.l + iw / 2}" y="${h - 3}" text-anchor="middle">${p.xl || xl}</text><g clip-path="url(#${id})">` + gs.map(s => `<path class="gh" d="${path(s[4] || ghost.x, s[1])}"/>`).join("") + p.s.map(s => `<path class="${s[2]}" d="${path(s[4] || p.x, s[1], p.step || (p.refStep && s[2] === "ref"))}"/>`).join("") +
    (p.dots ? p.s.filter(s => s[2] === "out").map(s => s[1].map((v, k) => `<circle class="dot" cx="${sx(p.x[k])}" cy="${sy(clamp(v, y0 - 1e3, y1 + 1e3))}" r="2"/>`).join("")).join("") : "") + (p.pts || []).map(([a, b]) => `<circle class="pt" cx="${sx(a)}" cy="${sy(b)}" r="3.5"/>`).join("") + `<circle class="now" r="4.5" style="display:none"/><path class="cur" d=""/></g></svg>`;
  const cur = $(".cur", host), now = $(".now", host);
  return f => { if (p.xy) { const s = p.s.find(s => s[2] === "out"); now.style.display = ""; now.setAttribute("cx", sx(s[4][f])); now.setAttribute("cy", sy(s[1][f])); } else cur.setAttribute("d", `M${sx(p.x[f]).toFixed(1)} ${m.t}v${ih}`); };
}

// ---- one problem on screen ----
let cur = null, raf = 0;
const shell = $("#lesson"), nav = $("#nav");
nav.innerHTML = IDS.map((id, k) => `<a href="#${CFG[id].slug}" data-id="${id}"><span>${k + 1}</span>${T[id].nav}</a>`).join("");
const quiz = (id, kind, q) => `<fieldset class="quiz" data-kind="${kind}"><legend>${q.q}</legend>${q.o.map((o, k) => `<label><input type="radio" name="${id}-${kind}" value="${k}"><span>${o}</span></label>`).join("")}<p class="why" role="status"></p></fieldset>`;

function show(id) {
  cancelAnimationFrame(raf); raf = 0; cur?.off?.();
  const t = T[id], c = CFG[id], st = state[id], k = IDS.indexOf(id), nx = IDS[k + 1];
  document.title = `${t.nav} – ${T.title}`;
  nav.querySelectorAll("a").forEach(a => a.dataset.id === id ? (a.setAttribute("aria-current", "page"), a.scrollIntoView({ block: "nearest", inline: "center" })) : a.removeAttribute("aria-current"));
  shell.innerHTML = `
  <header class="lead"><div class="wrap two"><div><p class="chap">${U.chapter(k + 1)}. ${t.ref}</p><h1>${t.title}</h1>${t.problem}<p class="note">${t.note}</p></div><div class="ask"><h2>${U.predict}</h2>${quiz(id, "predict", t.predict)}</div></div></header>
  <section class="wrap lab" aria-label="${U.controls}"><div class="stage"><div class="fig"></div><div class="bar"><button type="button" class="play"></button><label class="scrub"><span class="vh">${U.time}</span><input type="range" min="0" max="1000" value="0" aria-label="${U.time}"></label></div></div>
   <div class="side"><div class="ctl">${Object.entries(c.in).map(([key, a]) => { const [name, sym, unit, seg] = t.in[key]; return seg ? `<fieldset class="seg"><legend>${name} ${sym}</legend><div>${seg.map((s, n) => `<label><input type="radio" name="${id}-${key}" data-key="${key}" value="${n}"><span>${s}</span></label>`).join("")}</div></fieldset>` : `<label class="sl"><span class="nm">${name} ${sym}</span><output data-out="${key}"></output><input type="range" id="${id}-${key}" data-key="${key}" min="${a[0]}" max="${a[1]}" step="${a[2]}" aria-label="${name}"></label>`; }).join("")}
    <div class="btns">${(t.presets || []).map((p, n) => `<button type="button" data-preset="${n}">${p[0]}</button>`).join("")}<button type="button" class="reset">${U.reset}</button></div></div></div>
   <div class="said"><p class="say" role="status"></p><p class="warn" role="status" hidden></p></div></section>
  <section class="wrap plots">${t.plots.map(() => `<figure></figure>`).join("")}</section>
  <section class="wrap tbl"><table><thead><tr><th scope="col">${U.qty}</th><th scope="col">${U.now}</th><th scope="col">${U.book}</th><th scope="col">${U.change}</th></tr></thead><tbody></tbody></table></section>
  <section class="wrap two text"><div><h2>${U.theory}</h2>${t.theory}</div><div><h2>${U.work}</h2><ol class="work"></ol></div></section>
  <section class="end"><div class="wrap two"><div><h2>${U.check}</h2><p class="src">${t.check.src ? U.from + ": " + t.check.src : U.added[0].toUpperCase() + U.added.slice(1)}</p>${quiz(id, "check", t.check)}</div><div><h2>${U.recap}</h2><p>${t.recap}</p><p>${t.next}</p><a class="go" href="#${CFG[nx || IDS[0]].slug}">${nx ? `${U.next}: ${T[nx].nav}` : U.first}</a></div></div></section>`;

  shell.querySelectorAll(".lead, .text, .end").forEach(e => { const w = document.createTreeWalker(e, 4); while (w.nextNode()) w.currentNode.data = w.currentNode.data.replace(/(\d) (?=N·m|ms|rad|mrad|kg|Hz|A\b|µs|samples)/g, "$1\u00a0"); });
  const book = solve(id, bookOf(id)), bookRows = c.rows(book.o), figs = [...shell.querySelectorAll(".plots figure")], figHost = $(".fig", shell);
  const btn = $(".play", shell), scrub = $(".scrub input", shell), say = $(".say", shell), warn = $(".warn", shell);
  let narrow = innerWidth < 700, fig = new Figure(figHost, id, narrow), now, rows, cursors = [], at = 0, playing = !calm.matches, seen = true, last = 0;
  const len = () => (now.o.t || now.o.k).length;
  const paint = () => { const f = Math.min(len() - 1, Math.round(at * (len() - 1))); fig.frame(f, c.tags(now.v, now.o, f)); cursors.forEach(g => g?.(f)); scrub.value = at * 1000; };
  const plots = () => { const B = c.plots(book.o, book.v), P = c.plots(now.o, now.v), off = isBook(); cursors = P.map((p, n) => drawPlot(figs[n], p, off ? null : B[n], t.plots[n], t.x, t.series)); };
  const isBook = () => Object.entries(c.in).every(([key, a]) => Math.abs(st.v[key] - a[3]) < 1e-9);
  const dirOf = (a, b) => { const x = a?.[0], y = b?.[0]; if (x == null || y == null) return x === y ? 0 : 2; return Math.abs(x - y) <= 1e-3 * Math.max(Math.abs(x), Math.abs(y), 1e-6) ? 0 : x > y ? 1 : -1; };
  function sync(changed, was, name) {
    now = solve(id, st.v); const prev = rows; rows = c.rows(now.o);
    for (const [key, a] of Object.entries(c.in)) { const seg = t.in[key][3]; if (seg) shell.querySelectorAll(`[data-key="${key}"]`).forEach(r => r.checked = +r.value === st.v[key]); else { const r = $(`#${id}-${key}`); if (Math.abs(+r.value - st.v[key]) > a[2] * .6 || !changed) r.value = st.v[key]; const s = `${num(st.v[key], 6)} ${t.in[key][2]}`; $(`[data-out="${key}"]`, shell).innerHTML = s; r.setAttribute("aria-valuetext", s); } }
    $("tbody", shell).innerHTML = Object.entries(rows).map(([key, r]) => { const b = bookRows[key], d = r[1] !== b[1] && r[0] != null && b[0] != null ? 0 : dirOf(r, b), name = t.rows[key], cell = q => q[0] == null ? (q[1] === U.unstable ? U.unstable : U.never) : `${num(q[0])} <small>${q[1]}</small>`; return `<tr class="${d ? "chg" : ""}"><th scope="row">${name[0].toUpperCase() + name.slice(1)}</th><td>${cell(r)}</td><td>${cell(b)}</td><td>${d === 1 ? "↑ " + U.up : d === -1 ? "↓ " + U.down : d === 2 ? U.changed : U.same}</td></tr>`; }).join("");
    if (!changed || isBook()) say.textContent = U.atBook;
    else { const u = [], w = [], e = [], pre = changed === "preset"; for (const key in rows) { const d = dirOf(rows[key], (pre ? bookRows : was || prev)[key]), nm = t.rows[key]; (d === 1 ? u : d === -1 ? w : d === 0 ? e : []).push(nm); } const seg = !pre && t.in[changed][3]; say.textContent = pre ? U.moved(name, U.applied, u, w, e) : U.moved(t.in[changed][0], seg ? U.setTo(seg[st.v[changed]].toLowerCase()) : st.from < st.v[changed] ? "up" : "down", u, w, e); }
    const lim = t.limits(now.v, now.o); warn.hidden = !lim; warn.textContent = lim || "";
    $(".work", shell).innerHTML = t.work(now.v, now.o, num).map(([a, b]) => `<li><span>${a}</span><div>${b}</div></li>`).join("");
    fig.set(now.v, now.o, t.parts, t.fig); plots(); paint();
  }
  const label = () => { btn.textContent = playing ? U.pause : U.play; };
  const tick = ts => { raf = 0; if (!playing || !seen) { last = 0; return; } const dt = last ? Math.min(.05, (ts - last) / 1000) : 0; last = ts; at += dt / 7; if (at >= 1.12) at = 0; const keep = at; at = Math.min(1, at); paint(); at = keep; raf = requestAnimationFrame(tick); };
  const run = () => { if (!raf && playing && seen) { last = 0; raf = requestAnimationFrame(tick); } };
  let base = null, key0 = null;       // compare with the state before this drag, not the last pixel of it
  shell.oninput = e => { const key = e.target.dataset.key; if (e.target === scrub) { playing = false; at = scrub.value / 1000; label(); paint(); return; } if (!key) return; if (key0 !== key || !base) { base = rows; key0 = key; st.from = st.v[key]; } st.v[key] = +e.target.value; at = 0; sync(key, base); run(); };
  shell.onchange = e => { if (e.target.dataset.key) { base = null; return; } const f = e.target.closest(".quiz"); if (f) answer(f, +e.target.value); };
  function answer(f, pick) { const kind = f.dataset.kind, q = t[kind], ok = pick === q.a; st.pick[kind] = pick; f.dataset.state = ok ? "ok" : "no"; f.querySelectorAll("label").forEach((l, n) => { l.classList.toggle("right", n === q.a); l.classList.toggle("picked", n === pick); $("input", l).checked = n === pick; }); $(".why", f).textContent = `${ok ? U.right : U.wrong} ${q.why}`; if (kind === "check") { done.add(id); mark(); } }
  shell.onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b === btn) { playing = !playing; if (playing && at >= 1) at = 0; label(); run(); } else if (b.dataset.preset) { Object.assign(st.v, t.presets[b.dataset.preset][1]); if (id === "p8") st.v.g = [1, .5, .25, .125].indexOf(st.v.g); base = null; at = 0; sync("preset", null, t.presets[b.dataset.preset][0]); run(); } else if (b.classList.contains("reset")) { st.v = bookOf(id); base = null; at = 0; sync(); run(); } };
  const io = new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; run(); }); io.observe($(".lab", shell));
  let size = innerWidth; const onSize = () => { if (innerWidth === size) return; size = innerWidth; if ((innerWidth < 700) !== narrow) { narrow = !narrow; fig = new Figure(figHost, id, narrow); fig.set(now.v, now.o, t.parts, t.fig); } plots(); paint(); };
  addEventListener("resize", onSize);
  if (!playing) at = .5;
  sync(); label(); run();
  for (const kind in st.pick) answer($(`.quiz[data-kind="${kind}"]`, shell), st.pick[kind]);
  cur = { id, off: () => { io.disconnect(); removeEventListener("resize", onSize); } };
}
const mark = () => { nav.querySelectorAll("a").forEach(a => { const d = done.has(a.dataset.id); a.classList.toggle("done", d); d ? a.title = U.solved : a.removeAttribute("title"); }); try { localStorage.setItem("drive-lab-done", [...done].join(",")); } catch {} };
const route = first => { const id = IDS.find(k => CFG[k].slug === location.hash.slice(1)) || IDS[0]; if (cur?.id === id) return; show(id); if (!first) { scrollTo(0, 0); $("h1", shell).tabIndex = -1; $("h1", shell).focus({ preventScroll: true }); } };
$("#title").textContent = T.title; $("#intro").textContent = T.intro; $("#foot").textContent = T.foot; nav.parentNode.setAttribute("aria-label", U.nav);
function start(d) { try { (localStorage.getItem("drive-lab-done") || "").split(",").filter(x => CFG[x]).forEach(x => done.add(x)); } catch {} for (const id in d?.st || {}) if (state[id]) { Object.assign(state[id].v, d.st[id].v); state[id].pick = d.st[id].pick || {}; } mark(); route(true); }
addEventListener("hashchange", () => route());
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ st: state })); hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
