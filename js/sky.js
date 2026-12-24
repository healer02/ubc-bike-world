// Slow changes of light and weather: bright day, golden hour, evening with lit windows, and now and then some rain.
import * as T from '../vendor/three.module.min.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const MOOD={
  day:{sun:1,hemi:1,sc:'#fff3d6',hc:'#eaf6ff',top:'#5b9fd6',hor:'#dcebf3',amt:0,fog:'#cfdfe8',fa:0,night:0,wet:0,rain:0},
  gold:{sun:1.06,hemi:.9,sc:'#ffd0a0',hc:'#f3ecff',top:'#6d8ac0',hor:'#ffc286',amt:.8,fog:'#efcfa9',fa:.6,night:.3,wet:0,rain:0},
  eve:{sun:.42,hemi:.66,sc:'#aebcff',hc:'#93a7e2',top:'#1c2c5e',hor:'#8a74a8',amt:.94,fog:'#58608e',fa:.86,night:1,wet:0,rain:0},
  rain:{sun:.42,hemi:.94,sc:'#e6eef5',hc:'#d3dde6',top:'#7f8f9d',hor:'#bcc6cd',amt:.9,fog:'#b0bbc3',fa:.8,night:.18,wet:1,rain:1}};
const N=520;
export class Sky{
  constructor(W,scene,{env,onEnv,small}){
    this.W=W; this.scene=scene; this.onEnv=onEnv; this.now={...MOOD.day}; for(const k of['sc','hc','top','hor','fog']) this.now[k]=new T.Color(MOOD.day[k]); this.name='day'; this.left=150; this.i=0; this.envAt=0; this.on=true; this.u={uTop:{value:this.now.top},uHor:{value:this.now.hor},uAmt:{value:0},uStar:{value:0}};
    W.sky.material.onBeforeCompile=s=>{ Object.assign(s.uniforms,this.u); s.fragmentShader='uniform vec3 uTop,uHor; uniform float uAmt,uStar;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      { float up=clamp((vMapUv.y-.16)/.72,0.,1.); vec3 c=mix(uHor,uTop,pow(up,.7)); float cl=clamp((dot(diffuseColor.rgb,vec3(.33))-.55)*1.7,0.,1.)*smoothstep(.2,.45,vMapUv.y); c=mix(c,mix(uHor*1.12,uTop*1.5,.35),cl*.45); vec2 g=vMapUv*vec2(420.,105.),f=fract(g)-.5; float h=fract(sin(dot(floor(g),vec2(12.99,78.23)))*43758.5); c+=vec3(1.,.97,.88)*step(.975,h)*smoothstep(.16,.02,length(f))*uStar*smoothstep(.35,.6,vMapUv.y)*(1.-cl); diffuseColor.rgb=mix(diffuseColor.rgb,c,uAmt*(vMapUv.y>.165?1.:.92)); }`); }; W.sky.material.needsUpdate=true;
    const n=small?300:N,P=new Float32Array(n*6),S=new Float32Array(n*2); for(let i=0;i<n;i++){ const x=Math.random()*36,y=Math.random()*18,z=Math.random()*36; P.set([x,y,z,x,y,z],i*6); S[i*2+1]=1; } const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(P,3)); g.setAttribute('e',new T.BufferAttribute(S,1));
    this.ru={t:{value:0},a:{value:0},c:{value:new T.Vector3()}}; this.rain=new T.LineSegments(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:this.ru,vertexShader:'attribute float e; uniform float t; uniform vec3 c; varying float a2; void main(){ vec3 p=position; p.y=mod(p.y-t*17.,18.); p.x=mod(p.x-c.x,36.)-18.; p.z=mod(p.z-c.z,36.)-18.; vec3 w=vec3(c.x+p.x+p.y*.05,c.y-7.+p.y+e*.62,c.z+p.z); a2=smoothstep(.8,3.5,length(p.xz)); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',fragmentShader:'uniform float a; varying float a2; void main(){ gl_FragColor=vec4(.86,.92,.98,.34*a*a2); }'})); this.rain.frustumCulled=false; this.rain.visible=false; scene.add(this.rain);
    // a pool of light in front of the bike in the evening
    const c=document.createElement('canvas'); c.width=64; c.height=128; const q=c.getContext('2d'),r=q.createRadialGradient(32,35,1,32,35,31); r.addColorStop(0,'#fff'); r.addColorStop(.5,'#777'); r.addColorStop(1,'#000'); q.fillStyle='#000'; q.fillRect(0,0,64,128); q.scale(1,1.8); q.fillStyle=r; q.fillRect(0,0,64,71); const tx=new T.CanvasTexture(c); this.lamp=new T.Mesh(new T.PlaneGeometry(3.6,7.5,4,8).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:tx,color:'#ffdf9e',transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6})); this.lamp.frustumCulled=false; this.lamp.visible=false; this.lp=this.lamp.geometry.attributes.position.array.slice(); scene.add(this.lamp);
  }
  go(name,secs){ this.name=name; this.left=secs; }
  next(){ const L=['day','gold','eve','gold'],T2=[190,55,130,40]; if(this.name==='day'&&Math.random()<.33&&!this.wasRain){ this.wasRain=true; return this.go('rain',75); } if(this.name==='rain') return this.go('day',120); this.wasRain=false; this.i=(this.i+1)%4; this.go(L[this.i],T2[this.i]); }
  reset(){ this.i=0; this.go('day',150); }
  get night(){ return this.now.night; } get wet(){ return this.now.wet; }
  step(dt,bike,cam,riding,time,snap=false){
    if(this.on&&dt>0){ this.left-=dt; if(this.left<=0) this.next(); } else if(!this.on&&this.name!=='day') this.reset(); const m=MOOD[this.name],n=this.now,k=snap?1:Math.min(1,dt*.16); for(const q in m) if(n[q].isColor) n[q].lerp(this.tc??=new T.Color(),0).lerp(this.tc.set(m[q]),k); else n[q]+=(m[q]-n[q])*k; if(this.name==='day'&&n.amt<.012) n.amt=0;
    const W=this.W,p=W.pal; W.sun.intensity=p.sun*n.sun; W.sun.color.copy(n.sc); W.hemi.intensity=1.75*n.hemi; W.hemi.color.copy(n.hc); W.scene.fog.color.set(p.fog).lerp(n.fog,n.fa); this.u.uAmt.value=n.amt; this.u.uStar.value=clamp(n.night*1.6-.7,0,1); W.scene.background.set(p.sky[0]).lerp(n.top,n.amt);
    const e=W.earth.uni; e.uWet.value=n.wet; e.uSky.value.set(p.sky[1]).lerp(n.hor,n.amt); const u=W.realMat?.userData.uni; if(u){ u.uZen.value.set(p.sky[0]).lerp(n.top,n.amt); u.uHor.value.set(p.sky[1]).lerp(n.hor,n.amt); u.uNight.value=clamp(n.night*1.25-.2,0,1); }
    if(Math.abs(n.amt*(1+n.night)-this.envAt)>.42||snap||n.amt===0&&this.envAt){ this.envAt=n.amt*(1+n.night); const z=new T.Color(p.sky[0]).lerp(n.top,n.amt).multiplyScalar(1-n.night*.25),h=new T.Color(p.sky[1]).lerp(n.hor,n.amt).multiplyScalar(1-n.night*.3); this.onEnv(['#'+z.getHexString(),'#'+h.getHexString()]); }
    this.rain.visible=n.rain>.04; if(this.rain.visible){ this.ru.t.value=time; this.ru.a.value=n.rain; this.ru.c.value.copy(cam.position); }
    this.lamp.visible=riding&&n.night>.25; if(this.lamp.visible){ this.lamp.material.opacity=.55*n.night; const a=this.lamp.geometry.attributes.position,s=Math.sin(bike.h),c=Math.cos(bike.h); for(let i=0;i<a.count;i++){ const x=this.lp[i*3],z=this.lp[i*3+2]-4.7,X=bike.x+x*c-z*s,Z=bike.z+x*s+z*c; a.setXYZ(i,X,W.height(X,Z)+.05,Z); } a.needsUpdate=true; }
  }
}
