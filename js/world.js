// The campus: decodes data/map.json and builds terrain, ground pictures, buildings, trees, water and sky.
import * as T from '../vendor/three.module.min.js';
import {buildReal,decodeParts} from './real.js';
import {prepPlay,swirl} from './play.js';
import {prepTraffic} from './traffic.js';
import {prepFence} from './fence.js';
import {Ground} from './ground.js';
import {shapeGround,prepGardens} from './gardens.js';
import {prepNest,placeNest} from './nest.js';

const TILE = 128;                       // metres per terrain tile
export const S = {WILD:0,GRASS:1,PATH:2,ROAD:3,BED:4,WATER:5,COURT:6,BEACH:7,FARM:8,BLDG:9};
const SUN = {x:.55, z:-.4};             // direction shadows fall, metres per metre of height

export const SEASONS = {
  spring:{sky:['#5b9fd6','#dcebf3'],fog:'#d3e2ea',wild:'#5f7a48',grass:'#82a056',bed:'#6b8450',sun:2.7,
    tree:{conifer:'#3c5a3c',cedar:'#4c6b40',broad:'#8fae58',maple:'#9db35a',jmaple:'#a4513f',cherry:'#f0bccd',oak:'#9aa850',birch:'#a9bf66',plane:'#94ab5c',ginkgo:'#abc062',magnolia:'#eed3da',sequoia:'#54703f'},drift:'#f3c4d4'},
  summer:{sky:['#4c93d2','#d6e6ef'],fog:'#cfdfe8',wild:'#566f41',grass:'#7f9850',bed:'#607a46',sun:2.9,
    tree:{conifer:'#365238',cedar:'#48653c',broad:'#5f8242',maple:'#587a3c',jmaple:'#7e3d34',cherry:'#668448',oak:'#58763a',birch:'#7f9c52',plane:'#6a8a48',ginkgo:'#7f9f4e',magnolia:'#567a4a',sequoia:'#4e6b3e'},drift:null},
  autumn:{sky:['#6a9fcb','#eee4d2'],fog:'#e4dccb',wild:'#74733f',grass:'#93a058',bed:'#857b42',sun:2.7,
    tree:{conifer:'#395539',cedar:'#4b663e',broad:'#c49338',maple:'#c4532c',jmaple:'#a32f2c',cherry:'#c2743a',oak:'#a5703a',birch:'#d8b440',plane:'#b98f42',ginkgo:'#e2bd3a',magnolia:'#a88246',sequoia:'#8d683c'},drift:'#d08436'},
  winter:{sky:['#7d9fbc','#dfe6ea'],fog:'#d5dee3',wild:'#6f7a58',grass:'#8c9c66',bed:'#7a7a5a',sun:2.4,
    tree:{conifer:'#3f5a42',cedar:'#506a48',broad:'#9a8a76',maple:'#94806e',jmaple:'#8a5a50',cherry:'#a08a82',oak:'#8d7a62',birch:'#b0a594',plane:'#a39581',ginkgo:'#ab9d80',magnolia:'#9c8f82',sequoia:'#8a6a4c'},drift:'#ffffff'}
};

const bytes = s => { const b=atob(s), a=new Uint8Array(b.length); for(let i=0;i<b.length;i++) a[i]=b.charCodeAt(i); return a; };
const u16 = s => new Uint16Array(bytes(s).buffer);
const undelta = a => { const o=new Float32Array(a.length); let x=0,z=0; for(let i=0;i<a.length;i+=2){ x+=a[i]; z+=a[i+1]; o[i]=x/4; o[i+1]=z/4; } return o; };
const box = r => { let a=1e9,b=1e9,c=-1e9,d=-1e9; for(let i=0;i<r.length;i+=2){ a=Math.min(a,r[i]); c=Math.max(c,r[i]); b=Math.min(b,r[i+1]); d=Math.max(d,r[i+1]); } return [a,b,c,d]; };
const area = r => { let s=0; for(let i=0,n=r.length;i<n;i+=2){ const j=(i+2)%n; s+=r[i]*r[j+1]-r[j]*r[i+1]; } return s/2; };
const canvas = (w,h=w) => { const c=document.createElement('canvas'); c.width=w; c.height=h; return c; };
let seed=7; export const rnd = () => (seed=(seed*16807)%2147483647)/2147483647;
const shade = (hex,f) => '#'+new T.Color(hex).multiplyScalar(f).getHexString();

// the campus layer uses short names; show the names people say
const FULL={'Clock':'Ladner Clock Tower','Nest':'The Nest','Beaty':'Beaty Biodiversity Museum','I.K. Barber':'Irving K. Barber Learning Centre','Brock East':'Tallwood House','Accelerator':'TRIUMF','Aquatic':'Aquatic Centre','Life Building':'UBC Life Building','Nitobe Garden':'Nitobe Memorial Garden','Baseball':'Baseball Centre','Hospital':'UBC Hospital','Forest Sciences':'Forest Sciences Centre','MacMillan':'MacMillan Building','Life Sciences':'Life Sciences Centre','Doug Mitchell Centre':'Doug Mitchell Arena'};
export class World {
  constructor(m, scene, renderer, real){
    this.uSnow={value:0}; this.scene=scene; this.renderer=renderer; this.W=m.w; this.H=m.h; this.cell=m.cell; this.nx=m.nx; this.ny=m.ny;
    const q=u16(m.height); this.hgt=new Float32Array(q.length); for(let i=0;i<q.length;i++) this.hgt[i]=q[i]/100-10;
    const r=bytes(m.surface); this.sf=new Uint8Array(m.w/2*m.h/2); for(let i=0,o=0;i<r.length;i+=3){ const n=r[i+1]|r[i+2]<<8; this.sf.fill(r[i],o,o+n); o+=n; }
    this.real=real; if(real) this.fineGround(real.ground); this.places=m.places; this.kinds=m.kinds; this.species=m.species.map(s=>s.replace("orfard","Orford"));
    this.polys=m.polys.map(p=>{ const rings=p.slice(1).map(undelta); return {c:p[0],rings,b:box(rings[0])}; });
    this.strokes=m.strokes.map(s=>{ const r=undelta(s[1]); return {t:s[0],r,b:box(r)}; });
    this.blds=m.buildings.map(b=>{ const rings=b.slice(6).map(undelta); return {name:b[0],use:b[1],h:b[2],lo:b[3],mid:b[4],wip:b[5],rings,b:box(rings[0])}; });
    shapeGround(this); if(real) this.addReal(real); this.decodeTrees(m); this.buildNet(m); this.ramps=[];
    this.tx=Math.ceil(m.w/TILE); this.tz=Math.ceil(m.h/TILE); for(const b of this.blds) b.name=FULL[b.name]??b.name; this.indexTiles(); this.buildWalls(); prepFence(this); prepGardens(this); prepNest(this); this.cleanNet(); placeNest(this); prepPlay(this); prepTraffic(this);
  }
  decodeTrees(m){
    const A=[m.trees,m.forest].map(t=>({x:u16(t.x),z:u16(t.z),k:bytes(t.k),h:bytes(t.h),w:bytes(t.w),s:t.s?u16(t.s):null}));
    const n=A[0].x.length+A[1].x.length; this.campusTrees=A[0].x.length;
    const t=this.tr={n,x:new Float32Array(n),z:new Float32Array(n),y:new Float32Array(n),k:new Uint8Array(n),h:new Float32Array(n),w:new Float32Array(n),s:A[0].s};
    let o=0; for(const a of A) for(let i=0;i<a.x.length;i++,o++){ t.x[o]=a.x[i]/8; t.z[o]=a.z[i]/8; t.k[o]=a.k[i]; t.h[o]=a.h[i]/4; t.w[o]=a.w[i]/8; t.y[o]=this.ground(t.x[o],t.z[o]); }
    this.gw=Math.ceil(m.w/32); this.gh=Math.ceil(m.h/32); this.tcell=Array.from({length:this.gw*this.gh},()=>[]);
    for(let i=0;i<n;i++) this.tcell[(t.z[i]>>5)*this.gw+(t.x[i]>>5)]?.push(i);
  }
  fineGround(g){                        // 2 m ground from the laser scan, for the tiles that have it
    const D=bytes(g.d),n=65; let at=0; const next=()=>{ const b=D[at++]; if(b!==128) return b<<24>>24; at+=2; return (D[at-2]|D[at-1]<<8)<<16>>16; }; this.fine=new Array(Math.ceil(this.W/TILE)*Math.ceil(this.H/TILE)); const TX=Math.ceil(this.W/TILE);
    g.t.forEach((id,q)=>{ const a=new Float32Array(n*n),v=new Int32Array(n*n); for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const k=j*n+i; v[k]=next()+(j?v[k-n]:0)+(i?v[k-1]:0)-(i&&j?v[k-n-1]:0); a[k]=v[k]/(g.q??50); } this.fine[id]=a; const X=id%TX*16,Z=(id/TX|0)*16; for(let j=0;j<=16;j++) for(let i=0;i<=16;i++){ const k=(Z+j)*this.nx+X+i; if(X+i<this.nx&&Z+j<this.ny) this.hgt[k]=a[j*4*n+i*4]; } });
  }
  addReal(real){                        // real roof shapes, and buildings the campus layer does not have
    this.scanned=0; for(const i in real.b){ this.blds[i].parts=decodeParts(real.b[i]); this.scanned++; }
    for(const e of real.x){ const rings=e.r.map(undelta).filter(r=>r.length>5); if(!rings.length) continue; const parts=decodeParts(e.p), r=rings[0]; const g=this.ground(r[0],r[1]); let top=0; for(const p of parts) top=Math.max(top,p.A*p.rings[0][0]+p.B*p.rings[0][1]+p.C); const b={name:e.n,use:e.n?2:0,h:Math.max(3,top-g),lo:g,mid:g,wip:0,rings,b:box(rings.flatMap(r=>[...r])),parts,x:!e.n}; if(b.b[0]<2||b.b[1]<2||b.b[2]>this.W-2||b.b[3]>this.H-2) continue; this.blds.push(b);
      for(let z=b.b[1]>>1;z<=b.b[3]>>1;z++) for(let x=b.b[0]>>1;x<=b.b[2]>>1;x++){ let c=false; for(const r of rings) for(let i=0,n=r.length,j=n-2;i<n;j=i,i+=2) if((r[i+1]>z*2+1)!==(r[j+1]>z*2+1)&&x*2+1<(r[j]-r[i])*(z*2+1-r[i+1])/(r[j+1]-r[i+1])+r[i]) c=!c; if(c) this.sf[z*(this.W/2)+x]=S.BLDG; } }
  }
  ground(x,z){                          // matches the drawn triangles exactly
    const F=this.fine&&x>=0&&z>=0&&x<this.W&&z<this.H?this.fine[(z/TILE|0)*(this.W/TILE)+(x/TILE|0)]:null; if(F){ let u=x%TILE/2,v=z%TILE/2; const i=u|0,j=v|0,k=j*65+i; u-=i; v-=j; const a=F[k],b=F[k+1],e=F[k+65],d=F[k+66]; return u+v<=1?a+(b-a)*u+(e-a)*v:d+(e-d)*(1-u)+(b-d)*(1-v); }
    const c=this.cell; let u=Math.min(Math.max(x/c,0),this.nx-1.001), v=Math.min(Math.max(z/c,0),this.ny-1.001);
    const i=u|0,j=v|0,k=j*this.nx+i,h=this.hgt; u-=i; v-=j; const a=h[k],b=h[k+1],e=h[k+this.nx],d=h[k+this.nx+1];
    return u+v<=1 ? a+(b-a)*u+(e-a)*v : d+(e-d)*(1-u)+(b-d)*(1-v);
  }
  height(x,z){                          // ground plus ramps
    let y=this.ground(x,z)+(this.square?.height(x,z)??0);
    if(this.decks) for(const {b,f} of this.decks) if(x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3]){ const h=f(x,z); if(h>y) y=h; }   // stairs, terraces and bridges
    for(const r of this.ramps){ const dx=x-r.x,dz=z-r.z; if(dx*dx+dz*dz>16) continue; const f=dx*r.s-dz*r.c, s=dx*r.c+dz*r.s; if(Math.abs(s)<1.6&&f>-2.5&&f<2.5) y=Math.max(y,r.y+(f+2.5)/5*r.h); }
    return y;
  }
  surface(x,z){ return x<0||z<0||x>=this.W||z>=this.H ? S.WILD : this.sf[(z>>1)*(this.W/2)+(x>>1)]; }

  // ---------- ground pictures ----------
  indexTiles(){
    const mk=()=>Array.from({length:this.tx*this.tz},()=>[]); this.iPoly=mk(); this.iStroke=mk(); this.iBld=mk();
    const put=(I,i,b,m)=>{ for(let z=Math.max(0,(b[1]-m)/TILE|0);z<=Math.min(this.tz-1,(b[3]+m)/TILE|0);z++) for(let x=Math.max(0,(b[0]-m)/TILE|0);x<=Math.min(this.tx-1,(b[2]+m)/TILE|0);x++) I[z*this.tx+x].push(i); };
    this.polys.forEach((p,i)=>put(this.iPoly,i,p.b,1)); this.strokes.forEach((s,i)=>put(this.iStroke,i,s.b,8)); this.blds.forEach((b,i)=>put(this.iBld,i,b.b,Math.min(45,b.h)*.7+2));
  }
  path(rings,close=true){ const p=new Path2D(); for(const r of rings){ p.moveTo(r[0],r[1]); for(let i=2;i<r.length;i+=2) p.lineTo(r[i],r[i+1]); if(close) p.closePath(); } return p; }
  makePatterns(){
    const P=this.pal, mk=(base,f)=>{ const c=canvas(128),g=c.getContext('2d'); g.fillStyle=base; g.fillRect(0,0,128,128); f(g); const p=g.createPattern(c,'repeat'); p.setTransform(new DOMMatrix().scale(1/10)); return p; };
    const dots=(cols,n,a,b)=>g=>{ for(let i=0;i<n;i++){ g.fillStyle=cols[i%cols.length]; const r=a+rnd()*(b-a),x=rnd()*128,y=rnd()*128; for(const ox of[-128,0,128]) for(const oy of[-128,0,128]){ g.beginPath(); g.arc(x+ox,y+oy,r,0,7); g.fill(); } } };
    this.pat={ wild:mk(P.wild,dots([shade(P.wild,.84),shade(P.wild,1.12),shade(P.wild,.93)],420,1,5)), grass:mk(P.grass,dots([shade(P.grass,.92),shade(P.grass,1.06),shade(P.grass,.97),'#a39c5c22'],420,.6,3)),
      bed:mk(P.bed,g=>{ dots([shade(P.bed,.78),shade(P.bed,1.2),shade(P.bed,.9)],60,3,9)(g); if(P!==SEASONS.winter) dots(['#ffd65c','#ff8fa8','#ffffff'],7,1.5,2.6)(g); }),
      farm:mk('#a9794a',g=>{ g.fillStyle='#8d6139'; for(let y=0;y<128;y+=32) g.fillRect(0,y,128,13); g.fillStyle=P.grass; for(let y=22;y<128;y+=32) for(let x=6;x<128;x+=16){ g.beginPath(); g.arc(x,y,5,0,7); g.fill(); } }),
      path:mk('#c2bdb1',dots(['#bdb8ac','#c7c2b6','#b9b4a8'],70,2,9)), road:mk('#66696c',dots(['#626568','#6b6e71','#5f6265'],80,2,10)) };
  }
  paint(g,x0,z0,w,h,s,ip,is,ib,detail){
    const {pat}=this; g.setTransform(s,0,0,s,-x0*s,-z0*s); g.fillStyle=detail?pat.wild:this.pal.wild; g.fillRect(x0,z0,w,h);
    const c=this.cell; let sand=new Path2D(),deep=new Path2D(),any=false;
    for(let j=Math.max(0,(z0/c|0)-1);j<=Math.min(this.ny-1,((z0+h)/c|0)+2);j++) for(let i=Math.max(0,(x0/c|0)-1);i<=Math.min(this.nx-1,((x0+w)/c|0)+2);i++){ const y=this.hgt[j*this.nx+i]; if(y<5){ any=true; const p=y<-.5?deep:sand,X=i*c,Z=j*c; p.moveTo(X+7.5,Z); p.arc(X,Z,7.5,0,7); if(y<-.5){ sand.moveTo(X+9,Z); sand.arc(X,Z,9,0,7); } } }
    if(any){ g.fillStyle='#ecd9a4'; g.fill(sand); g.fillStyle='#c9bd8c'; g.fill(deep); }
    g.lineCap=g.lineJoin='round'; const RW=[2.4,2.2,4.5,4.5,6,9.5,11,12];
    for(const pass of [0,1]) for(const i of is){ const k=this.strokes[i]; if(k.t>7) continue; const road=k.t>2; if(pass===0&&!road) continue; k.p??=this.path([k.r],false); g.lineWidth=RW[k.t]+(pass?0:.7); g.strokeStyle=pass?(road?(detail?pat.road:'#6a6d70'):k.t===0?'#a8946f':(detail?pat.path:'#c8c3b8')):'#c9c6bd'; g.stroke(k.p); }
    for(const i of ip){ const p=this.polys[i]; p.p??=this.path(p.rings); const P=this.pal;
      g.fillStyle = p.c===S.GRASS?(detail?pat.grass:P.grass):p.c===S.BED?(detail?pat.bed:P.bed):p.c===S.PATH?(detail?pat.path:'#c8c3b8'):p.c===S.ROAD?(detail?pat.road:'#6a6d70'):p.c===S.WATER?'#5f8da6':p.c===S.COURT?(p.look?.[0]??'#a8684c'):p.c===S.FARM?(detail?pat.farm:'#a9794a'):(detail?pat.wild:P.wild);
      g.fill(p.p,'evenodd'); if(p.look?.length>1) swirl(g,p); if(p.c===S.WATER||p.c===S.COURT){ g.lineWidth=.45; g.strokeStyle='#fff8'; g.stroke(p.p); } }
    this.extraPaint?.(g,x0,z0,w,h,detail);
    if(detail) for(const i of is){ const k=this.strokes[i]; if(k.t===8){ k.p??=this.path([k.r],false); g.lineCap='butt'; g.setLineDash([.7,.7]); g.lineWidth=3.2; g.strokeStyle='#ffffffd0'; g.stroke(k.p); } else if(!k.bare&&(k.t===5||k.t===6||k.t===7)){ g.lineCap='butt'; g.setLineDash([2.5,3.5]); g.lineWidth=.18; g.strokeStyle=k.one?'#f3f2ec':'#ffe07a'; g.stroke(k.p); } } g.setLineDash([]);
    g.fillStyle='#1d2b4a40'; for(const i of ib){ const b=this.blds[i],p=new Path2D(),L=Math.min(b.h,45); b.p??=this.path(b.rings); for(let q=0;q<=6;q++) p.addPath(b.p,new DOMMatrix().translate(SUN.x*L*q/6,SUN.z*L*q/6)); g.fill(p,'nonzero'); }
    g.fillStyle='#5b5f68'; for(const i of ib) g.fill(this.blds[i].p,'evenodd');
    const t=this.tr,sh=new Path2D(); for(let cz=Math.max(0,(z0>>5)-1);cz<=Math.min(this.gh-1,(z0+h)/32+1|0);cz++) for(let cx=Math.max(0,(x0>>5)-1);cx<=Math.min(this.gw-1,(x0+w)/32+1|0);cx++) for(const i of this.tcell[cz*this.gw+cx]){ const R=t.w[i]*.47,X=t.x[i]+SUN.x*t.h[i]*.3,Z=t.z[i]+SUN.z*t.h[i]*.3; sh.moveTo(X+R,Z); sh.arc(X,Z,R,0,7); }
    g.fillStyle='#14283a48'; g.fill(sh);
  }
  setSeason(name){
    this.season=name; this.pal=SEASONS[name]; seed=7; this.makePatterns();
    const s=.75,c=canvas(this.W*s,this.H*s),g=c.getContext('2d'),all=a=>a.map((_,i)=>i);
    this.paint(g,0,0,this.W,this.H,s,all(this.polys),all(this.strokes),all(this.blds),false);
    const mini=canvas(this.W/4,this.H/4),q=mini.getContext('2d'); q.drawImage(c,0,0,mini.width,mini.height);
    q.globalCompositeOperation='destination-over'; this.mini=mini;
    q.globalCompositeOperation='source-over'; q.fillStyle='#5cbcec'; for(let j=0;j<this.ny;j++) for(let i=0;i<this.nx;i++) if(this.hgt[j*this.nx+i]<-.5) q.fillRect(i*2-1,j*2-1,2.2,2.2);
    q.fillStyle='#f6f3ec'; q.strokeStyle='#4d5a68'; q.lineWidth=2.2; q.setTransform(.25,0,0,.25,0,0); for(const b of this.blds){ q.fill(b.p,'evenodd'); q.stroke(b.p); } q.setTransform(1,0,0,1,0,0);
    const t=this.farTex??new T.CanvasTexture(c); t.image=c; t.flipY=false; t.channel=1; t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; t.needsUpdate=true; this.renderer.initTexture(t); this.farTex=t; c.width=c.height=1;
    if(!this.tiles) this.buildTerrain(); for(const k of this.tiles){ if(k.tex) this.freeTile(k); }
    if(this.realMat){ const u=this.realMat.userData.uni; u.uZen.value.set(this.pal.sky[0]); u.uHor.value.set(this.pal.sky[1]); }
    this.buildSky(); if(this.treeSets) this.colourTrees();
    this.scene.fog.color.set(this.pal.fog); this.earth?.colour(); this.earth?.uni.uSky.value.set(this.pal.sky[1]); this.hemi.groundColor.set(name==='winter'?'#b9bdb8':'#a39d8a'); this.sun.intensity=this.pal.sun;
  }
  buildTerrain(){
    const c=this.cell,n=TILE/c,h=this.hgt,nx=this.nx; this.farMat=new T.MeshLambertMaterial({map:this.farTex}); this.tiles=[];
    this.pool={1024:[],512:[]}; this.earth??=new Ground(this); this.scratch={1024:canvas(1024),512:canvas(512)};
    const idx=[]; for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const a=j*(n+1)+i; idx.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2); }
    for(let tz=0;tz<this.tz;tz++) for(let tx=0;tx<this.tx;tx++){
      const P=[],N=[],U=[],V=[]; let lo=1e9;
      for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){ const I=tx*n+i,J=tz*n+j,k=J*nx+I,y=h[k]; lo=Math.max(-lo,-1e9)*-1; P.push(I*c,y,J*c); U.push(i/n,j/n); V.push(I*c/this.W,J*c/this.H);
        const l=h[I>0?k-1:k],r=h[I<nx-1?k+1:k],u=h[J>0?k-nx:k],d=h[J<this.ny-1?k+nx:k]; let a=(l-r)/(2*c),b=(u-d)/(2*c); const q=Math.hypot(a,1,b); N.push(a/q,1/q,b/q); }
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('normal',new T.Float32BufferAttribute(N,3)); g.setAttribute('uv',new T.Float32BufferAttribute(U,2)); g.setAttribute('uv1',new T.Float32BufferAttribute(V,2)); g.setIndex(idx);
      const m=new T.Mesh(g,this.farMat); m.receiveShadow=true; m.matrixAutoUpdate=false; this.scene.add(m); this.tiles.push({m,tx,tz,tex:null,size:0});
    }
  }
  fineMesh(k){                          // 2 m triangles with a small skirt, made when first needed
    const F=this.fine?.[k.tz*this.tx+k.tx]; if(!F||k.fg) return; const n=65,P=new Float32Array((n*n+n*4)*3),Nn=new Float32Array(P.length),U=new Float32Array((n*n+n*4)*2),V=new Float32Array(U.length),I=[]; const X=k.tx*TILE,Z=k.tz*TILE;
    const put=(q,i,j,dy)=>{ const c=j*n+i,x=X+i*2,z=Z+j*2; P[q*3]=x; P[q*3+1]=F[c]-dy; P[q*3+2]=z; const l=i?F[c-1]:this.ground(Math.max(0,x-2),z),r=i<64?F[c+1]:this.ground(Math.min(this.W-.01,x+2),z),u=j?F[c-n]:this.ground(x,Math.max(0,z-2)),d=j<64?F[c+n]:this.ground(x,Math.min(this.H-.01,z+2)); let a=(l-r)/4*1.25,b=(u-d)/4*1.25; const h=Math.hypot(a,1,b); Nn[q*3]=a/h; Nn[q*3+1]=1/h; Nn[q*3+2]=b/h; U[q*2]=i/64; U[q*2+1]=j/64; V[q*2]=x/this.W; V[q*2+1]=z/this.H; };
    for(let j=0;j<n;j++) for(let i=0;i<n;i++) put(j*n+i,i,j,0); for(let j=0;j<64;j++) for(let i=0;i<64;i++){ const a=j*n+i; I.push(a,a+n,a+1,a+1,a+n,a+n+1); }
    [[t=>[t,0],1],[t=>[t,64],0],[t=>[0,t],0],[t=>[64,t],1]].forEach(([f,w],s)=>{ const o=n*n+s*n; for(let t=0;t<n;t++){ const [i,j]=f(t); put(o+t,i,j,1.2); if(t<64){ const a=j*n+i,[i2,j2]=f(t+1),b=j2*n+i2; w?I.push(a,b,o+t,b,o+t+1,o+t):I.push(a,o+t,b,b,o+t,o+t+1); } } });
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(P,3)); g.setAttribute('normal',new T.BufferAttribute(Nn,3)); g.setAttribute('uv',new T.BufferAttribute(U,2)); g.setAttribute('uv1',new T.BufferAttribute(V,2)); g.setIndex(I); k.cg=k.m.geometry; k.fg=g;
  }
  freeTile(k){ if(k.size===1024) this.earth.drop(k); this.pool[k.size].push(k.mat); k.m.material=this.farMat; k.tex=null; k.size=0; }
  updateTiles(x,z,max=1){
    if(this.realMeshes) for(const m of this.realMeshes){ const c=m.geometry.boundingSphere; m.visible=Math.hypot(c.center.x-x,c.center.z-z)-c.radius<this.R*2.1; }
                  // draw at most `max` crisp ground tiles per call
    const cx=x/TILE-.5,cz=z/TILE-.5; let done=0; const want=[];
    for(const k of this.tiles){ const d=Math.max(Math.abs(k.tx-cx),Math.abs(k.tz-cz)); k.m.visible=d*TILE<this.R*2.1+90; if(this.fine){ if(d<2.6&&!k.fg&&(done<max||d<.6)) this.fineMesh(k); if(k.fg) k.m.geometry=d<2.9?k.fg:k.cg; if(k.fg&&d>6){ k.fg.dispose(); k.fg=null; } } const s=d<1.15?1024:d<2.1?512:0; if(k.size&&(d>2.5||(s===1024&&k.size===512&&done<max)||(k.size===1024&&d>1.7))) this.freeTile(k); if(s&&!k.size) want.push([d,k,s]); }
    want.sort((a,b)=>a[0]-b[0]);
    for(const [,k,s] of want){ if(done++>=max) break; const c=this.scratch[s],i=k.tz*this.tx+k.tx;
      this.paint(c.getContext('2d'),k.tx*TILE,k.tz*TILE,TILE,TILE,s/TILE,this.iPoly[i],this.iStroke[i],this.iBld[i],true);
      let mat=this.pool[s].pop(); if(!mat){ const t=new T.CanvasTexture(c); t.flipY=false; t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; mat=this.earth.dress(new T.MeshLambertMaterial({map:t}),s===1024); }
      mat.map.needsUpdate=true; this.renderer.initTexture(mat.map); k.mat=mat; k.tex=mat.map; k.size=s; k.m.material=mat; if(s===1024){ this.earth.mask(k); this.earth.upload(k,mat); this.earth.curbs(k); } }
    return want.length;
  }

  // ---------- buildings ----------
  buildBuildings(){ return buildReal(this,this.real?.info); }
  buildWalls(){
    this.wall=new Map(); const add=(x,z,s)=>{ const k=z*1000+x; let a=this.wall.get(k); if(!a) this.wall.set(k,a=[]); a.push(s); };
    for(const b of this.blds) for(const r of b.rings) for(let i=0,n=r.length;i<n;i+=2){ const j=(i+2)%n,s=[r[i],r[i+1],r[j],r[j+1]]; const X0=Math.min(s[0],s[2])-1>>4,X1=Math.max(s[0],s[2])+1>>4,Z0=Math.min(s[1],s[3])-1>>4,Z1=Math.max(s[1],s[3])+1>>4; for(let z=Z0;z<=Z1;z++) for(let x=X0;x<=X1;x++) add(x,z,s); }
  }
  unwall(b){ for(const L of this.wall.values()) for(let i=L.length-1;i>=0;i--) if(b.rings.some(r=>{ for(let k=0;k<r.length;k+=2) if(r[k]===L[i][0]&&r[k+1]===L[i][1]) return true; })) L.splice(i,1); b.rings=[[]]; b.b=[0,0,0,0]; }
  blockRound(x,z,r){ for(let i=0;i<8;i++){ const a=i*Math.PI/4,b=a+Math.PI/4,s=[x+Math.cos(a)*r,z+Math.sin(a)*r,x+Math.cos(b)*r,z+Math.sin(b)*r]; for(let j=z-r-1>>4;j<=z+r+1>>4;j++) for(let k=x-r-1>>4;k<=x+r+1>>4;k++){ const q=j*1000+k; if(!this.wall.has(q)) this.wall.set(q,[]); this.wall.get(q).push(s); } } }   // a round thing to bump into
  blockLine(ax,az,bx,bz,h=0){ const s=h?[ax,az,bx,bz,h]:[ax,az,bx,bz]; for(let z=Math.min(az,bz)-1>>4;z<=Math.max(az,bz)+1>>4;z++) for(let x=Math.min(ax,bx)-1>>4;x<=Math.max(ax,bx)+1>>4;x++){ const q=z*1000+x; if(!this.wall.has(q)) this.wall.set(q,[]); this.wall.get(q).push(s); } return s; }   // a fence
  collideWalls(p,R,up=0,feet=false){               // up: how high off the ground, so low fences can be hopped. Pushes p {x,z} out of walls; returns the wall normal or null
    let hit=null; const c=this.wall.get((p.z>>4)*1000+(p.x>>4));
    if(c) for(const s of c){ if(s[4]&&up>s[4]*.42||feet&&s.feet) continue; const dx=s[2]-s[0],dz=s[3]-s[1],l=dx*dx+dz*dz; if(!l) continue; const t=Math.min(1,Math.max(0,((p.x-s[0])*dx+(p.z-s[1])*dz)/l)); const ex=p.x-s[0]-dx*t,ez=p.z-s[1]-dz*t,d=Math.hypot(ex,ez); if(d<R&&d>1e-4){ hit={x:ex/d,z:ez/d,feet:s.feet}; p.x+=hit.x*(R-d); p.z+=hit.z*(R-d); } }
    return hit;
  }
  collide(p,R,up,feet){ return this.collideWalls(p,R,up,feet); }
  trunk(x,z){                           // the tree trunk you are brushing past, if any: trees are springy, never walls
    const t=this.tr; let best=null,bd=1; for(let gz=(z-1>>5);gz<=(z+1>>5);gz++) for(let gx=(x-1>>5);gx<=(x+1>>5);gx++) for(const i of this.tcell[gz*this.gw+gx]??[]){ if(this.soft[i]) continue; const r=.42+Math.min(.3,t.h[i]*.008),d=Math.hypot(x-t.x[i],z-t.z[i]); if(d/r<bd){ bd=d/r; best={x:t.x[i],z:t.z[i],r,d,i}; } } return best;
  }
  inside(x,z){                          // is this point really inside a building outline?
    const l=this.iBld[(z/TILE|0)*this.tx+(x/TILE|0)]; if(l) for(const i of l){ const b=this.blds[i],B=b.b; if(x<B[0]||x>B[2]||z<B[1]||z>B[3]) continue; let c=false; for(const r of b.rings) for(let i=0,n=r.length,j=n-2;i<n;j=i,i+=2) if((r[i+1]>z)!==(r[j+1]>z)&&x<(r[j]-r[i])*(z-r[i+1])/(r[j+1]-r[i+1])+r[i]) c=!c; if(c) return true; } return false;
  }
  sight(ax,az,bx,bz,cam=false){         // fraction of a→b that is free of walls; the camera sees through fences
    let best=1; const n=Math.ceil(Math.hypot(bx-ax,bz-az)/8); const seen=new Set();
    for(let q=0;q<=n;q++){ const k=((az+(bz-az)*q/n)>>4)*1000+((ax+(bx-ax)*q/n)>>4); if(seen.has(k)) continue; seen.add(k); for(const s of this.wall.get(k)??[]){ if(cam&&(s[4]||s.feet)) continue; const rx=bx-ax,rz=bz-az,sx=s[2]-s[0],sz=s[3]-s[1],d=rx*sz-rz*sx; if(!d) continue; const t=((s[0]-ax)*sz-(s[1]-az)*sx)/d,u=((s[0]-ax)*rz-(s[1]-az)*rx)/d; if(t>0&&t<best&&u>=0&&u<=1) best=t; } }
    return best;
  }

  // ---------- trees ----------
  buildTrees(radius){
    this.R=radius; this.uni={uP:{value:new T.Vector3()},uB:{value:new T.Vector3()},uR:{value:radius},uT:{value:0},uW:{value:0},uSnow:this.uSnow};
    // crowns are piles of soft leaf clumps; n = rounded normals so light rolls over them
    const parts=l=>{ const p=[],n=[],c=[]; for(let [g,col] of l){ if(!g.userData.soft) g.computeVertexNormals(); g=g.index?g.toNonIndexed():g; const a=g.attributes.position,b=g.attributes.normal,k=new T.Color(col); for(let i=0;i<a.count;i++){ p.push(a.getX(i),a.getY(i),a.getZ(i)); n.push(b.getX(i),b.getY(i),b.getZ(i)); c.push(k.r,k.g,k.b); } } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(n,3)); g.setAttribute('color',new T.Float32BufferAttribute(c,3)); return g; };
    const soft=(g,f)=>{ const a=g.attributes.position,q=new Float32Array(a.count*3); for(let i=0;i<a.count;i++){ const v=f(a.getX(i),a.getY(i),a.getZ(i)),l=Math.hypot(...v)||1; q[i*3]=v[0]/l; q[i*3+1]=v[1]/l; q[i*3+2]=v[2]/l; } g.setAttribute('normal',new T.BufferAttribute(q,3)); g.userData.soft=true; return g; };
    const trunk=(r,h)=>new T.CylinderGeometry(r*.6,r,h,6,1,true).translate(0,h/2,0);
    const ball=(r,ry,x,y,z,d=1)=>{ const g=new T.IcosahedronGeometry(1,d),a=g.attributes.position; for(let i=0;i<a.count;i++){ const X=a.getX(i),Y=a.getY(i),Z=a.getZ(i),q=1+.13*Math.sin(X*5+Z*4+y*20)*Math.cos(Y*5+x*30); a.setXYZ(i,X*r*q+x,Y*ry*q+y,Z*r*q+z); } return soft(g,(X,Y,Z)=>[(X-x)/r+X*1.2,(Y-y)/ry+(Y-.55)*1.6+.15,(Z-z)/r+Z*1.2]); };
    const tier=(r,h,y,s,j)=>{ const g=new T.ConeGeometry(r,h,s,2,true).translate(0,y+h/2,0),a=g.attributes.position; for(let i=0;i<a.count;i++){ const X=a.getX(i),Z=a.getZ(i),l=Math.hypot(X,Z); if(l<1e-4) continue; const t=Math.atan2(Z,X),k=1+j*(Math.round(t/(Math.PI*2/s))%2?-.5:.35)*(l/r); a.setXYZ(i,X*k,a.getY(i)-j*.1*l/r*h*(k>1?1:-.6),Z*k); } return soft(g,(X,Y,Z)=>[X/r,.45,Z/r]); };
    const B='#6b5a4a', tiers=(n,r,y0,s,j,top=1)=>Array.from({length:n},(_,i)=>{ const f=i/n,h=(top-y0)/n*1.9; return [tier(r*(1-f)**.85,Math.min(h,1-(y0+(top-y0)*f)),y0+(top-y0)*f,s,j),'#fff']; });
    const crown=(n,R,ry,y,rr)=>Array.from({length:n},(_,i)=>{ const t=i*2.4,u=(i+.5)/n,h=u*2-1,q=Math.sqrt(1-h*h)*.78; return [ball(rr*(1-.2*Math.abs(h)),rr*ry/R*1.15,Math.cos(t)*q*(R-rr*.6),y+h*(ry-rr*.35),Math.sin(t)*q*(R-rr*.6),1),'#fff']; });
    const geo={ con:parts([[trunk(.05,.2),B],...tiers(3,.5,.1,6,0)]), ced:parts([[trunk(.06,.15),B],...tiers(2,.5,.06,7,0)]), round:parts([[trunk(.04,.45),B],[ball(.47,.34,0,.65,0),'#fff']]), umb:parts([[trunk(.045,.5),B],[ball(.5,.25,0,.7,0),'#fff']]), tall:parts([[trunk(.09,.25),'#7a4a36'],...tiers(2,.5,.12,7,0)]),
      conF:parts([...tiers(2,.5,.1,5,0)]), cedF:parts([...tiers(2,.5,.06,5,0)]), roundF:parts([[new T.CylinderGeometry(.03,.04,.45,3,1,true).translate(0,.22,0),B],[ball(.48,.35,0,.65,0,0),'#fff']]), umbF:parts([[new T.CylinderGeometry(.03,.045,.5,3,1,true).translate(0,.25,0),B],[ball(.52,.26,0,.7,0,0),'#fff']]), tallF:parts([...tiers(2,.5,.1,5,0)]),   // far away: a fraction of the triangles
      conN:parts([[trunk(.035,.9),B],...tiers(9,.5,.07,12,.5)]), cedN:parts([[trunk(.05,.8),B],...tiers(7,.52,.03,12,.42)]), roundN:parts([[trunk(.036,.62),B],...crown(11,.5,.35,.64,.27)]), umbN:parts([[trunk(.04,.55),B],...crown(9,.52,.24,.7,.27)]), tallN:parts([[trunk(.08,.9),'#7a4a36'],...tiers(10,.5,.1,12,.45)]) };
    const map={conifer:'con',cedar:'ced',broad:'round',maple:'round',jmaple:'umb',cherry:'umb',oak:'round',birch:'round',plane:'round',ginkgo:'round',magnolia:'umb',sequoia:'tall'}; this.shape=this.kinds.map(k=>map[k]);
    const mat=new T.MeshLambertMaterial({vertexColors:true}); mat.onBeforeCompile=s=>{ Object.assign(s.uniforms,this.uni); s.vertexShader='varying vec3 vL; varying float vH,vLf;\nuniform vec3 uP;uniform float uR,uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 o=instanceMatrix[3].xyz; float far=distance(o.xz,uP.xz); float g=clamp((uR-far)/70.,0.,1.); transformed*=g; float sw=sin(uT*1.3+o.x*.3+o.z*.2)*.018*position.y; transformed.x+=sw; transformed.z+=sw*.6; vL=(instanceMatrix*vec4(transformed,1.)).xyz; vH=position.y; vLf=step(.9,color.r);`);
      s.fragmentShader='uniform float uW,uSnow; uniform vec3 uB; varying vec3 vL; varying float vH,vLf;\nfloat h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }\nfloat n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 sg=uB-cameraPosition; float st=clamp(dot(vL-cameraPosition,sg)/dot(sg,sg),0.,.93); float sd=length(vL-cameraPosition-sg*st); float dz=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); if(dz>(vLf>.5?smoothstep(.8,2.1,sd):smoothstep(.1,.55,sd))) discard; float td=distance(vL,cameraPosition); float nf=1.-smoothstep(70.,150.,td); float a1=n3(vL*1.6),a2=nf>0.?n3(vL*6.5):.5; if(vLf>.5){ if(uW>.5&&vColor.r>vColor.g*1.04&&(nf>0.?a2:h3(floor(vL*2.2)))>.5-.1*nf) discard; diffuseColor.rgb*=(.62+.62*a1+.95*(a2-.5)*nf)*(.62+.6*vH)*1.15; if(nf>0.){ float e=abs(dot(normalize(vNormal),normalize(vViewPosition))); if(e<.5&&a2>e*1.5+.22) discard; } if(uSnow>0.){ float up=inverseTransformDirection(normalize(vNormal),viewMatrix).y; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.86,.92),uSnow*.86*smoothstep(.30,.62,up+(a2-.5)*.75+(a1-.5)*.4)); } } else { float bk=nf>0.?n3(vL*vec3(9.,1.3,9.))*.65+n3(vL*vec3(23.,3.,23.))*.35:.5; diffuseColor.rgb=mix(vec3(.105,.078,.058),vec3(.30,.24,.185),smoothstep(.22,.78,bk)); }`); };
    this.treeSets={}; for(const k in geo){ const m=new T.InstancedMesh(geo[k],mat,k.endsWith('N')?500:k.startsWith('tall')?400:7000); m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(m.count*3),3); m.count=0; m.frustumCulled=false; this.scene.add(m); this.treeSets[k]=m; }
    if(this.pal) this.colourTrees();
  }
  colourTrees(){ this.kcol=this.kinds.map(k=>{ const c=new T.Color(this.pal.tree[k]); return [0,1,2,3,4].map(i=>c.clone().offsetHSL((i-2)*.007,0,(i-2)*.022)); }); this.tAt=null; }
  updateTrees(x,z,by,time){
    this.uni.uP.value.set(x,0,z); this.uni.uB.value.set(x,by+1.1,z); this.uni.uT.value=time; this.uni.uW.value=this.season==='winter'?1:0;
    if(this.tAt&&Math.hypot(x-this.tAt[0],z-this.tAt[1])<24) return; this.tAt=[x,z];
    const t=this.tr,R=this.R+24,R2=R*R,n={}; for(const k in this.treeSets) n[k]=0; const nr=this.nearR??={}, seen={};   // nr: how far detailed trees reach, shorter in thick forest
    for(let cz=Math.max(0,(z-R)>>5);cz<=Math.min(this.gh-1,(z+R)>>5);cz++) for(let cx=Math.max(0,(x-R)>>5);cx<=Math.min(this.gw-1,(x+R)>>5);cx++) for(const i of this.tcell[cz*this.gw+cx]){ const dx=t.x[i]-x,dz=t.z[i]-z; if(dx*dx+dz*dz>R2) continue; let s=this.shape[t.k[i]]; const d2=dx*dx+dz*dz; if(d2<8100&&t.h[i]>1.5){ seen[s]=(seen[s]||0)+1; if(d2<(nr[s]??8100)&&n[s+'N']<this.treeSets[s+'N'].instanceMatrix.count) s+='N'; } if(d2>36100) s+='F'; const m=this.treeSets[s],k=n[s]; if(k>=m.instanceMatrix.count) continue; n[s]++;
      const a=m.instanceMatrix.array,o=k*16,q=i*2.4,w=t.w[i],c=Math.cos(q)*w,e=Math.sin(q)*w; a[o]=c;a[o+1]=0;a[o+2]=-e;a[o+3]=0;a[o+4]=0;a[o+5]=t.h[i];a[o+6]=0;a[o+7]=0;a[o+8]=e;a[o+9]=0;a[o+10]=c;a[o+11]=0;a[o+12]=t.x[i];a[o+13]=t.y[i]-.15;a[o+14]=t.z[i];a[o+15]=1; const l=this.kcol[t.k[i]][i%5]; l.toArray(m.instanceColor.array,k*3); }
    for(const s in seen) nr[s]=8100*Math.min(1,460/seen[s]);
    for(const k in n){ const m=this.treeSets[k]; m.count=n[k]; m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true; }
  }
  reachable(i){                         // can a bike get to this tree from the path network?
    this.rc??=new Int8Array(this.campusTrees); if(!this.rc[i]){ const x=this.tr.x[i],z=this.tr.z[i],n=this.nearNode(x,z),dx=this.nX[n]-x,dz=this.nZ[n]-z,d=Math.hypot(dx,dz)||1,r=Math.min(d,this.tr.w[i]/2+1.5); this.rc[i]=d<24&&this.sight(this.nX[n],this.nZ[n],x+dx/d*r,z+dz/d*r)>=1?1:-1; } return this.rc[i]>0;
  }
  nearestTree(x,z,R,test){ const t=this.tr; let b=-1,bd=R*R; for(let cz=Math.max(0,(z-R)>>5);cz<=Math.min(this.gh-1,(z+R)>>5);cz++) for(let cx=Math.max(0,(x-R)>>5);cx<=Math.min(this.gw-1,(x+R)>>5);cx++) for(const i of this.tcell[cz*this.gw+cx]){ if(i>=this.campusTrees||(test&&!test(i))) continue; const d=(t.x[i]-x)**2+(t.z[i]-z)**2; if(d<bd){ bd=d; b=i; } } return b<0?null:{i:b,d:Math.sqrt(bd)}; }

  // ---------- sea, sky, light ----------
  buildLight(){
    this.scene.fog=new T.Fog('#fff',160,this.R*2.1); this.hemi=new T.HemisphereLight('#eaf6ff','#93a57c',1.75); this.sun=new T.DirectionalLight('#fff3d6',2.5); this.sun.position.set(-.55,1,.4); this.scene.add(this.hemi,this.sun,this.sun.target);
    const s=this.sun.shadow,c0=s.camera; this.sun.castShadow=true; s.mapSize.set(this.shadowSize??2048,this.shadowSize??2048); c0.left=c0.bottom=-26; c0.right=c0.top=26; c0.near=1; c0.far=130; s.bias=-.0004; s.normalBias=.03; s.radius=2.5;
    const c=canvas(256),g=c.getContext('2d'); g.fillStyle='#3fa3dc'; g.fillRect(0,0,256,256); g.strokeStyle='#ffffff55'; g.lineWidth=3; g.lineCap='round'; for(let i=0;i<26;i++){ const x=rnd()*256,y=rnd()*256,w=10+rnd()*22; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+w/2,y-5,x+w,y); g.stroke(); }
    const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(300,300); t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; this.seaTex=t; const m=new T.Mesh(new T.PlaneGeometry(9000,9000).rotateX(-Math.PI/2),new T.MeshLambertMaterial({map:t,transparent:true,opacity:.86})); m.position.set(1600,-.25,2000); this.scene.add(m);
  }
  sunAt(x,z){ x=Math.round(x*2)/2; z=Math.round(z*2)/2; const y=this.ground(x,z); this.sun.target.position.set(x,y,z); this.sun.position.set(x-.55*52,y+52,z+.4*52); }   // crisp shadows follow the rider
  buildSky(){
    const c=canvas(2048,512),g=c.getContext('2d'),[a,b]=this.pal.sky,q=g.createLinearGradient(0,0,0,430); q.addColorStop(0,a); q.addColorStop(1,b); g.fillStyle=q; g.fillRect(0,0,2048,512); seed=11;
    for(let i=0;i<15;i++){ const X=rnd()*2048,y=90+rnd()*230,w=60+rnd()*150,far=(y-90)/230; for(let k=0;k<46;k++){ const u=rnd()+rnd()-1,cx=X+u*w,cy=y-Math.abs(rnd()*(1-u*u))*w*.17*(1.2-far*.7),r=(10+rnd()*26)*(1.15-far*.6); for(const x of[cx-2048,cx,cx+2048]){ const q=g.createRadialGradient(x,cy,0,x,cy,r); q.addColorStop(0,`rgba(255,255,255,${.2+rnd()*.12})`); q.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=q; g.fillRect(x-r,cy-r,r*2,r*2); } } }
    const ridge=(cx,w,h,col,snow)=>{ const P=[]; for(let i=0;i<=60;i++){ const u=i/60; const y=Math.sin(u*Math.PI)**.6*h*(.62+.25*Math.sin(u*19+h)+.18*Math.sin(u*43)+.08*Math.sin(u*97)); P.push([cx-w/2+u*w,432-y]); } const fill=(col,dy,clip)=>{ g.fillStyle=col; g.beginPath(); g.moveTo(cx-w/2,440); P.forEach(p=>g.lineTo(p[0],p[1])); g.lineTo(cx+w/2,440); g.fill(); }; fill(col); if(snow){ g.save(); g.beginPath(); g.moveTo(cx-w/2,440); P.forEach(p=>g.lineTo(p[0],p[1])); g.lineTo(cx+w/2,440); g.clip(); g.fillStyle='#ffffffd8'; g.beginPath(); g.moveTo(cx-w/2,0); for(let i=0;i<=60;i++) g.lineTo(cx-w/2+i/60*w,432-h*snow+((i%2)*12)); g.lineTo(cx+w/2,0); g.fill(); g.restore(); } };
    const w=this.season==='winter'; const sm=this.season==='summer'||this.season==='autumn'; ridge(1024,1100,92,'#9db4c6',w?.4:sm?.86:.6); ridge(1160,900,62,'#839fb3',w?.5:0); ridge(860,760,48,'#738f9f',0); ridge(420,520,30,'#a9bdca',0); g.fillStyle=this.pal.fog; g.fillRect(0,430,2048,82);
    // canvas centre = north; x runs west→east
    if(!this.sky){ const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.wrapS=T.RepeatWrapping; const geo=new T.CylinderGeometry(1900,1900,1500,48,1,true).translate(0,455,0); this.sky=new T.Mesh(geo,new T.MeshBasicMaterial({map:t,side:T.BackSide,fog:false,depthWrite:false})); this.sky.scale.x=-1; this.sky.renderOrder=-1; this.sky.material.side=T.DoubleSide; this.sky.frustumCulled=false; this.scene.add(this.sky); } else { this.sky.material.map.image=c; this.sky.material.map.needsUpdate=true; }
    this.scene.background=new T.Color(a);
  }

  // ---------- path network ----------
  buildNet(m){
    const n=m.nodes.length/2; this.nX=new Float32Array(n); this.nZ=new Float32Array(n); for(let i=0;i<n;i++){ this.nX[i]=m.nodes[2*i]/4; this.nZ[i]=m.nodes[2*i+1]/4; }
    this.adj=Array.from({length:n},()=>[]); for(let e=0;e<m.ecost.length;e++){ const u=m.edges[2*e],v=m.edges[2*e+1],c=m.ecost[e]/4; this.adj[u].push(v,c); this.adj[v].push(u,c); }
    this.ncell=new Map(); for(let i=0;i<n;i++){ const k=(this.nZ[i]>>6)*100+(this.nX[i]>>6); if(!this.ncell.has(k)) this.ncell.set(k,[]); this.ncell.get(k).push(i); }
  }
  cleanNet(){                           // drop links that cut through walls, keep the main network, clear trunks off the paths
    const n=this.nX.length; this.soft=new Uint8Array(this.tr.n);
    for(let u=0;u<n;u++){ const A=this.adj[u],K=[]; for(let i=0;i<A.length;i+=2){ const v=A[i],x0=this.nX[u],z0=this.nZ[u],x1=this.nX[v],z1=this.nZ[v]; if(this.sight(x0,z0,x1,z1)<1) continue; const L=Math.hypot(x1-x0,z1-z0),m=Math.max(1,Math.ceil(L/1.5)); let tight=0;
        for(let k=0;k<=m;k++){ const p={x:x0+(x1-x0)*k/m,z:z0+(z1-z0)*k/m},a=p.x,b=p.z; if(this.collideWalls(p,.8)) tight++; if(u<v) for(let gz=(b-2>>5);gz<=(b+2>>5);gz++) for(let gx=(a-2>>5);gx<=(a+2>>5);gx++) for(const t of this.tcell[gz*this.gw+gx]??[]) if((this.tr.x[t]-a)**2+(this.tr.z[t]-b)**2<2.6) this.soft[t]=1; } K.push(v,A[i+1]*(1+2.5*tight/(m+1))); } this.adj[u]=K; }
    const c=new Int32Array(n).fill(-1); let best=-1,bn=0; for(let s=0;s<n;s++){ if(c[s]>=0) continue; const st=[s]; c[s]=s; let q=0; while(st.length){ const u=st.pop(); q++; for(let i=0;i<this.adj[u].length;i+=2){ const v=this.adj[u][i]; if(c[v]<0){ c[v]=s; st.push(v); } } } if(q>bn){ bn=q; best=s; } }
    this.main=new Uint8Array(n); for(let i=0;i<n;i++) this.main[i]=c[i]===best&&!this.collideWalls({x:this.nX[i],z:this.nZ[i]},.8)?1:0; this.mainCount=bn; for(const p of this.places) p.n=this.nearNode(p.x,p.z);
  }
  nearNode(x,z){ let b=0,bd=1e12; for(let r=1;r<8&&bd>1e11;r++) for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++) for(const k of this.ncell.get(((z>>6)+j)*100+(x>>6)+i)??[]){ if(this.main&&!this.main[k]) continue; const d=(this.nX[k]-x)**2+(this.nZ[k]-z)**2; if(d<bd){ bd=d; b=k; } } return b; }
  seeNode(x,z){                         // nearest path point you can ride straight to, with no wall between
    const L=[]; for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) for(const k of this.ncell.get(((z>>6)+j)*100+(x>>6)+i)??[]) if(this.main[k]) L.push([(this.nX[k]-x)**2+(this.nZ[k]-z)**2,k]);
    L.sort((a,b)=>a[0]-b[0]); for(const [,k] of L.slice(0,60)) if(this.sight(x,z,this.nX[k],this.nZ[k])>=1) return k; return this.nearNode(x,z);
  }
  route(a,b){                           // A*: list of [x,z] following real paths
    const n=this.nX.length,g=new Float32Array(n).fill(1e9),pr=new Int32Array(n).fill(-1),done=new Uint8Array(n),h=i=>.68*Math.hypot(this.nX[i]-this.nX[b],this.nZ[i]-this.nZ[b]),Q=[[h(a),a]]; g[a]=0;
    const push=e=>{ let i=Q.push(e)-1; while(i>0){ const p=i-1>>1; if(Q[p][0]<=Q[i][0]) break; [Q[p],Q[i]]=[Q[i],Q[p]]; i=p; } }, pop=()=>{ const r=Q[0],l=Q.pop(); if(Q.length){ Q[0]=l; let i=0; for(;;){ let c=2*i+1; if(c>=Q.length) break; if(c+1<Q.length&&Q[c+1][0]<Q[c][0]) c++; if(Q[i][0]<=Q[c][0]) break; [Q[c],Q[i]]=[Q[i],Q[c]]; i=c; } } return r; };
    while(Q.length){ const u=pop()[1]; if(u===b) break; if(done[u]) continue; done[u]=1; const A=this.adj[u]; for(let i=0;i<A.length;i+=2){ const v=A[i],d=g[u]+A[i+1]; if(d<g[v]){ g[v]=d; pr[v]=u; push([d+h(v),v]); } } }
    const o=[]; for(let i=b;i>=0;i=pr[i]) o.push([this.nX[i],this.nZ[i]]); return o.reverse();
  }
}
