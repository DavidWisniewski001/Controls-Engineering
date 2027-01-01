// Checks the models against values run in GNU Octave 8.4, then every corner of the slider ranges.
import {readFileSync} from 'node:fs';
const M=new Function(readFileSync(new URL('../src/models.js',import.meta.url),'utf8')+';return M')();
let bad=0;const ok=(n,a,b,t=1e-3)=>{const p=Math.abs(a-b)<=t;if(!p)bad++;console.log(p?'ok  ':'FAIL',n,a,b)};
const c=M.collide({m1:5,m2:3,v1:2,v2:-4});ok('v1f',c.v1f,-2.5);ok('v2f',c.v2f,3.5);ok('KE',c.ke1,34);
const s=M.sales({N:[35,25,20,10],P:[398,598,798,998],C:[199,268,500,670]});ok('sold',s.sold,90);ok('rev',s.revenue,54820);ok('profit',s.profit,24455);
const q=M.circuit({Va:4,Vb:6,R1:1,R2:2,R3:3});ok('v3',q.v3,3.8182);ok('I1',q.I1,.18182);ok('I2',q.I2,1.0909);ok('I3',q.I3,1.2727);
const p=M.circuit({Va:1,Vb:1,R1:2,R2:2,R3:2});ok('book program v3',p.v3,2/3);
const f=M.spring({k:25,m:.1,dt:.005,x0:.1});ok('rE',f.rE,22.2962,1e-3);ok('rV',f.rV,.99959,1e-4);ok('peak',f.peakE,.4716,1e-3);
const w=M.shower(1,1e6,10);ok('area 1e6',M.area(w.marks[5].nin,1e6,1),Math.PI,.01);
// range ends
const fin=o=>Object.values(o).flat(3).every(x=>typeof x==='boolean'||Number.isFinite(x));
const cart=(...a)=>a.reduce((x,y)=>x.flatMap(i=>y.map(j=>[...i,j])),[[]]);let n=0;
for(const [m1,m2,v1,v2] of cart([1,10],[1,10],[-5,0,5],[-5,0,5])){n++;const r=M.collide({m1,m2,v1,v2});if(!fin(r)||Math.abs(r.ke0-r.ke1)>1e-9||Math.abs(r.v1f)>13.3||Math.abs(r.v2f)>13.3){bad++;console.log('bad',r)}}
for(const [Va,Vb,R1,R2,R3] of cart([0,12],[0,12],[.5,10],[.5,10],[.5,10])){n++;const r=M.circuit({Va,Vb,R1,R2,R3});if(!fin(r)||Math.abs(r.I1+r.I2-r.I3)>1e-9||r.v3<-1e-9||r.v3>12){bad++;console.log('bad',r)}}
for(const [k,m,dt,x0] of cart([5,50],[.05,.5],[.001,.02],[.02,.2])){n++;const r=M.spring({k,m,dt,x0});if(!fin(r)||r.peakV>x0*1.06){bad++;console.log('bad',k,m,dt,r.peakV/x0,r.peakE)}}
console.log(n,'range corners; failures',bad);process.exit(bad?1:0);
