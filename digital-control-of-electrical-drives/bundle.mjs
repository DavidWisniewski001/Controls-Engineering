// Wraps the anatomy drawing kit so it can be inlined into one page.
import {readFileSync} from "node:fs";
const K=new URL("./kit",import.meta.url).pathname;
const wrap=(f,name,pre="")=>{const s=readFileSync(K+"/"+f,"utf8");const n=[...s.matchAll(/^export (?:function|const) (\w+)/gm)].map(m=>m[1]);
 return `const ${name}=(()=>{${pre}\n${s.replace(/^import .*$/gm,"").replace(/^export /gm,"").replace(/<\/(script)/g,"<\\/$1").replace(/<!--/g,"<\\!--")}\nreturn {${n.join(",")}};})();\n`;};
export const kit=()=>wrap("iso-kit.mjs","k").replace(/ISO_CSS\s*=\s*`[^`]*`/,"ISO_CSS = ``")+wrap("lathe.mjs","LA",PRE("lathe.mjs"))+wrap("tube.mjs","TB",PRE("tube.mjs"))+"const G=LA,{tubePieces,tubeSvg}=TB;\n";
function PRE(f){const s=readFileSync(K+"/"+f,"utf8");return [...s.matchAll(/^import (?:\{([^}]*)\}|\* as (\w+)) from "\.\/([\w-]+)\.mjs"/gm)].map(m=>{const src=m[3]==="iso-kit"?"k":"LA";return m[2]?`const ${m[2]}=${src};`:`const {${m[1].replace(/ as /g,":")}}=${src};`}).join("");}
export const css=()=>readFileSync(K+"/iso.css","utf8");
