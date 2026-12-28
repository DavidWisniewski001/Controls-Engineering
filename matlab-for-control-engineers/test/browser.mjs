// Moves every control to both ends, presses every button, checks for bad values and console errors.
// Set CHROME to your Chrome path if it is not the default below.
import {chromium} from "playwright-core";
let fails=0;const probe=process.argv[2];const b=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome",args:["--no-sandbox"]});
for(const [w,h,rm] of [[1360,1000,"no-preference"],[390,844,"reduce"]]){const cx=await b.newContext({viewport:{width:w,height:h},reducedMotion:rm,hasTouch:w<500});const pg=await cx.newPage();const er=[];pg.on("console",m=>["error","warning"].includes(m.type())&&er.push(m.text()));pg.on("pageerror",e=>er.push(String(e)));let n=0,bad=[];
await pg.goto(new URL("../index.html",import.meta.url).href);const ids=await pg.$$eval("#nav a",a=>a.map(x=>x.dataset.id));
for(const id of ids){await pg.evaluate(i=>{location.hash=i},id);await pg.waitForTimeout(120);
 const r=await pg.evaluate(async()=>{const out=[];let n=0;const chk=(t)=>{n++;const m=document.querySelector("#main");if(/NaN|undefined|Infinity/.test(m.innerHTML))out.push(t+" NaN: "+(m.innerHTML.match(/.{60}(NaN|undefined|Infinity).{20}/)||[""])[0]);if(document.documentElement.scrollWidth>innerWidth)out.push(t+" overflow");};
  const rs=[...document.querySelectorAll("[data-k]")];for(const el of rs){for(const v of [el.min,el.max]){if(el.type==="checkbox"){el.click()}else{el.value=v;el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}))}await new Promise(r=>setTimeout(r,60));chk(el.dataset.k+"="+v)}}
  // all to max together, then all min
  for(const q of ["max","min"]){for(const el of rs)if(el.type!=="checkbox"){el.value=el[q];el.dispatchEvent(new Event("input",{bubbles:true}))}chk("all "+q)}
  for(const bt of document.querySelectorAll("#main button")){bt.click();await new Promise(r=>setTimeout(r,80));chk("btn "+bt.textContent)}
  const t=document.querySelector("#time");if(t)for(const v of [0,500,1000]){t.value=v;t.dispatchEvent(new Event("input",{bubbles:true}));chk("t"+v)}
  const rb=document.querySelector("#reset");if(rb&&!rb.disabled)rb.click();if(rs.length&&document.querySelectorAll("#qt .mv").length)out.push("reset left moved rows");
  for(const l of document.querySelectorAll(".quiz input")){l.click();if(!l.closest(".quiz").querySelector(".fb").textContent)out.push("no feedback")}chk("quiz");return [n,out]});n+=r[0];r[1].forEach(x=>bad.push(id+": "+x));
 if(probe&&["start","servo","carts"].includes(id)){await pg.addScriptTag({path:probe});const q=await pg.evaluate(()=>window.unslopProbe({vocab:[]}));for(const k in q)if(Array.isArray(q[k])&&q[k].length)console.log(w,id,k,JSON.stringify(q[k]).slice(0,600));else if(typeof q[k]==="object"&&q[k]&&JSON.stringify(q[k]).length>4)console.log(w,id,k,JSON.stringify(q[k]).slice(0,700))}}
fails+=bad.length+er.length;console.log(w,"checks",n,"bad",bad,"console",er)}
await b.close();process.exit(fails?1:0);
