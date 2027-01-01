// Moves every slider to both ends, presses every button, and checks for bad values and console errors.
// Set CHROME to your Chrome path if it is not the default below.
import { chromium } from "playwright-core";
const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
let fails = 0;
for (const [width, height, reducedMotion] of [[1280, 1000, "no-preference"], [390, 844, "reduce"]]) {
  const page = await (await b.newContext({ viewport: { width, height }, reducedMotion })).newPage(), errors = [];
  await page.route(/fonts\.g/, (r) => r.abort()); // the page falls back to system fonts
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && !m.text().includes("ERR_FAILED") && errors.push(m.text()));
  await page.goto(new URL("../index.html", import.meta.url).href);
  const [n, bad] = await page.evaluate(async () => {
    const bad = []; let n = 0;
    const check = async (what) => { await new Promise((r) => setTimeout(r, 30)); n++; if (/NaN|undefined|Infinity/.test(document.querySelector("main").innerHTML)) bad.push(what + ": bad value"); if (document.documentElement.scrollWidth > innerWidth) bad.push(what + ": page too wide"); };
    for (const el of document.querySelectorAll("input[type=range]")) for (const v of [el.min, el.max]) { el.value = v; el.dispatchEvent(new Event("input")); await check(`${el.id}=${v}`); }
    for (const el of document.querySelectorAll("input[type=radio],input[type=checkbox],main button:not([id$=copy]):not([data-copy])")) { el.click(); await check(el.id || el.textContent); }
    return [n, bad];
  });
  fails += bad.length + errors.length;
  console.log(width, "checks", n, "bad", bad, "errors", errors);
}
await b.close();
process.exit(fails || 0 ? 1 : 0);
