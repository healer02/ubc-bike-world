// The campus: decodes data/map.json and builds terrain, ground pictures, buildings, trees, water and sky.
import * as T from '../vendor/three.module.min.js';

const TILE = 128;                       // metres per terrain tile
export const S = {WILD:0,GRASS:1,PATH:2,ROAD:3,BED:4,WATER:5,COURT:6,BEACH:7,FARM:8,BLDG:9};
const SUN = {x:.55, z:-.4};             // direction shadows fall, metres per metre of height

export const SEASONS = {
  spring:{sky:['#4aa8ec','#cfeeff'],fog:'#cfeaf7',wild:'#5d8f4a',grass:'#86cc58',bed:'#5fa04a',sun:2.5,
    tree:{conifer:'#3f7d4a',cedar:'#4f9150',broad:'#8fd05a',maple:'#a2d65c',jmaple:'#d9674f',cherry:'#ffb3d1',oak:'#a5cf55',birch:'#b4e070',plane:'#98cf62',ginkgo:'#b7df5a',magnolia:'#ffdbe8',sequoia:'#5b9a4c'},drift:'#ffc4dc'},
  summer:{sky:['#2f93e8','#c4e9ff'],fog:'#c6e6f6',wild:'#4d8344',grass:'#7cc24f',bed:'#549644',sun:2.7,
    tree:{conifer:'#35713f',cedar:'#478848',broad:'#58a944',maple:'#4fa03e',jmaple:'#c4513f',cherry:'#6bb04e',oak:'#4b963c',birch:'#86c25a',plane:'#62ad4a',ginkgo:'#7fc251',magnolia:'#4f9c50',sequoia:'#4b8a44'},drift:null},
  autumn:{sky:['#4c9fdc','#fbe7c6'],fog:'#f3e3c6',wild:'#75803f',grass:'#9fbf55',bed:'#8f8a3e',sun:2.5,
    tree:{conifer:'#38703f',cedar:'#4b8549',broad:'#e8a63a',maple:'#e5522f',jmaple:'#cf2f3a',cherry:'#e88440',oak:'#c4803a',birch:'#f6cd46',plane:'#d9a441',ginkgo:'#ffd831',magnolia:'#c99a45',sequoia:'#a8743a'},drift:'#e88a34'},
  winter:{sky:['#6fa9d6','#e8f3fb'],fog:'#e2eef6',wild:'#a9bfb2',grass:'#e6f0f2',bed:'#c3d3cc',sun:2.3,
    tree:{conifer:'#5f9080',cedar:'#76a58c',broad:'#e9eef6',maple:'#eadfe8',jmaple:'#d9a3ab',cherry:'#f3dfea',oak:'#dcd6d6',birch:'#f6f8fc',plane:'#e6e6ea',ginkgo:'#efeada',magnolia:'#e6e6ee',sequoia:'#cdb8a2'},drift:'#ffffff'}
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
  constructor(m, scene, renderer){
    this.scene=scene; this.renderer=renderer; this.W=m.w; this.H=m.h; this.cell=m.cell; this.nx=m.nx; this.ny=m.ny;
    const q=u16(m.height); this.hgt=new Float32Array(q.length); for(let i=0;i<q.length;i++) this.hgt[i]=q[i]/100-10;
    const r=bytes(m.surface); this.sf=new Uint8Array(m.w/2*m.h/2); for(let i=0,o=0;i<r.length;i+=3){ const n=r[i+1]|r[i+2]<<8; this.sf.fill(r[i],o,o+n); o+=n; }
    this.places=m.places; this.kinds=m.kinds; this.species=m.species.map(s=>s.replace("orfard","Orford"));
    this.polys=m.polys.map(p=>{ const rings=p.slice(1).map(undelta); return {c:p[0],rings,b:box(rings[0])}; });
    this.strokes=m.strokes.map(s=>{ const r=undelta(s[1]); return {t:s[0],r,b:box(r)}; });
    this.blds=m.buildings.map(b=>{ const rings=b.slice(6).map(undelta); return {name:b[0],use:b[1],h:b[2],lo:b[3],mid:b[4],wip:b[5],rings,b:box(rings[0])}; });
    this.decodeTrees(m); this.buildNet(m); this.ramps=[];
    this.tx=Math.ceil(m.w/TILE); this.tz=Math.ceil(m.h/TILE); for(const b of this.blds) b.name=FULL[b.name]??b.name; this.indexTiles(); this.buildWalls(); this.cleanNet();
  }
  decodeTrees(m){
    const A=[m.trees,m.forest].map(t=>({x:u16(t.x),z:u16(t.z),k:bytes(t.k),h:bytes(t.h),w:bytes(t.w),s:t.s?u16(t.s):null}));
    const n=A[0].x.length+A[1].x.length; this.campusTrees=A[0].x.length;
    const t=this.tr={n,x:new Float32Array(n),z:new Float32Array(n),y:new Float32Array(n),k:new Uint8Array(n),h:new Float32Array(n),w:new Float32Array(n),s:A[0].s};
    let o=0; for(const a of A) for(let i=0;i<a.x.length;i++,o++){ t.x[o]=a.x[i]/8; t.z[o]=a.z[i]/8; t.k[o]=a.k[i]; t.h[o]=a.h[i]/4; t.w[o]=a.w[i]/8; t.y[o]=this.ground(t.x[o],t.z[o]); }
    this.gw=Math.ceil(m.w/32); this.gh=Math.ceil(m.h/32); this.tcell=Array.from({length:this.gw*this.gh},()=>[]);
    for(let i=0;i<n;i++) this.tcell[(t.z[i]>>5)*this.gw+(t.x[i]>>5)]?.push(i);
  }
  ground(x,z){                          // matches the drawn triangles exactly
    const c=this.cell; let u=Math.min(Math.max(x/c,0),this.nx-1.001), v=Math.min(Math.max(z/c,0),this.ny-1.001);
    const i=u|0,j=v|0,k=j*this.nx+i,h=this.hgt; u-=i; v-=j; const a=h[k],b=h[k+1],e=h[k+this.nx],d=h[k+this.nx+1];
    return u+v<=1 ? a+(b-a)*u+(e-a)*v : d+(e-d)*(1-u)+(b-d)*(1-v);
  }
  height(x,z){                          // ground plus ramps
    let y=this.ground(x,z);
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
    this.pat={ wild:mk(P.wild,dots([shade(P.wild,.86),shade(P.wild,1.12),shade(P.wild,.93)],70,3,11)), grass:mk(P.grass,dots([shade(P.grass,.93),shade(P.grass,1.07)],80,1,5)),
      bed:mk(P.bed,g=>{ dots([shade(P.bed,.78),shade(P.bed,1.2),shade(P.bed,.9)],60,3,9)(g); if(P!==SEASONS.winter) dots(['#ffd65c','#ff8fa8','#ffffff'],7,1.5,2.6)(g); }),
      farm:mk('#a9794a',g=>{ g.fillStyle='#8d6139'; for(let y=0;y<128;y+=32) g.fillRect(0,y,128,13); g.fillStyle=P.grass; for(let y=22;y<128;y+=32) for(let x=6;x<128;x+=16){ g.beginPath(); g.arc(x,y,5,0,7); g.fill(); } }),
      path:mk('#e3d6c0',g=>{ g.strokeStyle='#d5c6ac'; g.lineWidth=1.5; g.strokeRect(0,0,64,64); g.strokeRect(64,64,64,64); g.strokeRect(64,0,64,64); }), road:mk('#7d828c',dots(['#777c86','#848993'],60,1,3)) };
  }
  paint(g,x0,z0,w,h,s,ip,is,ib,detail){
    const {pat}=this; g.setTransform(s,0,0,s,-x0*s,-z0*s); g.fillStyle=detail?pat.wild:this.pal.wild; g.fillRect(x0,z0,w,h);
    const c=this.cell; let sand=new Path2D(),deep=new Path2D(),any=false;
    for(let j=Math.max(0,(z0/c|0)-1);j<=Math.min(this.ny-1,((z0+h)/c|0)+2);j++) for(let i=Math.max(0,(x0/c|0)-1);i<=Math.min(this.nx-1,((x0+w)/c|0)+2);i++){ const y=this.hgt[j*this.nx+i]; if(y<5){ any=true; const p=y<-.5?deep:sand,X=i*c,Z=j*c; p.moveTo(X+7.5,Z); p.arc(X,Z,7.5,0,7); if(y<-.5){ sand.moveTo(X+9,Z); sand.arc(X,Z,9,0,7); } } }
    if(any){ g.fillStyle='#ecd9a4'; g.fill(sand); g.fillStyle='#c9bd8c'; g.fill(deep); }
    g.lineCap=g.lineJoin='round'; const RW=[2.4,2.2,4.5,4.5,6,9.5,11,12];
    for(const pass of [0,1]) for(const i of is){ const k=this.strokes[i]; if(k.t>7) continue; const road=k.t>2; if(pass===0&&!road) continue; k.p??=this.path([k.r],false); g.lineWidth=RW[k.t]+(pass?0:.7); g.strokeStyle=pass?(road?(detail?pat.road:'#7d828c'):k.t===0?'#c9b48a':(detail?pat.path:'#e3d6c0')):'#c9c6bd'; g.stroke(k.p); }
    for(const i of ip){ const p=this.polys[i]; p.p??=this.path(p.rings); const P=this.pal;
      g.fillStyle = p.c===S.GRASS?(detail?pat.grass:P.grass):p.c===S.BED?(detail?pat.bed:P.bed):p.c===S.PATH?(detail?pat.path:'#e3d6c0'):p.c===S.ROAD?(detail?pat.road:'#7d828c'):p.c===S.WATER?'#4fb6e8':p.c===S.COURT?'#d97b4f':p.c===S.FARM?(detail?pat.farm:'#a9794a'):(detail?pat.wild:P.wild);
      g.fill(p.p,'evenodd'); if(p.c===S.WATER||p.c===S.COURT){ g.lineWidth=.45; g.strokeStyle='#fff8'; g.stroke(p.p); } }
    if(detail) for(const i of is){ const k=this.strokes[i]; if(k.t===8){ k.p??=this.path([k.r],false); g.lineCap='butt'; g.setLineDash([.7,.7]); g.lineWidth=3.2; g.strokeStyle='#ffffffd0'; g.stroke(k.p); } else if(k.t===5||k.t===6||k.t===7){ g.lineCap='butt'; g.setLineDash([2.5,3.5]); g.lineWidth=.18; g.strokeStyle='#ffe07a'; g.stroke(k.p); } } g.setLineDash([]);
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
    q.fillStyle='#b4574f'; q.setTransform(.25,0,0,.25,0,0); for(const b of this.blds) q.fill(b.p,'evenodd'); q.setTransform(1,0,0,1,0,0);
    const t=this.farTex??new T.CanvasTexture(c); t.image=c; t.flipY=false; t.channel=1; t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; t.needsUpdate=true; this.renderer.initTexture(t); this.farTex=t; c.width=c.height=1;
    if(!this.tiles) this.buildTerrain(); for(const k of this.tiles){ if(k.tex) this.freeTile(k); }
    this.buildSky(); if(this.treeSets) this.colourTrees();
    this.scene.fog.color.set(this.pal.fog); this.hemi.groundColor.set(name==='winter'?'#c3d0dc':'#93a57c'); this.sun.intensity=this.pal.sun;
  }
  buildTerrain(){
    const c=this.cell,n=TILE/c,h=this.hgt,nx=this.nx; this.farMat=new T.MeshLambertMaterial({map:this.farTex}); this.tiles=[];
    this.pool={1024:[],512:[]}; this.scratch={1024:canvas(1024),512:canvas(512)};
    const idx=[]; for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const a=j*(n+1)+i; idx.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2); }
    for(let tz=0;tz<this.tz;tz++) for(let tx=0;tx<this.tx;tx++){
      const P=[],N=[],U=[],V=[]; let lo=1e9;
      for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){ const I=tx*n+i,J=tz*n+j,k=J*nx+I,y=h[k]; lo=Math.max(-lo,-1e9)*-1; P.push(I*c,y,J*c); U.push(i/n,j/n); V.push(I*c/this.W,J*c/this.H);
        const l=h[I>0?k-1:k],r=h[I<nx-1?k+1:k],u=h[J>0?k-nx:k],d=h[J<this.ny-1?k+nx:k]; let a=(l-r)/(2*c),b=(u-d)/(2*c); const q=Math.hypot(a,1,b); N.push(a/q,1/q,b/q); }
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('normal',new T.Float32BufferAttribute(N,3)); g.setAttribute('uv',new T.Float32BufferAttribute(U,2)); g.setAttribute('uv1',new T.Float32BufferAttribute(V,2)); g.setIndex(idx);
      const m=new T.Mesh(g,this.farMat); m.matrixAutoUpdate=false; this.scene.add(m); this.tiles.push({m,tx,tz,tex:null,size:0});
    }
  }
  freeTile(k){ this.pool[k.size].push(k.mat); k.m.material=this.farMat; k.tex=null; k.size=0; }
  updateTiles(x,z,max=1){               // draw at most `max` crisp ground tiles per call
    const cx=x/TILE-.5,cz=z/TILE-.5; let done=0; const want=[];
    for(const k of this.tiles){ const d=Math.max(Math.abs(k.tx-cx),Math.abs(k.tz-cz)); k.m.visible=d*TILE<this.R*2.1+90; const s=d<1.15?1024:d<2.1?512:0; if(k.size&&(d>2.5||(s===1024&&k.size===512&&done<max)||(k.size===1024&&d>1.7))) this.freeTile(k); if(s&&!k.size) want.push([d,k,s]); }
    want.sort((a,b)=>a[0]-b[0]);
    for(const [,k,s] of want){ if(done++>=max) break; const c=this.scratch[s],i=k.tz*this.tx+k.tx;
      this.paint(c.getContext('2d'),k.tx*TILE,k.tz*TILE,TILE,TILE,s/TILE,this.iPoly[i],this.iStroke[i],this.iBld[i],true);
      let mat=this.pool[s].pop(); if(!mat){ const t=new T.CanvasTexture(c); t.flipY=false; t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; mat=new T.MeshLambertMaterial({map:t}); }
      mat.map.needsUpdate=true; this.renderer.initTexture(mat.map); k.mat=mat; k.tex=mat.map; k.size=s; k.m.material=mat; }
    return want.length;
  }

  // ---------- buildings ----------
  wallTexture(style){
    const c=canvas(128),g=c.getContext('2d'),W=(x,y,w,h,a='#8fc9ec',b='#4f86b4')=>{ const q=g.createLinearGradient(0,y,0,y+h); q.addColorStop(0,a); q.addColorStop(1,b); g.fillStyle='#ffffff'; g.fillRect(x-4,y-4,w+8,h+8); g.fillStyle=q; g.fillRect(x,y,w,h); g.fillStyle='#ffffff40'; g.beginPath(); g.moveTo(x,y+h*.6); g.lineTo(x+w*.6,y); g.lineTo(x+w*.85,y); g.lineTo(x,y+h*.85); g.fill(); };
    g.fillStyle='#f3f1ee'; g.fillRect(0,0,128,128);
    if(style===0){ W(16,30,40,60); W(72,30,40,60); g.fillStyle='#d8d5cf'; g.fillRect(0,118,128,10); }
    if(style===1){ g.fillStyle='#e4e1dc'; g.fillRect(0,0,128,14); W(8,30,112,58); g.fillStyle='#fff'; g.fillRect(62,30,5,58); }
    if(style===2){ W(4,6,56,112,'#b4e2f6','#5c9cc6'); W(68,6,56,112,'#a4d8f0','#5491bd'); }
    if(style===3){ g.fillStyle='#dedbd5'; for(let x=0;x<128;x+=16) g.fillRect(x,0,4,128); W(38,24,52,22); }
    const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; return t;
  }
  buildBuildings(){
    const sets=[0,1,2,3].map(()=>({p:[],n:[],u:[],c:[]})), roof={p:[],n:[],c:[]}, col=new T.Color();
    const wall=[['#f4c98f','#e9a07c','#f1dfb4','#c9d9b0','#f0b8a4'],['#e88f6a','#f2c14e','#7fbfb3','#ef9f9f','#b7a6e0'],['#f2ead8','#d99a72','#e8cfa8','#c5d5dd','#dcb48e'],['#cfe0ea','#e8dcc4'],['#f0d9b5','#b9d6cf','#e6b89c'],['#ead8c0','#d9a98a'],['#6fb1e0','#f2c14e'],['#c9ccd0','#b8c4b4'],['#eadfca','#d8b69a']];
    const special={'Koerner Library':[2,'#bfe6f2'],'Ladner Clock Tower':[3,'#ddd5c4'],'The Nest':[2,'#e6d0ac'],'Beaty Biodiversity Museum':[2,'#e9dfc8'],'Tallwood House':[1,'#d8a56a'],'Irving K. Barber Learning Centre':[1,'#d8c6a4']};
    this.blds.forEach((b,bi)=>{ if(b.name.includes('Ladner Clock')) return; let st=b.use===7||b.h<4.5?3:b.use<=1?(b.h>40?2:0):b.use===3?2:1; const w=wall[b.use]; let tint=w[bi*7%w.length]; const sp=Object.entries(special).find(([k])=>b.name.includes(k)); if(sp){ st=sp[1][0]; tint=sp[1][1]; } if(b.wip) tint='#f2a03d';
      const top=b.mid+b.h, bot=b.lo-1.5, fl=Math.max(1,Math.round(b.h/3.6)), fh=b.h/fl; const V=sets[st]; col.set(tint);
      b.rings.forEach((r,ri)=>{ const ccw=area(r)>0, flip=ri===0?ccw:!ccw; for(let i=0,n=r.length;i<n;i+=2){ const j=(i+2)%n; let ax=r[i],az=r[i+1],bx=r[j],bz=r[j+1]; if(!flip){ [ax,bx]=[bx,ax]; [az,bz]=[bz,az]; }
        const L=Math.hypot(bx-ax,bz-az); if(L<.05) continue; const nx=(bz-az)/L,nz=-(bx-ax)/L, bays=Math.max(1,Math.round(L/4.2)), v0=(bot-top)/fh; // outward normal
        V.p.push(ax,bot,az, ax,top,az, bx,top,bz, ax,bot,az, bx,top,bz, bx,bot,bz); const U=L<1.6?0:bays; V.u.push(0,v0, 0,0, U,0, 0,v0, U,0, U,v0); for(let q=0;q<6;q++){ V.n.push(nx,0,nz); V.c.push(col.r,col.g,col.b); } } });
      const pts=b.rings.map(r=>{ const a=[]; for(let i=0;i<r.length;i+=2) a.push(new T.Vector2(r[i],r[i+1])); return a; }), flat=pts.flat(); col.set(['#c9cdd2','#b9c2b0','#d6d1c7','#a9b7bf'][bi%4]);
      for(const f of T.ShapeUtils.triangulateShape(pts[0],pts.slice(1))){ const [a,b2,c]=f.map(i=>flat[i]); const o=(b2.x-a.x)*(c.y-a.y)-(b2.y-a.y)*(c.x-a.x)>0?[a,c,b2]:[a,b2,c]; for(const v of o){ roof.p.push(v.x,top,v.y); roof.n.push(0,1,0); roof.c.push(col.r,col.g,col.b); } } });
    const mk=(s,mat)=>{ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(s.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(s.n,3)); g.setAttribute('color',new T.Float32BufferAttribute(s.c,3)); if(s.u) g.setAttribute('uv',new T.Float32BufferAttribute(s.u,2)); const m=new T.Mesh(g,mat); m.matrixAutoUpdate=false; m.frustumCulled=false; this.scene.add(m); };
    sets.forEach((s,i)=>s.p.length&&mk(s,new T.MeshLambertMaterial({map:this.wallTexture(i),vertexColors:true}))); mk(roof,new T.MeshLambertMaterial({vertexColors:true}));
  }
  buildWalls(){
    this.wall=new Map(); const add=(x,z,s)=>{ const k=z*1000+x; let a=this.wall.get(k); if(!a) this.wall.set(k,a=[]); a.push(s); };
    for(const b of this.blds) for(const r of b.rings) for(let i=0,n=r.length;i<n;i+=2){ const j=(i+2)%n,s=[r[i],r[i+1],r[j],r[j+1]]; const X0=Math.min(s[0],s[2])-1>>4,X1=Math.max(s[0],s[2])+1>>4,Z0=Math.min(s[1],s[3])-1>>4,Z1=Math.max(s[1],s[3])+1>>4; for(let z=Z0;z<=Z1;z++) for(let x=X0;x<=X1;x++) add(x,z,s); }
  }
  collideWalls(p,R){                    // pushes p {x,z} out of walls; returns the wall normal or null
    let hit=null; const c=this.wall.get((p.z>>4)*1000+(p.x>>4));
    if(c) for(const s of c){ const dx=s[2]-s[0],dz=s[3]-s[1],l=dx*dx+dz*dz; if(!l) continue; const t=Math.min(1,Math.max(0,((p.x-s[0])*dx+(p.z-s[1])*dz)/l)); const ex=p.x-s[0]-dx*t,ez=p.z-s[1]-dz*t,d=Math.hypot(ex,ez); if(d<R&&d>1e-4){ hit={x:ex/d,z:ez/d}; p.x+=hit.x*(R-d); p.z+=hit.z*(R-d); } }
    return hit;
  }
  collide(p,R){                         // walls and tree trunks
    let hit=this.collideWalls(p,R); const t=this.tr; for(let gz=(p.z-1>>5);gz<=(p.z+1>>5);gz++) for(let gx=(p.x-1>>5);gx<=(p.x+1>>5);gx++) for(const i of this.tcell[gz*this.gw+gx]??[]){ if(this.soft[i]) continue; const r=.18+t.h[i]*.012+R*.7,ex=p.x-t.x[i],ez=p.z-t.z[i],d=Math.hypot(ex,ez); if(d<r&&d>1e-4){ hit={x:ex/d,z:ez/d,tree:true}; p.x+=hit.x*(r-d); p.z+=hit.z*(r-d); } }
    return hit;
  }
  inside(x,z){                          // is this point really inside a building outline?
    const l=this.iBld[(z/TILE|0)*this.tx+(x/TILE|0)]; if(l) for(const i of l){ const b=this.blds[i],B=b.b; if(x<B[0]||x>B[2]||z<B[1]||z>B[3]) continue; let c=false; for(const r of b.rings) for(let i=0,n=r.length,j=n-2;i<n;j=i,i+=2) if((r[i+1]>z)!==(r[j+1]>z)&&x<(r[j]-r[i])*(z-r[i+1])/(r[j+1]-r[i+1])+r[i]) c=!c; if(c) return true; } return false;
  }
  sight(ax,az,bx,bz){                   // fraction of a→b that is free of walls (camera)
    let best=1; const n=Math.ceil(Math.hypot(bx-ax,bz-az)/8); const seen=new Set();
    for(let q=0;q<=n;q++){ const k=((az+(bz-az)*q/n)>>4)*1000+((ax+(bx-ax)*q/n)>>4); if(seen.has(k)) continue; seen.add(k); for(const s of this.wall.get(k)??[]){ const rx=bx-ax,rz=bz-az,sx=s[2]-s[0],sz=s[3]-s[1],d=rx*sz-rz*sx; if(!d) continue; const t=((s[0]-ax)*sz-(s[1]-az)*sx)/d,u=((s[0]-ax)*rz-(s[1]-az)*rx)/d; if(t>0&&t<best&&u>=0&&u<=1) best=t; } }
    return best;
  }

  // ---------- trees ----------
  buildTrees(radius){
    this.R=radius; this.uni={uP:{value:new T.Vector3()},uC:{value:new T.Vector3()},uR:{value:radius},uT:{value:0}};
    const parts=l=>{ const p=[],n=[],c=[]; for(let [g,col] of l){ g=g.index?g.toNonIndexed():g; g.computeVertexNormals(); const a=g.attributes.position,b=g.attributes.normal,k=new T.Color(col); for(let i=0;i<a.count;i++){ p.push(a.getX(i),a.getY(i),a.getZ(i)); n.push(b.getX(i),b.getY(i),b.getZ(i)); const f=.82+.3*a.getY(i); c.push(k.r*f,k.g*f,k.b*f); } } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(n,3)); g.setAttribute('color',new T.Float32BufferAttribute(c,3)); return g; };
    const cone=(r,h,y,s=6)=>new T.ConeGeometry(r,h,s,1,true).translate(0,y+h/2,0), trunk=(r,h)=>new T.CylinderGeometry(r*.7,r,h,5,1,true).translate(0,h/2,0), ball=(r,ry,x,y,z,d=1)=>{ const g=new T.IcosahedronGeometry(1,d); const a=g.attributes.position; for(let i=0;i<a.count;i++){ const q=1+.1*Math.sin(a.getX(i)*7+a.getZ(i)*5+a.getY(i)*9); a.setXYZ(i,a.getX(i)*r*q+x,a.getY(i)*ry*q+y,a.getZ(i)*r*q+z); } return g; };
    const B='#8a6a4a', geo={ con:parts([[trunk(.05,.2),B],[cone(.5,.45,.12),'#fff'],[cone(.39,.4,.38),'#fff'],[cone(.26,.36,.64),'#fff']]), ced:parts([[trunk(.06,.15),B],[cone(.5,.6,.08,7),'#fff'],[cone(.34,.55,.45,7),'#fff']]),
      round:parts([[trunk(.045,.45),B],[ball(.46,.33,0,.64,0),'#fff'],[ball(.27,.2,.2,.42,.1,0),'#fff']]), umb:parts([[trunk(.05,.5),B],[ball(.5,.24,0,.68,0),'#fff'],[ball(.3,.17,-.22,.47,.12,0),'#fff']]), tall:parts([[trunk(.09,.25),'#8a4b32'],[cone(.5,.85,.15,7),'#fff'],[cone(.36,.6,.4,7),'#fff']]) };
    const map={conifer:'con',cedar:'ced',broad:'round',maple:'round',jmaple:'umb',cherry:'umb',oak:'round',birch:'round',plane:'round',ginkgo:'round',magnolia:'umb',sequoia:'tall'}; this.shape=this.kinds.map(k=>map[k]);
    const mat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true}); mat.onBeforeCompile=s=>{ Object.assign(s.uniforms,this.uni); s.vertexShader='uniform vec3 uP;uniform vec3 uC;uniform float uR,uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 o=instanceMatrix[3].xyz; float far=distance(o.xz,uP.xz); float g=clamp((uR-far)/70.,0.,1.); float near=distance(o.xz,uC.xz); float cr=length(instanceMatrix[0].xyz)*.5; g=min(g,smoothstep(cr*.7+.8,cr+4.,near)); transformed*=g; float sw=sin(uT*1.3+o.x*.3+o.z*.2)*.018*position.y; transformed.x+=sw; transformed.z+=sw*.6;`); };
    this.treeSets={}; for(const k in geo){ const m=new T.InstancedMesh(geo[k],mat,k==='tall'?400:7000); m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(m.count*3),3); m.count=0; m.frustumCulled=false; this.scene.add(m); this.treeSets[k]=m; }
    if(this.pal) this.colourTrees();
  }
  colourTrees(){ this.kcol=this.kinds.map(k=>{ const c=new T.Color(this.pal.tree[k]); return [0,1,2,3,4].map(i=>c.clone().offsetHSL((i-2)*.007,0,(i-2)*.022)); }); this.tAt=null; }
  updateTrees(x,z,cam,time){
    this.uni.uP.value.set(x,0,z); this.uni.uC.value.copy(cam); this.uni.uT.value=time;
    if(this.tAt&&Math.hypot(x-this.tAt[0],z-this.tAt[1])<24) return; this.tAt=[x,z];
    const t=this.tr,R=this.R+24,R2=R*R,n={}; for(const k in this.treeSets) n[k]=0;
    for(let cz=Math.max(0,(z-R)>>5);cz<=Math.min(this.gh-1,(z+R)>>5);cz++) for(let cx=Math.max(0,(x-R)>>5);cx<=Math.min(this.gw-1,(x+R)>>5);cx++) for(const i of this.tcell[cz*this.gw+cx]){ const dx=t.x[i]-x,dz=t.z[i]-z; if(dx*dx+dz*dz>R2) continue; const s=this.shape[t.k[i]],m=this.treeSets[s],k=n[s]; if(k>=m.instanceMatrix.count) continue; n[s]++;
      const a=m.instanceMatrix.array,o=k*16,q=i*2.4,w=t.w[i],c=Math.cos(q)*w,e=Math.sin(q)*w; a[o]=c;a[o+1]=0;a[o+2]=-e;a[o+3]=0;a[o+4]=0;a[o+5]=t.h[i];a[o+6]=0;a[o+7]=0;a[o+8]=e;a[o+9]=0;a[o+10]=c;a[o+11]=0;a[o+12]=t.x[i];a[o+13]=t.y[i]-.15;a[o+14]=t.z[i];a[o+15]=1; const l=this.kcol[t.k[i]][i%5]; l.toArray(m.instanceColor.array,k*3); }
    for(const k in n){ const m=this.treeSets[k]; m.count=n[k]; m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true; }
  }
  reachable(i){                         // can a bike get to this tree from the path network?
    this.rc??=new Int8Array(this.campusTrees); if(!this.rc[i]){ const x=this.tr.x[i],z=this.tr.z[i],n=this.nearNode(x,z),dx=this.nX[n]-x,dz=this.nZ[n]-z,d=Math.hypot(dx,dz)||1,r=Math.min(d,this.tr.w[i]/2+1.5); this.rc[i]=d<24&&this.sight(this.nX[n],this.nZ[n],x+dx/d*r,z+dz/d*r)>=1?1:-1; } return this.rc[i]>0;
  }
  nearestTree(x,z,R,test){ const t=this.tr; let b=-1,bd=R*R; for(let cz=Math.max(0,(z-R)>>5);cz<=Math.min(this.gh-1,(z+R)>>5);cz++) for(let cx=Math.max(0,(x-R)>>5);cx<=Math.min(this.gw-1,(x+R)>>5);cx++) for(const i of this.tcell[cz*this.gw+cx]){ if(i>=this.campusTrees||(test&&!test(i))) continue; const d=(t.x[i]-x)**2+(t.z[i]-z)**2; if(d<bd){ bd=d; b=i; } } return b<0?null:{i:b,d:Math.sqrt(bd)}; }

  // ---------- sea, sky, light ----------
  buildLight(){
    this.scene.fog=new T.Fog('#fff',160,this.R*2.1); this.hemi=new T.HemisphereLight('#eaf6ff','#93a57c',1.75); this.sun=new T.DirectionalLight('#fff3d6',2.5); this.sun.position.set(-.55,1,.4); this.scene.add(this.hemi,this.sun);
    const c=canvas(256),g=c.getContext('2d'); g.fillStyle='#3fa3dc'; g.fillRect(0,0,256,256); g.strokeStyle='#ffffff55'; g.lineWidth=3; g.lineCap='round'; for(let i=0;i<26;i++){ const x=rnd()*256,y=rnd()*256,w=10+rnd()*22; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+w/2,y-5,x+w,y); g.stroke(); }
    const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(300,300); t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; this.seaTex=t; const m=new T.Mesh(new T.PlaneGeometry(9000,9000).rotateX(-Math.PI/2),new T.MeshLambertMaterial({map:t,transparent:true,opacity:.86})); m.position.set(1600,-.25,2000); this.scene.add(m);
  }
  buildSky(){
    const c=canvas(2048,512),g=c.getContext('2d'),[a,b]=this.pal.sky,q=g.createLinearGradient(0,0,0,430); q.addColorStop(0,a); q.addColorStop(1,b); g.fillStyle=q; g.fillRect(0,0,2048,512); seed=11;
    for(let i=0;i<20;i++){ const X=rnd()*2048,y=110+rnd()*180,s=9+rnd()*14; g.fillStyle='#ffffffe0'; for(const x of[X-2048,X,X+2048]) for(let k=0;k<6;k++){ g.beginPath(); g.ellipse(x+(k-2.5)*s*.8,y-Math.sin(k/5*3.14)*s*1.1,s*.8,s*1.05,0,0,7); g.fill(); } }
    const ridge=(cx,w,h,col,snow)=>{ const P=[]; for(let i=0;i<=60;i++){ const u=i/60; const y=Math.sin(u*Math.PI)**.6*h*(.62+.25*Math.sin(u*19+h)+.18*Math.sin(u*43)+.08*Math.sin(u*97)); P.push([cx-w/2+u*w,432-y]); } const fill=(col,dy,clip)=>{ g.fillStyle=col; g.beginPath(); g.moveTo(cx-w/2,440); P.forEach(p=>g.lineTo(p[0],p[1])); g.lineTo(cx+w/2,440); g.fill(); }; fill(col); if(snow){ g.save(); g.beginPath(); g.moveTo(cx-w/2,440); P.forEach(p=>g.lineTo(p[0],p[1])); g.lineTo(cx+w/2,440); g.clip(); g.fillStyle='#ffffffd8'; g.beginPath(); g.moveTo(cx-w/2,0); for(let i=0;i<=60;i++) g.lineTo(cx-w/2+i/60*w,432-h*snow+((i%2)*12)); g.lineTo(cx+w/2,0); g.fill(); g.restore(); } };
    const w=this.season==='winter'; ridge(1024,900,120,'#8fb0d0',w?.35:.55); ridge(1130,820,84,'#6f97b8',w?.4:0); ridge(420,520,46,'#9fbbd4',0); g.fillStyle=this.pal.fog; g.fillRect(0,430,2048,82);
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
