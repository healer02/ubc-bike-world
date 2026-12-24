// Easy arcade bike physics: gentle bumps, corners that stay easy at any speed.
import * as T from '../vendor/three.module.min.js';
import {S} from './world.js';

const GRIP = {[S.WILD]:.68,[S.GRASS]:.84,[S.PATH]:1,[S.ROAD]:1,[S.BED]:.7,[S.WATER]:.45,[S.COURT]:1,[S.BEACH]:.62,[S.FARM]:.75,[S.BLDG]:.9};
const clamp=(v,a,b)=>v<a?a:v>b?b:v, G=15;

// many small parts -> one mesh per colour, so the phone has far less to draw
export function fuse(group,keep=[]){
  const by=new Map(); for(const m of [...group.children]) if(m.isMesh&&!keep.includes(m)){ if(!by.has(m.material)) by.set(m.material,[]); by.get(m.material).push(m); }
  for(const [mat,L] of by){ if(L.length<2) continue; const P=[],N=[]; for(const m of L){ m.updateMatrix(); const g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrix); P.push(g.attributes.position.array); N.push(g.attributes.normal.array); group.remove(m); m.geometry.dispose(); }
    const join=A=>{ const o=new Float32Array(A.reduce((s,a)=>s+a.length,0)); let k=0; for(const a of A){ o.set(a,k); k+=a.length; } return new T.BufferAttribute(o,3); }; const g=new T.BufferGeometry(); g.setAttribute('position',join(P)); g.setAttribute('normal',join(N)); group.add(new T.Mesh(g,mat)); }
}

export const SEA=-.25;                        // height of the sea. tall: how big the rider is, for wading and swimming
export class Bike {
  constructor(world){ this.w=world; this.x=0; this.y=0; this.z=0; this.h=0; this.v=0; this.vy=0; this.air=false; this.steer=0; this.lean=0; this.pitch=0; this.energy=.6; this.boosting=false; this.crank=0; this.safe=[]; this.airTime=0; this.bonk=0; this.k=1; }
  place(x,z,h){ this.x=x; this.z=z; this.h=h; this.y=this.w.height(x,z); this.v=0; this.vy=0; this.air=false; this.pitch=0; this.inB=0; }
  // input: {steer -1..1, go, brake, boost, hop}; returns a list of things that happened
  step(dt,I){                           // short sub-steps so fast bikes never pass through walls
    const n=Math.min(12,Math.ceil(Math.abs(this.v)*dt/.35)||1),x0=this.x,z0=this.z; let ev=[]; for(let i=0;i<n;i++){ const e=this.sub(dt/n,i?{...I,hop:false}:I); if(e.length) ev=ev.concat(e); } this.curb(x0,z0,dt,ev); return ev;
  }
  curb(x0,z0,dt,ev){                    // wheels over a stone curb: a little shake and a tap, never a stop
    this.joltT=(this.joltT??9)+dt; if(this.air||this.x===x0&&this.z===z0||Math.hypot(this.x-x0,this.z-z0)>8) return; const h=this.w.earth?.crossed(x0,z0,this.x,this.z)??0; if(h&&this.joltT>.12){ this.joltT=0; this.jolt=h>.05?1:.32; if(h>.05) ev.push('curb'); } }
  sub(dt,I){
    const w=this.w, ev=[], sf=w.surface(this.x,this.z), grip=GRIP[sf]; this.sf=sf;
    this.steer+=(I.steer-this.steer)*Math.min(1,dt*(Math.abs(I.steer)>Math.abs(this.steer)?9:13));
    if(this.energy<=0) this.dry=true; else if(this.energy>.6||!I.boost) this.dry=false; this.boosting=I.boost&&!this.dry&&!I.brake; this.sweet=Math.max(0,(this.sweet||0)-dt); this.energy=clamp(this.energy+(this.boosting?(this.sweet?0:-.3*(this.eco||1)):.035)*dt,0,1);
    this.calm=Math.max(0,(this.calm||0)-dt); const k=this.calm?1:this.k, hot=k>1; const cruise=Math.min(62,(this.boosting?16:I.boost?11.5:10)*k)*(this.boosting?Math.max(grip,.82):grip), fx=Math.sin(this.h), fz=-Math.cos(this.h);
    const slope=this.air?0:(w.height(this.x+fx*1.2,this.z+fz*1.2)-w.height(this.x-fx*1.2,this.z-fz*1.2))/2.4;
    if(!this.air){
      if(I.brake) this.v-=(this.v>0?16*Math.max(1,k*.8):3)*dt; else if(I.go||this.boosting) this.v+=(cruise-this.v)*(this.v<cruise?(this.boosting?2.4:1.3):.55)*dt; else this.v-=this.v*.5*dt; if(this.v>20*k) this.v-=(this.v-20*k)*2.5*dt;
      this.v-=clamp(slope,-.6,.6)*7*dt; if((I.go||this.boosting)&&!I.brake) this.v=Math.max(this.v,Math.min(3.2,this.v+6*dt));
    }
    this.v=clamp(this.v,I.brake?-2.5:-4,hot?66:Math.max(this.v>20?this.v:0,this.boosting?20:18));
    const sp=Math.abs(this.v), turn=(sp<2.5?sp/2.5*2.35:2.35-Math.min(.62,(sp-2.5)*.032))*(this.air?.6:1); if(!this.air&&sp>8) this.v-=Math.sign(this.v)*(sp-8)*Math.abs(this.steer)**2*(hot?2.6:1.15)*dt; this.h+=this.steer*turn*dt*(this.v<0?-1:1);
    const nx=this.x+Math.sin(this.h)*this.v*dt, nz=this.z-Math.cos(this.h)*this.v*dt; const p={x:clamp(nx,14,w.W-14),z:clamp(nz,14,w.H-14)};
    // trees and cars are gentle: they nudge the bike sideways and it keeps rolling
    const rx=Math.cos(this.h), rz=Math.sin(this.h), t=w.trunk(p.x,p.z); this.brush=Math.max(0,(this.brush||0)-dt);
    if(t){ const s=(p.x-t.x)*rx+(p.z-t.z)*rz, d=Math.min(t.r-t.d,dt*(3+sp*.5)); if(this.tree!==t.i){ this.tree=t.i; this.treeS=Math.abs(this.steer)>.3&&Math.abs(s)<.2?Math.sign(this.steer):s>=0?1:-1; if(!(this.brush>0)&&sp>2){ this.brush=.8; ev.push('leaf'); } } p.x+=rx*this.treeS*d; p.z+=rz*this.treeS*d; if(sp>6) this.v*=1-Math.min(.5,dt*1.1); } else this.tree=null;
    for(const m of w.movers??[]){ const dx=p.x-m.x,dz=p.z-m.z; if(dx*dx+dz*dz>64) continue; const f=dx*m.s-dz*m.c,r=dx*m.c+dz*m.s,oz=m.hl+.75-Math.abs(f),ox=m.hw+.5-Math.abs(r); if(oz<=0||ox<=0) continue; if(m.hit<=0){ ev.push('toot'); m.side=undefined; } this.soft=Math.max(this.soft||0,.4); m.hit=1.5; if(ox<=oz+.4){ const q=Math.min(ox,dt*(3+sp*.45))*(r>=0?1:-1); p.x+=m.c*q; p.z+=m.s*q; const al=Math.sin(this.h)*m.s+Math.cos(this.h)*m.c; if(Math.abs(al)<.7){ const e=(m.side??=Math.abs(al)>.25?Math.sign(al):Math.sign(f)||1)*dt*5.5; p.x+=m.s*e; p.z-=m.c*e; } } else { const q=Math.min(oz,dt*(2+sp*1.15))*(f>=0?1:-1),e=(m.side??=(Math.abs(r)>.15?Math.sign(r):-Math.sign(f)||1))*Math.min(ox,dt*5.5); p.x+=m.s*q+m.c*e; p.z-=m.c*q-m.s*e; } if(sp>4) this.v*=1-Math.min(.5,dt*2.2); }
    const hit=w.collide(p,.55,this.air?this.y-w.ground(p.x,p.z):0);
    if(hit){ if(hit.feet&&!(this.told>0)){ this.told=6; ev.push('stairs'); } const dot=(Math.sin(this.h)*hit.x-Math.cos(this.h)*hit.z)*Math.sign(this.v||1); if(dot<-.12){
        if(dot<-.6&&sp>5.5&&!(this.soft>0)){ this.v*=.18; this.bonk=1; this.calm=3.5; ev.push('bonk'); } else this.v*=1-Math.min(.9,-dot*(this.soft>0?1.2:3.2)*dt*4); this.soft=1.6; const s=(hit.x*-Math.cos(this.h)-hit.z*Math.sin(this.h)); this.side??=s>=0?-1:1; this.rub=(this.rub||0)+dt; if(this.rub>.45&&Math.abs(this.steer)>.35) this.side=Math.sign(this.steer); this.h+=this.side*-dot*(sp<6?4.2:2.4)*dt; } }
    this.told=Math.max(0,(this.told||0)-dt); this.soft=Math.max(0,(this.soft||0)-dt); if(!this.soft){ this.side=null; this.rub=0; }
    // scraping along a wall at walking pace: push off so there is room to turn
    const real=Math.hypot(p.x-this.x,p.z-this.z)/dt; if(hit&&real<sp*.5) this.v*=1-Math.min(.5,dt*5);
    this.scr=hit&&(sp<2.6||real<1.2)&&(I.go||this.boosting)?(this.scr||0)+dt:Math.max(0,(this.scr||0)-dt*.5); if(this.scr>1&&hit){ this.scr=0; this.off={x:hit.x,z:hit.z,t:.55}; }
    if(this.off){ this.off.t-=dt; p.x+=this.off.x*5*dt; p.z+=this.off.z*5*dt; w.collide(p,.55); if(this.off.t<=0) this.off=null; }
    const oldy=this.y,ox=this.x,oz=this.z; this.x=p.x; this.z=p.z; const gy=w.height(p.x,p.z);
    if(!this.air&&gy-this.y>.75&&sp>1){ this.v*=.3; if(!(this.edge>0)) ev.push('bonk'); this.edge=1.6; this.calm=3.5; } this.edge=Math.max(0,(this.edge||0)-dt);
    if(this.air){ this.vy-=G*dt; this.y+=this.vy*dt; this.airTime+=dt; if(this.y<=gy){ if(this.airTime>.45) ev.push(this.airTime>.95?'bigair':'land'); this.lastAir=this.airTime; this.y=gy; this.air=false; this.vy=0; this.squash=Math.min(1,this.airTime); } }
    else { const want=(gy-oldy)/dt; if(I.hop){ this.vy=Math.max(0,this.gvy||0)*.6+5.6*(this.jump||1); this.air=true; this.airTime=0; this.y+=this.vy*dt; ev.push('hop'); } else if((this.gvy||0)-want>2.6*Math.max(1,sp/14)&&sp>5&&oldy-w.ground(ox,oz)>.35){ this.vy=want<-9?this.gvy*1.6+1.6:Math.min(9,this.gvy); this.air=true; this.airTime=0; this.y+=this.vy*dt; } else { this.y=gy; this.gvy=clamp(want,-14,11); } }
    this.bonk=Math.max(0,this.bonk-dt*2.5); this.squash=Math.max(0,(this.squash||0)-dt*4);
    this.pitch+=((this.air?clamp(this.vy*.05,-.4,.4):Math.atan(this.tilt(fx,fz,Math.min(9,1.2+sp*.34))))-this.pitch)*Math.min(1,dt*(this.air||sp<4?7:4.5)); this.lean+=(-this.steer*Math.min(.52,sp*.045)-this.lean)*Math.min(1,dt*8);
    const cad=(I.go||this.boosting)&&!I.brake&&!this.air?Math.sign(this.v)*Math.min(11,2.2+sp*.62)*Math.min(1,sp):0; this.cad=(this.cad||0)+(cad-(this.cad||0))*Math.min(1,dt*5); this.crank+=this.cad*dt;
    // remember a safe place; rescue from the sea or from inside a building
    this.inB=sf===S.BLDG&&!this.air&&w.inside(this.x,this.z)?(this.inB||0)+dt:0; if(gy<-.6&&!this.air) ev.push('sea'); else if(this.inB>1.2) ev.push('stuck');
    this.tSafe=(this.tSafe||0)+dt; if(this.tSafe>1&&!this.air&&sf!==S.BLDG&&gy>1){ this.tSafe=0; this.safe.push([this.x,this.z,this.h]); if(this.safe.length>6) this.safe.shift(); }
    return ev;
  }
  // on foot. input: {m how far the stick is pushed 0..1, a the heading to walk to, run, hop}
  floor(x,z){ const h=this.w.height(x,z); return h<SEA?Math.max(h,SEA-1.2*(this.tall||1)):h; }   // in deep water you float
  walk(dt,I){
    const x0=this.x,z0=this.z,w=this.w,ev=[],dep=Math.max(0,SEA-w.ground(x0,z0)); this.wet=dep; this.swim=dep>(this.swim?.76:.84)*(this.tall||1); const wet=dep<=0&&w.surface(this.x,this.z)===S.WATER,want=I.m*(this.swim?(I.run?3.9:2.3):(I.run?6.8:3.2)*(wet?.55:1-.6*Math.min(1,dep)))*(I.k||1); this.v+=(want-this.v)*Math.min(1,dt*(want>this.v?6:10)); if(want===0&&this.v<.08) this.v=0; this.boosting=false; this.steer=this.lean=this.pitch=0; this.energy=clamp(this.energy+.06*dt,0,1);
    const d=I.m>.04?Math.atan2(Math.sin(I.a-this.h),Math.cos(I.a-this.h)):0; this.turn=(this.turn||0)+(clamp(d*4,-1.5,1.5)-(this.turn||0))*Math.min(1,dt*8); this.h+=clamp(d,-dt*11,dt*11);
    const n=Math.max(1,Math.ceil(this.v*dt/.25)),g0=this.air?this.y:this.floor(this.x,this.z); const p={x:this.x,z:this.z}; for(let i=0;i<n;i++){ p.x=clamp(p.x+Math.sin(this.h)*this.v*dt/n,14,w.W-14); p.z=clamp(p.z-Math.cos(this.h)*this.v*dt/n,14,w.H-14); const t=w.trunk(p.x,p.z); if(t&&t.d>.01){ const q=(t.r-t.d)*Math.min(1,dt*14)/t.d; p.x+=(p.x-t.x)*q; p.z+=(p.z-t.z)*q; }
      for(const m of w.movers??[]){ const dx=p.x-m.x,dz=p.z-m.z,f=dx*m.s-dz*m.c,r=dx*m.c+dz*m.s,oz=m.hl+.45-Math.abs(f),ox=m.hw+.4-Math.abs(r); if(oz<=0||ox<=0) continue; if(m.hit<=0) ev.push('toot'); m.hit=1.5; if(ox<=oz){ const q=Math.min(ox,dt*7)*(r>=0?1:-1); p.x+=m.c*q; p.z+=m.s*q; } else { const q=Math.min(oz,dt*7)*(f>=0?1:-1); p.x+=m.s*q; p.z-=m.c*q; } }
      w.collide(p,.36,this.air?this.y-w.ground(p.x,p.z):0,true); }
    if(dep>.6&&w.sea&&w.sea.far(p.x,p.z)>48&&w.sea.far(p.x,p.z)>=w.sea.far(x0,z0)){ p.x=x0; p.z=z0; this.v*=.9; ev.push('far'); }   // stay near the beach
    const gy=this.floor(p.x,p.z); if(!this.air&&gy-g0>.9){ this.v=0; return ev; } this.x=p.x; this.z=p.z;
    if(this.air){ this.vy-=G*dt; this.y+=this.vy*dt; this.airTime+=dt; if(this.y<=gy){ this.y=gy; this.air=false; this.vy=0; this.squash=.45; if(dep>.25) ev.push('plunge'); else if(this.airTime>.45) ev.push('land'); } } else if(I.hop){ this.vy=dep>.25?4:5; this.air=true; this.airTime=0; this.y+=this.vy*dt; ev.push('hop'); } else if(g0-gy>.7){ this.air=true; this.airTime=0; this.vy=0; } else this.y=gy;
    this.bonk=0; this.squash=Math.max(0,(this.squash||0)-dt*4); this.inB=w.surface(p.x,p.z)===S.BLDG&&!this.air&&w.inside(p.x,p.z)?(this.inB||0)+dt:0; if(this.inB>1.2) ev.push('stuck');
    this.tSafe=(this.tSafe||0)+dt; if(this.tSafe>1&&!this.air&&gy>1&&!this.inB){ this.tSafe=0; this.safe.push([p.x,p.z,this.h]); if(this.safe.length>6) this.safe.shift(); } return ev;
  }
  tilt(fx,fz,L){ const w=this.w; return (w.height(this.x+fx*L,this.z+fz*L)-w.height(this.x-fx*L,this.z-fz*L))/(2*L); }   // the faster, the longer the look at the ground: small bumps no longer rock the bike
  rescue(){ this.calm=4; const s=this.safe[0]??[this.x,this.z,this.h], i=this.w.seeNode(s[0],s[1]); const a=this.w.adj[i][0]??i; this.place(this.w.nX[i],this.w.nZ[i],Math.atan2(this.w.nX[a]-this.w.nX[i],-(this.w.nZ[a]-this.w.nZ[i]))); this.safe=[]; }
}
