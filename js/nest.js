// The heart of campus: the AMS Student Nest and its square, the big steel UBC letters at Wesbrook Mall, and the buildings between them.
// Sizes come from the building outlines and the 2022 laser scan, looks from photographs.
import * as T from '../vendor/three.module.min.js';
import {Kit} from './kit.js';
const N0=[1274.3,891.8], DX=.474, DZ=.8805, RY=Math.atan2(-DZ,DX), BASE=87, FH=4.6;
const Q=(s,t)=>[N0[0]+DX*s+DZ*t,N0[1]+DZ*s-DX*t], ST=(x,z)=>[DX*(x-N0[0])+DZ*(z-N0[1]),DZ*(x-N0[0])-DX*(z-N0[1])];      // s runs south along the west front, t runs into the building
const TOOTH=4.96, TEETH=11, T0=10.1;
const LET=[1614.6,958.4];                                                  // the steel letters
export const NEST_SPOT=['The Nest',...Q(9,-29),...Q(9,0)];

export function prepNest(W){
  if(W.real){ const nest=W.blds.find(b=>b.name==='The Nest'), P=(s0,t0,s1,t1,y,k,A=0,rgb=0xd9dbd8)=>({k,A:-A*DX,B:-A*DZ,C:y+A*s0+A*(DX*N0[0]+DZ*N0[1]),rgb,rings:[Float32Array.from([Q(s0,t0),Q(s1,t0),Q(s1,t1),Q(s0,t1)].flat())]});
    if(nest?.parts){ nest.base=BASE; const L=[P(0,0,25,9,103,'slot'),P(0,9,T0,31,106.7,'slot'),P(0,31,T0,55.3,106.7,'slot'),P(T0,31,25,55.3,109.6,'glass'),P(25,50.4,79,55.1,109.6,'slot'),P(25,31,74,50.4,113,'top'),P(74,31,86,50.4,109,'glass'),P(79,50.4,86,55.1,105.2,'glass'),P(86,31,93,55.1,105.2,'glass'),P(64.7,0,93,14,102.6,'low'),P(64.7,14,86,31,106.8,'low'),P(86,14,93,31,102.6,'low'),P(93,30.6,120,55.1,102.7,'low')];
      for(let i=0;i<TEETH;i++){ const s0=T0+i*TOOTH,s1=s0+TOOTH,t0=(s0+s1)/2<25?9:6.3; L.push(P(s0,t0,s1,31,110.2,'tooth',.5,0xf2f4f4)); }
      nest.parts=L; }
    const g=W.blds.find(b=>b.name==='Gateway Health'); if(g){ { let y=1e9,r=g.rings[0]; for(let i=0;i<r.length;i+=2) y=Math.min(y,W.ground(r[i],r[i+1])); g.base=y+.9; } const R=(r,y,A=0,B=0,k)=>({k,A,B,C:y-A*r[0]-B*r[1],rgb:0xd4d6d4,rings:[Float32Array.from(r)]}); g.parts=[R([1547.5,881.3,1546,878.5,1524,885.5,1560.8,954,1579,940.8,1578.3,938.8],116.2),R([1609,929.8,1585.5,935,1554.8,876.3,1571.8,860],120.6,.035,.03),R([1547.5,881.3,1555.3,877.3,1585.5,935,1578.3,938.8],114.4,0,0,'atrium')]; }
    W.nest=nest; }
  const ring=r=>{ for(let i=0;i<r.length;i++) W.blockLine(...r[i],...r[(i+1)%r.length]); };
  if(W.fine) ring([Q(-1.6,-8.4),Q(9,-8.4),Q(9,-.2),Q(-1.6,-.2)]); ring([[LET[0]-.8,LET[1]-3.5],[LET[0]+.8,LET[1]-3.5],[LET[0]+.8,LET[1]+3.5],[LET[0]-.8,LET[1]+3.5]]);
  W.keep=(x,z)=>{ const [s,q]=ST(x,z); return s>-4&&s<27&&q>-11&&q<1||Math.abs(x-LET[0])<6&&Math.abs(z-LET[1])<9; };   // nothing else is put here
  const t=W.tr; for(const [x0,z0,x1,z1,bad] of[[1255,880,1300,930,(x,z)=>{ const [s,q]=ST(x,z); return s>-4&&s<26&&q>-13; }],[1590,930,1650,990,(x,z)=>Math.abs(x-LET[0])<9&&Math.abs(z-LET[1])<17]]) for(let cz=z0>>5;cz<=z1>>5;cz++) for(let cx=x0>>5;cx<=x1>>5;cx++){ const L=W.tcell[cz*W.gw+cx]; for(let q=L.length-1;q>=0;q--) if(bad(t.x[L[q]],t.z[L[q]])) L.splice(q,1); }
}
export function placeNest(W){ const set=(n,x,z)=>{ const p=W.places.find(p=>p.name===n); if(p) p.n=W.nearNode(x,z); }; set('The Nest',...Q(0,-18)); set('Nitobe Memorial Garden',635.5,933); }

export function nestStyle(b,L,s){ const q=clothes(b,L,s); return q&&{...q,skirt:1}; }
function clothes(b,L,s){                                          // clothes for the buildings around the square and the junction
  const n=b.name;
  if(/^The Nest/.test(n)) return {...s('curtain','shop','metal','#c3cacc',{gcol:'#d5d3cc',bw:3.6,fh:FH,edge:{o:.12,t:.5,c:'#e3e6e6'}}),
    part:p=>({slot:{up:L.slot,gr:L.slot,plain:L.panel,col:'#a89f95',gcol:'#a89f95',edge:{o:.1,t:.45,c:'#cfcac2'}},tooth:{plain:L.curtain,edge:{o:.95,t:.42,c:'#f1f3f3',s:'#8c4e33'}},top:{plain:L.metal,up:L.curtain,col:'#dfe3e4'},low:{plain:L.metal,up:L.curtain,col:'#aeb6ba'},glass:{plain:L.metal,col:'#cfd5d7'}}[p.k]??null),
    wall:(x,z,nx,nz,p)=>{ const [q,t]=ST(x,z); return p.k==='slot'&&(q<26&&t<.6||q<.6&&t<32)?{open:FH}:null; }};
  if(/^Gateway Health/.test(n)) return {...s('slot','shop','panel','#f7f7f5',{gcol:'#d9d4c8',bw:4.1,fh:4.3,edge:{o:.12,t:.4,c:'#f2f2f0'}}),part:p=>p.k==='atrium'?{up:L.curtain,plain:L.curtain}:null};
  if(/^Gateway North/.test(n)) return s('slot','shop','panel','#d2c9ba',{gcol:'#c4bcae',bw:4.1,fh:3.6,edge:{o:.1,t:.5,c:'#dedad1'}});
  if(/^War Memorial/.test(n)) return s('pilaster','small','concrete','#ffffff',{gcol:'#f1efe9',bw:4.6,fh:5.2,edge:{o:1.15,t:.5,c:'#f4f3ef',s:'#e6e3da'}});
  if(/^Alumni/.test(n)) return s('fins','curtain','panel','#ffffff',{gcol:'#ffffff',bw:3.4,fh:4.9,edge:{o:.5,t:.45,c:'#f2f3f2'}});
  if(/^UBC Life/.test(n)) return {...s('panelWin','shop','metal','#bfb8ac',{gcol:'#b3aca0',bw:4.2,fh:4.6}),part:p=>p.area>250?{edge:{o:2.1,t:.7,c:'#6d5747',s:'#80624b'}}:{edge:{o:.2,t:.5,c:'#8b7a69'}}};
  if(/^Central$/.test(n)) return {...s('curtain','shop','concrete','#8c8a86',{gcol:'#c9c5bb',bw:3.8,edge:{o:.4,t:.5,c:'#d7d8d5'}}),part:p=>p.cz>955?null:{up:L.concWin,plain:L.concrete}};
  if(/^Strangway/.test(n)) return s('panelWin','shop','panel','#cbbca6',{gcol:'#d8d2c5',bw:4,edge:{o:.2,t:.6,c:'#d9d6cd'}});
  return null;
}

function letters(){                                                        // U, B, C as solid blocks, 2.6 m high
  const H=2.6,w=.56,out=[], U=new T.Shape(); U.moveTo(-.95,H); U.lineTo(-.95,.95); U.absarc(0,.95,.95,Math.PI,Math.PI*2,false); U.lineTo(.95,H); U.lineTo(.95-w,H); U.lineTo(.95-w,.95); U.absarc(0,.95,.95-w,0,-Math.PI,true); U.lineTo(-.95+w,H); U.closePath(); out.push([U,-2.25]);
  const B=new T.Shape(); B.moveTo(-.85,0); B.lineTo(.15,0); B.absarc(.15,.75,.75,-Math.PI/2,.52,false); B.absarc(.1,1.93,.67,-.55,Math.PI/2,false); B.lineTo(-.85,H); B.closePath(); const hole=(y0,y1,x)=>{ const h=new T.Path(),r=(y1-y0)/2; h.moveTo(-.85+w,y0); h.lineTo(-.85+w,y1); h.lineTo(x,y1); h.absarc(x,(y0+y1)/2,r,Math.PI/2,-Math.PI/2,true); h.closePath(); B.holes.push(h); }; hole(.46,1.1,.1); hole(1.55,2.14,.06); out.push([B,.08]);
  const C=new T.Shape(),a=.72; C.moveTo(Math.cos(a)*1.02,1.3+Math.sin(a)*1.3); for(let i=1;i<=30;i++){ const t=a+(Math.PI*2-2*a)*i/30; C.lineTo(Math.cos(t)*1.05,1.3+Math.sin(t)*1.3); } for(let i=30;i>=0;i--){ const t=a+(Math.PI*2-2*a)*i/30; C.lineTo(Math.cos(t)*(1.05-w),1.3+Math.sin(t)*(1.3-w*.92)); } C.closePath(); out.push([C,2.3]);
  return out.map(([s,x])=>new T.ExtrudeGeometry(s,{depth:.62,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:1,curveSegments:16}).translate(x,0,-.31));
}
function brushed(){ const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d'); g.fillStyle='#c3c8cb'; g.fillRect(0,0,256,256); for(let i=0;i<900;i++){ g.fillStyle=Math.random()<.5?'#ffffff18':'#00000014'; g.fillRect(Math.random()*256-60,Math.random()*256,60+Math.random()*200,1); } const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(.4,.4); t.anisotropy=8; return t; }

export function buildNest(W,scene,{env}){
  if(!W.fine||!W.nest) return null; const G=new T.Group(),D=new T.Group(); scene.add(G,D); const k=new Kit(),gl=new Kit(),lam=new T.MeshLambertMaterial({vertexColors:true}),glass=new T.MeshStandardMaterial({color:'#3f5a66',roughness:.08,metalness:.45,envMap:env,envMapIntensity:1.25}),clear=new T.MeshStandardMaterial({color:'#bcd7da',roughness:.08,metalness:.1,transparent:true,opacity:.34,side:T.DoubleSide,envMap:env,envMapIntensity:1.1,depthWrite:false}),steel=new T.MeshStandardMaterial({map:brushed(),roughness:.34,metalness:.72,envMap:env,envMapIntensity:1.25});
  const add=(K,g,m,cast=true)=>{ const q=new T.Mesh(g,m); q.castShadow=cast; q.receiveShadow=true; K.add(q); return q; };
  // in this frame x is s, and z points out of the west front
  const here=K=>K.at(N0[0],0,N0[1],RY); here(k); here(gl); const cl=new Kit(); here(cl); const Y=BASE,TOP=BASE+FH;
  // ground floor of the north-west block: set back behind round columns, all glass
  gl.box(23,FH,.2,'#ffffff',13.5,Y+FH/2,-2.6); gl.box(.2,FH,28.6,'#ffffff',2.2,Y+FH/2,-16.8); k.box(25,.3,3,'#d9d5cc',12.5,TOP+.02,-1.45); k.box(2.6,.3,32,'#d9d5cc',1.25,TOP+.02,-16); k.box(26,.6,33,'#b9b5ab',13,Y-.45,-16.4);
  for(let i=0;i<=12;i++) k.box(.09,FH,.14,'#e9ebea',2.3+i*1.88,Y+FH/2,-2.44); for(let i=0;i<=14;i++) k.box(.14,FH,.09,'#e9ebea',2.06,Y+FH/2,-2.7-i*2); for(const y of[2.5,4.2]){ k.box(23,.08,.14,'#e9ebea',13.5,Y+y,-2.44); k.box(.14,.08,28.4,'#e9ebea',2.06,Y+y,-16.8); }
  for(const [s,t] of[[.7,.7],[6.4,.7],[12.2,.7],[18,.7],[23.8,.7],[.7,7],[.7,13.4],[.7,19.8],[.7,26.2],[.7,31.4]]) k.cyl(.36,.36,FH+.6,'#c5c1b8',s,Y+FH/2-.3,-t,{n:18});
  for(let i=0;i<9;i++) k.box(.5,.05,.12,'#fff1cf',3+i*2.6,TOP-.14,-1.4);
  // the round glass doorway at the corner
  { const R=2.5,s=4.6,t=1.9; for(let i=0;i<16;i++){ const a=Math.PI*(-.12+i/15*1.24),x=s+Math.cos(a)*R*(i/15<.5?1:1),z=-t-.7+Math.sin(a)*R; k.box(.07,3.5,.07,'#e9ebea',x,Y+1.75,z); if(i<15){ const b=Math.PI*(-.12+(i+1)/15*1.24),X=s+Math.cos(b)*R,Z=-t-.7+Math.sin(b)*R; cl.box(Math.hypot(X-x,Z-z),3.5,.04,'#ffffff',(x+X)/2,Y+1.75,(z+Z)/2,{r:[0,-Math.atan2(Z-z,X-x),0]}); } } k.cyl(R+.25,R+.25,.22,'#dfe1df',s,Y+3.6,-t-.7,{n:30}); }
  // glass corner box and white window frames on the metal block
  gl.box(4.2,4.6,.12,'#ffffff',2.2,TOP+6.4,.08); gl.box(.12,4.6,4.2,'#ffffff',-.08,TOP+6.4,-2.2); for(const [s,t] of[[4.35,-.12],[.02,-.12],[-.12,4.35]]) k.box(.16,4.8,.16,'#f1f2f1',s,TOP+6.4,-t); for(const y of[4.05,6.4,8.75]){ k.box(4.4,.14,.16,'#f1f2f1',2.2,TOP+y,.13); k.box(.16,.14,4.4,'#f1f2f1',-.13,TOP+y,-2.2); }
  // tall grey ribs and timber eaves along the glass front under the saw-tooth roof
  for(let i=3;i<=TEETH;i++){ const s=T0+i*TOOTH; k.box(.3,19.4,.62,'#aeb5b8',s,Y+9.7,-6.05); } for(let i=0;i<TEETH;i++){ const s=T0+(i+.5)*TOOTH,t=s<25?9:6.3; for(let q=0;q<5;q++) k.box(.09,.2,1.05,'#8c4e33',s+(q-2)*.95,110.2-.5*(TOOTH/2+(q-2)*.95)-.5,-t+.55); }
  k.box(39,.35,1.6,'#c9cccb',45,Y+4.6,-5.6);
  // concrete terrace with a glass rail, tables and pale green chairs, and wide granite steps beside it
  { const y=87.35; k.box(10.6,2.2,8.2,'#bdb8ad',3.7,y-1.1,4.3); k.box(10.7,.12,8.3,'#d2cec4',3.7,y+.02,4.3); for(let i=0;i<4;i++) k.box(.04,1.2,.03,'#8f8b82',-.6+i*2.7,y-.75,8.42); const rail=(a,b,c,d)=>{ const L=Math.hypot(c-a,d-b),r=-Math.atan2(d-b,c-a); cl.box(L,1,.03,'#ffffff',(a+c)/2,y+.62,(b+d)/2,{r:[0,r,0]}); k.box(L,.05,.07,'#cfd4d5',(a+c)/2,y+1.14,(b+d)/2,{r:[0,r,0]}); const n=Math.round(L/1.7); for(let i=0;i<=n;i++) k.box(.05,1.1,.05,'#aab1b3',a+(c-a)*i/n,y+.6,b+(d-b)*i/n); }; rail(-1.4,8.2,8.8,8.2); rail(-1.4,.4,-1.4,8.2); rail(8.8,3.2,8.8,8.2);
    const seat=(s,z,y,a)=>{ k.at(...at(s,y,z),RY+a); k.box(.42,.04,.42,'#a9cf9b',0,.45,0); k.box(.42,.4,.04,'#a9cf9b',0,.72,-.2); for(const p of[-.18,.18]) for(const q of[-.18,.18]) k.cyl(.015,.015,.45,'#8fb682',p,.22,q,{n:5}); here(k); }, at=(s,y,z)=>{ const [X,Z]=Q(s,-z); return [X,y,Z]; }, table=(s,z,y)=>{ k.cyl(.45,.45,.04,'#a9cf9b',s,y+.73,z,{n:18}); k.cyl(.035,.035,.72,'#8fb682',s,y+.36,z,{n:8}); k.cyl(.25,.25,.03,'#8fb682',s,y+.02,z,{n:14}); for(let i=0;i<3;i++){ const a=i*2.1+s; seat(s+Math.sin(a)*.82,z+Math.cos(a)*.82,y,a+Math.PI); } };
    for(const [s,z] of[[.6,2.4],[3.6,5.8],[6.6,2.6],[.8,6.2],[6.9,6.3]]) table(s,z,y+.08); 
    for(let i=0;i<4;i++){ const z=6.4-i*.95,[X,Z]=Q(16.4,-z); k.box(14.6,.5,i===3?3.4:.95,i%2?'#a9a7a1':'#b3b1ab',16.4,W.ground(X,Z)-.17,i===3?z-1.2:z); k.box(14.6,.02,.06,'#7d7b76',16.4,W.ground(X,Z)+.085,z+.44); } for(const s of[13,20]) for(const h of[.9]) k.tube([s,W.ground(...Q(s,-6.6))+h,6.6],[s,W.ground(...Q(s,-3))+h,3],.03,'#b9c0c2',{n:6}); for(const s of[13,20]) for(const z of[6.5,3.1]) k.cyl(.025,.025,.95,'#b9c0c2',s,W.ground(...Q(s,-z))+.45,z,{n:6}); }
  for(const [s,t] of[[28,-20],[33,-22.6]]){ const [X,Z]=Q(s,t),y=W.ground(X,Z); k.at(X,y,Z,RY+.4); k.box(2.2,.09,.5,'#a9744a',0,.46,0); for(const q of[-.8,.8]) k.box(.4,.44,.5,'#c5c1b8',q,.21,0); here(k); }
  add(G,k.geo(),lam); add(G,gl.geo(),glass,false); add(G,cl.geo(),clear,false).renderOrder=2;
  // name on the metal block
  const c=document.createElement('canvas'); c.width=1024; c.height=112; const g=c.getContext('2d'); g.fillStyle='#fff'; g.font='600 84px Avenir Next,Helvetica,Arial'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('AMS STUDENT NEST',512,60,1000); const st=new T.CanvasTexture(c); st.colorSpace=T.SRGBColorSpace; st.anisotropy=8; const sg=new T.Mesh(new T.PlaneGeometry(6.2,.68),new T.MeshBasicMaterial({map:st,transparent:true})); { const [X,Z]=Q(13.6,-.16); sg.position.set(X,TOP+.33,Z); sg.rotation.y=RY; G.add(sg); }
  // ---- the UBC letters: read from Wesbrook Mall
  { const y=W.ground(...LET),K=new Kit(); D.position.set(LET[0],y,LET[1]); D.rotation.y=Math.PI/2; K.box(7.2,.5,1.6,'#4a4d4f',0,.05,0); K.box(7,.06,1.4,'#5b5f61',0,.32,0); for(let i=0;i<7;i++) K.box(.3,.05,.1,'#fff3d2',(i-3)*.95,.36,.58); add(D,K.geo(),lam); for(const q of letters()) add(D,q.translate(0,.34,0),steel); }
  G.updateMatrixWorld(true); D.updateMatrixWorld(true); let was=-1;
  return {G,D,shine:[glass,clear,steel],move(x,z,night=0){ if(night!==was){ was=night; glass.emissive.set('#ffc983'); glass.emissiveIntensity=night*.42; clear.emissive.set('#ffe2b0'); clear.emissiveIntensity=night*.3; } G.visible=Math.hypot(x-1300,z-915)<W.R*2; D.visible=Math.hypot(x-LET[0],z-LET[1])<W.R*1.8; }};
}
