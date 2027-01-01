// Joins src/, kit/ and programs/springTool.m into one index.html. Needs only Node.
import {readFileSync as rf,writeFileSync} from 'node:fs';import * as K from './kit/iso-kit.mjs';
const rd=f=>rf(new URL(f,import.meta.url),'utf8');
const names=s=>[...s.matchAll(/^export (?:const|function) (\w+)/gm)].map(m=>m[1]);
function kits(){const a=rd('kit/iso-kit.mjs'),b=rd('kit/lathe.mjs');
return `// Drawing kit: Anatomy, MIT licence, copyright (c) 2026 Ryan, https://github.com/wheresryan22/anatomy
const k=(()=>{${a.replace(/^export /gm,'').replace(/^\/\/# source.*$/gm,'')}\nreturn {${names(a)}};})();\nconst G=(()=>{const {cameraOf,iso,pathOf}=k;${b.replace(/^import.*$/gm,'').replace(/^export /gm,'')}\nreturn {${names(b)}};})();\n`}
let css=K.ISO_CSS.slice(0,K.ISO_CSS.indexOf('.iso-figure{')).replace(/@keyframes iso-pulse[^\n]*\n|\.iso-dots circle\[data-pulse\][^\n]*\n|\.tb-[^\n]*\n/g,'');
const tok=s=>Object.fromEntries([...s.matchAll(/(--anatomy-[\w-]+):([^;}]+)/g)].map(m=>[m[1],m[2]]));
const [d,l]=[...css.matchAll(/\.iso(?:\[data-theme="light"\])?\{([^}]*)\}/g)].slice(0,2).map(m=>tok(m[1]));
const all={...d,...l};const root=Object.keys(all).filter(q=>q!=='--anatomy-lift').map(q=>/^#/.test(all[q])?`${q}:light-dark(${l[q]??d[q]},${d[q]??l[q]})`:`${q}:${q==='--anatomy-halo-opacity'?'.34':all[q]}`).join(';');
css=`.iso{${root}}\n`+css.slice(css.indexOf('.iso-svg{'));
css=css.replaceAll('--anatomy-paper:light-dark(#fbfbfa,#131313)','--anatomy-paper:light-dark(#fbfbfa,#14201c)');
css=css.replace(/--anatomy-card:light-dark\([^)]*\)/,'--anatomy-card:light-dark(#fbfbfa,#14201c)').replace(/--anatomy-(face|top):light-dark\([^)]*\)/g,'--anatomy-$1:light-dark(#fff,#22312c)').replace(/--anatomy-shade-0:light-dark\((#\w+),#\w+\)/,'--anatomy-shade-0:light-dark($1,#101a17)').replace(/--anatomy-shade-1:light-dark\((#\w+),#\w+\)/,'--anatomy-shade-1:light-dark($1,#14201c)').replace(/--anatomy-shade-2:light-dark\((#\w+),#\w+\)/,'--anatomy-shade-2:light-dark($1,#182622)').replace(/--anatomy-shade-3:light-dark\((#\w+),#\w+\)/,'--anatomy-shade-3:light-dark($1,#1c2b26)').replace(/--anatomy-lit-(top|shade):light-dark\((#\w+),#\w+\)/g,(m,a,b)=>`--anatomy-lit-${a}:light-dark(${b},${a==='top'?'#30433c':'#263731'})`).replace(/--anatomy-lo:light-dark\((#\w+),#\w+\)/,'--anatomy-lo:light-dark($1,#4a5f57)').replace(/--anatomy-faint:light-dark\((#\w+),#\w+\)/,'--anatomy-faint:light-dark($1,#31433c)');
const safe=s=>s.replace(/<\/(script)/gi,'<\\/$1').replace(/<(script)/gi,'\\x3c$1');
const gui=rd('programs/springTool.m').replace(/&/g,'&amp;').replace(/</g,'&lt;').trim();
const html=`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Learn to program with MATLAB and Octave</title>
<meta name="claude:search" content="Interactive programming lesson for beginners in MATLAB and GNU Octave. Five textbook problems are drawn as isometric machines with sliders: an air track, a shelf of cartons, a water model of a circuit, a random point dropper and two spring carts. Each has live code to copy, worked steps and a quiz. A guide says what runs in Octave and what to change.">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@700&family=Inter:wght@400;500;600;700&display=swap">
<style>${rd('src/style.css')}</style><style>${css}</style><style>${rd('src/page.css')}</style></head><body>
<header class="top"><div class="in"><div><h1>Learn to program with MATLAB and GNU Octave</h1><p>Five problems from Craig S. Lent’s <i>Learning to Program with MATLAB</i>, each drawn as a machine you can run. Change a number and see what the program does with it. Then find out how much of the book works in Octave.</p></div><div id="hero" class="iso stage"></div>
<nav aria-label="Lessons"><a href="#track">1 Assignment</a><a href="#shelf">2 Arrays</a><a href="#water">3 Matrices</a><a href="#tray">4 Loops and tests</a><a href="#spring">5 Time steps</a><a href="#octave">In Octave</a></nav></div></header>
<main><div id="lessons"></div>
${rd('src/octave.html').replace('__GUI__',()=>gui)}
<section class="done"><div class="in"><h2>Where this leaves you</h2><p>You can store values, work on whole lists, solve a set of equations, repeat and test, and step a system through time. Chapter 7 comes next in the book: it puts code like this inside functions of your own, so that each piece can be tested alone.</p><p>This lesson covers one idea each from Chapters 1, 2, 4, 5 and 6. The problems are retold in new words with the book’s numbers. Work from the book itself for the full text and the other exercises.</p></div></section></main>
<script>{
${safe(kits()+['models.js','figs.js','strings.js','lessons.js','ui.js'].map(q=>`// ---- ${q}\n`+rd('src/'+q)).join('\n'))}
}</script></body></html>`;
writeFileSync(new URL('index.html',import.meta.url),html);console.log((html.length/1e3|0)+' kB');
