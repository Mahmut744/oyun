// Bütün sesler çalışma anında sentezlenir; hazır ses dosyası yoktur.
import {RNG,clamp} from './util.js';
let C,master,sfx,mus,amb,noiseB,pluckB,verb;export const A={on:false,voice:true,station:1};
const nt=n=>440*2**((n-69)/12);
export function init(){if(C){C.resume();return}C=new(window.AudioContext||window.webkitAudioContext)();const comp=C.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;master=C.createGain();master.gain.value=A.vol??.8;master.connect(comp).connect(C.destination);
  sfx=C.createGain();mus=C.createGain();amb=C.createGain();mus.gain.value=0;for(const g of[sfx,mus,amb])g.connect(master);
  const L=C.sampleRate*2;noiseB=C.createBuffer(1,L,C.sampleRate);const d=noiseB.getChannelData(0);for(let i=0;i<L;i++)d[i]=Math.random()*2-1;
  // yankı
  verb=C.createConvolver();const ib=C.createBuffer(2,C.sampleRate*1.6,C.sampleRate);for(let c=0;c<2;c++){const q=ib.getChannelData(c);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*(1-i/q.length)**3.2}verb.buffer=ib;const vg=C.createGain();vg.gain.value=.3;verb.connect(vg).connect(master);
  // tel sesi (Karplus-Strong)
  const n=C.sampleRate*1.4|0,per=Math.round(C.sampleRate/220);pluckB=C.createBuffer(1,n,C.sampleRate);const p=pluckB.getChannelData(0);for(let i=0;i<per;i++)p[i]=(Math.random()*2-1);for(let i=per;i<n;i++)p[i]=(p[i-per]*.52+p[Math.max(0,i-per-1)]*.478)*.9985;
  startEngine();startAmb();A.on=true;setInterval(sched,60)}
export const setVol=v=>{A.vol=v;if(master)master.gain.value=v};
const env=(g,t,a,v,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
function osc(type,f,t,a,v,d,out=sfx,f2){const o=C.createOscillator(),g=C.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+a+d);env(g,t,a,v,d);o.connect(g).connect(out);o.start(t);o.stop(t+a+d+.05);return g}
function noise(t,a,v,d,type='bandpass',f=1000,q=1,out=sfx,f2){const s=C.createBufferSource(),b=C.createBiquadFilter(),g=C.createGain();s.buffer=noiseB;s.loop=true;b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+a+d);b.Q.value=q;env(g,t,a,v,d);s.connect(b).connect(g).connect(out);s.start(t,Math.random());s.stop(t+a+d+.05);return g}
let E;function startEngine(){const f=C.createBiquadFilter(),g=C.createGain();f.type='lowpass';f.frequency.value=300;f.Q.value=2;g.gain.value=0;const os=[['sawtooth',1,.34],['square',.5,.3],['sawtooth',2.01,.12]].map(([t,m,v])=>{const o=C.createOscillator(),k=C.createGain();o.type=t;k.gain.value=v;o.connect(k).connect(f);o.start();return[o,m]});
  const lfo=C.createOscillator(),lg=C.createGain(),am=C.createGain();lfo.frequency.value=12;lg.gain.value=.22;lfo.connect(lg).connect(am.gain);lfo.start();f.connect(am).connect(g).connect(sfx);
  const loop=(type,fr,q)=>{const s=C.createBufferSource(),b=C.createBiquadFilter(),h=C.createGain();s.buffer=noiseB;s.loop=true;b.type=type;b.frequency.value=fr;b.Q.value=q;h.gain.value=0;s.connect(b).connect(h).connect(sfx);s.start();return{b,g:h}};
  E={f,g,os,lfo,road:loop('lowpass',500,.5),skid:loop('bandpass',950,5),hiss:loop('highpass',3500,1),rain:loop('highpass',1800,.3),sea:loop('lowpass',420,.6),wind:loop('bandpass',300,.7)}}
const to=(p,v,k=.08)=>p.setTargetAtTime(v,C.currentTime,k);
export function update(s){if(!C)return;const r=s.drive?1:0,rpm=s.rpm;for(const[o,m]of E.os)to(o.frequency,(34+rpm*88)*m,.05);to(E.lfo.frequency,9+rpm*22);to(E.f.frequency,230+rpm*900+s.thr*500);to(E.g.gain,r*(.13+s.thr*.1));
  to(E.road.g.gain,r*clamp(s.sp/22,0,1)*.2);to(E.skid.g.gain,s.skid*.16,.04);to(E.hiss.g.gain,s.hiss*.2,.05);to(E.rain.g.gain,s.rain*.16,.5);const w=.5+.5*Math.sin(C.currentTime*.7);to(E.sea.g.gain,s.sea*(.12+.2*w),.3);to(E.wind.g.gain,.015+s.wind*.1,.3);
  to(mus.gain,s.paused?0:s.drive?.34:.1,.3);
  if(Math.random()<s.dt*.16*s.sea)gull();if(s.night>.5&&Math.random()<s.dt*1.5)cricket();if(s.night<.5&&Math.random()<s.dt*.35)bird()}
function startAmb(){}
function gull(){const t=C.currentTime,n=2+Math.random()*4|0;for(let i=0;i<n;i++){const g=osc('sawtooth',1250+Math.random()*200,t+i*.28,.05,.018,.2,amb,760);g.connect(verb)}}
function bird(){const t=C.currentTime,f=2600+Math.random()*1800;for(let i=0;i<3+Math.random()*4;i++)osc('sine',f*(1+.1*(i%2)),t+i*.09,.01,.018,.06,amb,f*1.25)}
function cricket(){const t=C.currentTime;for(let i=0;i<5;i++)osc('sine',4300,t+i*.045,.008,.009,.02,amb)}
export const S={
  clank(v=1,p=1){if(!C)return;const t=C.currentTime;for(const[f,a,d]of[[412,.5,.9],[1063,.35,.6],[1730,.22,.42],[2571,.16,.3],[3390,.1,.2]])osc('sine',f*p*(1+Math.random()*.02),t,.001,a*.26*v,d*(.5+v*.5)).connect(verb);noise(t,.001,.3*v,.04,'bandpass',2600,1)},
  crash(v=1){if(!C)return;const t=C.currentTime;noise(t,.002,.7*v,.35,'lowpass',1400,1,sfx,200);osc('triangle',110,t,.002,.5*v,.22,sfx,40);S.clank(v*.5,.7)},
  step(){if(!C)return;noise(C.currentTime,.004,.07,.06,'bandpass',700+Math.random()*400,.9)},
  horn(){if(!C)return;const t=C.currentTime;for(const f of[392,494])osc('sawtooth',f,t,.02,.12,.4);},
  horn2(){if(!C)return;const t=C.currentTime;for(const f of[330,415])osc('square',f,t,.02,.04,.25)},
  coin(){if(!C)return;const t=C.currentTime;[76,81,88].forEach((n,i)=>osc('triangle',nt(n),t+i*.07,.004,.2,.25).connect(verb))},
  good(){if(!C)return;const t=C.currentTime;[62,66,69,74].forEach((n,i)=>osc('triangle',nt(n),t+i*.09,.006,.22,.4).connect(verb))},
  bad(){if(!C)return;const t=C.currentTime;[58,55,51].forEach((n,i)=>osc('sawtooth',nt(n),t+i*.14,.01,.1,.2))},
  ui(){if(!C)return;osc('triangle',720,C.currentTime,.002,.1,.05)},
  ring(){if(!C)return;const t=C.currentTime;for(let k=0;k<2;k++)for(let i=0;i<9;i++)osc('square',i%2?1180:960,t+k*.8+i*.045,.003,.045,.04)},
  bell(){if(!C)return;const t=C.currentTime;[79,75].forEach((n,i)=>osc('sine',nt(n),t+i*.38,.004,.3,.8).connect(verb))},
  tick(ok){if(!C)return;osc(ok?'triangle':'square',ok?980:170,C.currentTime,.002,.16,.12);if(ok)noise(C.currentTime,.002,.2,.05,'bandpass',3000,2)},
  hiss(d=.6){if(!C)return;noise(C.currentTime,.02,.28,d,'highpass',3800,.8)},
  rocket(){if(!C)return;noise(C.currentTime,.03,.6,1.9,'bandpass',900,.6,sfx,2600);osc('sawtooth',90,C.currentTime,.05,.16,1.6,sfx,320)},
  boom(v=1){if(!C)return;const t=C.currentTime;noise(t,.002,.6*v,1.1,'lowpass',900,.7,sfx,90).connect(verb);osc('sine',95,t,.002,.6*v,.5,sfx,32)},
  splash(){if(!C)return;noise(C.currentTime,.02,.7,1.2,'lowpass',2600,.5,sfx,300)},
  meow(){if(!C)return;const t=C.currentTime,o=C.createOscillator(),f=C.createBiquadFilter(),g=C.createGain();o.type='sawtooth';f.type='bandpass';f.Q.value=3;o.frequency.setValueAtTime(520,t);o.frequency.linearRampToValueAtTime(760,t+.18);o.frequency.linearRampToValueAtTime(430,t+.6);f.frequency.setValueAtTime(900,t);f.frequency.linearRampToValueAtTime(1800,t+.2);f.frequency.linearRampToValueAtTime(800,t+.6);env(g,t,.08,.3,.5);o.connect(f).connect(g).connect(sfx);o.start(t);o.stop(t+.8)},
  purr(){if(!C)return;const t=C.currentTime;for(let i=0;i<34;i++)noise(t+.5+i*.045,.008,.14,.028,'lowpass',260,1)},
  bark(){if(!C)return;const t=C.currentTime;for(let i=0;i<2;i++){osc('sawtooth',300,t+i*.2,.01,.13,.1,sfx,130);noise(t+i*.2,.01,.14,.09,'bandpass',750,1)}},
  grunt(){if(!C)return;osc('sawtooth',150,C.currentTime,.02,.1,.14,sfx,95)},
  fire(){if(!C)return;noise(C.currentTime,.02,.14,.7,'bandpass',1500,1,sfx,4200)},
  jingle(dist){if(!C)return;// özgün hoparlör ezgisi
    const t=C.currentTime+.02,f=C.createBiquadFilter(),g=C.createGain();f.type='bandpass';f.frequency.value=1500;f.Q.value=.7;g.gain.value=.7;f.connect(g).connect(sfx);g.connect(verb);
    [[74,0],[77,.25],[76,.5],[72,.75],[69,1.25],[72,1.5],[74,1.75],[81,2.25],[79,2.5],[77,2.75],[74,3.25]].forEach(([n,b])=>{osc('triangle',nt(n),t+b*.62,.004,.28,.5,f);osc('sine',nt(n+12),t+b*.62,.004,.1,.3,f)})}};
// Radyo: hicaz doğaçlama üreteci
export const ST=['Radyo kapalı','Mahalle FM 98.7 — Oyun havası','Neon Gece 104.2 — Synth arabesk','Lodos Radyo 91.5 — Ağır sahil'];
const HIC=[0,1,4,5,7,8,10,12,13,16,17,19],R=RNG(Date.now()&0xffff);let nx=0,st=0,ph=4,phr=[],bar=0;
function plk(n,t,v,out=mus){const s=C.createBufferSource(),g=C.createGain();s.buffer=pluckB;s.playbackRate.value=nt(n)/220;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+1.1);s.connect(g).connect(out);g.connect(verb);s.start(t);s.stop(t+1.2)}
const dum=(t,v=.7)=>osc('sine',125,t,.002,v,.22,mus,58),tek=(t,v=.3)=>noise(t,.001,v,.05,'bandpass',2400,2.4,mus);
function phrase(n){phr=[];for(let i=0;i<n;i++){ph=clamp(ph+R.pick([-2,-1,-1,0,1,1,2]),0,HIC.length-1);if(i%8==0&&R()<.5)ph=R.pick([0,4,7]);phr.push(R()<.74?HIC[ph]:null)}phr[n-1]=0}
function sched(){if(!C||C.state!='running')return;const q=A.station,n=C.currentTime;if(!q){nx=0;return}if(nx<n)nx=n+.05;
  while(nx<n+.25){const t=nx;
    if(q==1){// 9/8 (2-2-2-3)
      const s=st%18;if(s==0){if(bar++%2==0||!phr.length)phrase(18)}if([0,8,12].includes(s))dum(t);if([4,6,14,16].includes(s))tek(t,.34);if(s%2&&R()<.35)tek(t,.1);const m=phr[s];if(m!=null&&s%2==0||m!=null&&R()<.4)plk(57+m,t,.5);if([0,4,8,12].includes(s))osc('triangle',nt([33,33,38,34][bar%4]),t,.005,.3,.24,mus);nx+=.088}
    else if(q==2){const s=st%16,rt=[33,34,31,33][(st>>4)%4];if(s==0&&(st>>4)%2==0)phrase(32);if(s%4==0)osc('sine',120,t,.002,.75,.2,mus,42);if(s%8==4)noise(t,.002,.35,.16,'bandpass',1700,.8,mus).connect(verb);if(s%2)noise(t,.001,.07,.03,'highpass',8000,1,mus);const b=osc('sawtooth',nt(rt+(s%4==3?12:0)),t,.005,.12,.13,mus);if(s==0)for(const k of[0,4,7])osc('sawtooth',nt(rt+24+k),t,.4,.028,1.5,mus).connect(verb);const m=phr[st%32];if(m!=null&&s%2==0)osc('square',nt(69+m),t,.02,.055,.28,mus).connect(verb);nx+=.132}
    else{const s=st%16;if(s==0)phrase(16);if(s==0||s==6)dum(t,.5);if(s==4||s==12)tek(t,.22);if(s%8==0)osc('triangle',nt([33,38,34,33][(st>>4)%4]),t,.02,.28,.9,mus);const m=phr[s];if(m!=null&&(s%2==0||R()<.3)){plk(57+m,t,.5);if(R()<.3)plk(57+m,t+.1,.22)}nx+=.2}
    st++}}
// Müşteri sesleri: cihazda Türkçe ses varsa
let V=[];const lv=()=>{try{V=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('tr'))}catch{}};try{lv();speechSynthesis.onvoiceschanged=lv}catch{}
export const hasVoice=()=>V.length>0;
export function say(t,p=1){if(!A.voice||!V.length)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace(/[“”"]/g,''));u.voice=V[Math.abs(t.length)%V.length];u.lang='tr-TR';u.pitch=p;u.rate=1.12;u.volume=(A.vol??.8);speechSynthesis.speak(u)}catch{}}
