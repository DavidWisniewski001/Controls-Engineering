import pw from "playwright-core";
const b=await pw.chromium.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome",args:["--no-sandbox"]});
const slugs=["speed-error","integral-action","torque-lag","sampled-control","braking-distance","holding-position","smooth-paths","shaft-resonance"];
const set=(p,sel,v)=>p.$eval(sel,(e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}))},v);
{let errs=0;for(const [w,h] of [[1280,900],[768,1000],[375,740]]){const p=await b.newPage({viewport:{width:w,height:h}});p.on("pageerror",e=>{errs++;console.log("ERR",e.message)});p.on("console",m=>m.type()=="error"&&(errs++,console.log("CON",m.text())));
 for(const s of slugs){await p.goto(new URL("../index.html#"+s,import.meta.url).href);await p.reload();await p.waitForTimeout(100);
  const keys=await p.$$eval(".sl input",e=>e.map(x=>[x.id,x.min,x.max]));
  const bad=async tag=>{const r=await p.evaluate(()=>{const t=document.querySelector("#lesson").innerHTML;return [/NaN|Infinity|undefined/.exec(t)?.input.slice(Math.max(0,/NaN|Infinity|undefined/.exec(t).index-80),/NaN|Infinity|undefined/.exec(t).index+20),document.documentElement.scrollWidth-innerWidth]});if(r[0]||r[1]>0){errs++;console.log(w,s,tag,r)}};
  for(const f of [0,1000]){await set(p,".scrub input",f);for(let m=0;m<(1<<keys.length);m++){for(let k=0;k<keys.length;k++)await set(p,"#"+keys[k][0],keys[k][1+(m>>k&1)]);await bad(m+"/"+f);}}
  for(const c of await p.$$(".seg label")){await c.click();await bad("seg");}
  for(const c of await p.$$(".btns button")){await c.click();await bad("btn");}
  for(const n of ["predict","check"]){for(const k of [1,2,0]){await p.click(`.quiz[data-kind=${n}] label:nth-of-type(${k+1})`);await bad("quiz");}}
  await p.click(".play");await p.waitForTimeout(200);await p.click(".play");
 } await p.focus("#nav a");await p.close();}
console.log("errors",errs);process.exitCode=errs?1:0;}
await b.close();
