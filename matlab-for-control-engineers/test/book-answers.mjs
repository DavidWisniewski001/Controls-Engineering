import * as M from "../src/model.js";
let bad=0; const near=(n,g,w,t)=>{const ok=Math.abs(g-w)<=t; if(!ok)bad++; console.log(ok?"ok  ":"FAIL",n,"got",+g.toFixed(5),"book",w)};
const h=M.hang({m:.1,b2:.4,k1:6,k2:4,p:10});
near("2-4 pole re",h.sigma,1.2898,1e-4);near("2-4 pole im",h.wd,8.8991,1e-4);near("2-4 real pole",h.poles[0][0],-7.4204,1e-4);
const ri=h.poles.findIndex(p=>p[1]>0);near("2-4 res re",h.res[ri][0],-.6845,1e-4);near("2-4 res im",h.res[ri][1],.2233,1e-4);near("2-4 res real",h.res[0][0],-.2977,1e-4);near("2-4 res 0",h.res[3][0],1.6667,1e-4);
const an=t=>-1.3690*Math.exp(-1.2898*t)*Math.cos(8.8991*t)-.4466*Math.exp(-1.2898*t)*Math.sin(8.8991*t)-.2977*Math.exp(-7.4204*t)+1.6667;
near("2-4 x(0.35) vs closed form",h.x[35],an(.35),3e-4);near("2-4 x(2)",h.x[200],an(2),3e-4);
const c=M.cart({m:10,b:20,k:100,u:1});near("3-1 wn^2",c.wn**2,10,1e-9);near("3-1 2zwn",2*c.zeta*c.wn,2,1e-9);near("3-1 peak read off Fig 3-3",c.peak,1.43,.03);console.log("  3-1",c.tp,c.over,c.settle);
{const s=M.step([25],[1,6,25],5,1000),i=M.stepinfo(s.t,s.y,1);near("Prog 3-19 overshoot",i.over/100,.0948,1e-4);near("Prog 3-19 tp",i.tp,.785,1e-9);near("Prog 3-19 ts",i.settle,1.185,.006)}
const p=M.plane({K:30,a:1,b:1});near("4-10 lo",p.lo,23.3,.05);near("4-10 hi",p.hi,35.7,.05);near("4-10 w lo",p.wlo,1.56,.005);near("4-10 w hi",p.whi,2.56,.005);console.log(p.D,p.ch);
const f=M.furnace({K:1,L:10,v:10});near("4-6 Kc",f.Kc,2.26,.005);near("4-11 Pade",f.Kp,2.2915,1e-4);
{const b=M.bisector(4,.5);near("4-12 phi",b.phi,30,1e-6);near("4-12 z",b.z,2.9,.05);near("4-12 p",b.p,5.4,.07);const l=M.lead({wn:4,zeta:.5,z:2.9,p:5.4});near("4-12 K",l.K,18.7,.1);near("4-12 Kv",l.Kv,5.02,.03);near("4-12 3rd pole",l.poles.find(q=>q[1]===0)[0],-3.4,.05);near("4-12 Kc",l.Kc,4.68,.03);console.log(l.miss,l.over,l.settle,l.base,l.poles)}
{const s=M.servo({K:10,p1:1,p2:5});near("5-19 GM10",s.GM,8,2);near("5-19 PM10",s.PM,21,5);console.log("  exact",s.GM,s.PM,s.wg,s.wp,s.over);const q=M.servo({K:100,p1:1,p2:5});near("5-19 GM100",q.GM,-12,2);near("5-19 PM100",q.PM,-30,7);console.log(q.GM,q.PM,q.wg)}
{const t=M.twoCarts({k:36,b:.6,m2:2,fast:1,obs:1,on:1});[130.4444,-41.5556,23.1,15.4185].forEach((v,i)=>near("6-9 K"+i,t.K[i],v,1e-3));[14.4,.6,.3,15.7].forEach((v,i)=>near("6-9 Ke"+i,t.Ke.flat()[i],v,1e-9));console.log(t.umax,t.settle,t.y2max)}
{const g=M.search({K:3,a:1,lo:10,hi:15});near("7-1 K",M.GRID.K[g.first[0]],3,1e-9);near("7-1 a",M.GRID.a[g.first[1]],1,1e-9);near("7-1 m",g.first[2],1.1469,1e-4);const q=M.search({K:4,a:.9,lo:10,hi:20});near("7-3 count",q.hits.length,24,0);near("7-3 m(4,.9)",q.m,1.1497,1e-4);const G=M.pidGrid();console.log("grid range",Math.min(...G.flat()),Math.max(...G.flat()),g.hits.length,g.firstOrder)}
{const l=M.lqr({mu:1,R:1,x0:1,v0:0});near("7-6 K1",l.K[0],1,1e-9);near("7-6 K2",l.K[1],Math.sqrt(3),1e-9);near("7-6 pole re",l.poles[0][0],-.866,1e-3);near("7-6 pole im",Math.abs(l.poles[0][1]),.5,1e-3);near("7-6 J sum vs x'Px",l.end.reduce((a,b)=>a+b),l.J,2e-3)}
{const q=M.pendulum({th:30,L:5,da:.01});near("1-11 xp",q.xp[1],2.5,1e-9);near("1-11 yp",q.yp[1],4.3301,1e-4);console.log(q.n)}
// range sweep: every corner of every slider range
import {PARAMS} from "../src/params.js";
let cnt=0;for(const [id,fn] of Object.entries({plot:M.pendulum,hang:M.hang,cart:M.cart,plane:M.plane,furnace:M.furnace,lead:M.lead,servo:M.servo,carts:M.twoCarts,search:M.search,lqr:M.lqr})){const P=PARAMS[id];const go=(i,o)=>{if(i===P.length){cnt++;const r=fn(o);const walk=(v,k)=>{if(typeof v==="number"&&!Number.isFinite(v)){bad++;console.log("NONFINITE",id,k,JSON.stringify(o))}else if(Array.isArray(v))v.forEach(q=>walk(q,k));};Object.entries(r).forEach(([k,v])=>walk(v,k));return}for(const v of [P[i].min,P[i].book,P[i].max])go(i+1,{...o,[P[i].key]:v})};go(0,{})}
console.log("sweep",cnt,"cases; failures",bad);process.exit(bad?1:0);
