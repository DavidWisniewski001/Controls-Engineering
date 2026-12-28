import * as M from "./model.js";
import { FIGS } from "./fig.js";
import { EN, PARAMS } from "./strings.js";
const STR = EN, U = STR.ui, PROB = STR.problems;
const MODEL = { plot: M.pendulum, hang: M.hang, cart: M.cart, plane: M.plane, furnace: M.furnace, lead: M.lead, servo: M.servo, carts: M.twoCarts, search: M.search, lqr: M.lqr };
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const still = matchMedia("(prefers-reduced-motion: reduce)");
const num = (v, d) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d).replace("-", "−");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const bookOf = (id) => Object.fromEntries(PARAMS[id].map((p) => [p.key, p.book]));

// ---------- plots
function niceStep(span, n) { const r = span / n, e = 10 ** Math.floor(Math.log10(r)); return [1, 2, 2.5, 5, 10].map((q) => q * e).find((q) => q >= r); }
function draw(el, s) {
  const W = Math.max(280, el.clientWidth), H = s.h || 210, L = 46, R = 12, T = 12, B = 34, w = W - L - R, h = H - T - B, [x0, x1] = s.x, [y0, y1] = s.y;
  const lx = s.logx ? (v) => Math.log10(v) : (v) => v, X = (v) => L + (lx(v) - lx(x0)) / (lx(x1) - lx(x0)) * w, Y = (v) => T + (1 - (v - y0) / (y1 - y0)) * h, id = "c" + el.dataset.plot;
  let g = "";
  const dec = (st) => Math.max(0, -Math.floor(Math.log10(st) + 1e-9) + (/^2\.5|25/.test(String(st)) ? 1 : 0));
  if (s.logx) for (let e = Math.round(lx(x0)); e <= Math.round(lx(x1)); e++) for (let q = 1; q < 10; q++) { const v = q * 10 ** e; if (v > x1 * 1.001) break; g += `<line class="${q === 1 ? "g1" : "g0"}" x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${T + h}"/>`; if (q === 1) g += `<text class="tk" x="${X(v)}" y="${T + h + 14}" text-anchor="middle">${v}</text>`; }
  else { const st = s.xt || niceStep(x1 - x0, Math.min(8, w / 48)); for (let v = Math.ceil(x0 / st - 1e-9) * st; v <= x1 + 1e-9; v += st) g += `<line class="${Math.abs(v) < 1e-9 && s.axes ? "ax" : "g0"}" x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${T + h}"/><text class="tk" x="${X(v)}" y="${T + h + 14}" text-anchor="middle">${num(v, dec(st))}</text>`; }
  const sy = s.yt || niceStep(y1 - y0, h / 34); for (let v = Math.ceil(y0 / sy - 1e-9) * sy; v <= y1 + 1e-9; v += sy) g += `<line class="${Math.abs(v) < 1e-9 ? "ax" : "g0"}" x1="${L}" x2="${L + w}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tk" x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${num(v, dec(sy))}</text>`;
  const cl = (v) => Math.max(y0 - (y1 - y0) * 3, Math.min(y1 + (y1 - y0) * 3, v)), line = (xs, ys) => { let d = ""; for (let i = 0; i < xs.length; i++) d += (i ? "L" : "M") + X(xs[i]).toFixed(1) + " " + Y(cl(ys[i])).toFixed(1); return d; };
  let b = (s.bands || []).map((a) => `<rect class="band" x="${X(a.x0 ?? x0)}" y="${Y(a.y1 ?? y1)}" width="${X(a.x1 ?? x1) - X(a.x0 ?? x0)}" height="${Math.max(0, Y(a.y0 ?? y0) - Y(a.y1 ?? y1))}"/>`).join("");
  b += (s.series || []).map((a) => `<path class="s ${a.c}" d="${line(a.x, a.y)}"/>`).join("") + (s.extra ? s.extra(X, Y) : "");
  const leg = (s.legend || []).map(([c, t]) => `<span class="lg"><svg width="22" height="8" aria-hidden="true"><line class="s ${c}" x1="1" x2="21" y1="4" y2="4"/></svg>${t}</span>`).join("");
  el.innerHTML = `<figcaption><span class="pt">${s.title}</span>${leg}</figcaption><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${s.title.replace(/<[^>]+>/g, "")}"><clipPath id="${id}"><rect x="${L}" y="${T}" width="${w}" height="${h}"/></clipPath>${g}<g clip-path="url(#${id})">${b}<line class="cur" y1="${T}" y2="${T + h}" x1="-9" x2="-9"/></g><rect class="fr0" x="${L}" y="${T}" width="${w}" height="${h}"/><text class="al" x="${L + w}" y="${H - 4}" text-anchor="end">${s.xl}</text><text class="al" x="4" y="${T - 2}" style="display:none"></text></svg>`;
  el._cur = s.time ? (t) => { const c = $(".cur", el), q = t >= x0 && t <= x1 ? X(t) : -9; c.setAttribute("x1", q); c.setAttribute("x2", q); } : null;
}
const range = (arrs, lo, hi, pad = 0.08) => { let a = lo ?? Infinity, b = hi ?? -Infinity; arrs.forEach((r) => r.forEach((v) => { if (v < a) a = v; if (v > b) b = v; })); const p = (b - a) * pad; return [a - p, b + p]; };
const clampR = ([a, b], lo, hi) => [Math.max(a, lo), Math.min(b, hi)];
const cross = (X, Y, [a, b], c = "x") => `<path class="${c}" d="M${X(a) - 4.5} ${Y(b) - 4.5}l9 9m0 -9l-9 9"/>`, ring = (X, Y, [a, b], c = "o") => `<circle class="${c}" cx="${X(a)}" cy="${Y(b)}" r="4.5"/>`, dot = (X, Y, a, b, c = "pt0") => `<circle class="${c}" cx="${X(a)}" cy="${Y(b)}" r="4.5"/>`;
const NB = [["now", U.nowLine], ["book", U.bookLine]];
const lp = (br) => (X, Y) => br.map((b) => `<path class="s loc" d="${b.map((z, i) => (i ? "L" : "M") + X(z[0]).toFixed(1) + " " + Y(z[1]).toFixed(1)).join("")}"/>`).join("");
const L10N = STR.plots = {
  t: "t, seconds", re: "real part", w: "ω, rad/s",
  bob: "The bob, point by point", x: "Position of the mass, m", y: "Position of the load, m", poles: "Poles", step: "Response to a unit step", pitch: "Pitch, in units of the command", loc2: "Root locus, target circled", loc: "Root locus (× start, ○ end, red: now)", temp: "Temperature at the thermometer", lim: "Largest safe gain against dead time", mag: "Magnitude, dB", ph: "Phase, degrees", pos: "Cart positions, m", force: "Actuator force, N", vel: "Speed of first cart: true and estimated, m/s", srch: "Step response of the selected pin", pk: "Peak against a, at the selected K", st: "Position and push",
};
const PLOTS = {
  plot: (p, o, b) => { const c = o.paths[1], r = b.paths[1], cx = o.xp[1], cy = o.yp[1]; return [{ title: L10N.bob, h: 300, x: [cx - 1, cx + 1], y: [cy - 0.72, cy + 0.72], xl: "x", series: [{ x: r.map((q) => q[0] - b.xp[1] + cx), y: r.map((q) => q[1] - b.yp[1] + cy), c: "book" }, { x: c.map((q) => q[0]), y: c.map((q) => q[1]), c: "now" }], legend: NB, extra: (X, Y) => (o.n < 80 ? c.map((q) => dot(X, Y, q[0], q[1], "pt1")).join("") : "") }]; },
  hang: (p, o, b) => [{ title: L10N.x, x: [0, 5], y: range([o.x, b.x], 0), xl: L10N.t, time: 1, series: [{ x: b.t, y: b.x, c: "book" }, { x: o.t, y: o.y, c: "alt" }, { x: o.t, y: o.x, c: "now" }], legend: [["now", "mass x"], ["alt", "joint y"], ["book", "x, book"]] },
    { title: L10N.poles, x: clampR(range([o.poles.map((z) => z[0]), b.poles.map((z) => z[0])], undefined, 2), -45, 5), y: range([o.poles.map((z) => z[1]), b.poles.map((z) => z[1])], -5, 5, 0.15), xl: L10N.re, axes: 1, extra: (X, Y) => b.poles.map((z) => cross(X, Y, z, "x bk")).join("") + o.poles.map((z) => cross(X, Y, z, "x nw")).join("") }],
  cart: (p, o, b) => [{ title: L10N.y, x: [0, 8], y: range([o.y, b.y], 0), xl: L10N.t, time: 1, series: [{ x: [0, 8], y: [p.u, p.u], c: "ref" }, { x: b.t, y: b.y, c: "book" }, { x: o.t, y: o.y, c: "now" }], legend: [...NB, ["ref", "cart u"]] },
    { title: L10N.poles, x: clampR(range([o.poles.map((z) => z[0]), b.poles.map((z) => z[0])], undefined, 1), -30, 3), y: range([o.poles.map((z) => z[1]), b.poles.map((z) => z[1])], -4, 4, 0.15), xl: L10N.re, axes: 1, extra: (X, Y) => b.poles.map((z) => cross(X, Y, z, "x bk")).join("") + o.poles.map((z) => cross(X, Y, z, "x nw")).join("") + ring(X, Y, [-p.k / p.b, 0], "o nw") }],
  plane: (p, o, b) => [{ title: L10N.loc, h: 260, x: [-4, 4], y: [-4, 4], xl: L10N.re, axes: 1, xt: 1, yt: 1, bands: [{ x0: 0 }], extra: (X, Y) => lp(M.locus(o.D, [1, p.a], 200, 300))(X, Y) + o.open.map((z) => cross(X, Y, z)).join("") + ring(X, Y, [o.zero, 0]) + o.poles.map((z) => dot(X, Y, z[0], z[1])).join("") },
    { title: L10N.pitch, h: 170, x: [0, 20], y: clampR(range([o.y, b.y], 0), -5, 6), xl: L10N.t, time: 1, series: [{ x: b.t, y: b.y, c: "book" }, { x: o.t, y: o.y, c: "now" }], legend: NB }],
  furnace: (p, o, b) => { const Ts = Array.from({ length: 80 }, (_, i) => 0.1 + 4.9 * i / 79); return [{ title: L10N.temp, x: [0, 20], y: clampR(range([o.c, b.c], 0, 1), -1.2, 2.6), xl: L10N.t, time: 1, series: [{ x: b.t, y: b.c, c: "book" }, { x: o.t, y: o.c, c: "now" }], legend: NB },
    { title: L10N.lim, x: [0, 5], y: [0, 6], xl: "dead time T, seconds", series: [{ x: Ts, y: Ts.map((T) => M.critPade(T)), c: "book" }, { x: Ts, y: Ts.map((T) => M.critDelay(T).K), c: "alt" }], legend: [["alt", "exact"], ["book", "Padé"]], extra: (X, Y) => dot(X, Y, o.T, p.K) }]; },
  lead: (p, o, b) => [{ title: L10N.step, h: 240, x: [0, 5], y: clampR(range([o.y, o.y0], 0), -0.5, 2.5), xl: L10N.t, series: [{ x: o.t, y: o.y0, c: "alt" }, { x: b.t, y: b.y, c: "book" }, { x: o.t, y: o.y, c: "now" }], legend: [["now", U.nowLine], ["book", "book’s design"], ["alt", "no compensator"]] },
    { title: L10N.loc2, h: 260, x: [-8, 2], y: [-5, 5], xl: L10N.re, axes: 1, extra: (X, Y) => M.locus([1, 2, 0], [1], 200, 300).map((q) => `<path class="s alt" d="${q.map((z, i) => (i ? "L" : "M") + X(z[0]).toFixed(1) + " " + Y(z[1]).toFixed(1)).join("")}"/>`).join("") + lp(M.locus(o.D, [1, p.z], 900, 300))(X, Y) + [[0, 0], [-2, 0], [-p.p, 0]].map((z) => cross(X, Y, z)).join("") + ring(X, Y, [-p.z, 0]) + o.poles.map((z) => dot(X, Y, z[0], z[1])).join("") + [1, -1].map((g) => `<circle class="tg" cx="${X(o.s1[0])}" cy="${Y(g * o.s1[1])}" r="9"/>`).join(""), legend: [["loc", "with"], ["alt", "without"]] }],
  servo: (p, o, b) => [{ title: L10N.mag, h: 185, x: [0.1, 100], y: [-80, 60], yt: 20, logx: 1, xl: L10N.w, series: [{ x: b.w, y: b.dB, c: "book" }, { x: o.w, y: o.dB, c: "now" }], legend: NB, extra: (X, Y) => { const y = 20 * Math.log10(p.K / o.Kc); return `<path class="mg" d="M${X(o.wp)} ${Y(0)}V${Y(y)}"/>` + dot(X, Y, o.wg, 0, "pt1") + `<text class="ml" x="${X(o.wp) + 7}" y="${(Y(0) + Y(y)) / 2 + 4}">${num(o.GM, 1)} dB</text>`; } },
    { title: L10N.ph, h: 185, x: [0.1, 100], y: [-280, -80], yt: 45, logx: 1, xl: L10N.w, series: [{ x: [0.1, 100], y: [-180, -180], c: "ref" }, { x: b.w, y: b.ph, c: "book" }, { x: o.w, y: o.ph, c: "now" }], extra: (X, Y) => `<path class="mg" d="M${X(o.wg)} ${Y(-180)}V${Y(o.PM - 180)}"/>` + dot(X, Y, o.wp, -180, "pt1") + `<text class="ml" x="${X(o.wg) - 7}" y="${Y(-180) + (o.PM > 0 ? 16 : -8)}" text-anchor="end">${num(o.PM, 1)}°</text>` },
    { title: L10N.step, h: 150, x: [0, 15], y: clampR(range([o.y, b.y], 0), -2, 4), xl: L10N.t, time: 1, series: [{ x: b.t, y: b.y, c: "book" }, { x: o.t, y: o.y, c: "now" }] }],
  carts: (p, o, b) => { const c = (r, i) => r.x.map((q) => q[i]); return [{ title: L10N.pos, h: 180, x: [0, 4], y: range([c(o, 0), c(o, 1), c(b, 1)], -0.02, 0.1), xl: L10N.t, time: 1, series: [{ x: b.t, y: c(b, 0), c: "book" }, { x: b.t, y: c(b, 1), c: "book" }, { x: o.t, y: c(o, 1), c: "alt" }, { x: o.t, y: c(o, 0), c: "now" }], legend: [["now", "first cart"], ["alt", "second cart"], ["book", "book"]] },
    { title: L10N.force, h: 150, x: [0, 4], y: range([o.u, b.u], -10, 5), xl: L10N.t, time: 1, series: [{ x: b.t, y: b.u, c: "book" }, { x: o.t, y: o.u, c: "now" }] },
    { title: L10N.vel, h: 150, x: [0, 1], y: range([c(o, 2).slice(0, 201), o.xhat.slice(0, 201).map((q) => q[0])], -0.2, 0.05), xl: L10N.t, time: 1, series: [{ x: o.t, y: o.xhat.map((q) => q[0]), c: "est" }, { x: o.t, y: c(o, 2), c: "now" }], legend: [["now", "true"], ["est", "estimated"]] }]; },
  search: (p, o, b) => { const g = M.pidGrid()[o.i]; return [{ title: L10N.srch, x: [0, 8], y: clampR(range([o.y, b.y], 0), -1, 3.2), xl: L10N.t, bands: p.lo < p.hi ? [{ y0: 1 + p.lo / 100, y1: 1 + p.hi / 100 }] : [], series: [{ x: b.t, y: b.y, c: "book" }, { x: o.t, y: o.y, c: "now" }], legend: NB },
    { title: L10N.pk, x: [0, 3], y: [0.6, Math.max(2, Math.min(3.2, g[29] * 1.04))], xl: "a", bands: p.lo < p.hi ? [{ y0: 1 + p.lo / 100, y1: 1 + p.hi / 100 }] : [], series: [{ x: M.GRID.a, y: g, c: "alt" }], extra: (X, Y) => dot(X, Y, M.GRID.a[o.j], o.m) }]; },
  lqr: (p, o, b) => [{ title: L10N.st, x: [0, 10], y: range([o.x.map((q) => q[0]), o.u, b.x.map((q) => q[0])], -0.2, 0.2), xl: L10N.t, time: 1, series: [{ x: b.t, y: b.x.map((q) => q[0]), c: "book" }, { x: o.t, y: o.u, c: "alt" }, { x: o.t, y: o.x.map((q) => q[0]), c: "now" }], legend: [["now", "position"], ["alt", "push"], ["book", "position, book"]] },
    { title: L10N.poles, x: [-4.2, 0.6], y: [-1.6, 1.6], xl: L10N.re, axes: 1, extra: (X, Y) => b.poles.map((z) => cross(X, Y, z, "x bk")).join("") + o.poles.map((z) => cross(X, Y, z, "x nw")).join("") }],
};

// ---------- pages
const main = $("#main");
let stop = () => {}, live = null;
const chapters = [...new Set(PROB.map((q) => q.ch))];
$("#nav").innerHTML = `<a href="#start" data-id="start">${U.start}</a>` + chapters.map((c) => { const ps = PROB.filter((q) => q.ch === c); return `<div class="nc"><span>${U.chapter} ${c}. ${ps[0].chT}</span>${ps.map((q) => `<a href="#${q.id}" data-id="${q.id}">${PROB.indexOf(q) + 1}. ${q.title}</a>`).join("")}</div>`; }).join("");
$("#title").textContent = STR.title; $("#menu").textContent = U.menu; $("#skip").textContent = U.skip; document.title = STR.title; document.documentElement.lang = STR.lang;
const menu = (open) => { $("#side").classList.toggle("open", open); $("#menu").setAttribute("aria-expanded", String(open)); };
$("#menu").onclick = () => menu(!$("#side").classList.contains("open"));

function start() {
  const S = STR.startPage;
  main.innerHTML = `<h1>${STR.title}</h1><p class="lead">${S.lead}</p><p>${S.need}</p><h2>${S.pick}</h2><table class="toc"><tbody>${PROB.map((q, i) => `<tr><td>${i + 1}</td><td><a href="#${q.id}">${q.title}</a><br><span>${q.idea}</span></td><td>${U.chapter} ${q.ch}<br><span>${q.ref}</span></td></tr>`).join("")}</tbody></table><h2>${S.howT}</h2><ul>${S.how.map((x) => `<li>${x}</li>`).join("")}</ul><h2>${S.diffT}</h2><ul>${S.diff.map((x) => `<li>${x}</li>`).join("")}</ul><p class="note">${S.foot}</p>`;
}
const quiz = (q, name) => `<fieldset class="quiz" data-quiz="${name}"><legend>${q.q}</legend>${q.o.map((t, i) => `<label><input type="radio" name="${name}" value="${i}"><span>${t}</span></label>`).join("")}<p class="fb" aria-live="polite"></p></fieldset>`;

function problem(q, index) {
  const id = q.id, defs = PARAMS[id], book = bookOf(id), bo = MODEL[id](book), fig = FIGS[id](), p = { ...book }, dur = q.fig.dur, last = q.recap;
  let o = bo;
  const ctl = (d) => d.toggle ? `<div class="ctl tog"><label><input type="checkbox" data-k="${d.key}" checked><span>${q.names[d.key]}</span></label></div>`
    : `<div class="ctl" data-c="${d.key}"><label for="k-${d.key}">${q.names[d.key]} ${d.sym && d.sym !== "×" ? `<i>${d.sym}</i>` : ""}</label><output id="o-${d.key}"></output><div class="trk" style="--b:${(d.book - d.min) / (d.max - d.min)}"><input type="range" id="k-${d.key}" data-k="${d.key}" min="${d.min}" max="${d.max}" step="${d.step}" value="${d.book}"></div>${d.added ? `<small>${U.startAdded}</small>` : ""}</div>`;
  main.innerHTML = `<h1>${q.title}</h1><p class="ref">${q.ref}. ${q.idea}.</p>
<section><h2>${U.problem}</h2>${q.problem}</section>
<section><h2>${U.predict}</h2>${quiz(q.predict, "pr")}</section>
<section class="lab"><h2>${U.interact}</h2>
<div class="grid"><div class="lc"><div class="left"><figure class="iso" data-theme="light"><svg class="iso-svg" viewBox="0 0 ${fig.W} ${fig.H}" role="img" aria-label="${q.fig.alt}">${fig.layers.map((_, i) => `<g data-l="${i}"></g>`).join("")}</svg></figure>
${dur ? `<div class="tp"><button id="play" class="btn"></button><label class="tl"><span>${q.fig.tl || U.time}</span><input type="range" id="time" min="0" max="1000" value="0" aria-label="${q.fig.tl || U.time}"></label><output id="tnow"></output></div>` : ""}
${q.run ? `<div class="tp"><button id="run" class="btn">${q.run}</button></div>` : ""}</div>
<p class="say" id="say"></p><p class="sr" role="status" id="srs"></p>
<div class="ctls" role="group" aria-label="${U.controls}">${defs.map(ctl).join("")}</div>
<div class="acts"><button class="btn" id="reset">${U.reset}</button>${q.presets.map((r, i) => `<button class="btn" data-pre="${i}">${r[0]}</button>`).join("")}${q.action ? `<button class="btn" id="act">${q.action.label}</button><span id="actmsg" role="status"></span>` : ""}</div></div>
<div class="right"><div class="plots">${PLOTS[id](p, o, bo).map((_, i) => `<figure class="plot" data-plot="${i}"></figure>`).join("")}</div></div>
<div class="tw"><table class="qt"><thead><tr><th scope="col">${U.qty}</th><th scope="col">${U.book}</th><th scope="col">${U.now}</th></tr></thead><tbody id="qt"></tbody></table></div></div></section>
<section><h2>${U.theory}</h2><div class="prose">${q.theory()}</div></section>
<section><h2>${U.work}</h2><ol id="steps"></ol></section>
<section><h2>${U.code}</h2><div class="code"><button class="btn" id="copy">${U.copy}</button><pre tabindex="0"><code id="code"></code></pre></div></section>
<section><h2>${U.check}</h2>${quiz(q.check, "ck")}</section>
${last ? `<section class="recap"><h2>${U.recap}</h2><p>${q.recap}</p><p>${q.link}</p></section>` : ""}
<nav class="pn">${index ? `<a href="#${PROB[index - 1].id}"><span>${U.prev}</span>${PROB[index - 1].title}</a>` : `<a href="#start"><span>${U.prev}</span>${U.start}</a>`}${PROB[index + 1] ? `<a class="nx" href="#${PROB[index + 1].id}"><span>${U.next}</span>${PROB[index + 1].title}</a>` : ""}</nav>`;

  for (const [n, z] of [["pr", q.predict], ["ck", q.check]]) { const fs = $(`[data-quiz=${n}]`); fs.onchange = (e) => { const ok = +e.target.value === z.a; $$("label", fs).forEach((l, i) => { l.className = i === +e.target.value ? (ok ? "ok" : "no") : ""; }); const fb = $(".fb", fs); fb.innerHTML = `<b>${ok ? U.right : U.wrong}</b> ${ok || n === "pr" ? z.why : z.why}`; fb.className = "fb on"; }; }
  const groups = $$("[data-l]", main), T = dur ? (o.T || o.Tend || 1) * (id === "plane" ? 0.5 : 1) : 1, pre = q.fig.pre || 0;
  const horizon = () => (id === "plot" ? 1 : (id === "plane" ? 20 : o.T && id !== "furnace" ? o.T : o.Tend || 1));
  let t = id === "plot" ? 1 : id === "search" ? -1 : dur ? horizon() * 0 - pre : 0, playing = false, raf = 0, lastT = 0, scan = 0;
  const changedParts = () => { const c = new Set(defs.filter((d) => Math.abs(p[d.key] - d.book) > 1e-9).map((d) => d.part)); $$("[data-part]", main).forEach((g) => g.classList.toggle("changed", c.has(g.dataset.part))); };
  const paint = (all) => { fig.layers.forEach((l, i) => { if (all || l.dyn) groups[i].innerHTML = l.draw(p, o, t); }); changedParts(); $$(".plot", main).forEach((e) => e._cur && e._cur(t)); if (dur) { const h = horizon(); $("#time").value = Math.max(0, t) / h * 1000; $("#tnow").textContent = id === "plot" ? `${Math.round(Math.max(0, t) * 100)}%` : `${num(Math.max(0, t), 1)} s`; } };
  const plots = () => PLOTS[id](p, o, bo).forEach((s, i) => draw($(`[data-plot="${i}"]`), s));
  const label = () => { const b = $("#play"); if (b) b.textContent = playing ? U.pause : t >= horizon() ? U.replay : U.play; };
  const tick = (now) => { const dt = lastT ? Math.min((now - lastT) / 1000, 0.05) : 0; lastT = now;
    if (id === "search") { scan += dt * 9; const end = o.firstOrder ?? 329, n = Math.min(end, o.firstOrder === null ? scan * 6 : scan); t = n; paint(); if (n >= end) { playing = false; if (o.first) set({ K: M.GRID.K[o.first[0]], a: M.GRID.a[o.first[1]] }); t = -1; $("#run").disabled = false; paint(true); return; } }
    else { t += dt * horizon() / dur; if (t >= horizon()) { t = horizon(); playing = false; } paint(); label(); if (!playing) return; }
    raf = requestAnimationFrame(tick); };
  const go = (from) => { cancelAnimationFrame(raf); if (from !== undefined) t = from; playing = true; lastT = 0; label(); raf = requestAnimationFrame(tick); };
  const halt = () => { playing = false; cancelAnimationFrame(raf); label(); };
  const cell = ([, v, u, d, none]) => (v === null || v === undefined ? none || "–" : typeof v === "string" ? v : `${num(v, d)}${u ? (u === "°" || u === "%" ? u : " " + u) : ""}`);
  const refresh = () => {
    defs.forEach((d) => { if (d.toggle) { $(`[data-k=${d.key}]`).checked = !!p[d.key]; return; } const dec = (String(d.step).split(".")[1] || "").length; $(`#o-${d.key}`).innerHTML = (d.sym === "×" ? "×" : "") + num(p[d.key], dec) + (d.unit ? (d.unit === "°" || d.unit === "%" ? d.unit : " " + d.unit) : "") ; const r = $(`#k-${d.key}`); r.value = p[d.key]; r.setAttribute("aria-valuetext", num(p[d.key], dec) + " " + d.unit); $(`[data-c=${d.key}]`).classList.toggle("moved", Math.abs(p[d.key] - d.book) > 1e-9); });
    const a = q.metrics(book, bo), b = q.metrics(p, o), up = [], down = [], same = [];
    $("#qt").innerHTML = b.map((r, i) => { const A = a[i][1], B = r[1], ta = cell(a[i]), tb = cell(r); let mark = ""; if (ta !== tb) { if (typeof A === "number" && typeof B === "number") { const g = B > A; (g ? up : down).push(r[0]); mark = `<span class="ar" aria-label="${g ? U.upW : U.downW}">${g ? "▲" : "▼"}</span>`; } else { up.txt = up.txt || []; up.txt.push(`${r[0].replace(/^./, (c) => c.toLowerCase())}: ${tb}`); mark = `<span class="ar">●</span>`; } } else same.push(r[0]); return `<tr class="${ta !== tb ? "mv" : ""}"><th scope="row">${r[0]}</th><td>${ta}</td><td>${tb}${mark}</td></tr>`; }).join("");
    const mv = defs.filter((d) => Math.abs(p[d.key] - d.book) > 1e-9).map((d) => (d.toggle ? `${q.names[d.key].toLowerCase()} ${p[d.key] ? U.on : U.off}` : `${q.names[d.key].replace(/^./, (c) => (c.toLowerCase()))} ${p[d.key] > d.book ? U.higher : U.lower}`)), low = (l) => l.map((x) => x.replace(/^(?!Pad)[A-Z](?=[a-z])/, (c) => c.toLowerCase())).join(", ");
    $("#say").innerHTML = !mv.length ? U.same : `<b>${U.withW} ${mv.join(", ")}:</b> ` + ([up.length && `${low(up)} <em>${U.upW}</em>`, down.length && `${low(down)} <em>${U.downW}</em>`, up.txt && up.txt.join("; ")].filter(Boolean).join("; ") || U.noeffect) + "." + (same.length ? ` ${low(same).replace(/^./, (c) => c.toUpperCase())} ${U.unchanged}.` : "");
    $("#steps").innerHTML = q.steps(p, o).map((x) => `<li>${x}</li>`).join(""); $("#code").textContent = q.code(p, o); $("#reset").disabled = !mv.length;
  };
  function set(ch) { Object.assign(p, ch); defs.forEach((d) => { p[d.key] = +(+p[d.key]).toFixed(4); }); o = MODEL[id](p); refresh(); plots(); if (t > horizon()) t = horizon(); paint(true); }
  const replay = () => { if (dur && !still.matches) go(id === "plot" ? 0 : -pre); else if (dur) { t = horizon(); paint(); label(); } };
  $$("[data-k]").forEach((r) => { r.oninput = () => { if (playing) halt(); $("#run") && ($("#run").disabled = false, t = -1); set({ [r.dataset.k]: r.type === "checkbox" ? +r.checked : +r.value }); if (dur && t <= 0 && r.type !== "checkbox") { t = horizon() * (id === "plot" ? 1 : 0.12); paint(true); } }; r.onchange = () => { $("#srs").textContent = $("#say").textContent; replay(); }; });
  $("#reset").onclick = () => { if (id === "search") { halt(); t = -1; $("#run").disabled = false; } set(book); replay(); };
  $$("[data-pre]").forEach((b) => { b.onclick = () => { if (id === "search") { halt(); t = -1; $("#run").disabled = false; } set({ ...book, ...q.presets[+b.dataset.pre][1] }); replay(); }; });
  if (q.action) $("#act").onclick = () => { const r = M.bisector(p.wn, p.zeta), d = Object.fromEntries(defs.map((x) => [x.key, x])), ok = r.z && r.z >= d.z.min && r.z <= d.z.max && r.p >= d.p.min && r.p <= d.p.max; $("#actmsg").textContent = ok ? "" : q.action.fail; if (ok) set({ z: Math.round(r.z / 0.05) * 0.05, p: Math.round(r.p / 0.05) * 0.05 }); };
  if (q.run) $("#run").onclick = () => { $("#run").disabled = true; if (still.matches) { if (o.first) set({ K: M.GRID.K[o.first[0]], a: M.GRID.a[o.first[1]] }); $("#run").disabled = false; return; } scan = 0; go(0); };
  if (dur) { $("#play").onclick = () => { if (playing) halt(); else go(t >= horizon() ? (id === "plot" ? 0 : -pre) : undefined); }; $("#time").oninput = (e) => { halt(); t = +e.target.value / 1000 * horizon(); paint(); label(); }; }
  $("#copy").onclick = async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText($("#code").textContent); } catch { const r = document.createRange(); r.selectNodeContents($("#code")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return; } b.textContent = U.copied; setTimeout(() => { b.textContent = U.copy; }, 1500); };
  refresh(); plots(); paint(true); label();
  const ro = new ResizeObserver(() => { plots(); $$(".plot", main).forEach((e) => e._cur && e._cur(t)); }); let w0 = main.clientWidth; const onR = () => { if (main.clientWidth !== w0) { w0 = main.clientWidth; plots(); paint(); } }; ro.disconnect(); addEventListener("resize", onR);
  const io = new IntersectionObserver((es) => { const v = es[es.length - 1].isIntersecting; if (v && !live) { live = true; if (dur && !still.matches && id !== "plot") go(-pre); else if (dur && still.matches && id !== "plot") { t = horizon(); paint(); label(); } else if (id === "plot" && !still.matches) go(0); } else if (!v && playing && id !== "search") halt(); }, { threshold: 0.35 }); io.observe($(".left"));
  return () => { halt(); removeEventListener("resize", onR); io.disconnect(); };
}
function route() {
  stop(); stop = () => {}; live = null; const id = location.hash.slice(1), i = PROB.findIndex((q) => q.id === id);
  if (i < 0) start(); else stop = problem(PROB[i], i) || (() => {});
  $$("#nav a").forEach((a) => { if (a.dataset.id === (i < 0 ? "start" : id)) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  menu(false); scrollTo(0, 0); document.title = i < 0 ? STR.title : `${PROB[i].title} · ${STR.title}`; if (route.ran) main.focus({ preventScroll: true }); route.ran = true;
}
$("#skip").onclick = (e) => { e.preventDefault(); main.focus(); main.scrollIntoView(); };
addEventListener("hashchange", route); route();
