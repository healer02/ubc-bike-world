// Real buildings: roof shapes measured by laser scan, dressed in brick, concrete, siding, wood and reflecting glass.
import * as T from '../vendor/three.module.min.js';
import {schoolPieces} from './play.js';
import {chanPieces} from './chan.js';
import {nestStyle} from './nest.js';
const N=512, BAY=N/3, FL=N/2, CH=200;                                   // every picture holds 3 window bays by 2 floors
const NAMES=['concrete','brick','panel','siding','cedar','metal','stone','brickWin','concWin','panelWin','sidingWin','curtain','condo','stoneWin','shop','piers','colonnade','cedarWin','parkade','gravel','seam','shingle','glassRoof','flat','rail','glassBlock','schoolWin','clerestory','slot','fins','small','pilaster'];
export const L=Object.fromEntries(NAMES.map((n,i)=>[n,i]));
let sd=5; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647, mix=(a,b,t)=>a+(b-a)*t;

function pictures(){
  const mk=()=>{ const c=document.createElement('canvas'); c.width=c.height=N; return c.getContext('2d',{willReadFrequently:true}); }, g=mk(), m=mk(), out=new Uint8Array(N*N*4*NAMES.length);
  const R=(x,y,w,h,c,a)=>{ g.fillStyle=c; g.fillRect(x,y,w,h); if(a!=null){ m.fillStyle=`rgb(${a},${a},${a})`; m.fillRect(x,y,w,h); } };
  const speck=(n,s,a)=>{ for(let i=0;i<n;i++){ const v=rnd()<.5?0:255; g.fillStyle=`rgba(${v},${v},${v},${a*rnd()})`; g.fillRect(rnd()*N,rnd()*N,1+rnd()*s,1+rnd()*s); } };
  const streak=(n,a)=>{ for(let i=0;i<n;i++){ const x=rnd()*N,w=2+rnd()*12,y=rnd()<.5?0:FL,h=30+rnd()*150,q=g.createLinearGradient(0,y,0,y+h); q.addColorStop(0,`rgba(40,36,30,${a*rnd()})`); q.addColorStop(1,'rgba(40,36,30,0)'); g.fillStyle=q; g.fillRect(x,y,w,h); } };
  // a real window: shaded reveal, frame, dark glass with a hint of the room behind, mullions, sill
  const win=(x,y,w,h,o={})=>{ const f=o.f??5,fc=o.fc??'#e9e9e6',nx=o.nx??1,ny=o.ny??1;
    if(!o.flush){ R(x-6,y-7,w+12,7,'#00000066'); R(x-6,y,6,h,'#00000038'); }
    R(x,y,w,h,fc,0); const cw=(w-f)/nx; for(let i=0;i<nx;i++){ let yy=y+f; const hs=ny===2?[h*(o.split??.3),h*(1-(o.split??.3))]:Array(ny).fill(h/ny); for(let j=0;j<hs.length;j++){ const X=x+f+i*cw,W=cw-f,H=hs[j]-f-(j===hs.length-1?f:0); const lit=rnd(),q=g.createLinearGradient(0,yy,0,yy+H); q.addColorStop(0,'#16212b'); q.addColorStop(1,lit>.72?'#4a4334':'#25333e'); R(X,yy,W,H,'#1b2731',0); g.fillStyle=q; g.fillRect(X,yy,W,H);
        const b=rnd(); if(o.blind!==0&&b<(o.blind??.35)){ g.fillStyle=`rgba(205,200,188,${.35+rnd()*.3})`; g.fillRect(X,yy,W,H*(.15+rnd()*.6)); } if(o.col&&o.col[(i+j*nx)%o.col.length]) R(X,yy,W,H,o.col[(i+j*nx)%o.col.length],0); yy+=hs[j]; } }
    if(o.sill!==0){ R(x-7,y+h,w+14,6,o.sc??'#d9d7d0',o.sc?0:255); R(x-7,y+h+6,w+14,5,'#0000003a'); } };
  const tex={
    concrete(){ R(0,0,N,N,'#eceae4',255); speck(5000,2.5,.09); streak(26,.22); for(const y of[0,FL]){ R(0,y,N,2,'#0000003c'); R(0,y+2,N,2,'#ffffff40'); } for(let i=0;i<3;i++){ R(i*BAY,0,2,N,'#00000026'); for(const y of[60,196,316,452]) for(const x of[40,130]) R(i*BAY+x,y,4,4,'#00000040'); } },
    brick(){ const h=8,w=21.33; R(0,0,N,N,'#cfcac2',255); for(let j=0;j<N/h;j++) for(let i=-1;i<24;i++){ const v=200+rnd()*52|0; R(i*w+(j%2)*w/2+.8,j*h+.8,w-1.6,h-1.6,`rgb(${v},${v-rnd()*10|0},${v-rnd()*16|0})`); } streak(12,.12); },
    panel(){ R(0,0,N,N,'#eeeeec',255); speck(1500,2,.05); for(let i=0;i<6;i++) for(let j=0;j<4;j++){ const v=rnd()*.05; R(i*BAY/2,j*FL/2,BAY/2,FL/2,`rgba(0,0,0,${v})`); } for(let i=0;i<6;i++) R(i*BAY/2,0,2.5,N,'#00000070'); for(let j=0;j<4;j++){ R(0,j*FL/2,N,2.5,'#00000070'); R(0,j*FL/2+2.5,N,1.5,'#ffffff50'); } },
    siding(){ R(0,0,N,N,'#efeeea',255); for(let y=0;y<N;y+=14.22){ const q=g.createLinearGradient(0,y,0,y+14.22); q.addColorStop(0,'#00000000'); q.addColorStop(.82,'#0000000c'); q.addColorStop(1,'#00000070'); g.fillStyle=q; g.fillRect(0,y,N,14.22); } speck(2600,3,.06); },
    cedar(c1=[176,116,68]){ R(0,0,N,N,'#a8703f',255); const w=N/36; for(let i=0;i<36;i++){ const k=.78+rnd()*.42; R(i*w,0,w,N,`rgb(${c1[0]*k|0},${c1[1]*k|0},${c1[2]*k|0})`); for(let q=0;q<9;q++) R(i*w+rnd()*w,rnd()*N,1,40+rnd()*160,`rgba(60,30,10,${rnd()*.2})`); R(i*w,0,1.6,N,'#1e0f0590'); } },
    metal(){ R(0,0,N,N,'#eceff0',255); const w=N/48; for(let i=0;i<48;i++){ const q=g.createLinearGradient(i*w,0,(i+1)*w,0); q.addColorStop(0,'#00000048'); q.addColorStop(.35,'#ffffff40'); q.addColorStop(.7,'#00000008'); q.addColorStop(1,'#00000048'); g.fillStyle=q; g.fillRect(i*w,0,w,N); } R(0,0,N,2,'#0005'); streak(8,.1); },
    stone(){ R(0,0,N,N,'#b9b5ad',255); let y=0; const rows=[22,30,18,34,24,28,20,36,22,22]; const H=[...rows,...rows]; for(const h of H){ let x=0; const s0=rnd()*20; x=-s0; while(x<N){ const w=26+rnd()*58,v=196+rnd()*56|0,t=rnd()*12|0; R(x+1.2,y+1.2,w-2.4,h-2.4,`rgb(${v},${v-t*.5|0},${v-t|0})`); g.fillStyle='#ffffff30'; g.fillRect(x+2,y+2,w-4,2); g.fillStyle='#0000002c'; g.fillRect(x+2,y+h-4,w-4,2); x+=w; } y+=h; } speck(4000,3,.12); },
    brickWin(){ tex.brick(); each((x,y)=>{ R(x+26,y+46,BAY-52,10,'#d8d2c6',255); win(x+30,y+58,BAY-60,132,{nx:2,ny:2}); }); },
    concWin(){ tex.concrete(); each((x,y)=>{ R(x+14,y+38,BAY-28,170,'#00000030'); win(x+20,y+48,BAY-40,142,{nx:2,ny:2,fc:'#5d6064',sill:0}); R(x,y+0,BAY,20,'#ffffff30'); }); },
    panelWin(){ tex.panel(); for(const y of[0,FL]){ for(let i=0;i<3;i++) win(i*BAY,y+62,BAY,118,{nx:3,ny:2,fc:'#c3c8cb',flush:1,sill:0}); R(0,y+56,N,6,'#00000050'); R(0,y+180,N,5,'#c9cdd0',0); } },
    schoolWin(){ tex.panel(); each((x,y,i)=>{ const k=['#b88a34','#9b3f35',null,'#3f8a86'][(i*3)%4]; win(x+[14,10,34][i%3],y+66,BAY-[28,20,68][i%3],120,{nx:[3,4,2][i%3],ny:2,split:.62,fc:'#eef0ee',col:k&&i%3===1?[null,k,null,null,null,null,null,null]:null}); }); },
    sidingWin(){ tex.siding(); each((x,y,i)=>{ const w=i%3===1?92:58,X=x+(BAY-w)/2; R(X-9,y+45,w+18,150,'#f4f3ef',255); win(X,y+54,w,132,{nx:i%3===1?2:1,ny:2,flush:1,blind:.6,fc:'#f2f2ef'}); }); },
    cedarWin(){ tex.cedar(); each((x,y,i)=>{ if(i%3!==2) win(x+12,y+24,BAY-24,200,{nx:2,ny:2,fc:'#3b3f42',sill:0,blind:.1}); }); },
    curtain(){ R(0,0,N,N,'#1b2731',0); const n=6,w=N/n; for(let i=0;i<n;i++) for(const y of[0,FL]){ for(const [a,h] of[[0,58],[58,128],[186,70]]){ const q=g.createLinearGradient(0,y+a,0,y+a+h); const k=a===0?1:rnd(); q.addColorStop(0,a===0?'#2c4250':'#13202a'); q.addColorStop(1,a===0?'#2c4250':k>.75?'#4b4637':'#24343f'); g.fillStyle=q; g.fillRect(i*w,y+a,w,h); if(a&&rnd()<.16){ g.fillStyle='rgba(210,205,192,.4)'; g.fillRect(i*w,y+a,w,h*.5); } } } for(const y of[0,FL]) for(const a of[0,58,186]) R(0,y+a,N,a?3:5,'#a9b2b8',0); for(let i=0;i<n;i++) R(i*w-2,0,4,N,'#b4bcc1',0); },
    condo(){ tex.curtain(); for(const y of[0,FL]){ R(0,y,N,30,'#e6e5e0',255); R(0,y+30,N,5,'#00000066',0); speck(200,2,.06); } for(let i=0;i<3;i++){ R(i*BAY,0,i===1?46:20,N,'#eceae5',255); R(i*BAY+(i===1?46:20),0,4,N,'#00000048',0); } },
    stoneWin(){ tex.stone(); each((x,y)=>{ R(x+38,y+34,BAY-76,176,'#efece4',255); for(let k=0;k<2;k++) win(x+46+k*41,y+46,38,154,{nx:2,ny:3,f:3,fc:'#4d5154',flush:1,sill:0,blind:.1}); }); },
    shop(){ R(0,0,N,N,'#4b4f52',0); each((x,y,i)=>{ R(x,y,BAY,40,'#e9e6df',255); R(x,y+40,BAY,30,['#3a3f42','#6a4a33','#31454f'][i%3],0); win(x+8,y+74,BAY-16,FL-88,{nx:i%3===1?3:2,ny:1,fc:'#3b3f42',flush:1,sill:0,blind:0}); if(i%3===1){ R(x+58,y+80,4,FL-94,'#c9c9c6',0); R(x+66,y+160,4,30,'#e6e6e2',0); } R(x,y,14,FL,'#e3dfd6',255); R(x,y+FL-14,BAY,14,'#8d8a84',255); }); },
    piers(){ tex.brick(); each((x,y,i)=>{ win(x+30,y+22,BAY-38,FL-46,{nx:3,ny:2,split:.45,fc:'#e8eae8',sill:0,col:[null,null,null,null,null,[ '#b88a34','#9b3f35','#4f8a4a'][i%3]]}); R(x,y+FL-18,BAY,18,'#a5a29b',0); }); },
    colonnade(){ R(0,0,N,N,'#1a1c1e',0); each((x,y)=>{ const q=g.createLinearGradient(0,y+30,0,y+FL); q.addColorStop(0,'#0c0d0e'); q.addColorStop(1,'#3a3936'); g.fillStyle=q; g.fillRect(x,y+30,BAY,FL-30); win(x+62,y+70,BAY-76,FL-92,{nx:3,ny:2,fc:'#6b6f70',flush:1,sill:0,blind:0}); R(x,y,BAY,34,'#a39f95',0); R(x,y+34,54,FL-34,'#9d998f',0); R(x+54,y+34,8,FL-34,'#0007'); for(const a of[92,128,166]) R(x,y+a,54,a===128?16:22,a===128?'#a86f43':'#b98150',0); }); speck(900,2,.12); },
    parkade(){ R(0,0,N,N,'#d5d2ca',255); each((x,y)=>{ const q=g.createLinearGradient(0,y+92,0,y+206); q.addColorStop(0,'#0b0c0d'); q.addColorStop(1,'#34332f'); m.fillStyle='rgb(0,0,0)'; m.fillRect(x+12,y+92,BAY-12,114); g.fillStyle=q; g.fillRect(x+12,y+92,BAY-12,114); }); speck(2500,3,.1); streak(24,.25); },
    clerestory(){ tex.panel(); for(const y of[0,FL]){ for(let i=0;i<3;i++) win(i*BAY,y+8,BAY,104,{nx:2,ny:1,fc:'#dfe3e4',flush:1,sill:0,blind:0}); R(0,y+112,N,6,'#dfe3e4',0); } },
    slot(){ tex.panel(); each((x,y,i)=>{ const o=[[16,74,128],[34,92],[10,58,112]][(i*2+(y?1:0))%3],w=i%2?17:21; for(const a of o){ R(x+a-3,y+36,w+6,190,'#f1f1ee',0); win(x+a,y+40,w,182,{nx:1,ny:1,f:2,fc:'#f1f1ee',flush:1,sill:0,blind:.08}); } }); },
    fins(){ tex.curtain(); const n=18; for(let i=0;i<n;i++){ R(i*N/n,0,8,N,'#f4f5f4',255); R(i*N/n+8,0,5,N,'#00000050'); } for(const y of[0,FL]) R(0,y,N,12,'#e8eae9',255); },
    small(){ tex.concrete(); each((x,y)=>{ for(let q=0;q<3;q++) win(x+18+q*50,y+82,34,46,{nx:1,ny:2,f:3,fc:'#6b7276',sill:0,blind:.2}); }); },
    pilaster(){ tex.concrete(); each((x,y)=>{ R(x+22,y+10,BAY-22,FL-14,'#8fb1c2',0); for(let i=0;i<4;i++) for(let j=0;j<4;j++){ const v=rnd()*26|0; R(x+24+i*37,y+12+j*60,34,57,`rgb(${40+v},${66+v},${84+v})`,0); } R(x+16,y,6,FL,'#00000030'); }); },
    gravel(){ R(0,0,N,N,'#f0efec',255); speck(9000,3,.1); for(let i=0;i<18;i++){ g.fillStyle=`rgba(50,50,46,${rnd()*.09})`; g.beginPath(); g.ellipse(rnd()*N,rnd()*N,20+rnd()*70,14+rnd()*40,rnd()*3,0,7); g.fill(); } for(let i=0;i<4;i++) R(i*N/4,0,2,N,'#00000018'); },
    seam(){ R(0,0,N,N,'#eff1f1',255); for(let i=0;i<20;i++){ const x=i*N/20; R(x,0,2,N,'#00000060'); R(x+2,0,2,N,'#ffffff70'); R(x+4,0,N/20-4,N,`rgba(0,0,0,${rnd()*.05})`); } },
    shingle(){ R(0,0,N,N,'#e4e2de',255); for(let y=0;y<N;y+=16) for(let x=-10;x<N;x+=24){ const v=186+rnd()*66|0; R(x+((y/16)%2)*12,y,23,15,`rgb(${v},${v},${v})`); } for(let y=0;y<N;y+=16) R(0,y+14,N,2.5,'#00000066'); },
    glassRoof(){ R(0,0,N,N,'#2a3c48',0); for(let i=0;i<12;i++) for(let j=0;j<8;j++) R(i*N/12,j*N/8,N/12,N/8,`rgba(${rnd()<.5?20:120},${rnd()<.5?40:150},${rnd()<.5?60:170},${rnd()*.18})`,0); for(let i=0;i<12;i++) R(i*N/12,0,4,N,'#aeb7bc',0); for(let j=0;j<8;j++) R(0,j*N/8,N,3,'#aeb7bc',0); },
    flat(){ R(0,0,N,N,'#ffffff',255); speck(800,3,.03); },
    rail(){ R(0,0,N,N,'#8f9896',255); for(let i=0;i<48;i++) R(i*N/48,0,4,N,'#2e3133',0); for(const y of[0,FL]){ R(0,y,N,16,'#26292b',0); R(0,y+FL-16,N,16,'#26292b',0); } },
    glassBlock(){ R(0,0,N,N,'#dfe6e4',0); for(let i=0;i<30;i++) for(let j=0;j<44;j++){ const v=rnd()*40|0; R(i*N/30+1.5,j*N/44+1.5,N/30-3,N/44-3,`rgb(${86+v},${112+v},${118+v})`,0); } for(const y of[0,FL]) R(0,y,N,14,'#cdd1d0',0); for(let i=0;i<3;i++) R(i*BAY,0,7,N,'#cdd1d0',0); }
  };
  const each=f=>{ for(let j=0;j<2;j++) for(let i=0;i<3;i++) f(i*BAY,j*FL,i+j*3); };
  NAMES.forEach((n,k)=>{ g.setTransform(1,0,0,1,0,0); tex[n](); const a=g.getImageData(0,0,N,N).data,b=m.getImageData(0,0,N,N).data,o=k*N*N*4; for(let i=0;i<N*N*4;i+=4){ out[o+i]=a[i]; out[o+i+1]=a[i+1]; out[o+i+2]=a[i+2]; out[o+i+3]=b[i]; } });
  const t=new T.DataArrayTexture(out,N,N,NAMES.length); t.format=T.RGBAFormat; t.type=T.UnsignedByteType; t.colorSpace=T.SRGBColorSpace; t.wrapS=t.wrapT=T.RepeatWrapping; t.minFilter=T.LinearMipmapLinearFilter; t.magFilter=T.LinearFilter; t.generateMipmaps=true; t.anisotropy=8; t.needsUpdate=true; t.onUpdate=()=>{ t.image.data=null; }; return t;
}

export function material(sky,snow={value:0}){
  const uni={uTex:{value:pictures()},uZen:{value:new T.Color(sky[0])},uHor:{value:new T.Color(sky[1])},uNight:{value:0},uSnow:snow}, m=new T.MeshLambertMaterial({vertexColors:true}); m.userData.uni=uni;
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,uni);
    s.vertexShader='attribute vec3 aM; varying vec3 vM; varying vec3 vP; varying vec3 vNw;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vM=aM; vP=position; vNw=normal;');
    s.fragmentShader='uniform highp sampler2DArray uTex; uniform vec3 uZen,uHor; uniform float uNight,uSnow; varying vec3 vM; varying vec3 vP; varying vec3 vNw;\n'+s.fragmentShader
      .replace('#include <map_fragment>','vec4 tx=texture(uTex,vec3(vM.x,1.-vM.y,floor(vM.z+.5)));').replace('#include <color_fragment>','diffuseColor.rgb*=tx.rgb*mix(vec3(1.),vColor.rgb,tx.a)*1.42; if(uSnow>0.) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.84,.90),uSnow*.88*smoothstep(.62,.86,vNw.y));')
      .replace('#include <opaque_fragment>',`float gl=(1.-tx.a)*(1.-smoothstep(.06,.3,dot(tx.rgb,vec3(.33)))); if(gl>.02){ vec2 pane=floor(vM.xy*vec2(6.,4.)); vec2 j=fract(sin(vec2(dot(pane,vec2(12.9,78.2)),dot(pane,vec2(39.3,11.1))))*4375.5)-.5; vec3 V=normalize(vP-cameraPosition),Nn=normalize(vNw+vec3(j.x,j.y*.6,-j.x)*.05),Rr=reflect(V,Nn); float fr=.05+.95*pow(1.-abs(dot(V,Nn)),4.);
        float hz=Rr.y+.05*sin(Rr.x*17.)*sin(Rr.z*13.); vec3 zn=mix(uZen,vec3(dot(uZen,vec3(.33))),.45); vec3 sk=mix(uHor,zn,smoothstep(.05,.75,hz))*.85; sk=mix(vec3(.05,.085,.06),sk,smoothstep(.05,.14,hz)); sk+=vec3(1.,.92,.75)*pow(max(dot(Rr,normalize(vec3(-.55,.55,.4))),0.),60.)*.7; outgoingLight=mix(outgoingLight,sk,gl*clamp(.3+fr,0.,.92)); if(uNight>0.){ vec2 rm=floor(vM.xy+vec2(.02)); float on=fract(sin(dot(rm+floor(vP.xz*.09+.5)*.37,vec2(41.3,289.1)))*9187.3); vec3 warm=mix(vec3(1.,.72,.36),vec3(1.,.9,.7),fract(on*7.)); outgoingLight+=warm*gl*step(.52,on)*uNight*(.44+.24*j.y); } }
      #include <opaque_fragment>`); };
  return m;
}

class Buf{                                                              // a growing pile of triangles for one map square
  constructor(){ this.n=0; this.k=0; this.size(2048,3072); }
  size(v,i){ const g=(A,o,l)=>{ const a=new A(l); if(o) a.set(o); return a; }; this.p=g(Float32Array,this.p,v*3); this.u=g(Float32Array,this.u,v*3); this.nr=g(Int8Array,this.nr,v*4); this.c=g(Uint8Array,this.c,v*4); this.i=g(Uint32Array,this.i,i); }
  room(v,i){ if((this.n+v)*3>this.p.length||this.k+i>this.i.length) this.size(Math.max(this.p.length/3*2,this.n+v),Math.max(this.i.length*2,this.k+i)); }
  v(x,y,z,nx,ny,nz,u,v,l,c,f=1){ const n=this.n++,a=n*3,b=n*4; this.p[a]=x; this.p[a+1]=y; this.p[a+2]=z; this.u[a]=u; this.u[a+1]=v; this.u[a+2]=l; this.nr[b]=nx*127; this.nr[b+1]=ny*127; this.nr[b+2]=nz*127; this.c[b]=c.r*f*255; this.c[b+1]=c.g*f*255; this.c[b+2]=c.b*f*255; this.c[b+3]=255; return n; }
  quad(a,b,c,d){ const i=this.i,k=this.k; i[k]=a; i[k+1]=b; i[k+2]=c; i[k+3]=a; i[k+4]=c; i[k+5]=d; this.k+=6; }
  mesh(mat){ const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(this.p.slice(0,this.n*3),3)); g.setAttribute('aM',new T.BufferAttribute(this.u.slice(0,this.n*3),3)); g.setAttribute('normal',new T.BufferAttribute(this.nr.slice(0,this.n*4),4,true)); g.setAttribute('color',new T.BufferAttribute(this.c.slice(0,this.n*4),4,true)); g.setIndex(new T.BufferAttribute(this.i.slice(0,this.k),1)); g.computeBoundingSphere(); const m=new T.Mesh(g,mat); m.matrixAutoUpdate=false; return m; }
}

// ---------- which materials does each building wear? ----------
const pick=(a,h)=>a[Math.abs(h)%a.length];
const BRICK=['#9a6350','#a87457','#b08c6c','#8d6a58','#b79f82'], CONC=['#b3aea3','#a9a59b','#bcb6a8','#a3a29c'], SIDE=['#8a8174','#6f777c','#a59b87','#7c8478','#94897b','#5f6b74'], PANEL=['#c4c7c7','#8b9196','#d4cfc4','#767c82','#b4a893'];
const FLAT={o:.12,t:.55,c:'#c9cac7'}, EAVE={o:.75,t:.3,c:'#3d3a37'};
function style(b,i,f){
  const [ty,yr]=f??['O',0,0], n=b.name, h=i*7+(b.b[0]|0), H=b.h; const s=(up,gr,plain,col,more)=>({up:L[up],gr:L[gr],plain:L[plain],col,bw:3.6,edge:FLAT,roof:'gravel',...more});
  if(/University Hill|UHill/.test(n)) return {...s('panelWin','panelWin','panel','#6d7379',{bw:4.2,edge:{o:.5,t:.35,c:'#b9bfc3',s:'#a8754a'},fh:4.3,wall:(x,z)=>x<2071?(z<2316?{up:L.glassBlock,gr:L.glassBlock,plain:L.panel,col:'#dfe2e2',gcol:'#dfe2e2'}:{up:L.curtain,gr:L.curtain,plain:L.panel,col:'#dfe2e2',gcol:'#dfe2e2'}):null}),part:p=>{ if(p.sl>.09&&p.area<260) return {up:L.curtain,gr:L.curtain,plain:L.curtain,roof:'seam',edge:{o:1.5,t:.35,c:'#c6cbce',s:'#a8754a'}}; if(p.cx<2128) return {col:'#d3d7d8',gcol:'#d3d7d8'}; if(p.area>1100) return {up:L.panel,gr:L.panel,col:'#c9cdce',gcol:'#7d848a'}; return null; }};
  if(/Larkspur/.test(n)) return s('sidingWin','brickWin','siding','#857d72',{gcol:'#c9b091',gf:2,bw:3.7,edge:{o:1.15,t:.32,c:'#35302d',s:'#7a4a34'},bal:.55,rail:'rail'});
  if(/Wesbrook Comm/.test(n)) return {...s('cedarWin','shop','cedar','#ffffff',{gcol:'#cfcbc2',bw:4,edge:{o:.9,t:.5,c:'#8b8f92',s:'#a8754a'},fh:4.6}),part:p=>p.area>1000?{up:L.clerestory,gr:L.concrete,plain:L.panel,col:'#d9d6ce',gcol:'#b9b5ab'}:null};
  if(/Forest Sci/.test(n)) return {...s('brickWin','colonnade','brick','#ab9880',{bw:3.6,edge:{o:.25,t:.5,c:'#aeb2ae'},fh:4.3}),part:p=>{ if(p.sl>.12&&p.b2>8&&p.cx<1500) return {roof:'glassRoof'}; if(p.cz<1560&&p.cx>1500) return {up:L.panelWin,gr:L.brickWin,plain:L.metal,col:'#8296a5',gcol:'#a39c90',roof:'seam'}; return null; }};
  if(/Koerner/.test(n)) return s('curtain','concWin','curtain','#a9c0c4',{gcol:'#9d9b95',bw:3});
  { const q=nestStyle(b,L,s); if(q) return q; }
  if(/Tallwood|Brock Commons|Brock North|Brock South/.test(n)) return s('sidingWin','shop','panel','#c99e63',{bw:2.9,gcol:'#c9c9c6'});
  if(/Barber/.test(n)) return s('curtain','stoneWin','stone','#c9c2b2',{part:p=>Math.hypot(p.cx-p.bx,p.cz-p.bz)<18?{up:L.stoneWin,plain:L.stone,col:'#c4bba8',gcol:'#c4bba8'}:null,gcol:'#c9c2b2'});
  if(/Iona|School of Theology|Chemistry A|Chemistry$|Hennings/.test(n)) return s('stoneWin','stoneWin','stone','#bdb6a8',{gcol:'#b0a99b',roof:'gravel'});
  if(/Beaty/.test(n)) return s('curtain','curtain','brick','#8a6f5e',{gcol:'#8a6f5e'});
  if(/Anthropology|MOA/.test(n)) return s('curtain','curtain','concrete','#aeaaa0',{edge:{o:.6,t:1.1,c:'#aaa69c'},bw:4.5});
  if(/Buchanan/.test(n)) return s('panelWin','concWin','concrete','#dcdad3',{gcol:'#b9b6ae',bw:3});
  if(/Allard/.test(n)) return s('panelWin','shop','panel','#e6e6e2',{gcol:'#a5563b'});
  if(/Greenhouse/.test(n)) return s('curtain','curtain','curtain','#ffffff',{roof:'glassRoof',edge:{o:.1,t:.15,c:'#d9dedf'}});
  if(/Parkade/.test(n)) return s('parkade','parkade','concrete',pick(CONC,h),{fh:3.1,bw:5});
  if(b.wip) return s('cedarWin','concrete','cedar','#ffffff',{});
  if(b.x) return s('sidingWin','sidingWin','siding',pick(SIDE,h),{edge:{o:.55,t:.25,c:'#e4e1da'},roof:'shingle',gcol:pick([...SIDE,'#c9b091'],h>>2)});
  if(b.use<=1||/House|Hall|Residence/.test(n)&&b.use===8){
    if(H>24) return s('condo','shop','concrete',pick(['#d9d6cd','#c9c4b8','#b8b3a8','#e2e0da'],h),{bw:3.8,bal:.5,rail:'curtain',edge:{o:.35,t:.6,c:'#dcdad4'},gcol:pick(BRICK,h>>1)});
    if(ty==='W'||H<17) return s('sidingWin',pick(['brickWin','sidingWin','brickWin'],h>>1),'siding',pick(SIDE,h),{gcol:pick(BRICK,h>>2),edge:pick([EAVE,{o:.6,t:.3,c:'#dad6cd'},EAVE],h>>3),bal:b.use===0?.45:0,rail:pick(['rail','curtain'],h),roof:'shingle'});
    return s('brickWin','shop','brick',pick(BRICK,h),{gcol:pick(BRICK,h),bal:b.use===0?.4:0,rail:'curtain'}); }
  if(b.use===6||b.use===7&&H>5) return s('metal','concWin','metal',pick(PANEL,h),{gcol:pick(CONC,h),roof:'seam'});
  if(H<4.5) return s('siding','sidingWin','siding',pick(SIDE,h),{gcol:pick(SIDE,h),edge:EAVE,roof:'shingle'});
  if(ty==='W') return s('sidingWin','sidingWin','siding',pick(['#cfc8b8','#b9b3a4','#8f8a7d'],h),{gcol:pick(SIDE,h),edge:EAVE,roof:'shingle'});
  if(yr&&yr<1960) return s('concWin','stoneWin','concrete',pick(['#c2bbac','#b7b0a2'],h),{gcol:'#b5ae9f'});
  if(yr&&yr<1985) return s('concWin','concWin','concrete',pick(CONC,h),{gcol:pick(CONC,h>>1)});
  if(yr>=2005) return s(pick(['panelWin','curtain','panelWin'],h),pick(['shop','colonnade'],h),'panel',pick(PANEL,h),{gcol:'#c9c6be'});
  return s(pick(['brickWin','concWin','brickWin'],h),pick(['brickWin','colonnade'],h),pick(['brick','concrete','brick'],h),pick(pick(['a','b'],h)==='a'?BRICK:CONC,h),{gcol:pick(BRICK,h)});
}

const ringArea=r=>{ let s=0; for(let i=0,n=r.length;i<n;i+=2){ const j=(i+2)%n; s+=r[i]*r[j+1]-r[j]*r[i+1]; } return s/2; };
const inRing=(r,x,z)=>{ let c=false; for(let i=0,n=r.length,j=n-2;i<n;j=i,i+=2) if((r[i+1]>z)!==(r[j+1]>z)&&x<(r[j]-r[i])*(z-r[i+1])/(r[j+1]-r[i+1])+r[i]) c=!c; return c; };
export function decodeParts(list){ return list.map(q=>{ const rings=q.slice(4).map(a=>{ const o=new Float32Array(a.length); let x=0,z=0; for(let i=0;i<a.length;i+=2){ x+=a[i]; z+=a[i+1]; o[i]=x/20; o[i+1]=z/20; } return o; }), A=q[0]/1e4,B=q[1]/1e4; return {A,B,C:q[2]/100-A*rings[0][0]-B*rings[0][1],rgb:q[3],rings}; }); }

export function buildReal(W,info={}){
  const mat=W.realMat=material(W.pal.sky,W.uSnow), chunks=new Map(), tint=new T.Color(), gt=new T.Color(), ec=new T.Color(), sc=new T.Color(), rc=new T.Color(), white=new T.Color('#fff'); let tris=0; W.fronts=[];
  W.blds.flatMap((b,bi)=>b.name.startsWith('Norma Rose')&&b.parts?schoolPieces(b,L).map(q=>[q,bi]):b.name==='Chan Centre'&&b.parts?(b.scan=b.parts,chanPieces(b,L)).map(q=>[q,bi]):[[b,bi]]).forEach(([b,bi])=>{ if(b.hand||b.name.includes('Ladner Clock')) return; sd=bi*977+13;
    let ga=0,gn=0,gl=1e9; for(const r of b.rings) for(let i=0;i<r.length;i+=2){ const y=W.ground(r[i],r[i+1]); ga+=y; gn++; gl=Math.min(gl,y); } const base=b.base??mix(gl,ga/gn,.6), S=b.style??style(b,bi,info[bi]);
    const parts=b.parts??[{A:0,B:0,C:base+b.h,rgb:-1,rings:b.rings}]; let bx=0,bz=0,ta=0,main=0;
    for(const p of parts){ const r=p.rings[0]; p.x0=p.z0=1e9; p.x1=p.z1=-1e9; let sx=0,sz=0; for(let i=0;i<r.length;i+=2){ sx+=r[i]; sz+=r[i+1]; p.x0=Math.min(p.x0,r[i]); p.x1=Math.max(p.x1,r[i]); p.z0=Math.min(p.z0,r[i+1]); p.z1=Math.max(p.z1,r[i+1]); } p.cx=sx/r.length*2; p.cz=sz/r.length*2; p.area=Math.abs(ringArea(r)); p.sl=Math.hypot(p.A,p.B); p.b2=p.A*p.cx+p.B*p.cz+p.C-base; ta+=p.area; bx+=p.cx*p.area; bz+=p.cz*p.area; main+=p.b2*p.area; }
    bx/=ta; bz/=ta; main/=ta; const nf=info[bi]?.[2]; let fh=S.fh??(nf&&main/nf>2.6&&main/nf<5.4?main/nf:main/Math.max(1,Math.round(main/(b.use<=1||b.x?3:3.9)))); fh=Math.min(5.5,Math.max(2.5,fh));
    const key=(bx/CH|0)+(bz/CH|0)*100; let G=chunks.get(key); if(!G) chunks.set(key,G=new Buf());
    const hAt=(x,z)=>{ let h=-1e9; for(const p of parts) if(x>=p.x0&&x<=p.x1&&z>=p.z0&&z<=p.z1&&inRing(p.rings[0],x,z)){ let hole=false; for(let k=1;k<p.rings.length;k++) if(inRing(p.rings[k],x,z)) hole=true; if(!hole) h=Math.max(h,p.A*x+p.B*z+p.C); } return h; };
    for(const p of parts){ p.bx=bx; p.bz=bz; const s1={...S,...(S.part?.(p)??{})}, s=s1, top=(x,z)=>p.A*x+p.B*z+p.C, E=s.edge; tint.set(s.col); gt.set(s.gcol??s.col); ec.set(E.c); sc.set(E.s??E.c);
      const cap=[];
      p.rings.forEach((r0,ri)=>{ const n=r0.length/2; let r=r0; if((ringArea(r0)>0)!==(ri===0)){ r=new Float32Array(r0.length); for(let i=0;i<n;i++){ r[2*i]=r0[2*(n-1-i)]; r[2*i+1]=r0[2*(n-1-i)+1]; } }
        const ed=[]; for(let i=0;i<n;i++){ const j=(i+1)%n,ax=r[2*i],az=r[2*i+1],ex=r[2*j]-ax,ez=r[2*j+1]-az,l=Math.hypot(ex,ez)||1e-6,nx=ez/l,nz=-ex/l; let lo=1e9,gr=false,mt=-1e9; for(const f of l>6?[.12,.5,.88]:[.5]){ const X=ax+ex*f,Z=az+ez*f,q=hAt(X+nx*.3,Z+nz*.3); if(q<-1e8){ gr=true; lo=Math.min(lo,W.ground(X,Z)-.7); } else { lo=Math.min(lo,q-.25); mt=Math.max(mt,q); } } const T0=top(ax+ex/2,az+ez/2); ed.push({ax,az,ex,ez,l,nx,nz,lo,gr,open:T0-(gr&&mt<-1e8?-1e9:Math.max(mt,gr?-1e9:lo))>.45,T0}); }
        // roof edge pushed out over the walls
        const o=new Float32Array(n*2); for(let i=0;i<n;i++){ const a=ed[(i+n-1)%n],c=ed[i],da=a.open?E.o:0,dc=c.open?E.o:0,det=a.nx*c.nz-a.nz*c.nx; let dx,dz; if(Math.abs(det)>.25){ dx=(da*c.nz-dc*a.nz)/det; dz=(dc*a.nx-da*c.nx)/det; } else { const d=Math.max(da,dc); dx=(a.nx+c.nx)/2*d; dz=(a.nz+c.nz)/2*d; } const q=Math.hypot(dx,dz),lim=E.o*1.6; if(q>lim){ dx*=lim/q; dz*=lim/q; } o[2*i]=r[2*i]+dx; o[2*i+1]=r[2*i+1]+dz; } cap.push([r,o]);
        ed.forEach((e,i)=>{ if(e.l<.06) return; const j=(i+1)%n,bx2=e.ax+e.ex,bz2=e.az+e.ez,tA=top(e.ax,e.az),tB=top(bx2,bz2),tm=Math.min(tA,tB); if(Math.max(tA,tB)-e.lo<.12) return;
          const s=S.wall?{...s1,...(S.wall(e.ax+e.ex/2,e.az+e.ez/2,e.nx,e.nz,p)??{})}:s1; if(S.wall){ tint.set(s.col); gt.set(s.gcol??s.col); }
          const {nx,nz,l}=e, bays=Math.max(1,Math.round(l/s.bw)), off=(rnd()*3|0)/3;
          const strip=(y0a,y0b,y1a,y1b,layer,c,win,shade=1)=>{ if(y1a-y0a<.02&&y1b-y0b<.02) return; G.room(4,6); const U0=win?off:0,U1=win?off+bays/3:l/10.8,v=y=>(y-base)/fh/2; const a=G.v(e.ax,y0a,e.az,nx,0,nz,U0,v(y0a),layer,c,shade),b2=G.v(e.ax,y1a,e.az,nx,0,nz,U0,v(y1a),layer,c),c2=G.v(bx2,y1b,bz2,nx,0,nz,U1,v(y1b),layer,c),d=G.v(bx2,y0b,bz2,nx,0,nz,U1,v(y0b),layer,c,shade); G.quad(a,b2,c2,d); };
          if(s.open&&e.gr) e.lo=base+s.open;
          const first=e.gr?(s.open?Math.round(s.open/fh):0):Math.ceil((e.lo-base)/fh-.12), last=Math.floor((tm-base)/fh+.22), gf=e.gr&&!s.open?Math.min(s.gf??1,last):0, windows=l>1.7&&last>first;
          if(!windows) strip(e.lo,e.lo,tA,tB,s.plain,e.gr&&tm-base<fh*1.3?gt:tint,false,.8);
          else { let y=e.lo; const f0=base+first*fh; if(s.skirt&&e.gr&&y<base-.04){ strip(y,y,base,base,L.concrete,gt,false,.8); y=base; } if(!e.gr&&f0>y){ strip(y,y,f0,f0,s.plain,tint,false); y=f0; } if(gf){ const y1=last<=gf?null:base+gf*fh; strip(y,y,y1??tA,y1??tB,s.gr,gt,true,.72); y=y1; }
            if(y!=null){ const yt=base+last*fh; if(tm-yt>.35||Math.abs(tA-tB)>.5&&Math.max(tA,tB)-yt>.35){ const c=Math.min(yt,tm); strip(y,y,c,c,s.up,tint,true); strip(c,c,tA,tB,s.plain,tint,false); } else strip(y,y,tA,tB,s.up,tint,true); }
            if(e.gr) W.fronts.push({b,x:e.ax+e.ex/2,z:e.az+e.ez/2,nx,nz,l,base,fh,top:tm});
            if(s.bal&&e.gr&&l>6.5){ const w=l/bays; for(let f=1;f<last;f++) for(let q=0;q<bays;q++){ if((q*2+bi+(i%3))%4>=s.bal*4) continue; balcony(G,e,q*w+w*.06,q*w+w*.94,base+f*fh,s.rail); } } }
          if(e.open&&E.t){ const x0=o[2*i],z0=o[2*i+1],x1=o[2*j],z1=o[2*j+1],t0=top(x0,z0)+.06,t1=top(x1,z1)+.06; G.room(8,12); let a=G.v(x0,t0-E.t,z0,nx,0,nz,0,0,L.flat,ec),b2=G.v(x0,t0,z0,nx,0,nz,0,.2,L.flat,ec),c2=G.v(x1,t1,z1,nx,0,nz,l/8,.2,L.flat,ec),d=G.v(x1,t1-E.t,z1,nx,0,nz,l/8,0,L.flat,ec); G.quad(a,b2,c2,d);
            if(E.o>.3){ a=G.v(e.ax,t0-E.t,e.az,0,-1,0,0,0,L.flat,sc,1.3); b2=G.v(x0,t0-E.t,z0,0,-1,0,0,.2,L.flat,sc,1.3); c2=G.v(x1,t1-E.t,z1,0,-1,0,1,.2,L.flat,sc,1.3); d=G.v(bx2,t1-E.t,bz2,0,-1,0,1,0,L.flat,sc,1.3); G.quad(a,b2,c2,d); } } }); });
      // roof, in its real colour
      const glass=s.roof==='glassRoof', rl=glass?L.glassRoof:p.sl>.1?(s.roof==='shingle'?L.shingle:L.seam):s.roof==='seam'?L.seam:L.gravel; if(p.rgb<0) rc.set(pick(['#a9a9a5','#8e8f8c','#bdbab2'],bi)); else rc.setRGB(Math.min(.88,(p.rgb>>16)/255),Math.min(.88,(p.rgb>>8&255)/255),Math.min(.88,(p.rgb&255)/255),T.SRGBColorSpace);
      const P2=cap.map(([,q])=>{ const a=[]; for(let i=0;i<q.length;i+=2) a.push(new T.Vector2(q[i],q[i+1])); return a; }), flat=P2.flat(), q=Math.hypot(p.A,1,p.B), nx=-p.A/q,ny=1/q,nz=-p.B/q, ux=p.sl>.02?-p.B/p.sl:1,uz=p.sl>.02?p.A/p.sl:0; const f=T.ShapeUtils.triangulateShape(P2[0],P2.slice(1)); G.room(flat.length,f.length*3); const n0=G.n; for(const v of flat) G.v(v.x,top(v.x,v.y)+.05,v.y,nx,ny,nz,(v.x*ux+v.y*uz)/9,(-v.x*uz+v.y*ux)/9,rl,rc);
      for(const [a,b2,c] of f){ const A=flat[a],B=flat[b2],C=flat[c],up=(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x)>0; G.i[G.k++]=n0+a; G.i[G.k++]=n0+(up?c:b2); G.i[G.k++]=n0+(up?b2:c); } }
  });
  function balcony(G,e,a,b,y,rail){ const D=1.45,ux=e.ex/e.l,uz=e.ez/e.l,P=(s,d)=>[e.ax+ux*s+e.nx*d,e.az+uz*s+e.nz*d],[ax,az]=P(a,0),[bx,bz]=P(b,0),[cx,cz]=P(b,D),[dx,dz]=P(a,D), k=sc.set('#c9c6bf').clone(), r=white, R=L[rail]; G.room(24,36);
    const wall=(x0,z0,x1,z1,nx,nz,y0,y1,l,c,u,v0,v1)=>{ const p=G.v(x0,y0,z0,nx,0,nz,0,v0,l,c),q=G.v(x0,y1,z0,nx,0,nz,0,v1,l,c),s=G.v(x1,y1,z1,nx,0,nz,u,v1,l,c),t=G.v(x1,y0,z1,nx,0,nz,u,v0,l,c); G.quad(p,q,s,t); };
    const flat=(y,ny,c)=>{ const p=G.v(ax,y,az,0,ny,0,0,0,L.flat,c),q=G.v(bx,y,bz,0,ny,0,1,0,L.flat,c),s=G.v(cx,y,cz,0,ny,0,1,1,L.flat,c),t=G.v(dx,y,dz,0,ny,0,0,1,L.flat,c); ny>0?G.quad(p,q,s,t):G.quad(p,t,s,q); };
    flat(y-.2,-1,k); wall(dx,dz,cx,cz,e.nx,e.nz,y-.2,y+.02,L.flat,k,.3,0,.05); wall(dx,dz,cx,cz,e.nx,e.nz,y+.02,y+1.05,R,r,.33,rail==='rail'?0:.62,rail==='rail'?.5:.76); wall(ax,az,dx,dz,-ux,-uz,y-.2,y+1.05,R,r,.14,rail==='rail'?0:.62,rail==='rail'?.5:.76); wall(cx,cz,bx,bz,ux,uz,y-.2,y+1.05,R,r,.14,rail==='rail'?0:.62,rail==='rail'?.5:.76); }
  const sign=(name,at,o)=>{ const b=W.blds.find(b=>b.name.startsWith(name)); if(!b) return; let f=null,bd=1e9; for(const q of W.fronts) if(q.b===b&&q.l>=(o.min??4)){ const d=Math.hypot(q.x-at[0],q.z-at[1]); if(d<bd){ bd=d; f=q; } } if(!f) return; const c=document.createElement('canvas'); c.width=1024; c.height=128; const g=c.getContext('2d'); g.font=`700 ${o.t.length>24?66:84}px Avenir Next,Helvetica,Arial`; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle=o.c; g.fillText(o.t,512,66,1000); const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; const w=Math.min(o.w,f.l*.96),m=new T.Mesh(new T.PlaneGeometry(w,w/8),new T.MeshBasicMaterial({map:t,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,fog:true})); const y=o.on?W.ground(f.x+f.nx*2,f.z+f.nz*2)+o.can[2]+.32:Math.min(f.base+o.y,f.top-w/16-.1),k=o.on?o.can[1]+.06:o.k??.12; m.position.set(f.x+f.nx*k,y,f.z+f.nz*k); m.rotation.y=Math.atan2(f.nx,f.nz); W.scene.add(m);
    if(o.can){ const [cw,cd,ch,cc]=o.can,G=new T.Group(),mt=new T.MeshLambertMaterial({color:cc}),wd=new T.MeshLambertMaterial({color:'#b07a45'}),dk=new T.MeshLambertMaterial({color:'#2b3338'}),gr=new T.MeshLambertMaterial({color:'#9b978d'}); const bx=(w,h,d,x,y,z,m)=>{ const q=new T.Mesh(new T.BoxGeometry(w,h,d),m); q.position.set(x,y,z); G.add(q); return q; }; bx(cw,.22,cd,0,ch,cd/2,mt); for(let i=0;i<7;i++) bx(.16,.3,cd*.96,(i/6-.5)*cw*.92,ch-.26,cd/2,wd); for(const x of[-1,1]) bx(.32,ch,.32,x*cw*.44,ch/2,cd*.86,o.post??wd); bx(cw*.5,2.7,.1,0,1.35,.08,dk); for(const x of[-.75,.75]) bx(.06,1.1,.08,x*.25,1.2,.18,gr); const sx=(o.dx??0)*f.nz,sz=-(o.dx??0)*f.nx; G.position.set(f.x+sx,W.ground(f.x+f.nx*2,f.z+f.nz*2),f.z+sz); G.rotation.y=m.rotation.y; W.scene.add(G); } };
  if(W.real){ sign('UHill',[2083,2341],{t:'UNIVERSITY HILL SECONDARY SCHOOL',c:'#dfeaf0',w:7.6,on:1,min:2.5,can:[8,5,3.4,'#3f7590']}); sign('Wesbrook Comm',[2212,2346],{t:'WESBROOK COMMUNITY CENTRE',c:'#2e2c28',w:12,y:4.35,min:12,k:.14}); sign('War Mem',[1499,927],{t:'WAR MEMORIAL GYM',c:'#4a4f52',w:11,y:5.75,min:12,k:.2}); sign('Alumni',[1317,990],{t:'ROBERT H. LEE ALUMNI CENTRE',c:'#26343c',w:9,y:5.15,min:6,k:.62}); sign('Forest Sci',W.fscDoor??[1392,1604],{t:'FOREST SCIENCES CENTRE',c:'#7c2f2b',w:9,y:5.05,min:3,k:.35,can:[6.5,3.6,4.1,'#c9d2d6']}); }
  W.realMeshes=[]; for(const G of chunks.values()){ const m=G.mesh(mat); tris+=G.k/3; W.scene.add(m); W.realMeshes.push(m); } W.realTris=tris; return tris;
}
