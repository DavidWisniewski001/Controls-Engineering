import {kit,css} from "./bundle.mjs"; import {readFileSync as r,writeFileSync} from "node:fs";
// the figure colours follow the page theme: turn the kit's two palettes into light-dark() pairs
const c=css(), dark=c.match(/\.iso\{([\s\S]*?)\n\}/)[1], light=c.match(/\.iso\[data-theme="light"\]\{([\s\S]*?)\n\}/)[1];
const map=s=>Object.fromEntries([...s.matchAll(/(--anatomy-[\w-]+):([^;]+);/g)].map(m=>[m[1],m[2]])), d=map(dark), l=map(light);
let vars=""; for(const k in d) if(/^#[0-9a-f]{6}$/i.test(d[k])&&l[k]) vars+=`${k}:light-dark(${l[k]},${d[k]});`;
vars+="--anatomy-halo-opacity:.32;--anatomy-weight:.7px;--anatomy-paper:var(--panel);--anatomy-hi:light-dark(#26262a,#d4d4d4);--anatomy-mid:light-dark(#85858b,#7c7c82);--anatomy-lo:light-dark(#adadb2,#55555b);";
const vars2=vars.replace(/--anatomy-shade-(\d):light-dark\((#\w+),(#\w+)\)/g,(m,n,a)=>`--anatomy-shade-${n}:light-dark(${a},${["#1a1a1d","#202024","#27272b","#2e2e33"][n]})`).replace(/--anatomy-top:light-dark\((#\w+),#\w+\)/,"--anatomy-top:light-dark($1,#37373d)").replace(/--anatomy-lit-top:light-dark\((#\w+),#\w+\)/,"--anatomy-lit-top:light-dark($1,#45454c)").replace(/--anatomy-lit-shade:light-dark\((#\w+),#\w+\)/,"--anatomy-lit-shade:light-dark($1,#303036)");
const rules=c.slice(c.indexOf(".iso-svg{"),c.indexOf("@keyframes iso-flow"));
const face=(pkg,fam,w,st)=>`@font-face{font-family:"${fam}";font-weight:${w};font-style:${st};font-display:swap;src:url(data:font/woff2;base64,${r(`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-${st}.woff2`).toString("base64")}) format("woff2")}`;
const fonts=[["barlow","Barlow",400,"normal"],["barlow","Barlow",500,"normal"],["barlow","Barlow",600,"normal"],["barlow","Barlow",700,"normal"],["barlow","Barlow",400,"italic"],["barlow-semi-condensed","Barlow Semi Condensed",600,"normal"],["barlow-semi-condensed","Barlow Semi Condensed",700,"normal"]].map(a=>face(...a)).join("\n");
const html=`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Drive control lab</title>
<meta name="claude:search" content="Interactive lesson on digital control of electrical drives, with eight textbook problems on isometric machines: motors, flywheels, a winch, an encoder, a ball-screw axis and a flexible shaft. Learners predict, move sliders, watch torque and speed plots and pole maps change, read the theory and answer a check question. Also called a motion control or servo tuning course.">
<style>
${r("src/style.css","utf8")}
/* figure styles, adapted from the anatomy kit (MIT) */
:root{${vars2}}
${rules}
${r("src/fig.css","utf8").replace(/^:root.*$/m,"")}
${fonts}
</style></head><body>
<div class="wrap top"><strong id="title">Drive control lab</strong><p id="intro"></p></div>
<nav id="nav0"><div id="navw"></div></nav>
<main id="lesson"></main>
<footer class="wrap"><p id="foot"></p></footer>
<script>
{
${kit()}
${r("src/model.js","utf8")}
${r("src/fig.js","utf8")}
${r("src/strings.js","utf8")}
${r("src/app.js","utf8")}
}
</script></body></html>`.replace('<nav id="nav0"><div id="navw"></div></nav>','<nav id="navbar"><div class="wrap" id="nav"></div></nav>');
writeFileSync("index.html",html); console.log((html.length/1024|0)+" KB");
