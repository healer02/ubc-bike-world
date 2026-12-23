// The rider: easy arcade bike physics plus a little animated bike built from simple shapes.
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

export class Bike {
  constructor(world){ this.w=world; this.x=0; this.y=0; this.z=0; this.h=0; this.v=0; this.vy=0; this.air=false; this.steer=0; this.lean=0; this.pitch=0; this.energy=.6; this.boosting=false; this.crank=0; this.safe=[]; this.airTime=0; this.bonk=0; }
  place(x,z,h){ this.x=x; this.z=z; this.h=h; this.y=this.w.height(x,z); this.v=0; this.vy=0; this.air=false; this.pitch=0; this.inB=0; }
  // input: {steer -1..1, go, brake, boost, hop}; returns a list of things that happened
  step(dt,I){                           // short sub-steps so fast bikes never pass through walls
    const n=Math.min(4,Math.ceil(Math.abs(this.v)*dt/.35)||1); let ev=[]; for(let i=0;i<n;i++){ const e=this.sub(dt/n,i?{...I,hop:false}:I); if(e.length) ev=ev.concat(e); } return ev;
  }
  sub(dt,I){
    const w=this.w, ev=[], sf=w.surface(this.x,this.z), grip=GRIP[sf]; this.sf=sf;
    this.steer+=(I.steer-this.steer)*Math.min(1,dt*(Math.abs(I.steer)>Math.abs(this.steer)?9:13));
    this.boosting=I.boost&&this.energy>0&&!I.brake; this.energy=clamp(this.energy+(this.boosting?-.3:.035)*dt,0,1);
    const cruise=(this.boosting?16:10)*(this.boosting?Math.max(grip,.82):grip), fx=Math.sin(this.h), fz=-Math.cos(this.h);
    const slope=this.air?0:(w.height(this.x+fx*1.2,this.z+fz*1.2)-w.height(this.x-fx*1.2,this.z-fz*1.2))/2.4;
    if(!this.air){
      if(I.brake) this.v-=(this.v>0?16:3)*dt; else if(I.go||this.boosting) this.v+=(cruise-this.v)*(this.v<cruise?(this.boosting?2.4:1.3):.55)*dt; else this.v-=this.v*.5*dt;
      this.v-=clamp(slope,-.6,.6)*7*dt; if((I.go||this.boosting)&&!I.brake) this.v=Math.max(this.v,Math.min(3.2,this.v+6*dt));
    }
    this.v=clamp(this.v,I.brake?-2.5:-4,this.boosting?20:18);
    const sp=Math.abs(this.v), turn=(sp<2.5?sp/2.5*2.3:2.3-Math.min(1.15,(sp-2.5)*.085))*(this.air?.45:1); this.h+=this.steer*turn*dt*(this.v<0?-1:1);
    const nx=this.x+Math.sin(this.h)*this.v*dt, nz=this.z-Math.cos(this.h)*this.v*dt; const p={x:clamp(nx,14,w.W-14),z:clamp(nz,14,w.H-14)};
    const hit=w.collide(p,.55);
    if(hit){ const dot=(Math.sin(this.h)*hit.x-Math.cos(this.h)*hit.z)*Math.sign(this.v||1); if(dot<-.12){
        if(dot<-.72&&sp>5.5){ this.v=-Math.min(3.5,sp*.35); this.bonk=1; ev.push('bonk'); } else this.v*=1-Math.min(.9,-dot*3.2*dt*4);
        const s=(hit.x*-Math.cos(this.h)-hit.z*Math.sin(this.h)); this.h+=(s>=0?-1:1)*-dot*2.4*dt*(sp<1?2:1); } }
    const oldy=this.y; this.x=p.x; this.z=p.z; const gy=w.height(p.x,p.z);
    if(!this.air&&gy-this.y>.75&&sp>1){ this.v*=-.3; ev.push('bonk'); }
    if(this.air){ this.vy-=G*dt; this.y+=this.vy*dt; this.airTime+=dt; if(this.y<=gy){ if(this.airTime>.45) ev.push(this.airTime>.95?'bigair':'land'); this.lastAir=this.airTime; this.y=gy; this.air=false; this.vy=0; this.squash=Math.min(1,this.airTime); } }
    else { const want=(gy-oldy)/dt; if(I.hop){ this.vy=Math.max(0,this.gvy||0)*.6+5.6; this.air=true; this.airTime=0; this.y+=this.vy*dt; ev.push('hop'); } else if((this.gvy||0)-want>2.6&&sp>5){ this.vy=want<-9?this.gvy*1.6+1.6:Math.min(9,this.gvy); this.air=true; this.airTime=0; this.y+=this.vy*dt; } else { this.y=gy; this.gvy=clamp(want,-14,11); } }
    this.bonk=Math.max(0,this.bonk-dt*2.5); this.squash=Math.max(0,(this.squash||0)-dt*4);
    this.pitch+=((this.air?clamp(this.vy*.05,-.4,.4):Math.atan(slope))-this.pitch)*Math.min(1,dt*9); this.lean+=(-this.steer*Math.min(.52,sp*.045)-this.lean)*Math.min(1,dt*8);
    this.crank+=((I.go||this.boosting)&&!I.brake?this.v*1.15:0)*dt;
    // remember a safe place; rescue from the sea or from inside a building
    this.inB=sf===S.BLDG&&!this.air&&w.inside(this.x,this.z)?(this.inB||0)+dt:0; if(gy<-.6&&!this.air) ev.push('sea'); else if(this.inB>1.2) ev.push('stuck');
    this.tSafe=(this.tSafe||0)+dt; if(this.tSafe>1&&!this.air&&sf!==S.BLDG&&gy>1){ this.tSafe=0; this.safe.push([this.x,this.z,this.h]); if(this.safe.length>6) this.safe.shift(); }
    return ev;
  }
  rescue(){ const s=this.safe[0]??[this.x,this.z,this.h], i=this.w.seeNode(s[0],s[1]); const a=this.w.adj[i][0]??i; this.place(this.w.nX[i],this.w.nZ[i],Math.atan2(this.w.nX[a]-this.w.nX[i],-(this.w.nZ[a]-this.w.nZ[i]))); this.safe=[]; }
}

export class BikeModel {
  constructor(o={}){
    this.root=new T.Group(); this.body=new T.Group(); this.root.add(this.body); this.mats={}; const gh=o.ghost;
    const M=(n,c)=>this.mats[n]??=new T.MeshLambertMaterial({color:c,flatShading:true,...(gh?{transparent:true,opacity:.42,depthWrite:false}:{})});
    M('frame','#ff4d5e'); M('dark','#2b2f3a'); M('tire','#31343d'); M('rim','#e8ecf2'); M('skin','#f0c39c'); M('shirt','#ffd23f'); M('pants','#3b5fc0'); M('hat','#22b8a6'); M('shoe','#ffffff'); M('box','#c98a4b');
    const add=(g,m,p=this.body)=>{ const k=new T.Mesh(g,this.mats[m]); p.add(k); return k; };
    const tube=(a,b,r,m,p)=>{ const A=new T.Vector3(...a),B=new T.Vector3(...b),L=A.distanceTo(B),k=add(new T.CylinderGeometry(r,r,L,6),m,p); k.position.copy(A).lerp(B,.5); k.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize()); return k; };
    // model faces -z ; wheels at z=±.52
    this.wheels=[-.55,.5].map(z=>{ const g=new T.Group(); g.position.set(0,.36,z); add(new T.TorusGeometry(.32,.05,6,18).rotateY(Math.PI/2),'tire',g); for(let i=0;i<4;i++) add(new T.BoxGeometry(.018,.6,.018).rotateX(i*Math.PI/4),'rim',g); this.body.add(g); return g; });
    const bb=[0,.36,.06],seat=[0,.86,.24],head=[0,.86,-.36]; tube(bb,seat,.032,'frame'); tube(bb,head,.036,'frame'); tube(seat,head,.032,'frame'); tube(bb,[0,.36,.5],.024,'frame'); tube(seat,[0,.36,.5],.024,'frame'); tube([0,1.02,-.33],[0,.36,-.55],.03,'frame'); tube([-.27,1.06,-.3],[.27,1.06,-.3],.022,'dark'); add(new T.BoxGeometry(.15,.06,.28),'dark').position.set(0,.9,.27);
    this.box=add(new T.BoxGeometry(.36,.3,.36),'box'); this.box.position.set(0,1,.62); this.box.visible=false; tube([0,.82,.3],[0,.82,.75],.02,'dark');
    const R=this.rider=new T.Group(); this.body.add(R); const torso=add(new T.CapsuleGeometry(.15,.28,3,8),'shirt',R); torso.position.set(0,1.2,.1); torso.rotation.x=-.5; const hd=this.head=new T.Group(); hd.position.set(0,1.58,-.08); R.add(hd); add(new T.SphereGeometry(.16,10,8),'skin',hd); const hel=add(new T.SphereGeometry(.19,10,6,0,7,0,1.65),'hat',hd); hel.position.y=.03; hel.scale.z=1.15; this.hats=new T.Group(); hd.add(this.hats);
    for(const x of[-.05,.05]) add(new T.SphereGeometry(.022,6,4),'dark',hd).position.set(x,-.01,-.155);
    for(const s of[-1,1]) { tube([s*.14,1.33,.0],[s*.24,1.08,-.29],.045,'shirt',R); add(new T.SphereGeometry(.05,6,5),'skin',R).position.set(s*.25,1.07,-.3); }
    this.legs=[-1,1].map(s=>({s,a:add(new T.CylinderGeometry(.06,.07,1,6),'pants',R),b:add(new T.CylinderGeometry(.045,.055,1,6),'pants',R),f:add(new T.BoxGeometry(.09,.07,.2),'shoe',R)}));
    this.wheels.forEach(w=>fuse(w)); fuse(this.body,[this.box]); fuse(hd); fuse(R,this.legs.flatMap(l=>[l.a,l.b,l.f]));
    if(!gh){ const sh=new T.Mesh(new T.CircleGeometry(.62,18).rotateX(-Math.PI/2).scale(.55,1,1.35),new T.MeshBasicMaterial({color:'#12203a',transparent:true,opacity:.33,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4})); this.shadow=sh; }
    this.up=new T.Vector3(0,1,0); this.va=new T.Vector3(); this.vb=new T.Vector3();
  }
  limb(m,a,b){ this.va.subVectors(b,a); const L=this.va.length(); m.position.addVectors(a,b).multiplyScalar(.5); m.scale.y=L; m.quaternion.setFromUnitVectors(this.up,this.va.normalize()); }
  style({frame,shirt,hat}){ if(frame) this.mats.frame.color.set(frame); if(shirt) this.mats.shirt.color.set(shirt); this.setHat(hat); }
  setHat(h='helmet'){ this.hats.clear(); const a=(g,c,x,y,z)=>{ const m=new T.Mesh(g,new T.MeshLambertMaterial({color:c,flatShading:true})); m.position.set(x,y,z); this.hats.add(m); return m; };
    if(h==='ears') for(const s of[-1,1]) a(new T.ConeGeometry(.075,.17,4),'#ff9ebd',s*.1,.24,0);
    if(h==='crown'){ a(new T.CylinderGeometry(.15,.13,.09,8,1,true),'#ffc928',0,.23,0).material.side=T.DoubleSide; for(let i=0;i<5;i++) a(new T.ConeGeometry(.035,.09,4),'#ffc928',Math.sin(i*1.257)*.14,.31,Math.cos(i*1.257)*.14); }
    if(h==='prop'){ a(new T.CylinderGeometry(.012,.012,.12,5),'#333',0,.27,0); this.prop=a(new T.BoxGeometry(.42,.015,.06),'#ff5a4d',0,.33,0); } else this.prop=null;
    if(h==='dino') for(let i=0;i<5;i++) a(new T.ConeGeometry(.045,.13,4),'#6ddc5a',0,.21-Math.abs(i-1.5)*.03,-.12+i*.08);
    if(h==='tree'){ a(new T.ConeGeometry(.16,.2,7),'#2f9e4f',0,.3,0); a(new T.ConeGeometry(.11,.18,7),'#3db560',0,.43,0); } }
  pose(b,dt,world){
    const r=this.root; r.position.set(b.x,b.y,b.z); r.rotation.set(0,0,0); r.rotateY(-b.h); r.rotateX(b.pitch||0); r.rotateZ(b.lean||0); const q=b.squash||0; this.body.scale.y=1-q*.16;
    this.wheels.forEach(w=>w.rotation.x-=b.v*dt/.36); const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3();
    for(const l of this.legs){ const t=(b.crank||0)*.9+(l.s>0?Math.PI:0); A.set(l.s*.09,.97,.2); C.set(l.s*.11,.4+Math.cos(t)*.13,.06-Math.sin(t)*.13); B.addVectors(A,C).multiplyScalar(.5); B.z-=.2; B.y+=.1; this.limb(l.a,A,B); this.limb(l.b,B,C); l.f.position.copy(C); l.f.position.z-=.04; }
    this.rider.position.y=(b.air?.1:0)+(b.boosting?.05:0); this.rider.rotation.x=b.boosting?-.1:0; this.head.rotation.y=-(b.steer||0)*.4; if(this.prop) this.prop.rotation.y+=dt*(3+Math.abs(b.v)*2);
    if(this.shadow&&world){ const g=world.height(b.x,b.z),k=Math.max(.4,1-(b.y-g)*.15); this.shadow.position.set(b.x,g+.05,b.z); this.shadow.rotation.set(0,-b.h,0); this.shadow.scale.setScalar(k); }
  }
}
