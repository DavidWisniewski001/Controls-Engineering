const { MODEL:M, roots } = require("../src/model.js"); let bad=0;
const ok=(n,v,want,tol)=>{const p=Math.abs(v-want)<=tol; if(!p)bad++; console.log(p?"ok  ":"FAIL",n,(+v).toPrecision(6),"want",want);};
let a=M.p1({KP:10,TL:10,J:.1,B:0}); ok("P1.1 err=TL/KP",a.err,1,1e-9); ok("P1.2 fBW",a.fBW,15.9155,1e-3); 
a=M.p1({KP:10,TL:0,J:.1,B:1}); ok("P1.4 w",a.after,90.909,1e-3); ok("P1.4 err",a.err,9.0909,1e-3); ok("P1.5",a.fBW,17.507,1e-2);
a=M.p2({KP:.03,KI:.1,J:.01,R:.01}); ok("P2.3 err",a.err,.1,1e-9); ok("P2.3 sim",a.e.at(-1),.1,1e-3); ok("wn",a.wn,3.1623,1e-3); ok("zeta",a.zeta,.4902,1e-3); ok("pole re",a.poles[0][0],-1.55,1e-6);
a=M.p3({KP:5,KI:0,J:.1,tau:10}); ok("P3.3 KPopt",a.KPopt,5,1e-9); ok("pole",a.poles[0][0],-50,1e-6); ok("pole im",a.poles[0][1],50,1e-6); ok("over 5% (Fig3.9)",a.over,5,1);
ok("over doubled 17%",M.p3({KP:10,KI:0,J:.1,tau:10}).over,17,1);
a=M.p3({KP:5,KI:125,J:.1,tau:10}); ok("KIopt",a.KIopt,125,1e-9); ok("over 43%",a.over,43,1); ok("zeta .5",a.zeta,.5,1e-6);
console.log(a.poles);
a=M.p4({p:.2,i:.1,Ts:1,J:.01}); console.log("4.14 want .70+-j.44",a.poles);
a=M.p4({p:.2027,i:.03512,Ts:1,J:.01}); console.log("opt",a.poles,a.over,a.rise,a.KP,a.KI,a.Tpk); console.log("low p",M.p4({p:.1,i:.03512,Ts:1,J:.01}).over,"low i",M.p4({p:.2027,i:.01512,Ts:1,J:.01}).rise);
// closed-form z-domain check of the time simulation against 2 i z^2 / f(z) (Eq 4.49)
{const p=.2027,i=.03512,y=[];const u=n=>n>=0?1:0;for(let n=0;n<=50;n++)y[n]=(2-p-i)*(y[n-1]||0)-(1+i)*(y[n-2]||0)+p*(y[n-3]||0)+2*i*u(n-1);ok("4.x diff eq",Math.max(...y.map((v,n)=>Math.abs(v-a.w[n]))),0,1e-9);}
a=M.p5({w1:447.2135955,D:100,Tm:10,J:.01}); ok("P5.7",a.wmax,447.21,.01); ok("left",a.left,0,1e-3);
a=M.p6({p:.0516627,d:.21609,i:.0052195,TL:5}); console.log(a.poles); ok("PID rise 13T",a.rise,13,.6); ok("over",a.over,0,.1); ok("final sim",a.th.at(-1),0,.01); console.log("sag",a.sag,a.KP);
{const {p,d,i}={p:.0516627,d:.21609,i:.0052195},y=[],c=1e-6/.02*5;for(let n=0;n<=80;n++)y[n]=(3-p-i-d)*(y[n-1]||0)-(3-d+i)*(y[n-2]||0)+(1+p+d)*(y[n-3]||0)-d*(y[n-4]||0)-c*((n>=1?1:0)-(n>=3?1:0)*1 + 0);
 // WLS = -T^2/2J z(z^2-1)/f  -> numerator z^3 - z over z^4
 ok("P6.1 WLS diff eq",Math.max(...y.map((v,n)=>Math.abs(-v*1000-a.th[n]))),0,1e-6);}
a=M.p6({p:.03512,d:.2027,i:0,TL:5}); ok("PD rise 8T",a.rise,8,.6); ok("PD final",a.th.at(-1),5/(.02e6*.03512)*1000,1e-2); console.log(a.poles,a.final,a.over);
for(const m of [0,1,2]){a=M.p7({mode:m,mid:11,gap:50,J:.01});console.log("mode",m,"Tpk",a.Tpk,"err",a.err,"jump",a.jump);}
{const s=M.p7({mode:2,mid:11,gap:50,J:.01});for(let k=0;k<7;k++)ok("spline knot"+k,s.ref(50*k),s.y[k],1e-9);}
for(const KK of [35000,15000,9500,9300,9000,5000]){a=M.p8({KK,KV:.15,JL:.0007,g:1});console.log(KK,"f",a.fTR.toFixed(0),"rho",a.rho.toFixed(4),"fbw",a.fBW.toFixed(0));}
ok("820Hz",M.p8({KK:9300,KV:.15,JL:.0007,g:1}).fTR,820,2);
for(const g of [1,.5,.25,.125]){a=M.p8({KK:5000,KV:.15,JL:.0007,g});console.log("g",g,"fTR",a.fTR.toFixed(1),"rho",a.rho.toFixed(4),a.stable,Math.max(...a.wl).toFixed(3));}
// range ends
const R={p1:{KP:[1,50],TL:[0,20],J:[.02,.5],B:[0,2]},p2:{KP:[0,.2],KI:[.02,1],J:[.002,.05],R:[0,.05]},p3:{KP:[1,20],KI:[0,300],J:[.02,.5],tau:[2,30]},p4:{p:[.05,.6],i:[.005,.15],Ts:[.3,10],J:[.002,.05]},p5:{w1:[50,900],D:[20,200],Tm:[2,20],J:[.002,.04]},p6:{p:[.01,.2],d:[.05,.6],i:[0,.03],TL:[0,10]},p7:{mode:[0,1,2],mid:[6,14],gap:[20,100],J:[.002,.05]},p8:{KK:[1000,40000],KV:[.01,.5],JL:[.0002,.003],g:[.125,1]}};
for(const m in R){const ks=Object.keys(R[m]);let c=[{}];for(const k of ks)c=c.flatMap(o=>R[m][k].map(v=>({...o,[k]:v})));let n=0;for(const o of c){const r=M[m](o);for(const k in r){const v=r[k],chk=x=>{if(typeof x==="number"&&!Number.isFinite(x)){n++;if(n<4)console.log("nonfinite",m,k,JSON.stringify(o));}};Array.isArray(v)?v.flat().forEach(chk):chk(v);}}console.log(m,c.length,"corners, non-finite:",n);}
console.log(bad?bad+" FAILED":"ALL PASS"); process.exitCode=bad?1:0;
