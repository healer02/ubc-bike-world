// All sound is made in code, so there are no audio files to load.
let ctx=null,out=null,musicOn=true,soundOn=true,timer=0,step=0,windGain=null,rainF,rainG=null,waterF,waterG=null,amb={water:0,rain:0,birds:0,night:0,market:0,mood:'calm'};
// the place you are in: fountain, rain, birds by day, crickets at night, bells at the market
export function around(o){ Object.assign(amb,o); if(!ctx||!rainG) return; const k=soundOn?1:0; rainG.gain.setTargetAtTime(amb.rain*.075*k,ctx.currentTime,.6); waterG.gain.setTargetAtTime(amb.water*.11*k,ctx.currentTime,.4); }
export function wake(){ if(!ctx){ const A=self.AudioContext||self.webkitAudioContext; if(!A) return; try{ ctx=new A(); }catch{ return; } out=ctx.createGain(); out.gain.value=.5; out.connect(ctx.destination);
    const n=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=n.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; const s=ctx.createBufferSource(); s.buffer=n; s.loop=true; const f=ctx.createBiquadFilter(); f.type='bandpass'; f.frequency.value=700; f.Q.value=.6; windGain=ctx.createGain(); windGain.gain.value=0; s.connect(f).connect(windGain).connect(out); s.start(); s.connect(rainF=ctx.createBiquadFilter()); rainF.type='highpass'; rainF.frequency.value=2600; rainF.connect(rainG=ctx.createGain()).connect(out); rainG.gain.value=0; s.connect(waterF=ctx.createBiquadFilter()); waterF.type='bandpass'; waterF.frequency.value=1500; waterF.Q.value=.8; waterF.connect(waterG=ctx.createGain()).connect(out); waterG.gain.value=0; timer=setInterval(tick,140); }
  if(ctx.state==='suspended') ctx.resume().catch(()=>{}); }
export const setSound=v=>{ soundOn=v; if(!v&&windGain) windGain.gain.value=0; }, setMusic=v=>{ musicOn=v; };
export function sleep(){ ctx?.suspend?.().catch(()=>{}); }
function note(f,t=0,d=.18,type='sine',v=.25,to=0){ if(!ctx) return; const o=ctx.createOscillator(),g=ctx.createGain(),a=ctx.currentTime+t; o.type=type; o.frequency.setValueAtTime(f,a); if(to) o.frequency.exponentialRampToValueAtTime(to,a+d); g.gain.setValueAtTime(0,a); g.gain.linearRampToValueAtTime(v,a+.012); g.gain.exponentialRampToValueAtTime(.001,a+d); o.connect(g).connect(out); o.start(a); o.stop(a+d+.02); }
let combo=0,last=0;
export function sfx(n){ if(!soundOn||!ctx) return; const t=performance.now();
  if(n==='acorn'){ combo=t-last<900?Math.min(combo+1,12):0; last=t; const f=660*2**([0,2,4,7,9,12,14,16,19,21,24,26,28][combo]/12); note(f,0,.12,'triangle',.28); note(f*1.5,.05,.14,'triangle',.16); }
  if(n==='hop') note(260,0,.2,'sine',.25,620); if(n==='land') note(150,0,.12,'triangle',.3,70); if(n==='bonk'){ note(180,0,.22,'square',.14,60); note(420,.02,.1,'triangle',.18,200); }
  if(n==='bell'){ for(const k of[0,.17]){ note(1568,k,.5,'sine',.2); note(3136,k,.3,'sine',.08); } } if(n==='splash') for(let i=0;i<7;i++) note(900-i*90,i*.035,.13,'sine',.15,200);
  if(n==='bark') for(const k of[0,.2]) note(430,k,.12,'sawtooth',.10,240); if(n==='curb'){ note(135,0,.07,'triangle',.22,75); note(110,.07,.07,'triangle',.16,65); } if(n==='kick'){ note(300,.62,.05,'square',.05,180); note(140,.68,.09,'triangle',.2,80); }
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
  if(n==='swim'){ note(520,0,.16,'sine',.035,240); note(300,.05,.18,'triangle',.03,150); } if(n==='caw') for(const k of[0,.26,.5]){ note(620+Math.random()*60,k,.17,'sawtooth',.035,430); note(1240,k,.12,'square',.010,860); } if(n==='honk') for(const k of[0,.24]){ note(330,k,.10,'sawtooth',.045,470); note(470,k+.09,.13,'sawtooth',.045,360); } if(n==='gull') for(const k of[0,.3,.55]) note(1050,k,.24,'triangle',.06,640); if(n==='chirp') for(let i=0;i<5;i++) note(2300+Math.random()*300,i*.075,.05,'square',.014,1500);
  if(n==='gift'){ note(1320,0,.16,'triangle',.1); note(1980,.05,.2,'sine',.07); } if(n==='sleigh') for(let i=0;i<14;i++){ note(4200+(i%3)*380,i*.13,.09,'sine',.05); note(5300,i*.13+.02,.06,'triangle',.03); } if(n==='firework'){ note(95,.35,.35,'triangle',.10,42); for(let i=0;i<7;i++) note(1400+Math.random()*2600,.5+i*.05,.05,'sine',.012); }
  if(n==='count') note(440,0,.2,'square',.1); if(n==='go') note(880,0,.45,'square',.12); if(n==='tap') note(600,0,.06,'triangle',.16); if(n==='lose') [392,330,262].forEach((f,i)=>note(f,i*.16,.28,'triangle',.22)); if(n==='boost') note(200,0,.4,'sawtooth',.07,700); }
export function wind(v){ if(windGain&&soundOn) windGain.gain.setTargetAtTime(Math.max(0,(v-5)/18)*.16,ctx.currentTime,.2); }
// soft wandering tune on a five-note scale
const CH=[[261.6,329.6,392],[220,261.6,329.6],[174.6,220,261.6],[196,246.9,293.7]],P=[523.3,587.3,659.3,784,880,1046.5]; let mel=2;
const JOY=[784,784,784,0,784,784,784,0,784,1175,988,880,784,0,0,0,880,880,880,0,784,784,784,0,988,880,880,988,880,0,1175,0];   // our own little sleigh-bell pattern
function tick(){ if(!ctx||ctx.state!=='running') return; if(soundOn){ if(amb.birds>.2&&Math.random()<.018*amb.birds){ const f=2300+Math.random()*1700,n=2+Math.random()*4|0; for(let i=0;i<n;i++) note(f*(1+.12*Math.random()),i*.11,.075,'sine',.028,f*(.8+Math.random()*.5)); } if(amb.birds>.2&&Math.random()<.0025) for(let i=0;i<3;i++) note(620,i*.26,.17,'sawtooth',.018,470); if(amb.night>.5&&step%5===0) for(let i=0;i<3;i++) note(4300,i*.045,.03,'sine',.012*amb.night); }
  if(!musicOn){ step++; return; } const fast=amb.mood==='fast'; if(fast){ const q=step%32,b=[110,110,131,98][q>>3]; if(q%4===0) note(b,0,.16,'triangle',.17); if(q%4===2) note(b*2,0,.1,'square',.025); if(q%2===1&&Math.random()<.5) note(P[(q*3+(q>>3))%6],0,.12,'triangle',.05); step++; return; }
  if(amb.market>.3){ const f=JOY[(step>>1)%32]; if(step%2===0&&f){ note(f,0,.5,'sine',.05*amb.market); note(f*2.01,0,.35,'sine',.022*amb.market); } if(step%4===0) note(6200,0,.05,'square',.007*amb.market); step++; return; }
  const s=step++%64,c=CH[s>>4]; if(s%16===0) note(c[0]/2,0,1.5,'sine',.13); if(s%4===2) note(c[(s>>2)%3],0,.35,'sine',.055); if(s%2===0&&Math.random()<.42){ mel=Math.max(0,Math.min(5,mel+Math.floor(Math.random()*3)-1)); note(P[mel],0,.4,'triangle',.05); } }
export function say(text){ try{ const S=self.speechSynthesis; if(!S) return; S.cancel(); const u=new SpeechSynthesisUtterance(text); u.lang='en-CA'; u.rate=.95; u.pitch=1.1; S.speak(u); }catch{} }
