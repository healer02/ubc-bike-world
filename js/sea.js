// The sea at the beaches: how far you may swim, rings on the water and splashes.
import * as T from '../vendor/three.module.min.js';
import {SEA} from './bike.js';
const C=8;
export class Sea{
  constructor(W,scene,small){ this.W=W; this.r=Array.from({length:small?5:8},()=>{ const m=new T.Mesh(new T.RingGeometry(.86,1,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,depthWrite:false})); m.visible=false; m.renderOrder=2; scene.add(m); return {m,t:9}; });
    const n=this.n=small?18:30,m=this.drops=new T.InstancedMesh(new T.SphereGeometry(.05,7,5),new T.MeshBasicMaterial({color:'#e6f7ff'}),n); m.frustumCulled=false; m.visible=false; scene.add(m); this.p=Array.from({length:n},()=>({t:9})); this.mx=new T.Matrix4(); this.i=0; }
  // metres to the nearest dry or shallow ground, worked out once for the whole coast
  far(x,z){ if(!this.d){ const W=this.W,a=this.a=Math.ceil(W.W/C),b=Math.ceil(W.H/C),d=this.d=new Uint8Array(a*b).fill(255); let q=[]; for(let j=0;j<b;j++) for(let i=0;i<a;i++) if(W.ground(Math.min(W.W-1,i*C+4),Math.min(W.H-1,j*C+4))>-1){ d[j*a+i]=0; q.push(j*a+i); } for(let s=1;s<14&&q.length;s++){ const o=[]; for(const c of q) for(const [e,ok] of[[c-1,c%a>0],[c+1,c%a<a-1],[c-a,c>=a],[c+a,c+a<d.length]]) if(ok&&d[e]===255){ d[e]=s; o.push(e); } q=o; } } return this.d[(z/C|0)*this.a+(x/C|0)]*C; }
  ring(x,z,s=1){ const q=this.r.reduce((a,b)=>a.t>b.t?a:b); q.t=0; q.s=s; q.m.position.set(x,SEA+.03,z); }
  splash(x,z,k=1){ this.ring(x,z,1.5*k); this.ring(x,z,.9*k); for(let i=0;i<10*k;i++){ const p=this.p[this.i++%this.n],a=Math.random()*6.283,v=.6+Math.random()*1.5*k; Object.assign(p,{t:0,x,y:SEA,z,u:Math.cos(a)*v,w:Math.sin(a)*v,v:2+Math.random()*2.2*k}); } }
  move(dt){ for(const q of this.r){ if(q.t>1.6){ q.m.visible=false; continue; } q.t+=dt; q.m.visible=true; q.m.scale.setScalar(.25+q.t*1.5*q.s); q.m.material.opacity=.55*Math.max(0,1-q.t/1.6); }
    let any=false; for(let i=0;i<this.n;i++){ const p=this.p[i],on=p.t<1.2&&p.y>=SEA-.05; if(on){ p.t+=dt; p.v-=9.8*dt; p.x+=p.u*dt; p.y+=p.v*dt; p.z+=p.w*dt; any=true; } this.mx.makeScale(on?1:0,on?1:0,on?1:0); this.mx.setPosition(p.x||0,p.y||0,p.z||0); this.drops.setMatrixAt(i,this.mx); } this.drops.visible=any; if(any) this.drops.instanceMatrix.needsUpdate=true; }
}
