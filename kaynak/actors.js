import * as THREE from 'three';
import {Geo,sideExtrude} from './util.js';
import {M,tubeGeo} from './world.js';
import {board} from './textures.js';
const cap=(r,l)=>new THREE.CapsuleGeometry(r,l,5,12),sph=(r,a=16,b=12)=>new THREE.SphereGeometry(r,a,b);
export function person(o={}){const s=o.skin||'#d9a27c',t=o.top||'#4d7ea8',p=o.pants||'#39414d',h=o.hair||'#2a1c12',g=new Geo();
  const W=o.fat?1.3:1;g.at(cap(.19,.32),0,1.17,0,t,0,0,0,W,1,W*.82);g.at(sph(.175),0,.93,0,o.skirt||p,0,0,0,W,.8,W*.85);
  g.cyl(0,1.48,0,.065,.14,s,8);g.at(sph(.155,20,16),0,1.64,0,s,0,0,0,.95,1.12,1);g.at(sph(.032,8,6),0,1.62,.155,s);for(const e of[-1,1]){g.at(sph(.024,8,6),e*.058,1.665,.137,'#fff');g.at(sph(.014,6,5),e*.058,1.664,.156,'#1b120c');g.box(e*.058,1.71,.142,.06,.014,.02,h);g.at(sph(.03,6,5),e*.15,1.64,0,s)}
  if(o.scarf){g.at(sph(.18,18,14),0,1.675,-.04,o.scarf,0,0,0,1,1.08,.98);g.at(sph(.15,14,10),0,1.5,0,o.scarf,0,0,0,1.15,.6,1.05)}
  else if(!o.bald)g.at(sph(.165,16,10),0,1.69,-.025,h,-.25,0,0,1,.98,1.02);if(o.bald)g.at(sph(.158,14,10),0,1.63,-.035,h,0,0,0,1.02,.6,1);
  if(o.mus){g.at(cap(.02,.06),-.036,1.575,.152,h,0,0,1.25);g.at(cap(.02,.06),.036,1.575,.152,h,0,0,-1.25)}
  if(o.cap){g.at(sph(.18,18,8),0,1.765,-.02,o.cap,0,0,0,1.03,.62,1.06);g.cyl(0,1.755,-.02,.188,.04,o.cap,18);g.cyl(0,1.745,.13,.13,.022,o.cap,14)}
  if(o.vest){g.at(cap(.197,.28),0,1.165,-.01,o.vest,0,0,0,W,1,W*.84);g.box(0,1.2,.165*W,.07,.46,.02,t);g.box(0,1.12,-.172*W,.3,.07,.02,'#ffe9b0')}
  if(o.skirt)g.cyl(0,.62,0,.3*W,.62,o.skirt,14,.18*W);
  const r=new THREE.Group(),mk=(G,x,y)=>{const m=new THREE.Mesh(G,M.plain);m.castShadow=true;m.position.set(x,y,0);r.add(m);return m};mk(g.geom(),0,0);
  const arm=new Geo();arm.at(cap(.058,.2),0,-.13,0,t);arm.at(cap(.048,.2),0,-.39,.01,o.short?s:t);arm.at(sph(.058,8,6),0,-.55,.015,s);const A=arm.geom();
  const leg=new Geo();leg.at(cap(.085,.24),0,-.18,0,p);leg.at(cap(.07,.26),0,-.54,0,p);leg.at(cap(.06,.13),0,-.8,.05,'#2b211a',Math.PI/2);const L=leg.geom();
  const b={g:r,al:mk(A,.25*W,1.37),ar:mk(A,-.25*W,1.37),ll:mk(L,.095,.88),lr:mk(L,-.095,.88),ph:Math.random()*6};b.al.rotation.z=.12;b.ar.rotation.z=-.12;return b}
export function animate(b,sp,dt,carry){b.ph+=dt*(2.2+sp*2.1);const a=Math.min(1,sp/3),s=Math.sin(b.ph)*(.2+a*.65)*(sp>.15?1:0);b.ll.rotation.x=s;b.lr.rotation.x=-s;b.g.children[0].position.y=sp>.15?Math.abs(Math.cos(b.ph))*.035*a:Math.sin(b.ph*.6)*.004;
  if(carry){b.al.rotation.x=-2.75;b.ar.rotation.x=-s*.6;b.al.rotation.z=.35}else{b.al.rotation.x=-s*.85;b.ar.rotation.x=s*.85;b.al.rotation.z=.12}}
export const FOLK=[{top:'#8a3d5c',skirt:'#4a3a52',scarf:'#d9b45a',fat:1},{top:'#3f6f8f',pants:'#2e3440',mus:1},{top:'#c9c2b0',pants:'#5a5245',bald:1,mus:1,hair:'#aaa49a',fat:1},{top:'#d8552f',pants:'#2b4a7a',short:1,hair:'#5a3418'},{top:'#4c7f55',skirt:'#2f4636',scarf:'#e6dfd2'},{top:'#e3c04b',pants:'#2d2d33',short:1,hair:'#17110c',skin:'#c48a62'},{top:'#6a4f8f',skirt:'#6a4f8f',hair:'#6b3a1c',short:1},{top:'#55585e',pants:'#33363b',cap:'#6b5a44',mus:1,hair:'#8d877c'}];
export function folk(i){return person(FOLK[i%FOLK.length])}
export function critter(kind,c){const g=new Geo(),d=kind=='dog',k=d?1.75:1;g.at(cap(.085*k,.24*k),0,.24*k,0,c,Math.PI/2);g.at(sph(.085*k),0,.36*k,.21*k,c);g.at(sph(.04*k,8,6),0,.34*k,.285*k,'#efe2cc');for(const e of[-1,1]){g.at(new THREE.ConeGeometry(.032*k,.07*k,5),e*.045*k,.45*k,.2*k,c);g.at(sph(.011*k,5,4),e*.034*k,.38*k,.283*k,'#111')}g.at(cap(.018*k,.2*k),0,.38*k,-.24*k,c,-.5);
  const r=new THREE.Group(),b=new THREE.Mesh(g.geom(),M.plain);b.castShadow=true;r.add(b);const l=new Geo();l.at(cap(.024*k,.14*k),0,-.09*k,0,c);const G=l.geom(),legs=[];for(const[x,z]of[[1,1],[-1,1],[1,-1],[-1,-1]]){const m=new THREE.Mesh(G,M.plain);m.position.set(x*.05*k,.19*k,z*.13*k);r.add(m);legs.push(m)}return{g:r,legs,ph:0}}
let TG;export function tubeMesh(kind){TG||=[0,1,2].map(k=>{const g=new Geo();tubeGeo(g,0,-.38,0,k);return g.geom()});const m=new THREE.Mesh(TG[kind=='empty'?2:kind=='b'?1:0],M.shiny);m.castShadow=true;return m}
export function truck(paint='#12a8a0',accent='#ff6a13',txt='KIVILCIM TÜP'){const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const paintM=new THREE.MeshPhysicalMaterial({vertexColors:true,color:paint,roughness:.32,metalness:.1,clearcoat:1,clearcoatRoughness:.12});
  const c=new Geo(),d=new Geo(),s=new Geo();
  c.add(sideExtrude([[.38,.5],[2.12,.5],[2.22,.62],[2.22,.98],[2.1,1.12],[1.72,1.22],[1.3,1.98],[1.15,2.06],[.5,2.06],[.38,1.96]],1.72,.09),null,'#fff');
  for(const e of[-1,1]){s.add(sideExtrude([[.56,1.2],[1.55,1.2],[1.2,1.86],[.56,1.86]],.02,0),new THREE.Matrix4().makeTranslation(e*.862,0,0),'#16242c');d.box(e*.868,.86,1.15,.012,.14,1.6,accent);d.box(e*.875,1.08,.68,.03,.045,.16,'#ddd');d.box(e*1.02,1.32,1.5,.2,.26,.07,'#1a1c1f');d.box(e*.9,1.25,1.5,.16,.04,.04,'#1a1c1f')}
  s.at(new THREE.BoxGeometry(1.46,.76,.02),0,1.625,1.6,'#16242c',-.505);d.at(new THREE.BoxGeometry(.6,.025,.03),.3,1.34,1.77,'#111',-.5,0,.18);
  d.box(0,.56,2.29,1.74,.2,.14,'#e6e6e3');d.box(0,.86,2.3,.95,.22,.04,'#1b1d20');for(let k=0;k<4;k++)d.box(0,.79+k*.05,2.325,.9,.014,.02,'#b9bdc0');for(const e of[-1,1])d.cyl(e*.64,.86,2.28,.16,.08,'#c9cccf',16,.16,Math.PI/2);d.box(0,.58,2.37,.52,.12,.02,'#f5f5f5');
  d.box(0,.48,-.2,1.2,.16,4.3,'#24272a');
  c.box(0,.74,-.98,1.78,.12,2.62,'#fff');for(const e of[-1,1]){c.box(e*.86,.98,-.98,.07,.4,2.62,'#fff');d.box(e*.9,.98,-.98,.012,.13,2.5,accent);for(let k=0;k<4;k++)d.box(e*.86,1.32,-2.2+k*.82,.05,.32,.05,'#e8e2d2');d.box(e*.86,1.48,-.98,.055,.055,2.55,'#e8e2d2')}c.box(0,.98,.28,1.78,.4,.06,'#fff');c.box(0,.94,-2.28,1.78,.3,.06,'#fff');d.box(0,1.48,.27,1.72,.055,.055,'#e8e2d2');d.box(0,.5,-2.33,1.7,.14,.1,'#e6e6e3');
  for(const e of[-1,1]){d.at(new THREE.CylinderGeometry(.2,.06,.36,16),e*.5,2.24,1.1,'#e8e2d2',Math.PI/2);d.cyl(e*.5,2.24,1.285,.16,.01,'#3a3a3a',14,.16,Math.PI/2);d.box(e*.5,2.1,1,.06,.16,.2,'#333')}
  const add=(g,m)=>{const q=g.mesh(m);q.matrixAutoUpdate=true;body.add(q);return q};add(c,paintM);add(d,M.shiny);add(s,new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.06,metalness:.4,clearcoat:1}));
  const bt=board(txt,'',accent);const bm=new THREE.MeshStandardMaterial({map:bt,emissiveMap:bt,emissive:0xffffff,emissiveIntensity:.1});for(const e of[1,-1]){const b=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.375),bm);b.position.set(0,2.36,e>0?.72:.6);if(e<0)b.rotation.y=Math.PI;body.add(b)}const bb=new THREE.Mesh(new THREE.BoxGeometry(1.56,.43,.1),new THREE.MeshStandardMaterial({color:0x22262a}));bb.position.set(0,2.36,.66);body.add(bb);
  const hl=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xfff0cc,emissiveIntensity:.2}),tl=new THREE.MeshStandardMaterial({color:0x8a1010,emissive:0xff1a10,emissiveIntensity:.3});for(const e of[-1,1]){const a=new THREE.Mesh(new THREE.CylinderGeometry(.125,.125,.02,16),hl);a.rotation.x=Math.PI/2;a.position.set(e*.64,.86,2.33);body.add(a);const b=new THREE.Mesh(new THREE.BoxGeometry(.22,.14,.03),tl);b.position.set(e*.72,.68,-2.33);body.add(b)}
  const wg=new Geo();wg.cyl(0,0,0,.36,.24,'#151517',22,.36,0,Math.PI/2);wg.cyl(0,0,0,.2,.26,'#d9dcdf',14,.2,0,Math.PI/2);for(let k=0;k<5;k++)wg.box(0,Math.sin(k*1.257)*.12,Math.cos(k*1.257)*.12,.275,.06,.06,'#333');wg.cyl(0,0,0,.06,.29,accent,8,.06,0,Math.PI/2);const WG=wg.geom();
  const wheels=[[-.82,1.42],[.82,1.42],[-.82,-1.4],[.82,-1.4]].map(([x,z])=>{const h=new THREE.Group(),m=new THREE.Mesh(WG,M.shiny);m.castShadow=true;h.position.set(x,.36,z);h.add(m);root.add(h);return{h,m,z}});
  const slots=[];for(let r=0;r<4;r++)for(const x of[-.56,0,.56])slots.push(new THREE.Vector3(x,1.18,-.12-r*.56));
  return{root,body,wheels,slots,hl,tl,bm,paintM}}
