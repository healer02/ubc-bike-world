// All sound is made in code, so there are no audio files to load.
let ctx=null,out=null,musicOn=true,soundOn=true,timer=0,step=0,windGain=null;
export function wake(){ if(!ctx){ const A=self.AudioContext||self.webkitAudioContext; if(!A) return; try{ ctx=new A(); }catch{ return; } out=ctx.createGain(); out.gain.value=.5; out.connect(ctx.destination);
    const n=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=n.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; const s=ctx.createBufferSource(); s.buffer=n; s.loop=true; const f=ctx.createBiquadFilter(); f.type='bandpass'; f.frequency.value=700; f.Q.value=.6; windGain=ctx.createGain(); windGain.gain.value=0; s.connect(f).connect(windGain).connect(out); s.start(); timer=setInterval(tick,140); }
  if(ctx.state==='suspended') ctx.resume().catch(()=>{}); }
export const setSound=v=>{ soundOn=v; if(!v&&windGain) windGain.gain.value=0; }, setMusic=v=>{ musicOn=v; };
export function sleep(){ ctx?.suspend?.().catch(()=>{}); }
function note(f,t=0,d=.18,type='sine',v=.25,to=0){ if(!ctx) return; const o=ctx.createOscillator(),g=ctx.createGain(),a=ctx.currentTime+t; o.type=type; o.frequency.setValueAtTime(f,a); if(to) o.frequency.exponentialRampToValueAtTime(to,a+d); g.gain.setValueAtTime(0,a); g.gain.linearRampToValueAtTime(v,a+.012); g.gain.exponentialRampToValueAtTime(.001,a+d); o.connect(g).connect(out); o.start(a); o.stop(a+d+.02); }
let combo=0,last=0;
export function sfx(n){ if(!soundOn||!ctx) return; const t=performance.now();
  if(n==='acorn'){ combo=t-last<900?Math.min(combo+1,12):0; last=t; const f=660*2**([0,2,4,7,9,12,14,16,19,21,24,26,28][combo]/12); note(f,0,.12,'triangle',.28); note(f*1.5,.05,.14,'triangle',.16); }
  if(n==='hop') note(260,0,.2,'sine',.25,620); if(n==='land') note(150,0,.12,'triangle',.3,70); if(n==='bonk'){ note(180,0,.22,'square',.14,60); note(420,.02,.1,'triangle',.18,200); }
  if(n==='bell'){ for(const k of[0,.17]){ note(1568,k,.5,'sine',.2); note(3136,k,.3,'sine',.08); } } if(n==='splash') for(let i=0;i<7;i++) note(900-i*90,i*.035,.13,'sine',.15,200);
  if(n==='win') [523,659,784,1047,784,1047].forEach((f,i)=>note(f,i*.11,.3,'triangle',.26)); if(n==='find') [392,523,659,988].forEach((f,i)=>note(f,i*.09,.4,'sine',.26)); if(n==='gate'){ note(784,0,.12,'triangle',.25); note(1175,.08,.2,'triangle',.25); }
  if(n==='duck') for(const k of[0,.19]){ note(520,k,.13,'sawtooth',.13,300); note(1040,k,.1,'square',.04,620); }
  if(n==='horn'){ for(const f of[311,392,466]) note(f,0,.55,'sawtooth',.06); }
  if(n==='roar'){ note(170,0,.75,'sawtooth',.2,55); note(110,.05,.8,'square',.1,42); note(240,.1,.4,'sawtooth',.08,90); }
  if(n==='magic') [1047,1319,1568,2093,2637,3136].forEach((f,i)=>note(f,i*.055,.35,'sine',.13));
  if(n==='moo'){ note(160,0,.9,'sawtooth',.13,118); note(320,.05,.8,'triangle',.12,236); }
  if(n==='train'){ for(const k of[0,.42]) for(const f of[370,466,554]) note(f,k,.34,'triangle',.11); }
  if(n==='leaf') for(let i=0;i<5;i++) note(2200+Math.random()*2600,i*.028,.05,'triangle',.035,900);
  if(n==='toot') for(const k of[0,.2]) note(494,k,.13,'triangle',.2); if(n==='busbeep') for(const k of[0,.24]) note(349,k,.18,'triangle',.22);
  if(n==='meow'){ note(620,0,.16,'triangle',.16,900); note(900,.13,.34,'triangle',.17,520); note(1800,.13,.28,'sine',.03,1040); } if(n==='chatter') for(let i=0;i<6;i++) note(760+Math.random()*320,i*.055,.045,'square',.045,520); if(n==='dig') note(190,0,.09,'triangle',.2,80); if(n==='step') note(120,0,.05,'triangle',.05,70);
  if(n==='count') note(440,0,.2,'square',.1); if(n==='go') note(880,0,.45,'square',.12); if(n==='tap') note(600,0,.06,'triangle',.16); if(n==='lose') [392,330,262].forEach((f,i)=>note(f,i*.16,.28,'triangle',.22)); if(n==='boost') note(200,0,.4,'sawtooth',.07,700); }
export function wind(v){ if(windGain&&soundOn) windGain.gain.setTargetAtTime(Math.max(0,(v-5)/18)*.16,ctx.currentTime,.2); }
// soft wandering tune on a five-note scale
const CH=[[261.6,329.6,392],[220,261.6,329.6],[174.6,220,261.6],[196,246.9,293.7]],P=[523.3,587.3,659.3,784,880,1046.5]; let mel=2;
function tick(){ if(!musicOn||!ctx||ctx.state!=='running') return; const s=step++%64,c=CH[s>>4]; if(s%16===0) note(c[0]/2,0,1.5,'sine',.13); if(s%4===2) note(c[(s>>2)%3],0,.35,'sine',.055); if(s%2===0&&Math.random()<.42){ mel=Math.max(0,Math.min(5,mel+Math.floor(Math.random()*3)-1)); note(P[mel],0,.4,'triangle',.05); } }
export function say(text){ try{ const S=self.speechSynthesis; if(!S) return; S.cancel(); const u=new SpeechSynthesisUtterance(text); u.lang='en-CA'; u.rate=.95; u.pitch=1.1; S.speak(u); }catch{} }
