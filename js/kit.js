// Small modelling kit: piles many coloured shapes into one smooth mesh, so phones have little to draw.
import * as T from '../vendor/three.module.min.js';
const X=new T.Matrix4(),W=new T.Matrix4(),N=new T.Matrix3(),v=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),s=new T.Vector3(),UP=new T.Vector3(0,1,0),c=new T.Color(),cache=new Map();
const memo=(k,f)=>{ let g=cache.get(k); if(!g){ g=f(); g=g.index?g.toNonIndexed():g; cache.set(k,g); } return g; };

export class Kit{
  constructor(){ this.P=[]; this.N=[]; this.C=[]; this.X=[]; this.base=new T.Matrix4(); }
  at(x,y,z,ry=0,k=1){ this.base.compose(v.set(x,y,z),q.setFromAxisAngle(UP,ry),s.setScalar(k)); return this; }
  add(g,col,o={}){                       // o: p position, r rotation, s scale, q quaternion, t [slot,limb]
    if(g.index) g=g.toNonIndexed(); const P=o.p??[0,0,0],S=o.s??1; X.compose(v.set(...P),o.q??q.setFromEuler(e.set(...(o.r??[0,0,0]))),typeof S==='number'?s.setScalar(S):s.set(...S)); W.multiplyMatrices(this.base,X); N.getNormalMatrix(W); const gc=col==null?g.attributes.color:null; c.set(col??'#ffffff'); const a=g.attributes.position,b=g.attributes.normal,[t0,t1]=o.t??[0,0];
    for(let i=0;i<a.count;i++){ v.fromBufferAttribute(a,i).applyMatrix4(W); this.P.push(v.x,v.y,v.z); v.fromBufferAttribute(b,i).applyMatrix3(N).normalize(); this.N.push(v.x,v.y,v.z); if(gc) this.C.push(gc.getX(i),gc.getY(i),gc.getZ(i)); else this.C.push(c.r,c.g,c.b); this.X.push(t0,t1); } return this; }
  box(w,h,d,col,x,y,z,o={}){ return this.add(memo('box',()=>new T.BoxGeometry(1,1,1)),col,{...o,p:[x,y,z],s:[w,h,d]}); }
  ball(r,col,x,y,z,o={}){ const S=o.s??[1,1,1],n=o.n??14; return this.add(memo('ball'+n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.7))),col,{...o,p:[x,y,z],s:[r*S[0],r*S[1],r*S[2]]}); }
  sup(w,h,d,col,x,y,z,o={}){ const k=o.e??.55,n=o.n??20; return this.add(memo('sup'+k+','+n,()=>{ const g=new T.SphereGeometry(1,n,Math.ceil(n*.7)),a=g.attributes.position,f=t=>Math.sign(t)*Math.abs(t)**k; for(let i=0;i<a.count;i++) a.setXYZ(i,f(a.getX(i)),f(a.getY(i)),f(a.getZ(i))); g.computeVertexNormals(); return g; }),col,{...o,p:[x,y,z],s:[w/2,h/2,d/2]}); }   // soft-cornered block
  cyl(r0,r1,h,col,x,y,z,o={}){ const n=o.n??14,k=r0?r1/r0:0; return this.add(memo(`cyl${n},${k.toFixed(3)},${!!o.open}`,()=>new T.CylinderGeometry(k,1,1,n,1,!!o.open)),col,{...o,p:[x,y,z],s:[r0||.001,h,r0||.001]}); }
  tube(a,b,r,col,o={}){ const A=new T.Vector3(...a),B=new T.Vector3(...b),L=A.distanceTo(B),n=o.n??10; return this.add(memo('tube'+n,()=>new T.CylinderGeometry(1,1,1,n,1,true)),col,{...o,p:A.clone().lerp(B,.5).toArray(),q:new T.Quaternion().setFromUnitVectors(UP,B.sub(A).normalize()),s:[r,L,r]}); }
  ring(R,r,col,x,y,z,o={}){ const n=o.n??32,m=o.m??8,arc=o.arc??Math.PI*2; return this.add(memo(`ring${n},${m},${arc.toFixed(3)},${(r/R).toFixed(4)}`,()=>new T.TorusGeometry(1,r/R,m,n,arc)),col,{...o,p:[x,y,z],s:R}); }
  limb(a,b,r0,r1,col,o={}){ const A=new T.Vector3(...a),B=new T.Vector3(...b),L=A.distanceTo(B); return this.add(limbGeo(L,r0,r1,o.n),col,{...o,p:a,q:new T.Quaternion().setFromUnitVectors(UP,B.sub(A).normalize())}); }
  mesh(mat,extra){ const g=this.geo(extra); return new T.Mesh(g,mat); }
  geo(extra){ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(this.P,3)); g.setAttribute('normal',new T.Float32BufferAttribute(this.N,3)); g.setAttribute('color',new T.Float32BufferAttribute(this.C,3)); if(extra) g.setAttribute('aX',new T.Float32BufferAttribute(this.X,2)); return g; }
  get empty(){ return !this.P.length; }
}
// a rounded, tapering limb from the origin up to length L
export function limbGeo(L,r0,r1,n=12){ const p=[]; for(let i=0;i<=4;i++){ const a=-Math.PI/2+i/4*Math.PI/2; p.push(new T.Vector2(Math.max(1e-4,Math.cos(a)*r0),Math.sin(a)*r0)); } for(let i=0;i<=4;i++){ const a=i/4*Math.PI/2; p.push(new T.Vector2(Math.max(1e-4,Math.cos(a)*r1),L+Math.sin(a)*r1)); } return new T.LatheGeometry(p,n); }
// a body lofted through oval rings: [height, half width, half depth, forward shift]
export function loft(rings,n=20,close=true){ const P=[],I=[],R=close?[[rings[0][0]-.012,.001,.001,rings[0][3]??0],...rings,[rings.at(-1)[0]+.012,.001,.001,rings.at(-1)[3]??0]]:rings; R.forEach(([y,w,d,f=0])=>{ for(let i=0;i<n;i++){ const a=i/n*Math.PI*2,k=(t)=>Math.sign(t)*Math.abs(t)**.86; P.push(k(Math.cos(a))*w,y,k(Math.sin(a))*d-f); } }); for(let j=0;j<R.length-1;j++) for(let i=0;i<n;i++){ const a=j*n+i,b=j*n+(i+1)%n; I.push(a,a+n,b,b,a+n,b+n); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals(); return g; }
