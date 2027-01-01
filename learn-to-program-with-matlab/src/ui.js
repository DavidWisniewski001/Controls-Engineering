// Wires controls, figures and text together. Models live in models.js, drawings in figs.js.
const $ = (s, r = document) => r.querySelector(s);
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clone = (x) => JSON.parse(JSON.stringify(x));
const mark = (s) => s.replace(/\{\{(\w+)\|([^}]*)\}\}/g, '<mark data-m="$1">$2</mark>');
const plain = (s) => s.replace(/\{\{\w+\|([^}]*)\}\}/g, "$1");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const sub = (s) => s.replace(/^([A-Za-z]+?)([0-9][a-z]?)$/, "$1<sub>$2</sub>");

function quizHtml(id, kind, q) {
  return `<div class="quiz ${kind}" data-ans="${q.ans}"><h3>${kind === "predict" ? U.predict : U.check}</h3><p>${q.q}</p><div class="opts">${q.opts.map((t, i) => `<button type="button" data-i="${i}">${t}</button>`).join("")}</div><p class="why" role="status"></p></div>`;
}
const valOf = (l, s, ct) => (l.id === "shelf" ? s.v[ct.key][s.v.i] : l.id === "tray" && ct.key === "N" ? Math.max(1, Math.round(Math.log10(Math.max(10, s.v.n)))) : s.v[ct.key]);
const bookOf = (l, ct) => (l.id === "shelf" ? (s) => l.book[ct.key][s.v.i] : l.id === "tray" && ct.key === "N" ? () => 3 : () => l.book[ct.key]);
const showOf = (ct, x) => (ct.show ? ct.show(x) : `${ct.unit === "$" ? "$" : ""}${f(x)}${ct.unit && ct.unit !== "$" ? " " + ct.unit : ""}`);

function sectionHtml(l, i) {
  const t = L[l.id];
  const ctl = l.controls.map((ct) => `<div class="ctl"><label for="${l.id}-${ct.key}"><span>${t.controls[ct.key]}</span> <code>${ct.sym}</code></label><output for="${l.id}-${ct.key}" id="${l.id}-${ct.key}-o"></output><input type="range" id="${l.id}-${ct.key}" min="${ct.min}" max="${ct.max}" step="${ct.step}"></div>`).join("");
  const pick = l.id === "shelf" ? `<fieldset class="pick"><legend>${t.pick}</legend>${[0, 1, 2, 3].map((n) => `<label><input type="radio" name="set" value="${n}" id="shelf-set-${n}"><span>${n + 1}</span></label>`).join("")}</fieldset>` : "";
  const extra = {
    track: `<div class="row"><label class="sw"><input type="checkbox" id="track-auto" checked> ${t.auto}</label><button type="button" id="track-run" hidden>${t.run}</button></div>`,
    tray: `<div class="row"><button type="button" id="tray-one">${t.one}</button><button type="button" id="tray-empty">${t.empty}</button><button type="button" id="tray-fresh">${t.fresh}</button></div>`,
  }[l.id] || "";
  const wide = {
    shelf: `<div class="wide"><div class="scroll"><table id="shelf-table"></table></div><div id="shelf-ops"><h3>${t.ops}</h3><div class="opts"><button type="button" data-op="0" aria-pressed="true">Ns.*Ps</button><button type="button" data-op="1" aria-pressed="false">Ns*Ps'</button><button type="button" data-op="2" aria-pressed="false">Ns*Ps</button></div><pre class="out" id="shelf-op" role="status"></pre></div></div>`,
    water: `<div class="wide mx"><div class="scroll"><div class="mat" id="water-mat"></div></div><p class="small">${t.units}</p></div>`,
    tray: `<div class="wide"><div><h3>${t.trace}</h3><pre class="trace" id="tray-trace"></pre></div><div><h3>${t.chart}</h3><div class="chart" id="tray-chart"></div></div></div>`,
    spring: `<div class="wide one"><div><h3>${t.chart}</h3><div class="chart" id="spring-chart"></div></div></div>`,
  }[l.id] || "";
  return `<section id="${l.id}" aria-labelledby="${l.id}-h"><div class="in">
<h2 id="${l.id}-h">${t.title}</h2><p class="ref">${t.ref}</p>
<div class="lead"><p>${t.problem}</p>${quizHtml(l.id, "predict", t.predict)}</div>
<div class="bench"><figure><div class="plate iso"><div class="ptop"><span>${t.cap}</span>${l.anim ? `<button type="button" class="play" id="${l.id}-play">${U.pause}</button>` : ""}</div><div class="stage">${FIG[l.id].svg}</div><p class="read" id="${l.id}-read"></p></div><figcaption>${t.legend}</figcaption></figure>
<div class="side"><div class="shead"><h3>${U.inputs}</h3><button type="button" id="${l.id}-reset">${t.home?.btn ?? U.reset}</button></div>${pick}${ctl}${extra}<table class="outs"><thead><tr><th></th><th>${U.now}</th>${t.home?.nocol ? "" : `<th>${t.home?.col ?? U.book}</th>`}</tr></thead><tbody></tbody></table></div></div>
<p class="cause" id="${l.id}-cause" aria-live="polite"></p>${wide}
<div class="pair"><div class="code"><div class="chead"><h3>${U.program}</h3><button type="button" id="${l.id}-copy">${U.copy}</button></div><pre tabindex="0"><code></code></pre></div>
<div class="theory"><h3>${U.theory}</h3><p>${t.theory}</p><dl>${t.sym.map(([a, b]) => `<dt><code>${a}</code></dt><dd>${b}</dd>`).join("")}</dl><h3>${U.steps}</h3><ol class="steps"></ol>${t.noanswer || t.inferred ? `<p class="small">${t.noanswer || t.inferred}</p>` : ""}</div></div>
<div class="pair last">${quizHtml(l.id, "check", t.check)}<div class="oct"><h3>${U.octave}</h3><p>${t.octave}</p></div></div>
</div></section>`;
}

const S = {};
function hero() { const h = $("#hero"), w = shower(1); h.innerHTML = FIG.tray.svg; FIG.tray.head = [0.45, -0.35, 0.55]; FIG.tray.draw(h, { R: 5, seed: 1 }, { pts: w.pts, shown: 700, last: true }); }
function boot(saved) {
  hero();
  $("#lessons").innerHTML = LESSONS.map(sectionHtml).join("");
  for (const l of LESSONS) {
    const s = (S[l.id] = { l, v: clone(l.book), r: null, base: null, last: null, t: still.matches ? (l.id === "track" ? 3 : 0) : 0, on: !still.matches, seen: false, root: $("#" + l.id), op: 0, auto: true });
    if (saved?.[l.id]) Object.assign(s.v, saved[l.id]);
    s.r = l.run(s.v); s.bk = l.run(l.book);
    for (const ct of l.controls) {
      const el = $(`#${l.id}-${ct.key}`);
      el.addEventListener("input", () => change(s, ct, +el.value));
    }
    $(`#${l.id}-reset`).addEventListener("click", () => { const seed = s.v.seed, i = s.v.i; s.v = clone(l.book); if (i !== undefined) s.v.i = i; if (seed) s.v.seed = seed; s.last = s.base = null; s.r = l.run(s.v); s.t = still.matches ? s.t : 0; render(s, home(s)); });
    $(`#${l.id}-copy`).addEventListener("click", async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(plain(code[l.id](s.v))); b.textContent = U.copied; } catch { b.textContent = U.copyFail; } setTimeout(() => (b.textContent = U.copy), 2200); });
    const play = $(`#${l.id}-play`);
    if (play) { play.textContent = s.on ? U.pause : U.play; play.addEventListener("click", () => { s.on = !s.on; play.textContent = s.on ? U.pause : U.play; kick(); }); }
    render(s, home(s));
    new IntersectionObserver((en) => { s.seen = en[en.length - 1].isIntersecting; kick(); }, { rootMargin: "80px 0px" }).observe($(".plate", s.root));
  }
  document.querySelectorAll(".quiz").forEach((q) => q.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const id = q.closest("section").id, kind = q.classList.contains("predict") ? "predict" : "check", d = L[id][kind], ok = +b.dataset.i === d.ans;
    q.querySelectorAll("button").forEach((x) => { x.setAttribute("aria-pressed", x === b); x.classList.toggle("right", +x.dataset.i === d.ans); x.classList.toggle("wrong", x === b && !ok); });
    $(".why", q).innerHTML = `<b>${ok ? U.yes : U.no}</b> ${esc(d.why)}`;
  }));
  // problem 1: run on demand
  const a = S.track, auto = $("#track-auto"), run = $("#track-run");
  auto.addEventListener("change", () => { a.auto = auto.checked; run.hidden = auto.checked; if (a.auto) runNow(a); });
  run.addEventListener("click", () => runNow(a));
  // problem 2: which set, which operator
  document.querySelectorAll('[name="set"]').forEach((r) => r.addEventListener("change", () => { S.shelf.v.i = +r.value; S.shelf.last = S.shelf.base = null; render(S.shelf, `The sliders now change element ${r.value} of each array.`); }));
  document.querySelectorAll("[data-op]").forEach((b) => b.addEventListener("click", () => { S.shelf.op = +b.dataset.op; document.querySelectorAll("[data-op]").forEach((x) => x.setAttribute("aria-pressed", x === b)); extras.shelf(S.shelf); }));
  // problem 4: one point at a time
  const y = S.tray, setN = (n) => { y.v.n = n; y.last = y.base = null; y.r = y.l.run(y.v); };
  $("#tray-one").addEventListener("click", () => { setN(Math.min(1500, y.v.n + 1)); y.fall = still.matches ? 1 : 0; render(y, dropLine(y)); kick(); });
  $("#tray-empty").addEventListener("click", () => { setN(0); render(y, dropLine(y)); });
  $("#tray-fresh").addEventListener("click", () => { y.v.seed = (y.v.seed * 7919 + 13) % 1000003; const old = y.r; y.r = y.l.run(y.v); y.last = null; render(y, `New points, same N. The estimate moved from ${mm(old.A)} to ${mm(y.r.A)}.`); });
  addEventListener("resize", () => { extras.tray(S.tray); extras.spring(S.spring); });
}
const dropLine = (s) => (s.v.n ? `Point ${num(s.v.n)} landed ${s.r.last ? "inside, so Nin went up by 1" : "outside, so Nin did not change"}. The estimate is now ${mm(s.r.A)}.` : "The tray is empty and Nin is 0.");

function change(s, ct, x) {
  const l = s.l;
  if (s.last !== ct.key) { s.base = { v: clone(s.v), r: s.r, x: valOf(l, s, ct) }; s.last = ct.key; }
  if (l.id === "shelf") s.v[ct.key][s.v.i] = x; else if (l.id === "tray" && ct.key === "N") s.v.n = 10 ** x; else s.v[ct.key] = x;
  if (l.id === "track" && !s.auto) { render(s, L.track.stale, true); return; }
  s.r = l.run(s.v);
  if (l.id === "spring") s.t = still.matches ? s.t : 0;
  render(s, causeLine(s, ct));
}
function runNow(s) { s.r = s.l.run(s.v); s.t = still.matches ? 3 : 0; render(s, s.last ? causeLine(s, s.l.controls.find((x) => x.key === s.last)) : home(s)); }
const home = (s) => L[s.l.id].home?.line ?? U.start;
const join = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + ` ${U.and} ` + a[a.length - 1]);
const dir = (a, b, tol = 1e-9) => (Number.isNaN(a) || Number.isNaN(b) || Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)) ? 0 : b > a ? 1 : -1);
function causeLine(s, ct) {
  const d = dir(s.base.x, valOf(s.l, s, ct));
  if (!d) return `${ct.sym} is back where it was.`;
  const up = [], down = [], same = [];
  for (const q of s.l.outs) { const e = dir(s.base.r[q.key], s.r[q.key], q.tol); (e > 0 ? up : e < 0 ? down : same).push(q.sym); }
  const name = ct.sym + (s.l.id === "shelf" ? `(${s.v.i + 1})` : "");
  const parts = []; if (up.length) parts.push(`${join(up)} ${U.up}`); if (down.length) parts.push(`${join(down)} ${U.down}`);
  let out = `${name} ${d > 0 ? U.up : U.down}: ${parts.length ? parts.join(", ") + "." : ""}`;
  if (same.length) out += ` ${join(same)} ${U.same}.`;
  if (s.l.id === "track" && s.r.meet) out += " KEi still equals KEf.";
  return out;
}

function render(s, line, stale) {
  const { l, v, r } = s, t = L[l.id];
  for (const ct of l.controls) {
    const el = $(`#${l.id}-${ct.key}`), x = valOf(l, s, ct), out = $(`#${l.id}-${ct.key}-o`);
    el.value = x; const txt = l.id === "tray" && ct.key === "N" ? num(v.n) : showOf(ct, x);
    out.textContent = txt; el.setAttribute("aria-valuetext", txt);
    el.style.setProperty("--p", (100 * (x - ct.min)) / (ct.max - ct.min) + "%");
    el.style.setProperty("--b", (bookOf(l, ct)(s) - ct.min) / (ct.max - ct.min));
  }
  $(".outs tbody", s.root).innerHTML = l.outs.map((q) => { const d = s.base ? dir(s.base.r[q.key], r[q.key], q.tol) : 0; return `<tr><th scope="row">${t.outs[q.key]}</th><td class="${stale ? "old" : ""}">${d && !stale ? `<i class="ar" aria-hidden="true">${d > 0 ? "▲" : "▼"}</i>` : ""}${q.show(r[q.key])} <span>${q.unit}</span></td>${t.home?.nocol ? "" : `<td>${q.show(s.bk[q.key])}</td>`}</tr>`; }).join("");
  if (line !== undefined) s.line = line;
  let extra = "";
  if (l.id === "track" && !r.meet && !stale) extra = t.never;
  if (l.id === "water" && (r.I1 < 0 || r.I2 < 0)) extra = t.back;
  if (l.id === "shelf") { const k1 = v.C.findIndex((q, i) => q > v.P[i]); if (k1 >= 0) extra = t.loss.replace("{i}", k1 + 1); }
  if (l.id === "spring") { const j = r.xe.findIndex((q) => Math.abs(q) >= FIG.spring.STOP); if (j >= 0) extra = t.stop.replace("{t}", f(r.t[j], 2)); }
  $(`#${l.id}-cause`).innerHTML = `${esc(s.line || "")}${extra ? ` <b>${esc(extra)}</b>` : ""}`;
  $(".code code", s.root).innerHTML = mark(esc(code[l.id](v)));
  s.root.querySelectorAll("mark").forEach((q) => q.classList.toggle("hot", q.dataset.m === s.last));
  $(".steps", s.root).innerHTML = (stale ? [L.track.stale] : l.steps(v, r)).map((x) => `<li>${x}</li>`).join("");
  extras[l.id]?.(s);
  paint(s);
  self.claude?.hot?.snapshot?.(() => Object.fromEntries(Object.entries(S).map(([k1, q]) => [k1, q.v])));
}

const extras = {
  shelf(s) {
    const { v, r } = s, t = L.shelf;
    document.querySelectorAll('[name="set"]').forEach((q) => (q.checked = +q.value === v.i));
    $("#shelf-table").innerHTML = `<thead><tr>${t.col.map((q) => `<th>${q}</th>`).join("")}</tr></thead><tbody>${v.N.map((n, i) => `<tr class="${i === v.i ? "sel" : ""}"><th scope="row" class="name">${i + 1}</th><td>${n}</td><td>${num(v.P[i])}</td><td>${num(v.C[i])}</td><td>${num(r.rev[i])}</td><td>${f(r.prof[i]).replace(/\B(?=(\d{3})+$)/g, ",")}</td></tr>`).join("")}</tbody><tfoot><tr><th scope="row" class="name">sum</th><td>${r.sold}</td><td></td><td></td><td>${num(r.revenue)}</td><td>${num(r.profit).replace("-", "−")}</td></tr></tfoot>`;
    $("#shelf-op").textContent = [`>> Ns.*Ps\nans =\n   ${r.rev.join("   ")}\n\nFour products, one for each set.`, `>> Ns*Ps'\nans = ${r.revenue}\n\nThe ' turns Ps on its side. Row times column\nmultiplies and adds in one go: the revenue.`, `>> Ns*Ps\nerror: operator *: nonconformant arguments\n(op1 is 1x4, op2 is 1x4)\n\nTwo rows do not fit together. This is\nOctave's wording. MATLAB also stops here.`][s.op];
  },
  water(s) {
    const { v, r } = s, hot = s.last, cell = (x, key) => `<td class="${key && key === hot ? "hot" : ""} ${x === 0 ? "z" : ""}">${f(x)}</td>`;
    const keys = [[, "R1"], [, , "R2"], [, , , "R3"], []], bk = ["Va", "Vb"];
    $("#water-mat").innerHTML = `<table><thead><tr><th></th><th>v3</th><th>I1</th><th>I2</th><th>I3</th></tr></thead><tbody>${r.A.map((row, i) => `<tr><th scope="row">${L.water.rows[i]}</th>${row.map((x, j) => cell(x, keys[i][j])).join("")}</tr>`).join("")}</tbody></table><span class="op">×</span><table><thead><tr><th>u</th></tr></thead><tbody>${[r.v3, r.I1, r.I2, r.I3].map((x) => `<tr><td class="u">${f(x)}</td></tr>`).join("")}</tbody></table><span class="op">=</span><table><thead><tr><th>b</th></tr></thead><tbody>${r.b.map((x, i) => `<tr>${cell(x, bk[i])}</tr>`).join("")}</tbody></table>`;
  },
  tray(s) {
    const { v, r } = s, i = Math.min(v.n, 1500), q = r.pts[i - 1];
    $("#tray-one").disabled = v.n >= 1500;
    if (!v.n) $("#tray-trace").textContent = "ip has no value yet\nNin = 0";
    else { const x = q[0] * v.R, y = q[1] * v.R, d = x * x + y * y; $("#tray-trace").innerHTML = `ip = ${i}${v.n > 1500 ? "   (last point drawn)" : ""}\nx = ${f(x, 3)}\ny = ${f(y, 3)}\nx^2 + y^2 = ${f(d, 3)}\n${f(d, 3)} &lt;= ${f(v.R * v.R)}  is <b class="${q[2] ? "tin" : "tout"}">${q[2] ? "true" : "false"}</b>\n${q[2] ? "so Nin = Nin + 1 runs" : "so Nin = Nin + 1 is skipped"}\nNin = ${q[3]}`; }
    const box = $("#tray-chart"), W = Math.max(280, box.clientWidth), H = 230, x0 = 58, x1 = W - 14, y0 = 14, y1 = H - 40, lo = -5, hi = 2;
    const X = (e) => x0 + ((e - 1) / 5) * (x1 - x0), Y = (e) => y1 - ((Math.min(hi, Math.max(lo, e)) - lo) / (hi - lo)) * (y1 - y0);
    const typ = (n) => Math.log10((1.642 * v.R * v.R) / Math.sqrt(n));
    const lab = { "-4": "0.0001", "-2": "0.01", 0: "1", 2: "100" };
    let g = Object.entries(lab).map(([e, t]) => `<path class="grid" d="M${x0} ${Y(+e)}H${x1}"/><text x="${x0 - 8}" y="${Y(+e) + 4}" text-anchor="end">${t}</text>`).join("");
    g += [1, 2, 3, 4, 5, 6].map((e) => `<text x="${X(e)}" y="${y1 + 18}" text-anchor="${e === 6 ? "end" : "middle"}">${["10", "100", "1,000", "10⁴", "10⁵", "10⁶"][e - 1]}</text>`).join("");
    g += `<text x="${(x0 + x1) / 2}" y="${H - 4}" text-anchor="middle">N</text><path class="guide" d="M${X(1)} ${Y(typ(10))}L${X(6)} ${Y(typ(1e6))}"/><text class="gl" x="${x1}" y="${y0 + 20}" text-anchor="end">${L.tray.guide}</text>`;
    g += r.marks.map((m) => { const e = Math.log10(m.n), er = Math.log10(Math.max(1e-9, Math.abs(M.area(m.nin, m.n, v.R) - r.true))); return `<circle class="${m.n === v.n ? "on" : ""}" cx="${X(e)}" cy="${Y(er)}" r="${m.n === v.n ? 6.5 : 4.5}"/>`; }).join("");
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${L.tray.chart}. ${r.marks.map((m) => `${num(m.n)} points: ${mm(Math.abs(M.area(m.nin, m.n, v.R) - r.true))}`).join("; ")}">${g}</svg>`;
  },
  spring(s) {
    const { r, v } = s, box = $("#spring-chart"), W = Math.max(280, box.clientWidth), h = 118, gap = 34, x0 = 52, x1 = W - 10, H = 2 * h + gap + 34;
    const X = (t) => x0 + (t / 5) * (x1 - x0), every = Math.max(1, Math.floor(r.n / 1400));
    const top = Math.min(0.5, Math.max(0.1, Math.ceil(r.peakE * 10) / 10)), pan = (ys, y, m, cls, name) => {
      const Y = (q) => y + h / 2 - (q / m) * (h / 2 - 4); let d = "", out = false;
      for (let i = 0; i <= r.n && !out; i += every) { if (Math.abs(ys[i]) > m * 1.0001) out = true; const q = Math.max(-m, Math.min(m, ys[i])); d += `${i ? "L" : "M"}${X(r.t[i]).toFixed(1)} ${Y(q).toFixed(1)}`; }
      const amp = `M${x0} ${Y(v.x0)}H${x1}M${x0} ${Y(-v.x0)}H${x1}`;
      return `<path class="grid" d="M${x0} ${Y(m)}H${x1}M${x0} ${Y(0)}H${x1}M${x0} ${Y(-m)}H${x1}"/><path class="guide" d="${amp}"/><path class="${cls}" d="${d}"/>${[m, 0, -m].map((q) => `<text x="${x0 - 8}" y="${Y(q) + 4}" text-anchor="end">${f(q, 2)}</text>`).join("")}<text class="nm" x="${x0}" y="${y - 5}">${name}</text>`;
    };
    const mv = Math.ceil(Math.max(r.peakV, v.x0) * 10 - 0.05) / 10;
    s.X = X;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Euler reaches ${ex(r.peakE)} m, Verlet stays within ${f(r.peakV)} m.">${pan(r.xe, 18, top, "eu", "Euler, x in m")}${pan(r.xv, 18 + h + gap, mv, "ve", "Verlet, x in m")}${[0, 1, 2, 3, 4, 5].map((t) => `<text x="${X(t)}" y="${H - 2}" text-anchor="${t === 5 ? "end" : "middle"}">${t}${t === 5 ? " s" : ""}</text>`).join("")}<path class="cur" id="spring-cur" d="M${x0} 18V${18 + 2 * h + gap}"/></svg>`;
  },
};

function paint(s) {
  const { l, v, r } = s, F = FIG[l.id], read = $(`#${l.id}-read`);
  let line = "";
  if (l.id === "track") { F.draw(s.root, v, r, s.t); const p = F.phase(s.t, r); line = p === "before" ? `before: ${f(v.v1)} and ${f(v.v2)} m/s` : p === "after" ? `after: ${f(r.v1f)} and ${f(r.v2f)} m/s` : p; }
  if (l.id === "shelf") { F.draw(s.root, v); line = `set ${v.i + 1}: ${v.N[v.i]} × $${num(v.P[v.i])} = $${num(r.rev[v.i])}`; }
  if (l.id === "water") { F.draw(s.root, v, r, s.t); line = `v3 = ${f(r.v3)} V`; }
  if (l.id === "tray") { const q = r.shown ? r.pts[r.shown - 1] : [0, 0]; F.head = [q[0], q[1], s.fall ?? 1]; F.draw(s.root, v, r); line = `${num(r.nin)} of ${num(v.n)} inside`; }
  if (l.id === "spring") { const n = F.draw(s.root, v, r, s.t); line = `t = ${(n * v.dt).toFixed(2)} s, step ${num(n)}`; $("#spring-cur")?.setAttribute("transform", `translate(${(s.X(n * v.dt) - 52).toFixed(1)} 0)`); }
  if (read.textContent !== line) read.textContent = line;
}
let raf = 0, prev = 0;
const busy = (s) => s.seen && ((s.l.anim && s.on) || (s.l.id === "tray" && s.fall < 1));
function tick(now) {
  const dt = prev ? Math.min((now - prev) / 1000, 1 / 30) : 1 / 60; prev = now;
  let any = false;
  for (const s of Object.values(S)) if (busy(s)) {
    any = true;
    if (s.l.id === "tray") s.fall = Math.min(1, s.fall + dt / 0.35); else { s.t += dt; if (s.t > (FIG[s.l.id].dur ?? 1e9)) s.t = 0; }
    paint(s);
  }
  raf = any ? requestAnimationFrame(tick) : 0;
}
const kick = () => { if (!raf) { prev = 0; raf = requestAnimationFrame(tick); } };
document.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => { try { await navigator.clipboard.writeText($("#" + b.dataset.copy).textContent); b.textContent = U.copied; } catch { b.textContent = U.copyFail; } setTimeout(() => (b.textContent = U.copy), 2200); }));
const hot = self.claude?.hot;
hot?.ready ? hot.ready((d) => boot(d)) : boot(hot?.data);
