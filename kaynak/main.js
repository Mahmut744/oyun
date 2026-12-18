import * as THREE from 'three';
import {clamp,lerp,damp,angDiff,RNG,sstep} from './util.js';
import * as W from './world.js';
import * as AC from './actors.js';
import {A,S,init as audioInit,update as audioUp,setVol,say,ST} from './audio.js';
import {makeFx,env,firework} from './fx.js';
const $=q=>document.querySelector(q),{X,Z,P,NX,NZ,X0,X1,Z0,Z1,PROM,ground,hill,collide,doors,spots}=W;
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],tl=n=>Math.round(n).toLocaleString('tr-TR')+' ₺';
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const V3=THREE.Vector3;

// ---------- kayıt ----------
const KEY='tupcu-mahalle-1',DEF={money:1500,xp:0,rep:3,mis:0,mp:0,done:0,up:{motor:0,lastik:0,kasa:0,kayis:0,hop:0,nitro:0},cats:[],best:0,q:2,ms:1,vol:.8,voice:true,st:1};
let D={...structuredClone(DEF)};try{const s=JSON.parse(localStorage.getItem(KEY));if(s)D={...D,...s,up:{...D.up,...s.up}}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch{}};
const UPS={motor:['Motor','Yokuşta nefesi kesilmez, son hız artar',[2200,4800,9000]],lastik:['Lastik','Virajda daha iyi tutunur, yağmurda kaymaz',[1500,3200,6000]],kasa:['Kasa','Her seviye 3 tüp daha taşır',[1800,4200]],kayis:['Bağlama kayışı','Sert virajda tüpler kasada kalır',[1200,2600,5000]],hop:['Hoparlör','Mahalle seni daha çabuk duyar',[1000,2400]],nitro:['LPG nitro','Shift ile alev alev hızlanırsın',[3000,6000]]};
const cap=()=>6+D.up.kasa*3,COST=640,PRICE=980;

// ---------- sahne ----------
const renderer=new THREE.WebGLRenderer({canvas:$('#g'),antialias:false,powerPreference:'high-performance'});renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(62,1,.15,2600);
let fx,T=0,hour=16.4,state='title',G={};
const truck={x:0,y:0,z:0,h:Math.PI,vf:0,vl:0,vy:0,steer:0,pitch:0,roll:0,sr:0,sp:0,slots:[],nit:1,air:0,airT:0,skid:0,lastLat:0};
const me={x:0,y:0,z:0,vx:0,vz:0,vy:0,h:0,mode:'foot',carry:null,sta:1,step:0,tea:0,ground:true};
const cam={yaw:0,pitch:.22,idle:9,d:5,shake:0,pos:new V3(),look:new V3(),far:0};
const keys={},hit={};let paused=false;

// ---------- arayüz ----------
let subT=0;const sub=(who,t,voice=1)=>{$('#sub').innerHTML=(who?`<b>${esc(who)}:</b> `:'')+esc(t);subT=2.2+t.length*.055;if(voice&&who)say(t,voice)};
const toast=(a,b='',d=2.4)=>{const e=$('#toast');e.innerHTML=`<div>${esc(a)}</div>${b?`<small>${esc(b)}</small>`:''}`;clearTimeout(toast.t);toast.t=setTimeout(()=>e.innerHTML='',d*1000)};
const bubs=[];function bubble(getP,text,d=2.2){if(bubs.length>5)bubs.shift().e.remove();const e=document.createElement('div');e.className='bub';e.textContent=text;$('#bubs').append(e);bubs.push({e,getP,t:d})}
const pv=new V3();function project(x,y,z){pv.set(x,y,z).project(camera);return{x:(pv.x*.5+.5)*innerWidth,y:(-pv.y*.5+.5)*innerHeight,v:pv.z<1}}
function money(n,why){D.money=Math.max(0,D.money+n);if(n>0)S.coin();hudS();save();if(why)bubble(()=>[me.mode=='drive'?truck.x:me.x,(me.mode=='drive'?truck.y+2.8:me.y+2.2),me.mode=='drive'?truck.z:me.z],(n>0?'+':'−')+tl(Math.abs(n))+' '+why)}
function rep(d){D.rep=clamp(D.rep+d,1,5);hudS()}
function hudS(){$('#mon').textContent=tl(D.money);$('#rep').textContent='Mahalle notu '+D.rep.toFixed(1).replace('.',',')+' / 5';const n=cap();let h='';for(let i=0;i<n;i++)h+=`<i class="${truck.slots[i]=='full'?'f':truck.slots[i]=='empty'?'e':''}"></i>`;$('#tubes').innerHTML=h}

// ---------- siparişler ----------
const NAMES=[['Hacer Teyze',0,1.25],['Rıfat Amca',2,.7],['Nuran Abla',4,1.2],['Üniversiteli Efe',3,1],['Şükran Hanım',0,1.1],['Muhtar Cemal',7,.65],['Gitarist Deniz',5,.95],['Moda Selin',6,1.3],['Emekli Albay Nihat',7,.6],['Lokantacı Yaşar',1,.8],['Firdevs Nine',4,1.35],['Dizi hastası Aysel',6,1.2]];
const LINES=['Çorbanın altı söndü evladım, yetiş!','Misafir kapıda, börek fırında, tüp bitti!','Su ısınmıyor, kafam köpüklü kaldı.','Acele etme ama hemen gel.','Final haftası, makarna yapacağım, son şansım sensin.','Reçel kaynıyor, yarıda kalırsa senden bilirim.','Çay demleyemiyorum, evde isyan çıktı.','Düdüklü sustu, ben de susmadan gel.','Rakibini de aradım, kim önce gelirse.','Kayınvalidem yolda. Bu bir tatbikat değildir.','Turşu kuracağım, tencere beni bekliyor.','Dizi başlamadan yetiştir, çekirdekler hazır.'];
const TH=['Elin dert görmesin.','Ellerine sağlık, hızır gibi geldin.','Al şunu da çay parası yap.','Maşallah, uçarak mı geldin?','Allah razı olsun, ocak şenlendi.','Seni damat alırdık da kızımız yok.'];
const LATE=['Çorba değil, sabrım taştı!','Ben o yemeği yarın yerim artık.','Kaplumbağa mı kiraladın?'];
let orders=[],act=0,call=null,callT=6,oid=1;
const tp={kapi:'Kapıda montaj',sepet:'Sepete koy, yukarı çek',merdiven:'Asansör bozuk, merdiven'};
function newOrder(o={}){const p=o.near||[truck.x,truck.z];let d;for(let i=0;i<60;i++){d=pick(doors);const l=Math.hypot(d.x-p[0],d.z-p[1]);if(l>(o.min??70)&&l<(o.max??(170+D.done*12))&&!orders.some(q=>q.d==d)&&(!o.type||o.type=='kapi'||d.floors>=3))break}
  const n=pick(NAMES),type=o.type||(d.floors>=3?pick(['kapi','sepet','sepet','merdiven']):'kapi'),r=W.route(truck.x,truck.z,d.x,d.z),len=r.len||100,fl=type=='kapi'?0:clamp(1+(Math.random()*(d.floors-1)|0),1,type=='sepet'?3:6),t=Math.round(42+len*.17+fl*5);
  return{id:oid++,d,name:n[0],look:n[1],pit:n[2],line:pick(LINES),type,fl,t,tm:t,tip:Math.round((90+len*.5+fl*45+rnd(80))/10)*10,len,rival:!!o.rival,qty:1,...o.set}}
function ring(o){if(call)return;call={o,t:14};S.ring();const e=$('#call');e.innerHTML=`<b>${esc(o.name)} arıyor</b><p>“${esc(o.line)}”<br>${Math.round(o.len)} m uzakta, ${o.fl?o.fl+'. kat, ':''}${tp[o.type].toLowerCase()}. Bahşiş ${tl(o.tip)}${o.rival?'. Cafer de yolda!':''}</p><div class="k"><span><kbd>Y</kbd>Geliyorum</span><span><kbd>N</kbd>Olmaz</span></div>`;e.classList.add('on');say(o.line,o.pit)}
function answer(y){if(!call)return;const o=call.o;call=null;$('#call').classList.remove('on');if(!y){S.ui();return}if(orders.length>=3){sub('','Üç siparişten fazlasını aklında tutamazsın.');return}take(o)}
function take(o){orders.push(o);act=orders.length-1;S.good();if(o.rival)rivalGo(o);gpsT=0}
function dropOrder(o){const i=orders.indexOf(o);if(i>=0)orders.splice(i,1);act=clamp(act,0,Math.max(0,orders.length-1));if(rival.o==o)rival.o=null;gpsT=0;custHide(o)}
const cur=()=>orders[act];
function finish(o,q=1){const left=o.t/o.tm,late=o.t<=0;let tip=late?0:Math.round(o.tip*(.35+left*.9)*q/10)*10;if(me.tea>0)tip=Math.round(tip*1.25/10)*10;D.done++;D.xp+=20;
  money(PRICE+tip);rep(late?-.1:.06+left*.14);toast(late?'Geç oldu ama oldu':left>.5?'Yıldırım teslimat!':'Teslim edildi',`Tüp ${tl(PRICE)} + bahşiş ${tl(tip)}`);const t=late?pick(LATE):pick(TH);sub(o.name,t,o.pit);me.carry='empty';setCarry();
  ev('deliver');if(o.type=='sepet')ev('sepet');if(env.night>.5)ev('night');if(o.rival)ev('rival');if(left>.5)ev('fast');for(let i=0;i<12;i++)fx.spark.emit(o.d.x,o.d.y+1.6,o.d.z,rnd(-1.5,1.5),rnd(1,3),rnd(-1.5,1.5),1,.12,'#ffcf5a',1,0,3);dropOrder(o);save()}

// ---------- görevler ----------
const MIS=[['İlk tüp','Siparişi al, tüpü omuzla, kapıya götür.','deliver',1,400],['Sesini duyur','Hoparlörü (T) aç, yavaş gez, mahalleden 2 sipariş topla.','street',2,500],['Sepeti sarkıt abla','Balkondan inen sepetle 2 teslimat yap.','sepet',2,700],['Uçan tüpçü','Haritadaki sarı rampadan hızlıca uç, 0,7 saniye havada kal.','jump',1,800],['Mahallenin kedileri','Kaldırımdaki 5 kediyi sev.','cat',5,900],['Cafer’e nanik','Rakibin de gittiği 2 siparişe ondan önce yetiş.','rival',2,1500],['Neon mesaisi','Hava karardıktan sonra 3 teslimat yap.','night',3,1800],['Büyük düğün','Sahildeki düğün sahnesine 3 dolu tüp yetiştir.','wed',3,5000]];
function misH(){const m=MIS[D.mis],e=$('#mis');e.innerHTML=m?`<b>${m[0]}</b><span>${m[1]}</span><div class="bar"><i style="width:${D.mp/m[3]*100}%"></i></div>`:`<b>Mahallenin efsanesi</b><span>${D.done} teslimat. Artık sokaklar senin.</span>`}
function ev(k,n=1){const m=MIS[D.mis];if(!m||m[2]!=k)return;D.mp+=n;if(D.mp>=m[3]){D.mis++;D.mp=0;setTimeout(()=>{toast('Görev tamam: '+m[0],'Ödül '+tl(m[4]),3.5);S.good();money(m[4]);if(k=='wed')finale();else misStart()},k=='wed'?300:2600)}misH();save()}
function misStart(){const m=MIS[D.mis];misH();if(!m)return;if(m[2]=='rival')sub('Fırtına Cafer','Bu mahalle bana dar, sana hiç yer yok!',.7);if(m[2]=='wed')sub('Gelinin babası','Üç yüz kişi pilav bekliyor. Üç tüp, hemen sahile!',.75);if(m[2]=='night')sub('Usta','Gece çalışan tüpçüyü mahalle unutmaz.',.6)}
let show=0;function finale(){show=40;toast('Mahallenin efsanesi sensin!','Düğün kurtuldu, pilav pişti, gök şenlendi.',7);hour=Math.max(hour%24,21);if(hour<20)hour=21;sub('Gelinin babası','Nikâh şahidi de sen ol evladım!',.75);A.station=1}

// ---------- tüpler ----------
const tubes=[];let carryM=null;
function spawnTube(x,y,z,vx,vy,vz,kind='full',o={}){const m=AC.tubeMesh(kind=='empty'?'empty':Math.random()<.5?'b':'a');scene.add(m);const t={m,x,y,z,vx,vy,vz,kind,rot:rnd(6),roll:0,lie:0,life:kind=='empty'?60:240,...o};tubes.push(t);if(tubes.length>24)killTube(tubes[0]);return t}
function killTube(t){scene.remove(t.m);tubes.splice(tubes.indexOf(t),1)}
function setCarry(){if(carryM){carryM.parent?.remove(carryM);carryM=null}if(me.carry){carryM=AC.tubeMesh(me.carry=='empty'?'empty':'a');hero.g.add(carryM);carryM.position.set(.3,1.62,0);carryM.rotation.set(Math.PI/2,0,0)}hudS()}
let slotM=[];function refreshSlots(){for(const m of slotM)G.truck.body.remove(m);slotM=[];truck.slots.length=cap();for(let i=0;i<cap();i++){const s=truck.slots[i];if(!s)continue;const m=AC.tubeMesh(s=='empty'?'empty':i%2?'b':'a');m.position.copy(G.truck.slots[i]);G.truck.body.add(m);slotM.push(m)}hudS()}
function loseTube(v=1){const L=truck.slots.map((s,i)=>s=='full'?i:-1).filter(i=>i>=0);if(!L.length)return;const i=pick(L);truck.slots[i]=null;const p=G.truck.slots[i].clone();G.truck.body.localToWorld(p);const f=[Math.sin(truck.h),Math.cos(truck.h)],s=Math.sign(truck.lastLat||1);spawnTube(p.x,p.y+.5,p.z,f[0]*truck.vf*.8+f[1]*s*3,3.2,f[1]*truck.vf*.8-f[0]*s*3);refreshSlots();S.clank(1);toast('Tüp düştü!','Geri dönüp alabilirsin.',1.8)}
function tubesUp(dt){for(const t of[...tubes]){t.life-=dt;const g=ground(t.x,t.z,t.y);
    if(t.rocket>0){t.rocket-=dt;const a=t.ang;t.vx=damp(t.vx,Math.sin(a)*27,5,dt);t.vz=damp(t.vz,Math.cos(a)*27,5,dt);t.vy+=(rnd(-9,13)+(t.y<g+1.2?12:-4))*dt;t.ang+=Math.sin(T*9+t.rot)*dt*1.6;for(let i=0;i<3;i++){fx.spark.emit(t.x-Math.sin(a)*.5,t.y,t.z-Math.cos(a)*.5,-Math.sin(a)*7+rnd(-1,1),rnd(-1,1),-Math.cos(a)*7+rnd(-1,1),.35,.5,pick(['#6fd0ff','#ffb13a','#ff6a1a']),.9,-.6)}fx.smoke.emit(t.x,t.y,t.z,rnd(-.5,.5),.8,rnd(-.5,.5),1.6,.5,'#d8dcdc',.4,1.6);
      for(const p of peds)if(Math.hypot(p.x-t.x,p.z-t.z)<2.2)knock(p,t.vx*.3,t.vz*.3);for(const c of cars)if(!c.stun&&Math.hypot(c.x-t.x,c.z-t.z)<2.4){c.stun=c==rival?7:3;S.crash(.8);cam.shake=.4;if(c==rival){sub('Fırtına Cafer','Bu da mı gol değil be!',.7);rep(.05)}t.ang+=2.3}
      if(t.rocket<=0){S.boom(.5);for(let i=0;i<40;i++)fx.spark.emit(t.x,t.y+.3,t.z,rnd(-6,6),rnd(1,8),rnd(-6,6),.9,.4,pick(['#ffb13a','#ff6a1a','#6fd0ff']),1,-.2,8);for(let i=0;i<16;i++)fx.smoke.emit(t.x,t.y+.3,t.z,rnd(-2,2),rnd(1,3),rnd(-2,2),2.2,1,'#8f9494',.5,1.4);killTube(t);continue}}
    t.vy-=15*dt;t.x+=t.vx*dt;t.z+=t.vz*dt;t.y+=t.vy*dt;const c=collide(t.x,t.z,.25,t.y-.1,t.y+.4);if(c.hit){const d=t.vx*c.nx+t.vz*c.nz;if(d<0){t.vx-=1.6*d*c.nx;t.vz-=1.6*d*c.nz;if(t.rocket>0)t.ang=Math.atan2(t.vx,t.vz);if(d<-1.5)S.clank(Math.min(.7,-d*.07))}t.x=c.x;t.z=c.z}
    const r=.21;if(t.y<g+r){if(t.vy<-2.5)S.clank(Math.min(.9,-t.vy*.09),rnd(.9,1.1));t.y=g+r;t.vy=t.vy<-2.5?-t.vy*.35:0;const e=.6,gx=(ground(t.x-e,t.z,t.y)-ground(t.x+e,t.z,t.y))/(2*e),gz=(ground(t.x,t.z-e,t.y)-ground(t.x,t.z+e,t.y))/(2*e);if(Math.abs(gx)<1&&Math.abs(gz)<1){t.vx+=gx*9*dt;t.vz+=gz*9*dt}const k=Math.exp(-.45*dt);t.vx*=k;t.vz*=k;if(Math.hypot(t.vx,t.vz)<.14){t.vx*=.8;t.vz*=.8}}
    if(t.y<-1){S.splash();splash(t.x,t.z);killTube(t);continue}
    const sp=Math.hypot(t.vx,t.vz);if(sp>.2){const a=Math.atan2(t.vx,t.vz);t.rot=t.rocket>0?a:a+Math.PI/2}t.roll+=sp*dt/r;t.m.position.set(t.x,t.y,t.z);t.m.rotation.set(0,0,0);t.m.rotateY(t.rot);t.m.rotateX(Math.PI/2);t.m.rotateY(t.rocket>0?T*9:-t.roll);
    if(t.life<0)killTube(t)}}
function splash(x,z){for(let i=0;i<46;i++)fx.smoke.emit(x+rnd(-1,1),.2,z+rnd(-1,1),rnd(-3,3),rnd(3,9),rnd(-3,3),1.2,.35,'#dff2f5',.7,.5,11)}

// ---------- trafik ----------
const cars=[],rival={};let carI=[],lightI,carN=24;const m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),e4=new THREE.Euler(0,0,0,'YXZ'),one=new V3(1,1,1),v4=new V3();
const okN=(i,j)=>i>=0&&j>=0&&i<=NX&&j<=NZ,TR=8,LN=2.3;
function seg(c,a,b){c.a=a;c.b=b;const dx=Math.sign(b[0]-a[0]),dz=Math.sign(b[1]-a[1]);c.dx=dx;c.dz=dz;c.d=0;c.len=P-TR*2;c.turn=null}
const at=(c,d)=>[X(c.a[0])+c.dx*(TR+d)-c.dz*LN,Z(c.a[1])+c.dz*(TR+d)+c.dx*LN];
function nextN(c){if(c.o){const r=W.roadPoint(c.o.d.x,c.o.d.z).n;let best=null;for(const n of r){const d=Math.abs(n[0]-c.b[0])+Math.abs(n[1]-c.b[1]);if(!best||d<best.d)best={d,n}}if(best.d==0){const o=r.find(n=>n+''!=c.b+'');return o}const t=best.n;if(t[0]!=c.b[0])return[c.b[0]+Math.sign(t[0]-c.b[0]),c.b[1]];return[c.b[0],c.b[1]+Math.sign(t[1]-c.b[1])]}
  const o=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[c.b[0]+a,c.b[1]+b]).filter(n=>okN(...n)&&n+''!=c.a+'');return pick(o)}
function makeTraffic(){const geos=W.carGeos(),mat=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.3,metalness:.15,clearcoat:.8});const all=W.parked,cnt=[0,0,0];for(const p of all)p.ix=cnt[p.m]++;for(let i=0;i<carN;i++){let a=[rnd(NX+1)|0,rnd(NZ+1)|0],b=pick([[1,0],[-1,0],[0,1],[0,-1]].map(d=>[a[0]+d[0],a[1]+d[1]]).filter(n=>okN(...n)));const c={m:i%3,col:i%6==0?'#f2b705':pick(W.CARC),sp:0,max:rnd(7,11),kx:0,kz:0,stun:0,wait:0,y:0,h:0};seg(c,a,b);c.d=rnd(50);c.ix=cnt[c.m]++;cars.push(c)}
  carI=geos.map((g,i)=>{const im=new THREE.InstancedMesh(g,mat,cnt[i]);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;scene.add(im);return im});lightI=new THREE.InstancedMesh(geos.lights,new THREE.MeshBasicMaterial({vertexColors:true}),carN);lightI.frustumCulled=false;scene.add(lightI);
  for(const p of all){const e=1.3,s=Math.sin(p.h),c=Math.cos(p.h),pt=Math.atan2(hill(p.x-s*e,p.z-c*e)-hill(p.x+s*e,p.z+c*e),2*e);e4.set(pt,p.h,0);m4.compose(v4.set(p.x,hill(p.x,p.z),p.z),q4.setFromEuler(e4),one);carI[p.m].setMatrixAt(p.ix,m4);carI[p.m].setColorAt(p.ix,new THREE.Color(p.c))}for(const c of cars)carI[c.m].setColorAt(c.ix,new THREE.Color(c.col));
  Object.assign(rival,{rv:1,sp:0,max:10.5,kx:0,kz:0,stun:0,wait:0,y:0,h:0,o:null});const rt=AC.truck('#b3202c','#f2c21a','FIRTINA GAZ');rival.mesh=rt;scene.add(rt.root);for(let i=0;i<6;i++){const m=AC.tubeMesh('empty');m.position.copy(rt.slots[i]);rt.body.add(m)}seg(rival,[6,2],[6,3]);cars.push(rival)}
function rivalGo(o){rival.o=o;const n=W.roadPoint(o.d.x,o.d.z).n;let best=null;for(let i=0;i<=NX;i++)for(let j=0;j<=NZ;j++){const d=(Math.abs(i-n[0][0])+Math.abs(j-n[0][1]))*P,e=Math.abs(d-o.len*1.15-40);if((!best||e<best.e)&&Math.hypot(X(i)-truck.x,Z(j)-truck.z)>80)best={e,i,j}}if(best){const a=[best.i,best.j];rival.a=rival.b=a;const b=nextN(rival);seg(rival,a,b)}setTimeout(()=>sub('Fırtına Cafer','O kapı benim kapım, uza!',.7),2500)}
function carsUp(dt){const px=me.mode=='drive'?truck.x:me.x,pz=me.mode=='drive'?truck.z:me.z;
  for(const c of cars){let gap=99;const fxx=Math.sin(c.h),fz=Math.cos(c.h),look=(x,z,r)=>{const dx=x-c.x,dz=z-c.z,f=dx*fxx+dz*fz;if(f>0&&f<16&&Math.abs(dx*fz-dz*fxx)<r)gap=Math.min(gap,f)};
    if(c.x!==undefined){for(const o of cars)if(o!=c&&o.x!==undefined)look(o.x,o.z,1.7);look(truck.x,truck.z,1.9);look(me.x,me.z,1.4)}
    let tv=c.max*(c.rv?(c.o?1.18:.9):1)*(c.turn?.6:1);if(gap<99)tv=Math.min(tv,Math.max(0,(gap-6)*1.1));if(c.stun>0){c.stun=Math.max(0,c.stun-dt);tv=0;if(Math.random()<.2)fx.smoke.emit(c.x,c.y+1,c.z,0,1.5,0,1.4,.5,'#777',.4,1)}
    if(tv<.4){c.wait+=dt;if(c.wait>5&&c.wait<5+dt&&Math.hypot(px-c.x,pz-c.z)<45)S.horn2();if(c.wait>9&&!c.stun){tv=4;if(c.wait>12)c.wait=0}}else if(gap>20)c.wait=0;
    c.sp+=clamp(tv-c.sp,-14*dt,4*dt);let x,z,h;
    if(c.turn){const t=c.turn;t.t+=c.sp*dt/t.L;if(t.t>=1){seg(c,c.b,t.n);[x,z]=at(c,0);h=Math.atan2(c.dx,c.dz)}else{const u=t.t,a=(1-u)*(1-u),b=2*u*(1-u),d=u*u;x=a*t.p[0]+b*t.q[0]+d*t.r[0];z=a*t.p[1]+b*t.q[1]+d*t.r[1];h=Math.atan2(2*(1-u)*(t.q[0]-t.p[0])+2*u*(t.r[0]-t.q[0]),2*(1-u)*(t.q[1]-t.p[1])+2*u*(t.r[1]-t.q[1]))}}
    else{c.d+=c.sp*dt;[x,z]=at(c,c.d);h=Math.atan2(c.dx,c.dz);if(c.d>=c.len){const n=nextN(c),p=at(c,c.len),k={a:c.b,dx:Math.sign(n[0]-c.b[0]),dz:Math.sign(n[1]-c.b[1])},r=at(k,0),st=k.dx==c.dx&&k.dz==c.dz,q=st?[(p[0]+r[0])/2,(p[1]+r[1])/2]:c.dx?[r[0],p[1]]:[p[0],r[1]];c.turn={t:0,p,q,r,n,L:Math.max(6,Math.hypot(r[0]-p[0],r[1]-p[1])*1.1)}}}
    c.kx*=Math.exp(-1.2*dt);c.kz*=Math.exp(-1.2*dt);c.x=x+c.kx;c.z=z+c.kz;c.h=c.h+angDiff(c.h,h)*Math.min(1,dt*9);const e=1.3,s=Math.sin(c.h),o=Math.cos(c.h);c.y=hill(c.x,c.z);const pt=Math.atan2(hill(c.x-s*e,c.z-o*e)-hill(c.x+s*e,c.z+o*e),2*e);
    if(c.rv){const r=c.mesh;r.root.position.set(c.x,c.y,c.z);r.root.rotation.set(pt,c.h,0,'YXZ');for(const w of r.wheels)w.m.rotation.x+=c.sp*dt/.36;r.hl.emissiveIntensity=env.night*5+.2;r.tl.emissiveIntensity=env.night*2+.3;r.bm.emissiveIntensity=env.night*1.2;
      if(c.o&&Math.hypot(c.x-c.o.d.x,c.z-c.o.d.z)<17&&!c.stun){const q=c.o;if(mg?.o==q){c.sp=0}else{dropOrder(q);S.bad();rep(-.15);toast('Cafer kaptı!',q.name+' rakibinden aldı.');sub('Fırtına Cafer','Geç kalan çayı soğuk içer, kardeş!',.7);S.horn2()}}}
    else{e4.set(pt,c.h,0);m4.compose(v4.set(c.x,c.y,c.z),q4.setFromEuler(e4),one);carI[c.m].setMatrixAt(c.ix,m4);lightI.setMatrixAt(cars.indexOf(c),m4)}}
  for(const i of carI)i.instanceMatrix.needsUpdate=true;lightI.instanceMatrix.needsUpdate=true;lightI.visible=env.night>.25}

// ---------- yayalar, kediler, köpekler ----------
const peds=[],cats=[],dogs=[];const YELL=['Ooo kardeşim, yavaş!','Önüne baksana!','Ehliyeti nereden aldın?','Tansiyonum çıktı!','Plakanı aldım!'],HELLO=['Kolay gelsin!','Hayırlı işler!','Tüpçü geldi hanım!','Çay içelim bir ara!','Nasılsın usta?'];
function makeLife(){for(let i=0;i<34;i++){const b=AC.folk(i),p={b,i:rnd(NX)|0,j:rnd(NZ)|0,s:rnd(224),dir:Math.random()<.5?1:-1,sp:rnd(1,1.7),kx:0,kz:0,kt:0,x:0,z:0,y:0,say:0};scene.add(b.g);peds.push(p)}
  const R=RNG(44),cs=W.catSpots.filter(()=>1).sort(()=>R()-.5).slice(0,22);cs.forEach((s,i)=>{const c=AC.critter('cat',['#d98a3d','#3a3836','#e9e4da','#8d8378','#5f4a38'][i%5]);c.x=s.x;c.z=s.z;c.id=i;c.g.position.set(s.x,ground(s.x,s.z),s.z);c.g.rotation.y=R()*6;c.g.scale.setScalar(1.25);scene.add(c.g);cats.push(c)});
  for(let i=0;i<4;i++){const c=AC.critter('dog',['#b98b55','#4a4038','#d8cbb5','#7c5a3c'][i]);c.hx=c.x=X(2+i)+7.5;c.hz=c.z=Z(1+i)+12;c.t=0;c.y=0;scene.add(c.g);dogs.push(c)}}
const ring4=s=>{const L=56;s=(s%(L*4)+L*4)%(L*4);const k=s/L|0,f=s-k*L;return k==0?[f,0,0]:k==1?[L,f,1]:k==2?[L-f,L,2]:[0,L-f,3]};
function knock(p,x,z){if(p.kt>0)return;p.kt=2.2;p.kx=x;p.kz=z;S.grunt();bubble(()=>[p.x,p.y+2.1,p.z],pick(YELL))}
function pedsUp(dt){const tx=truck.x,tz=truck.z,sp=Math.abs(truck.vf);for(const p of peds){const[a,b,k]=ring4(p.s),x=X(p.i)+8+a,z=Z(p.j)+8+b;let h=[Math.PI/2,0,-Math.PI/2,Math.PI][k]+(p.dir<0?Math.PI:0);const dm=Math.hypot(p.x-me.x,p.z-me.z);
    if(dm>190&&p.x){const i=clamp(Math.floor((me.x-X0)/P)+(rnd(5)|0)-2,0,NX-1),j=clamp(Math.floor((me.z-Z0)/P)+(rnd(5)|0)-2,0,NZ-1);if(Math.hypot(X(i)+36-me.x,Z(j)+36-me.z)>60){p.i=i;p.j=j}}
    let v=p.sp*(env.rain>.4?1.9:1);const dt2=Math.hypot(tx-p.x,tz-p.z);if(dm<2.6&&me.mode=='foot'){v=0;h=Math.atan2(me.x-p.x,me.z-p.z);p.say-=dt;if(p.say<0){p.say=14;bubble(()=>[p.x,p.y+2.1,p.z],pick(HELLO))}}
    if(dt2<2.1&&sp>2&&me.mode=='drive'&&truck.y<p.y+1.5&&p.kt<=0){const a=Math.atan2(p.x-tx,p.z-tz);knock(p,Math.sin(a)*sp*.55,Math.cos(a)*sp*.55);if(sp>6){rep(-.08);money(-120,'özür parası')}}
    else if(dt2<9&&sp>7&&p.kt<=0&&me.mode=='drive'){v*=2.6}
    if(p.kt>0){p.kt-=dt;v=0;p.kx*=Math.exp(-1.6*dt);p.kz*=Math.exp(-1.6*dt)}p.s+=v*p.dir*dt;
    if(p.kt>0){p.ox=(p.ox||0)+p.kx*dt;p.oz=(p.oz||0)+p.kz*dt}else{p.ox=(p.ox||0)*Math.exp(-dt*1.2);p.oz=(p.oz||0)*Math.exp(-dt*1.2)}p.x=x+p.ox;p.z=z+p.oz;p.y=ground(p.x,p.z);if(p.y<-2)p.y=0;
    const vis=dm<120;p.b.g.visible=vis;if(vis){const t=p.kt>0?sstep(0,.25,2.2-p.kt)*sstep(0,.5,p.kt):0;p.b.g.position.set(p.x,p.y+t*.2+(p.kt>1.7?Math.sin((2.2-p.kt)*6)*.5:0),p.z);p.b.g.rotation.y+=angDiff(p.b.g.rotation.y,h)*Math.min(1,dt*8);p.b.g.rotation.x=-t*1.5;AC.animate(p.b,v,dt)}}
  for(const c of cats){const d=Math.hypot(c.x-me.x,c.z-me.z);c.g.visible=d<90;c.g.children[0].rotation.z=Math.sin(T*2+c.id)*.04;c.g.children[0].position.y=Math.sin(T*3+c.id)*.004}
  for(const d of dogs){const dx=tx-d.x,dz=tz-d.z,l=Math.hypot(dx,dz),home=Math.hypot(d.hx-tx,d.hz-tz);let v=0,h;if(me.mode=='drive'&&sp>3&&home<42&&l>2.6){h=Math.atan2(dx,dz);v=Math.min(9,sp+2);d.t-=dt;if(d.t<0&&l<30){d.t=rnd(.7,1.8);S.bark();if(Math.random()<.3)bubble(()=>[d.x,d.y+1.2,d.z],'Hav!',1)}}else if(Math.hypot(d.hx-d.x,d.hz-d.z)>1){h=Math.atan2(d.hx-d.x,d.hz-d.z);v=2.4}if(v){d.g.rotation.y+=angDiff(d.g.rotation.y,h)*Math.min(1,dt*7);const c=collide(d.x+Math.sin(h)*v*dt,d.z+Math.cos(h)*v*dt,.3,d.y+.1,d.y+.6);d.x=c.x;d.z=c.z}d.ph+=v*dt*4;d.y=ground(d.x,d.z);d.g.position.set(d.x,d.y,d.z);d.legs.forEach((g,i)=>g.rotation.x=v?Math.sin(d.ph+(i==0||i==3?0:3.14))*.7:0)}}

// martılar ve vapur
let gullI,ferry;function makeSea(){const g=new THREE.BufferGeometry(),v=[0,0,.35,0,0,-.35,1.1,.0,-.1,0,0,-.35,0,0,.35,-1.1,0,-.1];g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(v),3));g.computeVertexNormals();gullI=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({side:2,uniforms:{t:{value:0},l:{value:1}},vertexShader:'uniform float t;void main(){vec4 i=instanceMatrix*vec4(0,0,0,1);vec3 p=position;p.y+=abs(p.x)*sin(t*7.+i.x*.3+float(gl_InstanceID))*.45;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(p,1.);}',fragmentShader:'uniform float l;void main(){gl_FragColor=vec4(vec3(.95)*l,1.);}'}),26);gullI.frustumCulled=false;scene.add(gullI);
  import_ferry()}
function import_ferry(){const G2=new THREE.Group(),mk=(w,h,d,x,y,z,c,e)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),e?new THREE.MeshBasicMaterial({color:c}):new THREE.MeshStandardMaterial({color:c,roughness:.6}));m.position.set(x,y,z);G2.add(m);return m};mk(52,4,11,0,1.5,0,'#f4f0e4');mk(52.2,.7,11.2,0,2.4,0,'#12a8a0');mk(40,3.2,9.6,-1,5,0,'#fbf8ee');mk(26,2.8,8,-2,8,0,'#fbf8ee');mk(5,2.4,7,12,8.2,0,'#f4f0e4');const f=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.7,5,16),new THREE.MeshStandardMaterial({color:'#ff6a13'}));f.position.set(-5,11.5,0);G2.add(f);G2.win=[];for(const y of[5.2,8.2])for(let i=0;i<14;i++)for(const s of[-1,1])G2.win.push(mk(1.6,1.2,.1,-19+i*2.7*(y>6?.64:1)+(y>6?6:0),y,s*(y>6?4.03:4.83),'#ffd79a',1));ferry=G2;scene.add(G2)}
function seaUp(){for(let i=0;i<26;i++){const a=T*(.16+i%5*.02)+i*1.7,r=14+i%7*6,cx=(i%3-1)*150+50;m4.makeRotationY(-a+(i%2?0:0)).setPosition(cx+Math.cos(a)*r,13+i%6*2.4+Math.sin(T*.5+i)*2,PROM+20+Math.sin(a)*r);gullI.setMatrixAt(i,m4)}gullI.instanceMatrix.needsUpdate=true;gullI.material.uniforms.t.value=T;gullI.material.uniforms.l.value=lerp(1,.18,env.night);
  const t=(T*5)%1500-750;ferry.position.set(t,Math.sin(T*.8)*.25,PROM+150);ferry.rotation.z=Math.sin(T*.6)*.012;for(const w of ferry.win)w.material.color.set('#ffd79a').multiplyScalar(lerp(.35,1.8,env.night));if(Math.random()<.1)fx.smoke.emit(t-5,14,PROM+150,-1,1.6,0,6,2,'#9a9a9a',.25,1.2)}

// ---------- kamyonet ----------
function driveUp(dt,ctl){const t=truck,L=D.up,f=[Math.sin(t.h),Math.cos(t.h)],rt=[-f[1],f[0]],wet=env.wet;
  const on=ctl&&!paused,thr=on?(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0):0,st=on?(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0):0,hb=on&&keys.Space||!ctl;
  const load=t.slots.filter(Boolean).length,max=17+L.motor*3.2,pw=(7.4+L.motor*1.6)*(1-load*.016);const nitro=on&&L.nitro&&keys.ShiftLeft&&thr>0&&t.nit>0&&!t.air;if(nitro){t.nit=Math.max(0,t.nit-dt*(.34-.08*L.nitro));for(let i=0;i<2;i++)fx.spark.emit(t.x-f[0]*2.4+rt[0]*.5,t.y+.45,t.z-f[1]*2.4+rt[1]*.5,-f[0]*5+rnd(-.6,.6),rnd(.2,1),-f[1]*5+rnd(-.6,.6),.32,.42,pick(['#5fc8ff','#9fe4ff','#ff9a3a']),.9,-.6)}else t.nit=Math.min(1,t.nit+dt*.05);
  fx.boost=nitro?1:Math.max(0,(Math.abs(t.vf)-15)*.03);t.nitro=nitro;
  if(!t.air){let a=0;const v=t.vf,mx=nitro?max*1.6:max;if(thr>0)a=v<0?16:pw*(nitro?2.3:1)*(1-clamp(v/mx,0,1.3)**2);else if(thr<0)a=v>.5?-17:-5.5*(1-clamp(-v/7,0,1));else a=-v*.55;if(hb)a=-Math.sign(v)*Math.min(Math.abs(v)/dt,ctl?11:20);
    const e=1.4,gr=(ground(t.x+f[0]*e,t.z+f[1]*e,t.y+.6)-ground(t.x-f[0]*e,t.z-f[1]*e,t.y+.6))/(2*e);if(!hb&&ctl)a-=clamp(gr,-.5,.5)*6.5;t.vf+=a*dt;if(hb&&Math.abs(t.vf)<.2)t.vf=0;
    t.steer=damp(t.steer,st,st?5:8,dt);const sa=t.steer*lerp(.62,.2,clamp(Math.abs(t.vf)/20,0,1)),yr=-t.vf*Math.tan(sa)/2.8*(hb&&ctl?1.45:1);t.h+=yr*dt;
    const g=(hb&&ctl?1.5:6.2+L.lastik*1.4)*(1-wet*(.42-L.lastik*.12)),lat=yr*t.vf;t.vl+=-lat*dt*(hb&&ctl?.85:.3);t.vl*=Math.exp(-g*dt);t.lastLat=-yr||.1;const G1=Math.abs(lat);t.skid=damp(t.skid,clamp((Math.abs(t.vl)-1)*.35+(hb&&Math.abs(t.vf)>4&&ctl?.6:0),0,1),10,dt);
    if(t.skid>.3)for(const s of[-.8,.8])if(Math.random()<.5)fx.smoke.emit(t.x-f[0]*1.4+rt[0]*s,t.y+.15,t.z-f[1]*1.4+rt[1]*s,rnd(-.5,.5),.7,rnd(-.5,.5),.9,.4,wet>.5?'#cfdde2':'#c9c4ba',.3,1.8);
    t.sr=damp(t.sr,clamp(-lat*.0075,-.12,.12),5,dt);if(G1>13+L.kayis*4&&Math.random()<dt*(G1-10-L.kayis*4)*.14&&t.slots.includes('full'))loseTube()}
  const ox=t.x,oz=t.z;f[0]=Math.sin(t.h);f[1]=Math.cos(t.h);const rx=-f[1],rz=f[0];t.x+=(f[0]*t.vf+rx*t.vl)*dt;t.z+=(f[1]*t.vf+rz*t.vl)*dt;
  for(const o of[1.45,0,-1.45]){const c=collide(t.x+f[0]*o,t.z+f[1]*o,.92,t.y+.5,t.y+1.8);if(c.hit){const dx=c.x-(t.x+f[0]*o),dz=c.z-(t.z+f[1]*o);t.x+=dx;t.z+=dz;const vx=f[0]*t.vf+rx*t.vl,vz=f[1]*t.vf+rz*t.vl,d=vx*c.nx+vz*c.nz;if(d<0){bump(-d);const nx=vx-1.35*d*c.nx,nz=vz-1.35*d*c.nz;t.vf=(nx*f[0]+nz*f[1])*.94;t.vl=nx*rx+nz*rz;t.h+=-(c.nx*rx+c.nz*rz)*o*.012*Math.min(8,-d)}}}
  for(const c of cars){if(c.x===undefined)continue;const dx=t.x-c.x,dz=t.z-c.z,d=Math.hypot(dx,dz);if(d<5&&t.y<c.y+1.2){const ca=Math.abs(dx*Math.sin(c.h)+dz*Math.cos(c.h)),cl=Math.abs(dx*Math.cos(c.h)-dz*Math.sin(c.h)),al=Math.abs(Math.cos(t.h-c.h)),R1=1.9*al+.9*(1-al)+2.1,R2=.9*al+2*(1-al)+.9;if(ca<R1&&cl<R2){const rel=Math.hypot(f[0]*t.vf-Math.sin(c.h)*c.sp,f[1]*t.vf-Math.cos(c.h)*c.sp),nx=dx/d,nz=dz/d;t.x+=nx*.12;t.z+=nz*.12;const vn=(f[0]*t.vf+rx*t.vl)*nx+(f[1]*t.vf+rz*t.vl)*nz;if(vn<0){bump(rel);c.kx-=nx*rel*.2;c.kz-=nz*rel*.2;c.sp*=.3;if(rel>5&&!c.stun){c.stun=c==rival?5:2;if(c==rival)sub('Fırtına Cafer','Kaportaya kıydın be vicdansız!',.7);else{rep(-.04);if(rel>9)money(-150,'hasar')}}t.vf*=.45;t.vl*=.5}}}}
  // dikey
  const gr=ground(t.x,t.z,t.y+.5),pg=t.gy??gr;if(t.air){t.vy-=17*dt;t.y+=t.vy*dt;t.airT+=dt;if(t.y<=gr){const im=-t.vy;t.y=gr;t.air=0;if(im>3){bump(im*.8,1);for(let i=0;i<10;i++)fx.smoke.emit(t.x+rnd(-1,1),t.y+.1,t.z+rnd(-1,1),rnd(-2,2),.8,rnd(-2,2),1,.5,'#c9c0ae',.4,1.5)}t.sp=-Math.min(.22,im*.025);if(t.airT>.6)toast(t.airT.toFixed(1).replace('.',',')+' saniye havada!',t.airT>=.7?'Mahalle ayakta alkışlıyor.':'Biraz daha hız al.',2);if(t.airT>=.7){ev('jump');if(t.airT>D.best)D.best=t.airT}t.vy=0}}
  else{const v=clamp((gr-(t.py??gr))/dt,-12,12);if(t.y-gr>.16||(t.vg-v>5&&Math.abs(t.vf)>6&&t.vg>1.5)){t.air=1;t.airT=0;t.vy=clamp(t.vg||0,-3,8)}else t.y=gr;t.vg=damp(t.vg||0,v,25,dt)}t.py=gr;
  const e=1.35,yf=ground(t.x+f[0]*e,t.z+f[1]*e,t.y+.6),yb=ground(t.x-f[0]*e,t.z-f[1]*e,t.y+.6),yl=ground(t.x-rx*.8,t.z-rz*.8,t.y+.6),yr=ground(t.x+rx*.8,t.z+rz*.8,t.y+.6);const tpi=t.air?t.pitch+dt*.25:clamp(Math.atan2(yb-yf,2*e),-.6,.6),tro=t.air?t.roll:clamp(Math.atan2(yl-yr,1.6),-.4,.4);t.pitch=damp(t.pitch,tpi,t.air?3:14,dt);t.roll=damp(t.roll,tro,12,dt);
  t.sv=(t.sv||0)+(-t.sp*130-(t.sv||0)*9)*dt;t.sp+=t.sv*dt;t.accP=damp(t.accP||0,clamp(-((t.vf-(t.pv??t.vf))/dt)*.004,-.05,.06),6,dt);t.pv=t.vf;
  if(t.y<-.4&&!t.wet){t.wet=1;S.splash();splash(t.x,t.z);sub('','Kamyonet balıklara tüp dağıtmaya gitti.');fade(()=>{t.wet=0;t.x=clamp(t.x,X0+8,X1-8);t.z=Z1;t.h=Math.PI/2;t.vf=t.vl=t.vy=0;t.air=0;t.y=ground(t.x,t.z);t.py=t.y;money(-200,'çekici')})}
  const M=G.truck;M.root.position.set(t.x,t.y,t.z);M.root.rotation.set(t.pitch,t.h,-t.roll,'YXZ');M.body.position.y=t.sp+(me.mode=='drive'?Math.sin(T*55)*.004:0);M.body.rotation.set(t.accP,0,t.sr);for(const w of M.wheels){w.m.rotation.x+=t.vf*dt/.36;if(w.z>0)w.h.rotation.y=-t.steer*.45}
  M.hl.emissiveIntensity=me.mode=='drive'?lerp(.6,6,env.night):.2;M.tl.emissiveIntensity=(thr<0||hb)&&me.mode=='drive'?4.5:env.night*1.6+.2;M.bm.emissiveIntensity=lerp(.05,1.1,env.night);head.intensity=me.mode=='drive'?env.night*260:0;head.position.set(t.x+f[0]*2.4,t.y+1.1,t.z+f[1]*2.4);head.target.position.set(t.x+f[0]*20,t.y-1-Math.sin(t.pitch)*18,t.z+f[1]*20);
  for(let i=0;i<slotM.length;i++){slotM[i].rotation.z=t.sr*2*Math.sin(T*17+i);slotM[i].rotation.x=Math.sin(T*21+i*2)*Math.min(.05,Math.abs(t.vf)*.002)}
  t.thr=Math.abs(thr);const gear=Math.abs(t.vf)/max*3.4;t.rpm=clamp(.12+(gear%1)*.62+(gear>3?.25:0)+(nitro?.3:0)+t.thr*.1,0,1.2)}
let bumpT=0;function bump(v,soft){if(v<2.5||T-bumpT<.18)return;bumpT=T;S.crash(clamp(v*.07,.1,1));cam.shake=Math.max(cam.shake,Math.min(.6,v*.04));if(!soft&&v>7){for(let i=0;i<14;i++)fx.spark.emit(truck.x+Math.sin(truck.h)*2,truck.y+.8,truck.z+Math.cos(truck.h)*2,rnd(-4,4),rnd(1,4),rnd(-4,4),.5,.09,'#ffc46a',1,0,12)}if(v>(soft?9:9)+D.up.kayis*2&&truck.slots.includes('full'))loseTube()}
let fading=false;function fade(f){if(fading)return;fading=true;$('#fade').style.opacity=1;setTimeout(()=>{f();$('#fade').style.opacity=0;fading=false},420)}

// ---------- yaya oyuncu ----------
let hero;function footUp(dt){const run=keys.ShiftLeft&&me.sta>.02,bx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),bz=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),l=Math.hypot(bx,bz);const fz=[Math.sin(cam.yaw),Math.cos(cam.yaw)],rt=[-fz[1],fz[0]];
  let sp=l&&!mg?(run?me.carry=='full'?4.6:7:me.carry=='full'?3:3.9)*(me.tea>0?1.2:1):0;if(run&&l)me.sta=Math.max(0,me.sta-dt*(me.carry=='full'?.16:.08)*(me.tea>0?.3:1));else me.sta=Math.min(1,me.sta+dt*.25);me.tea=Math.max(0,me.tea-dt);
  const tx=l?(fz[0]*bz+rt[0]*bx)/l*sp:0,tz=l?(fz[1]*bz+rt[1]*bx)/l*sp:0;me.vx=damp(me.vx,tx,11,dt);me.vz=damp(me.vz,tz,11,dt);me.x+=me.vx*dt;me.z+=me.vz*dt;
  let c=collide(me.x,me.z,.32,me.y+.45,me.y+1.7);me.x=c.x;me.z=c.z;
  {const s=Math.sin(truck.h),o=Math.cos(truck.h),dx=me.x-truck.x,dz=me.z-truck.z,a=dx*s+dz*o,b=-dx*o+dz*s;if(Math.abs(a)<2.6&&Math.abs(b)<1.2&&me.y<truck.y+1.8){const pa=2.6-Math.abs(a),pb=1.2-Math.abs(b);if(pa<pb){const q=Math.sign(a)*pa;me.x+=s*q;me.z+=o*q}else{const q=Math.sign(b)*pb;me.x-=o*q;me.z+=s*q}}}
  for(const q of cars)if(q.x!==undefined){const dx=me.x-q.x,dz=me.z-q.z,d=Math.hypot(dx,dz);if(d<1.7){me.x+=dx/d*(1.7-d);me.z+=dz/d*(1.7-d);if(q.sp>4){S.grunt();cam.shake=.4;me.vy=3;me.ground=false;if(me.carry=='full')throwT(2)}}}
  const g=ground(me.x,me.z,me.y+.5);if(hit.Space&&me.ground&&!mg){me.vy=5.4;me.ground=false}if(!me.ground||me.y>g+.35){me.ground=false;me.vy-=16*dt;me.y+=me.vy*dt;if(me.y<=g){me.y=g;me.vy=0;me.ground=true;S.step()}}else me.y=damp(me.y,g,22,dt);
  if(me.y<-.4&&!fading){S.splash();splash(me.x,me.z);sub('','Deniz güzel de tüp yüzmüyor.');fade(()=>{me.z=PROM-4;me.y=ground(me.x,me.z);me.vy=0})}
  const v=Math.hypot(me.vx,me.vz);if(v>.3&&!mg)me.h+=angDiff(me.h,Math.atan2(me.vx,me.vz))*Math.min(1,dt*11);me.step+=v*dt;if(me.step>1.15&&me.ground){me.step=0;S.step()}
  hero.g.position.set(me.x,me.y,me.z);hero.g.rotation.y=me.h;AC.animate(hero,v,dt,!!me.carry)}
function throwT(p=7){const k=me.carry;me.carry=null;setCarry();const a=p>3?cam.yaw:me.h;return spawnTube(me.x+Math.sin(a)*.7,me.y+1.5,me.z+Math.cos(a)*.7,Math.sin(a)*p+me.vx,2.6,Math.cos(a)*p+me.vz,k)}
function enter(){me.mode='drive';hero.g.visible=false;cam.idle=9;S.clank(.15,.6);cam.yaw+=0}
function exit(){const s=Math.sin(truck.h),o=Math.cos(truck.h);for(const q of[1,-1]){const x=truck.x+o*q*1.75,z=truck.z-s*q*1.75;const c=collide(x,z,.35,truck.y+.5,truck.y+1.6);if(!c.hit||q==-1){me.x=c.x;me.z=c.z;break}}me.y=ground(me.x,me.z,truck.y+1);me.vx=me.vz=me.vy=0;me.ground=true;me.mode='foot';me.h=truck.h;hero.g.visible=true;cam.idle=0;S.clank(.15,.6)}

// ---------- balkondaki müşteri ve sepet ----------
const custs=new Map();function custFor(o){if(custs.has(o))return custs.get(o);const b=AC.folk(o.look),d=o.d;const fl=o.type=='sepet'?o.fl:0;if(fl){b.g.position.set(d.wx+d.nx*.55,d.y+d.gh+(fl-1)*d.fh,d.wz+d.nz*.55)}else b.g.position.set(d.x-d.nx*.35,d.y,d.z-d.nz*.35);b.g.rotation.y=Math.atan2(d.nx,d.nz);b.g.visible=!!fl;scene.add(b.g);custs.set(o,b);return b}
function custHide(o){const b=custs.get(o);if(b)setTimeout(()=>{scene.remove(b.g);custs.delete(o)},4200)}
const basket=new THREE.Group();{const g=new THREE.Mesh(new THREE.CylinderGeometry(.42,.3,.42,14,1,true),new THREE.MeshStandardMaterial({color:'#b9853f',side:2,roughness:.9}));g.castShadow=true;const r=new THREE.Mesh(new THREE.TorusGeometry(.42,.035,6,18),g.material);r.rotation.x=Math.PI/2;r.position.y=.21;const h=new THREE.Mesh(new THREE.TorusGeometry(.42,.025,6,18,Math.PI),g.material);h.position.y=.21;const b=new THREE.Mesh(new THREE.CircleGeometry(.31,14),g.material);b.rotation.x=-Math.PI/2;b.position.y=-.2;basket.add(g,r,h,b)}basket.visible=false;
const rope=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,1,5),new THREE.MeshStandardMaterial({color:'#e8dcc0'}));rope.visible=false;
let mg=null;const mgE=$('#mg'),mx=mgE.querySelector('canvas').getContext('2d');
function startMG(o){S.bell();const b=custFor(o);me.vx=me.vz=0;mg={o,type:o.type,t:0,q:1,wait:.8};me.h=Math.atan2(-o.d.nx,-o.d.nz);const H=mgE.querySelector('h3'),p=mgE.querySelector('p'),cv=mgE.querySelector('canvas');mgE.classList.add('on');mgE.classList.toggle('low',o.type=='sepet');$('#sub').style.bottom=o.type=='sepet'?'21%':'';cv.style.display=o.type=='sepet'?'none':'block';
  if(o.type=='kapi'){b.g.visible=true;H.textContent='Regülatörü sık';p.innerHTML='İbre yeşildeyken <kbd>Space</kbd> bas. Üç tur.';Object.assign(mg,{a:0,n:0,miss:0,z:rnd(-1.6,1.6),w:.42})}
  if(o.type=='merdiven'){H.textContent=o.fl+'. kata çık';p.innerHTML='Sırayla <kbd>A</kbd> <kbd>D</kbd> bas, ritmi bozma.';Object.assign(mg,{pr:0,nx:'KeyA',v:0,trip:0})}
  if(o.type=='sepet'){H.textContent='Sepeti dengede tut';p.innerHTML='Sepet yükseliyor. Sallandığı yönün tersine <kbd>A</kbd> <kbd>D</kbd>';Object.assign(mg,{pr:-.35,a:0,av:0,load:0,H:d1(o)});sub(o.name,'Dur evladım, sepeti sarkıtıyorum!',o.pit);scene.add(basket,rope);basket.visible=rope.visible=true}}
const d1=o=>o.d.gh+(o.fl-1)*o.d.fh+.9;
function endMG(ok){const m=mg;mg=null;$('#sub').style.bottom='';mgE.classList.remove('on');basket.visible=rope.visible=false;while(basket.children.length>4)basket.remove(basket.children[4]);if(ok)finish(m.o,m.q)}
function mgUp(dt){const m=mg,o=m.o,d=o.d;m.t+=dt;if(m.wait>0){m.wait-=dt}
  if(hit.KeyQ){S.ui();endMG(false);return}
  if(m.type=='kapi'){m.a+=dt*(2.1+m.n*.75);const a=Math.sin(m.a)*2.2;if(hit.Space&&m.wait<=0){if(Math.abs(a-m.z)<m.w){m.n++;S.tick(1);m.z=rnd(-1.7,1.7);m.w*=.78;if(m.n>=3){S.hiss(.15);sub('','Köpük testi: kaçak yok!');endMG(true);return}}else{m.miss++;m.q=Math.max(.5,m.q-.15);S.tick(0);S.hiss(.5);cam.shake=.12}}
    const c=mx;c.fillStyle='#142a2a';c.fillRect(0,0,460,300);c.save();c.translate(230,185);c.lineWidth=30;c.strokeStyle='#31484a';c.beginPath();c.arc(0,0,125,-1.57-2.3,-1.57+2.3);c.stroke();c.strokeStyle='#57d67a';c.beginPath();c.arc(0,0,125,-1.57+m.z-m.w,-1.57+m.z+m.w);c.stroke();c.fillStyle='#ff6a13';c.beginPath();c.arc(0,0,62,0,7);c.fill();c.fillStyle='#d0a53c';c.beginPath();for(let i=0;i<6;i++){const q=i*1.047+m.n*.7+m.a*.05;c.lineTo(Math.cos(q)*34,Math.sin(q)*34)}c.fill();c.rotate(a);c.fillStyle='#fff3dc';c.beginPath();c.moveTo(-8,-40);c.lineTo(0,-146);c.lineTo(8,-40);c.fill();c.restore();for(let i=0;i<3;i++){c.fillStyle=i<m.n?'#57d67a':'#31484a';c.beginPath();c.arc(200+i*30,277,9,0,7);c.fill()}}
  else if(m.type=='merdiven'){m.trip=Math.max(0,m.trip-dt);if(m.trip<=0)for(const k of['KeyA','KeyD'])if(hit[k]){if(k==m.nx){m.v=Math.min(1,m.v+.2);m.pr+=.045+.03*m.v;m.nx=k=='KeyA'?'KeyD':'KeyA';S.step()}else{m.trip=.6;m.v=0;m.pr=Math.max(0,m.pr-.12);S.clank(.4);m.q=Math.max(.6,m.q-.08)}}m.v=Math.max(0,m.v-dt*.5);
    const c=mx,n=o.fl,pr=Math.min(n,m.pr),fh=68,oy=250+Math.max(0,pr-1.4)*fh;c.fillStyle='#20383a';c.fillRect(0,0,460,300);for(let f=-1;f<=n+1;f++){const y=oy-f*fh;c.fillStyle=f%2?'#c9ab86':'#d8bd98';if(f>=0&&f<=n)c.fillRect(60,y-fh,340,fh);c.fillStyle='#6d5a48';c.fillRect(60,y-3,340,6);if(f>=0&&f<n){const r=f%2;for(let s=0;s<10;s++){c.fillStyle='#8c7762';const x=r?330-s*21:120+s*21;c.fillRect(x-10,y-(s+1)*fh/10,22,(s+1)*fh/10)}}c.fillStyle='#5b2f1c';if(f>=0&&f<=n)c.fillRect(f%2?74:362,y-44,24,41);c.fillStyle='#fff3dc';c.font='700 17px Barlow';if(f>=0&&f<=n)c.fillText(f||'Z',232,y-fh+22)}
    const f=Math.min(n-1e-6,pr)|0,u=pr-f,r=f%2,x=r?340-u*220:120+u*220,y=oy-pr*fh;c.save();c.translate(x,y);c.rotate(m.trip>0?Math.sin(m.trip*30)*.3:0);c.fillStyle='#12a8a0';c.fillRect(-7,-30,14,18);c.fillStyle='#39414d';const w=Math.sin(m.pr*40)*5;c.fillRect(-6+w,-13,5,13);c.fillRect(1-w,-13,5,13);c.fillStyle='#d9a27c';c.beginPath();c.arc(0,-36,7,0,7);c.fill();c.fillStyle='#ff6a13';c.fillRect(-15,-52,30,12);c.restore();c.fillStyle='#ff6a13';c.font='800 40px "Barlow Condensed",Arial';c.fillText(m.nx[3],20,50);if(m.pr>=n){S.bell();endMG(true)}}
  else{const H=m.H;if(m.pr<0){m.pr+=dt*.3;m.lower=true;if(m.pr>=0){m.pr=0;const t=AC.tubeMesh('a');t.position.y=.2;basket.add(t);me.carry=null;setCarry();S.clank(.4)}}
    else{m.pr+=dt*(.2-.016*o.fl);const wind=Math.sin(T*1.1)*1.3+Math.sin(T*2.7+o.id)*1.1,inp=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);m.av+=(wind*(.6+m.pr*.5)+m.a*1.7+inp*4.4)*dt;m.av*=Math.exp(-.6*dt);m.a+=m.av*dt;if(Math.abs(m.a)>.62){const p=basket.position;spawnTube(p.x+d.nx*.4,p.y,p.z+d.nz*.4,d.nx*2,1,d.nz*2);toast('Sepet devrildi!','Tüpü yerden alıp tekrar dene.');S.bad();sub(o.name,'Eyvah, saksılarım!',o.pit);o.t-=8;endMG(false);return}}
    const y=m.pr<0?d.y+.35+H*clamp(-m.pr/.35,0,1):d.y+.35+(H-.1)*m.pr,top=d.y+H+.6,L=Math.max(.4,top-y),a=m.a*(m.pr<0?0:1),bx=d.wx+d.nx*1.65,bz=d.wz+d.nz*1.65;basket.position.set(bx-d.tx*Math.sin(a)*-L*.5,y,bz-d.tz*Math.sin(a)*-L*.5);basket.rotation.set(0,Math.atan2(d.nx,d.nz),a*-.9,'YXZ');const tp2=v4.set(bx-d.nx*.4,top,bz-d.nz*.4),b=basket.position;rope.position.set((tp2.x+b.x)/2,(tp2.y+b.y+.6)/2,(tp2.z+b.z)/2);const dir=new V3(tp2.x-b.x,tp2.y-b.y-.6,tp2.z-b.z),le=dir.length();rope.scale.set(1,Math.max(.1,le),1);rope.quaternion.setFromUnitVectors(new V3(0,1,0),dir.normalize());if(m.pr>=1){m.q=1.15;endMG(true)}}}

// ---------- etkileşim ----------
function rear(){return[truck.x-Math.sin(truck.h)*2.9,truck.z-Math.cos(truck.h)*2.9]}
function prompts(){const p=[],d=(x,z)=>Math.hypot(me.x-x,me.z-z);if(mg||state!='play')return p;
  if(me.mode=='drive'){const s=Math.abs(truck.vf);if(s<3)p.push(['KeyF','Kamyonetten in',()=>{truck.vf=0;exit()}]);if(s<2&&Math.hypot(truck.x-spots.depot.x,truck.z-spots.depot.z)<19)p.push(['KeyE','Depo: tüp doldur, kamyoneti geliştir',openShop]);return p}
  const dt=d(truck.x,truck.z),r=rear(),dr=d(...r),o=orders.find(o=>d(o.d.x,o.d.z)<2.5&&Math.abs(me.y-o.d.y)<2),sg=spots.stage;
  const wed=MIS[D.mis]?.[2]=='wed';
  if(o)p.push(me.carry=='full'?['KeyE',`Zile bas: ${o.name}`,()=>startMG(o)]:['','Önce kamyonetten dolu tüp al']);
  else if(wed&&me.carry=='full'&&d(sg.x,sg.z)<5)p.push(['KeyE','Tüpü düğün mutfağına ver',()=>{me.carry=null;setCarry();money(PRICE+300);S.good();for(let i=0;i<3;i++)setTimeout(()=>fw(),i*300);ev('wed')}]);
  else if(dr<1.9||dt<2.9&&me.carry){const fi=truck.slots.indexOf('full'),fr=[...Array(cap()).keys()].find(i=>!truck.slots[i]);if(me.carry&&fr!==undefined)p.push(['KeyE',me.carry=='empty'?'Boş tüpü kasaya koy':'Tüpü kasaya koy',()=>{truck.slots[fr]=me.carry;if(me.carry=='empty')money(60,'depozito');me.carry=null;setCarry();refreshSlots();S.clank(.6)}]);else if(!me.carry&&fi>=0)p.push(['KeyE','Dolu tüpü omuzla',()=>{truck.slots[fi]=null;me.carry='full';setCarry();refreshSlots();S.clank(.5)}]);else if(!me.carry)p.push(['','Kasada dolu tüp kalmadı, depoya dön'])}
  if(!p.length){const t=!me.carry&&tubes.find(t=>!t.rocket&&d(t.x,t.z)<1.6&&Math.abs(t.y-me.y)<1.5);if(t)p.push(['KeyE',t.kind=='empty'?'Boş tüpü al':'Tüpü al',()=>{me.carry=t.kind;killTube(t);setCarry();S.clank(.4)}]);
    else if(d(spots.depot.x,spots.depot.z)<5)p.push(['KeyE','Depo: tüp doldur, kamyoneti geliştir',openShop]);
    else if(d(spots.tea.x,spots.tea.z)<3)p.push(['KeyE','Demli çay iç (25 ₺)',()=>{if(D.money<25)return;money(-25);me.tea=90;me.sta=1;S.fire();toast('Çay içildi','90 saniye daha hızlısın, bahşişler yüzde 25 fazla.')}]);
    else{const c=cats.find(c=>d(c.x,c.z)<1.5);if(c&&!(c.cd>T))p.push(['KeyE','Kediyi sev',()=>{c.cd=T+30;S.meow();S.purr();c.g.rotation.y=Math.atan2(me.x-c.x,me.z-c.z);for(let i=0;i<8;i++)fx.spark.emit(c.x+rnd(-.2,.2),c.g.position.y+.5,c.z+rnd(-.2,.2),rnd(-.4,.4),rnd(.5,1.2),rnd(-.4,.4),1.3,.14,'#ff5a8a',.8);bubble(()=>[c.x,c.g.position.y+.9,c.z],'Mırrr');if(!D.cats.includes(c.id)){D.cats.push(c.id);ev('cat')}}])}}
  if(dt<4.3&&!me.carry)p.push(['KeyF','Kamyonete bin',enter]);
  if(me.carry){p.push(['KeyG','Fırlat',()=>{S.grunt();throwT()}]);if(me.carry=='full')p.push(['KeyR','Vanayı aç: roket tüp!',()=>{me.carry=null;setCarry();S.rocket();spawnTube(me.x+Math.sin(cam.yaw),me.y+1.1,me.z+Math.cos(cam.yaw),me.vx,1,me.vz,'full',{rocket:3.2,ang:cam.yaw});cam.shake=.25}])}
  return p}

// ---------- depo ----------
function openShop(){state='shop';document.exitPointerLock?.();$('#shop').classList.add('on');const e=truck.slots.filter(s=>s=='empty').length;if(e){truck.slots=truck.slots.map(s=>s=='empty'?null:s);refreshSlots()}if(me.carry=='empty'){me.carry=null;setCarry()}shopH()}
function shopH(){const full=truck.slots.filter(s=>s=='full').length,need=cap()-full,n=Math.min(need,Math.floor(D.money/COST));$('#sm').textContent=`Cebinde ${tl(D.money)} var. Boşlar depoya bırakıldı, kasada ${full} / ${cap()} dolu tüp duruyor.`;
  let h=`<div class="up"><b>Dolu tüp</b><span>Tanesi ${tl(COST)}, kapıda ${tl(PRICE)}</span><button data-f ${n||D.money<COST&&!full?'':'disabled'}>${need?n?n+' al, '+tl(n*COST):full?'Para yetmiyor':'Veresiye 2 tüp':'Kasa dolu'}</button></div>`;
  for(const k in UPS){const u=UPS[k],l=D.up[k],c=u[2][l];h+=`<div class="up"><b>${u[0]}<span class="lv">${l} / ${u[2].length}</span></b><span>${u[1]}</span><button data-u="${k}" ${c&&D.money>=c?'':'disabled'}>${c?tl(c):'Tamam'}</button></div>`}$('#ups').innerHTML=h}
$('#ups').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('f'in b.dataset){let n=Math.min(cap()-truck.slots.filter(s=>s=='full').length,Math.floor(D.money/COST)),free=0;if(!n){n=2;free=1}for(let i=0;i<cap()&&n;i++)if(!truck.slots[i]){truck.slots[i]='full';n--;if(!free)D.money-=COST}S.clank(.8)}else{const k=b.dataset.u;D.money-=UPS[k][2][D.up[k]];D.up[k]++;S.good()}refreshSlots();save();shopH()};
$('#shx').onclick=()=>{$('#shop').classList.remove('on');state='play';lock()};

// ---------- kamera ----------
const lock=()=>{try{const p=$('#g').requestPointerLock?.();p?.catch?.(()=>{})}catch{}};
function camUp(dt){let tx,ty,tz,dist,h;if(state=='title'){const a=T*.035+.9;const cx=spots.start.x,cz=spots.start.z-6;camera.position.set(cx+Math.sin(a)*26,hill(cx,cz)+7+Math.sin(T*.1)*2,cz+16+Math.cos(a)*18);camera.lookAt(cx-6,hill(cx,cz)+5.5,cz-8);return}
  cam.idle+=dt;if(me.mode=='drive'){const rev=truck.vf<-2;if(cam.idle>1.1&&Math.abs(truck.vf)>1)cam.yaw+=angDiff(cam.yaw,truck.h+(rev?Math.PI:0))*Math.min(1,dt*(rev?2:3.2));if(cam.idle>1.1)cam.pitch=damp(cam.pitch,.2,2,dt);tx=truck.x;ty=truck.y+1.9;tz=truck.z;dist=7.6+Math.abs(truck.vf)*.07}
  else if(mg?.type=='sepet'){const d=mg.o.d,k=clamp(mg.pr,0,1);const p=[d.wx+d.nx*7.5+d.tx*3.5,d.y+2.2+mg.H*.35,d.wz+d.nz*7.5+d.tz*3.5];cam.pos.lerp(v4.set(...p),Math.min(1,dt*4));camera.position.copy(cam.pos);cam.look.lerp(v4.set(d.wx+d.nx,d.y+1+mg.H*(mg.pr<0?.5:k*.8+.1),d.wz+d.nz),Math.min(1,dt*5));camera.lookAt(cam.look);cam.fov=damp(cam.fov||62,62,4,dt);return}
  else{tx=me.x;ty=me.y+1.62;tz=me.z;dist=mg?2.6:3.7}
  const cp=Math.cos(cam.pitch),dx=-Math.sin(cam.yaw)*cp,dy=Math.sin(cam.pitch),dz=-Math.cos(cam.yaw)*cp;if(me.mode=='foot'){tx+=-Math.cos(cam.yaw)*.45;tz+=Math.sin(cam.yaw)*.45}let L=dist;for(let s=.4;s<=dist;s+=.2){const x=tx+dx*s,y=ty+dy*s,z=tz+dz*s;if(W.solid(x,y,z)||y<ground(x,z,y)+.25){L=Math.max(.5,s-.35);break}}cam.d=L<cam.d?L:damp(cam.d,L,4,dt);
  cam.shake=Math.max(0,cam.shake-dt*1.4);const q=cam.shake*.35;cam.pos.set(tx+dx*cam.d+rnd(-q,q),ty+dy*cam.d+rnd(-q,q),tz+dz*cam.d+rnd(-q,q));cam.look.set(tx,ty,tz);camera.position.copy(cam.pos);camera.lookAt(cam.look);const tf=62+(me.mode=='drive'?Math.abs(truck.vf)*.55+(truck.nitro?10:0):0);cam.fov=damp(cam.fov||62,tf,4,dt);if(Math.abs(camera.fov-cam.fov)>.05){camera.fov=cam.fov;camera.updateProjectionMatrix()}}

// ---------- harita ve yol tarifi ----------
let mapC,gps=null,gpsT=0;const MS=1.5,MW=(X1-X0+80)*MS,MH=(PROM-Z0+130)*MS,mpx=x=>(x-X0+40)*MS,mpz=z=>(z-Z0+40)*MS;
function drawMap(){mapC=document.createElement('canvas');mapC.width=MW;mapC.height=MH;const c=mapC.getContext('2d');c.fillStyle='#3e5a45';c.fillRect(0,0,MW,MH);c.fillStyle='#1b5566';c.fillRect(0,mpz(PROM),MW,MH);c.fillStyle='#8a8069';c.fillRect(0,mpz(Z1),MW,34*MS);c.fillStyle='#59665f';for(let i=0;i<NX;i++)for(let j=0;j<NZ;j++){const sp=i==2&&j==3||i==4&&j==1||i==6&&j==5;c.fillStyle=sp?'#5d8a4a':j<2?'#6f6450':'#54615c';c.fillRect(mpx(X(i)+6),mpz(Z(j)+6),60*MS,60*MS)}c.strokeStyle='#d8d3c3';c.lineWidth=9*MS;for(let i=0;i<=NX;i++){c.beginPath();c.moveTo(mpx(X(i)),mpz(Z0)-6);c.lineTo(mpx(X(i)),mpz(Z1)+6);c.stroke()}for(let j=0;j<=NZ;j++){c.beginPath();c.moveTo(mpx(X0)-6,mpz(Z(j)));c.lineTo(mpx(X1)+6,mpz(Z(j)));c.stroke()}c.fillStyle='#8a6a48';c.fillRect(mpx(X(6)+6),mpz(PROM),8*MS,64*MS);c.fillStyle='#f0b52a';for(const r of W.ramps)c.fillRect(mpx(r.x+r.dx*3)-4,mpz(r.z+r.dz*3)-4,8,8)}
function icons(c,s,rot){const dot=(x,z,col,r,t)=>{c.save();c.translate(mpx(x),mpz(z));c.rotate(-rot);c.fillStyle=col;c.strokeStyle='#10201f';c.lineWidth=2*s;c.beginPath();c.arc(0,0,r*s,0,7);c.fill();c.stroke();if(t){c.fillStyle='#10201f';c.font=`800 ${r*1.35*s}px Arial`;c.textAlign='center';c.textBaseline='middle';c.fillText(t,0,s)}c.restore()};
  if(gps){c.strokeStyle='#ff6a13';c.lineWidth=5.5*MS;c.lineJoin='round';c.beginPath();gps.forEach((p,i)=>i?c.lineTo(mpx(p[0]),mpz(p[1])):c.moveTo(mpx(p[0]),mpz(p[1])));c.stroke()}
  dot(spots.depot.x,spots.depot.z+12,'#12a8a0',13,'D');dot(spots.tea.x,spots.tea.z,'#e8c46a',11,'Ç');orders.forEach((o,i)=>dot(o.d.x,o.d.z,i==act?'#ff6a13':'#ffd08a',13,i+1));if(MIS[D.mis]?.[2]=='wed')dot(spots.stage.x,spots.stage.z,'#ff5fae',13,'♥');if(rival.x!==undefined)dot(rival.x,rival.z,'#e0283a',9,'C');if(me.mode=='foot')dot(truck.x,truck.z,'#4fe0d8',9,'K')}
function mini(){const c=$('#map').getContext('2d'),x=me.mode=='drive'?truck.x:me.x,z=me.mode=='drive'?truck.z:me.z,r=cam.yaw+Math.PI;c.setTransform(1,0,0,1,0,0);c.fillStyle='#3e5a45';c.fillRect(0,0,400,400);c.translate(200,200);c.scale(1.5,1.5);c.rotate(r);c.translate(-mpx(x),-mpz(z));c.drawImage(mapC,0,0);icons(c,1.05,r);c.setTransform(1,0,0,1,200,200);c.rotate(-(me.mode=='drive'?truck.h:me.h)+cam.yaw);c.fillStyle='#fff';c.strokeStyle='#10201f';c.lineWidth=4;c.beginPath();c.moveTo(0,-19);c.lineTo(13,14);c.lineTo(0,7);c.lineTo(-13,14);c.closePath();c.stroke();c.fill()}
function bigMap(){const cv=$('#big canvas'),c=cv.getContext('2d'),s=Math.min(cv.width/MW,cv.height/MH);c.setTransform(1,0,0,1,0,0);c.fillStyle='#1b5566';c.fillRect(0,0,cv.width,cv.height);c.setTransform(s,0,0,s,(cv.width-MW*s)/2,(cv.height-MH*s)/2);c.drawImage(mapC,0,0);icons(c,1.1,0);const x=me.mode=='drive'?truck.x:me.x,z=me.mode=='drive'?truck.z:me.z;c.fillStyle='#fff';c.strokeStyle='#10201f';c.lineWidth=4;c.beginPath();c.arc(mpx(x),mpz(z),10,0,7);c.stroke();c.fill();c.fillStyle='#fff3dc';c.font='800 26px "Barlow Condensed",Arial';c.fillText('D Depo   Ç Çay bahçesi   C Cafer   K Kamyonet   Sarı kare: rampa',24,MH-26)}

// ---------- hedef işareti ----------
const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,16,24,1,true),new THREE.ShaderMaterial({transparent:true,side:2,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},o:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float t,o;void main(){float a=o*pow(1.-u.y,2.6)*(.55+.25*sin(u.y*40.-t*5.));gl_FragColor=vec4(vec3(1.,.45,.1)*a*1.3,a);}'}));beam.visible=false;scene.add(beam);
function target(){const o=cur(),full=truck.slots.includes('full')||me.carry=='full';if(MIS[D.mis]?.[2]=='wed'&&!orders.length&&full)return{x:spots.stage.x,y:spots.stage.y,z:spots.stage.z,n:'Düğün sahnesi'};if(!full&&!tubes.some(t=>t.kind=='full'))return{x:spots.depot.x,y:spots.depot.y,z:spots.depot.z,n:'Depo: tüp bitti'};if(o)return{x:o.d.x,y:o.d.y,z:o.d.z,n:o.name};return null}

// ---------- döngü ----------
let hopOn=false,hopT=0,ilgi=0,fwT=0,rainT=rnd(170,260),rainOn=false,ordT=0;
function fw(){const s=spots.stage,x=s.x+rnd(-45,45),z=PROM+rnd(25,70),y=rnd(28,50);firework(fx,x,y,z);S.boom(.45)}
const head=new THREE.SpotLight(0xfff0d0,0,60,.62,.6,1.6),pts=[];
function lightsUp(){const x=camera.position.x,z=camera.position.z,n=env.night;if(T%.3<.02||!lightsUp.l){lightsUp.l=W.lamps.filter(l=>l.post).map(l=>[Math.hypot(l.x-me.x,l.z-me.z),l]).sort((a,b)=>a[0]-b[0]).slice(0,pts.length)}lightsUp.l.forEach(([d,l],i)=>{pts[i].position.set(l.x,l.y-.3,l.z);pts[i].intensity=n*55*sstep(60,30,d)})}
function playUp(dt){hour=(hour+dt/42)%24;callT-=dt;
  if(me.mode=='drive'){me.x=truck.x;me.z=truck.z;me.y=truck.y;driveUp(dt,true)}else{driveUp(dt,false);footUp(dt)}
  if(!mg){const ps=prompts();let h='';for(const p of ps){h+=`<div>${p[0]?`<kbd>${p[0][3]}</kbd>`:''}${esc(p[1])}</div>`}if(h!=prompts.h){$('#pr').innerHTML=h;prompts.h=h}for(const p of ps)if(p[0]&&hit[p[0]]){hit[p[0]]=0;p[2]();break}}else{if(prompts.h){$('#pr').innerHTML='';prompts.h=''}mgUp(dt)}
  if(me.mode=='drive'&&hit.KeyR){A.station=(A.station+1)%ST.length;D.st=A.station;sub('',ST[A.station]);S.ui()}
  if(hit.KeyH&&me.mode=='drive')S.horn();if(hit.KeyT&&me.mode=='drive'){hopOn=!hopOn;hopT=0;sub('',hopOn?'Hoparlör açık. Yavaş gez ki duysunlar.':'Hoparlör kapalı.')}if(me.mode!='drive')hopOn=false;
  if(hit.KeyY)answer(1);if(hit.KeyN)answer(0);if(hit.Tab&&orders.length){act=(act+1)%orders.length;gpsT=0;S.ui()}
  if(hopOn){hopT-=dt;if(hopT<=0){S.jingle();hopT=4.2}const s=Math.abs(truck.vf);if(s>1&&s<12&&orders.length<3)ilgi+=dt*(.055+D.up.hop*.03)*(1+D.rep*.08);if(ilgi>=1&&!call){ilgi=0;const o=newOrder({near:[truck.x,truck.z],min:18,max:120});o.t=o.tm=Math.round(o.tm*.85);take(o);ev('street');const b=custFor(o);b.g.visible=true;sub(o.name,'Tüpçüüü! Buraya da bir tane!',o.pit)}}
  if(callT<=0&&!call&&orders.length<3&&!mg){callT=rnd(22,36);const m=MIS[D.mis]?.[2];ring(newOrder({rival:D.done>2&&!rival.o&&(m=='rival'||Math.random()<.22),type:m=='sepet'?'sepet':D.done==0?'kapi':undefined,...(D.done==0?{min:50,max:130}:{})}))}
  if(call){call.t-=dt;if(call.t<=0)answer(0)}
  for(const o of[...orders]){if(mg?.o!=o)o.t-=dt;if(o.t<-25){dropOrder(o);rep(-.2);S.bad();toast('Sipariş iptal',o.name+' beklemekten vazgeçti.')}else if(Math.hypot(me.x-o.d.x,me.z-o.d.z)<60)custFor(o)}
  for(const[o,b]of custs)if(b.g.visible)AC.animate(b,0,dt);
  carsUp(dt);pedsUp(dt);tubesUp(dt);rainT-=dt;if(rainT<0){rainOn=!rainOn;rainT=rainOn?rnd(50,80):rnd(200,320);if(rainOn)sub('','Lodos döndü, yağmur geliyor. Yollar kayacak.')}env.rain=damp(env.rain,rainOn?1:0,.35,dt);
  if(show>0){show-=dt;fwT-=dt;if(fwT<0){fwT=rnd(.25,.8);fw()}}
  // gps
  gpsT-=dt;if(gpsT<0){gpsT=.6;const t=target();gps=t?W.route(me.x,me.z,t.x,t.z):null}
  const t=target(),de=$('#dst');beam.visible=!!t&&!mg;if(t){beam.position.set(t.x,t.y+8,t.z);beam.material.uniforms.t.value=T;beam.material.uniforms.o.value=lerp(.1,1,sstep(3,16,Math.hypot(t.x-me.x,t.z-me.z)));const p=project(t.x,t.y+3.2,t.z),vis=p.v&&!mg;de.style.display=vis?'':'none';if(vis){de.style.left=clamp(p.x,60,innerWidth-60)+'px';de.style.top=clamp(p.y,70,innerHeight-60)+'px';de.firstChild.textContent=`${t.n}, ${Math.round(Math.hypot(t.x-me.x,t.z-me.z))} m`}}else de.style.display='none';
  ordT-=dt;if(ordT<0){ordT=.25;$('#ord').innerHTML=orders.map((o,i)=>`<div class="${i==act?'a':''}"><em>${Math.max(0,Math.ceil(o.t))} sn</em><b>${esc(o.name)}</b><small>${o.fl?o.fl+'. kat. ':''}${tp[o.type]}${o.rival?'. Cafer yolda!':''}</small><i class="tm ${o.t/o.tm<.3?'r':''}" style="width:${clamp(o.t/o.tm,0,1)*100}%"></i></div>`).join('')||`<div><small>Sipariş bekleniyor. ${me.mode=='drive'?'T ile hoparlörü aç, mahalle duysun.':'Kamyonete bin, telefon birazdan çalar.'}</small></div>`;
    const hh=hour|0,mm=((hour-hh)*60|0);$('#clk').textContent=String(hh).padStart(2,'0')+'.'+String(mm).padStart(2,'0')+(env.rain>.3?' Yağmurlu':'');$('#drv').style.display=me.mode=='drive'?'':'none';$('#nit').style.display=$('#nit').previousElementSibling.style.display=D.up.nitro?'':'none';$('#ilw').style.display=hopOn?'':'none'}
  if(me.mode=='drive'){$('#spd').innerHTML=Math.round(Math.abs(truck.vf)*3.6)+'<small>km/sa</small>';$('#nit i').style.width=truck.nit*100+'%'}$('#ilg i').style.width=ilgi*100+'%';mini();
  if(hit.KeyM){state='map';bigMap();$('#big').classList.add('on')}}
let last=0,fps=60,slow=0;function frame(now){requestAnimationFrame(frame);const raw=(now-last)/1000;last=now;step(Math.min(.05,raw||.016),raw)}
function step(dt,raw=dt){fps=lerp(fps,1/Math.max(.001,raw),.05);
  if(state=='play'||state=='title'){T+=dt;if(state=='play'){const n=dt>.026?2:1;for(let i=0;i<n;i++){playUp(dt/n);if(state!='play')break;for(const k in hit)hit[k]=0}}else{hour=18.15;truck.y=ground(truck.x,truck.z);driveUp(dt,false);carsUp(dt);pedsUp(dt);AC.animate(hero,0,dt)}seaUp()}
  else if(state=='map'&&(hit.KeyM||hit.Escape)){state='play';$('#big').classList.remove('on')}
  for(const k in hit)hit[k]=0;camUp(dt);fx.sky.position.copy(camera.position);const f=state=='title'?spots.start:me;fx.time(hour,dt,v4.set(f.x,hill(f.x,Math.min(f.z,PROM)),f.z).clone(),T);lightsUp();
  if(subT>0&&state=='play'){subT-=dt;if(subT<=0)$('#sub').innerHTML=''}for(const b of[...bubs]){b.t-=dt;const p=project(...b.getP());b.e.style.display=p.v?'':'none';b.e.style.left=p.x+'px';b.e.style.top=p.y+'px';if(b.t<0){b.e.remove();bubs.splice(bubs.indexOf(b),1)}}
  audioUp({drive:me.mode=='drive'&&state=='play',rpm:truck.rpm||0,thr:truck.thr||0,sp:Math.abs(truck.vf),skid:me.mode=='drive'?truck.skid:0,hiss:truck.nitro?1:0,rain:env.rain,sea:sstep(Z1-110,PROM,me.z),wind:clamp(Math.abs(truck.vf)/25,0,1)*(me.mode=='drive'?1:0),night:env.night,paused:state!='play',dt});
  fx.render(dt);
  if(state=='play'&&fps<27&&T>6){slow+=raw;if(slow>4&&fx.q>0){slow=0;fps=60;fx.quality(fx.q-1);D.q=fx.q;sub('','Akıcılık için görüntü kalitesi düşürüldü. Esc menüsünden değiştirebilirsin.')}}else slow=0}

// ---------- girdiler ----------
addEventListener('keydown',e=>{if(['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&state=='play')e.preventDefault();if(!e.repeat)hit[e.code]=1;const c=e.code=='ShiftRight'?'ShiftLeft':e.code;keys[c]=1;if(e.code=='Escape'&&state=='shop')$('#shx').click();if(e.code=='Escape'&&state=='play'&&!document.pointerLockElement)pause()});
addEventListener('keyup',e=>{keys[e.code=='ShiftRight'?'ShiftLeft':e.code]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
let drag=false;addEventListener('mousedown',()=>{drag=true});addEventListener('mouseup',()=>drag=false);$('#g').addEventListener('click',()=>{if(state=='play')lock()});
addEventListener('mousemove',e=>{if(state!='play'||!(document.pointerLockElement||drag))return;const k=.0023*D.ms;cam.yaw-=clamp(e.movementX,-150,150)*k;cam.pitch=clamp(cam.pitch+clamp(e.movementY,-150,150)*k,-.45,1.2);cam.idle=0});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement)return;if(state=='play')pause();else if(state=='map')hit.KeyM=1});addEventListener('resize',()=>fx.size());document.addEventListener('visibilitychange',()=>{if(document.hidden&&state=='play')pause()});
function pause(){state='pause';paused=true;$('#pau').classList.add('on');optH();save()}
function resume(){state='play';paused=false;$('#pau').classList.remove('on');last=performance.now();lock()}
function optH(){$('#ql').innerHTML=['Düşük','Orta','Yüksek','Ultra'].map((n,i)=>`<button data-q="${i}" class="${fx.q==i?'s':''}">${n}</button>`).join('');$('#vo').value=D.vol;$('#ms').value=D.ms;$('#vc').textContent=A.voice?'Açık':'Kapalı'}
$('#ql').onclick=e=>{const q=e.target.dataset.q;if(q!==undefined){fx.quality(D.q=+q);optH()}};$('#vo').oninput=e=>setVol(D.vol=+e.target.value);$('#ms').oninput=e=>D.ms=+e.target.value;$('#vc').onclick=()=>{D.voice=A.voice=!A.voice;optH()};$('#res').onclick=resume;
$('#rst').onclick=()=>{place();resume()};
function place(){const s=spots.start;Object.assign(truck,{x:s.x,z:s.z,h:0,vf:0,vl:0,vy:0,air:0,vg:0});truck.y=truck.py=ground(s.x,s.z);if(mg)endMG(false);if(me.mode=='drive'){cam.yaw=0}else{me.x=s.x-2.6;me.z=s.z-1.6;me.y=ground(me.x,me.z)}}
function begin(){audioInit();setVol(D.vol);A.voice=D.voice;A.station=D.st;state='play';hour=16.4;$('#ttl').classList.remove('on');$('#hud').classList.add('on');cam.yaw=.25;me.h=.2;misStart();hudS();lock();cam.pos.copy(camera.position);sub('Usta','Kamyonet hazır. F ile bin, telefon çalınca Y ile aç.',.6)}
$('#go').onclick=begin;$('#nw').onclick=()=>{D={...structuredClone(DEF),q:D.q,ms:D.ms,vol:D.vol};truck.slots=Array(cap()).fill('full');refreshSlots();save();begin()};

// ---------- kurulum ----------
async function boot(){try{await Promise.race([document.fonts.load('800 60px "Barlow Condensed"','ŞĞİ'),new Promise(r=>setTimeout(r,2500))])}catch{}await new Promise(r=>setTimeout(r,30));
  W.buildWorld(scene);$('#lds').textContent='Çay demleniyor…';await new Promise(r=>setTimeout(r,20));fx=makeFx(renderer,scene,camera);G.truck=AC.truck();scene.add(G.truck.root);scene.add(head,head.target);for(let i=0;i<5;i++){const p=new THREE.PointLight(0xffb468,0,22,1.7);pts.push(p);scene.add(p)}
  hero=AC.person({top:'#f1e6cf',vest:'#12a8a0',pants:'#37414c',cap:'#ff6a13',mus:1,hair:'#1f1510',short:1});scene.add(hero.g);truck.slots=Array(cap()).fill('full');refreshSlots();place();makeTraffic();makeLife();makeSea();drawMap();hudS();{const gl=renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info'),n=x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):'';if(!D.done&&/intel|swiftshader|basic render/i.test(n)&&!/arc/i.test(n))D.q=1}fx.quality(D.q);
  $('#ttl').classList.add('on');if(!D.done)$('#nw').style.display='none';else $('#go').textContent='Devam et';last=performance.now();requestAnimationFrame(frame);setTimeout(()=>{$('#ld').style.opacity=0;setTimeout(()=>$('#ld').remove(),600)},250)}
window.__G={truck,me,cam,keys,hit,get orders(){return orders},get mg(){return mg},get D(){return D},get state(){return state},set hour(h){hour=h},get hour(){return hour},env,step,take,newOrder,startMG,ring,spots,W,renderer,get fps(){return fps},rain(v){rainOn=v;rainT=99;env.rain=v?1:0},ev,tubes,cars,rival,finale,begin,enter,exit,refreshSlots,setCarry,fx:()=>fx,play(){state='play'}};
boot().catch(e=>{console.error(e);$('#ld').innerHTML='<div>Oyun açılamadı<small>Tarayıcında WebGL2 ve donanım hızlandırma açık olmalı.</small></div>'});
