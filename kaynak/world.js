import * as THREE from 'three';
import {Geo,RNG,clamp,lerp,sstep,sideExtrude} from './util.js';
import * as T from './textures.js';
export const NX=8,NZ=7,P=72,RW=6,X0=-NX*P/2,Z0=-NZ*P/2,SEA=0;
export const X=i=>X0+i*P,Z=j=>Z0+j*P;
export const X1=X(NX),Z1=Z(NZ),PROM=Z1+34;
export const plats=[],ramps=[];
export function hill(x,z){
  const t=sstep(Z1-40,Z0-30,z),c=sstep(Z1-20,Z1-120,z);
  let y=1.7+t*30+c*(2.6*Math.sin(x*.014+1)*Math.sin(z*.019+.6)+1.2*Math.sin(x*.031+2));
  const ox=Math.max(0,Math.abs(x)-X1-30),oz=Math.max(0,Z0-30-z),o=Math.hypot(ox,oz);
  y+=c*(o*.2+Math.min(o,90)*.14*Math.sin(x*.02+z*.013));return y}
export function inBlock(x,z){if(x<X0||x>X1||z<Z0||z>Z1)return false;const a=(x-X0)%P,b=(z-Z0)%P;return a>RW&&a<P-RW&&b>RW&&b<P-RW}
export function ground(x,z,y=1e9){
  let g;if(z>PROM)g=-5;else{g=hill(x,z);if(inBlock(x,z)||z>Z1+RW)g+=.15}
  for(const p of plats)if(x>p.x0&&x<p.x1&&z>p.z0&&z<p.z1&&y>p.y-1)g=Math.max(g,p.y);
  for(const r of ramps){const dx=x-r.x,dz=z-r.z,l=dx*r.dx+dz*r.dz,s=Math.abs(-dx*r.dz+dz*r.dx);if(s<r.w/2&&l>0&&l<r.len){const q=r.y+l/r.len*r.h;if(q>g&&q-y<1)g=q}}
  return g}
// Çarpışma ızgarası
const CS=12,grid=new Map();const key=(a,b)=>a*4096+b;
export function addBox(x0,x1,z0,z1,y0,y1,o={}){const b={x0,x1,z0,z1,y0,y1,...o};for(let a=Math.floor(x0/CS);a<=Math.floor(x1/CS);a++)for(let c=Math.floor(z0/CS);c<=Math.floor(z1/CS);c++){const k=key(a+512,c+512);(grid.get(k)||grid.set(k,[]).get(k)).push(b)}return b}
export function near(x,z){return grid.get(key(Math.floor(x/CS)+512,Math.floor(z/CS)+512))||[]}
export function collide(x,z,r,y0,y1){let nx=0,nz=0,hit=0;const seen=new Set();
  for(const[a,b]of[[0,0],[r,r],[r,-r],[-r,r],[-r,-r]])for(const q of near(x+a,z+b)){if(seen.has(q))continue;seen.add(q);if(y0>q.y1||y1<q.y0)continue;
    const cx=clamp(x,q.x0,q.x1),cz=clamp(z,q.z0,q.z1);let dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);
    if(d===0){const m=[[x-q.x0,-1,0],[q.x1-x,1,0],[z-q.z0,0,-1],[q.z1-z,0,1]].sort((a,b)=>a[0]-b[0])[0];x+=m[1]*(m[0]+r);z+=m[2]*(m[0]+r);nx+=m[1];nz+=m[2];hit=1}
    else if(d<r){dx/=d;dz/=d;x+=dx*(r-d);z+=dz*(r-d);nx+=dx;nz+=dz;hit=1}}
  const l=Math.hypot(nx,nz)||1;return{x,z,nx:nx/l,nz:nz/l,hit}}
export function solid(x,y,z){for(const q of near(x,z))if(!q.thin&&x>q.x0&&x<q.x1&&z>q.z0&&z<q.z1&&y>q.y0&&y<q.y1)return true;return false}
export function roadPoint(x,z){const i=clamp(Math.round((x-X0)/P),0,NX),j=clamp(Math.round((z-Z0)/P),0,NZ);
  if(Math.abs(x-X(i))<Math.abs(z-Z(j))){const b=clamp(Math.floor((z-Z0)/P),0,NZ-1);return{x:X(i),z:clamp(z,Z0,Z1),n:[[i,b],[i,b+1]]}}
  const a=clamp(Math.floor((x-X0)/P),0,NX-1);return{x:clamp(x,X0,X1),z:Z(j),n:[[a,j],[a+1,j]]}}
export function route(ax,az,bx,bz){const a=roadPoint(ax,az),b=roadPoint(bx,bz);
  if(a.n+''==b.n+''){const r=[[a.x,a.z],[b.x,b.z]];r.len=Math.hypot(a.x-b.x,a.z-b.z);return r}
  let best=null;for(const s of a.n)for(const e of b.n){const d=Math.hypot(a.x-X(s[0]),a.z-Z(s[1]))+P*(Math.abs(s[0]-e[0])+Math.abs(s[1]-e[1]))+Math.hypot(b.x-X(e[0]),b.z-Z(e[1]));if(!best||d<best.d)best={d,s,e}}
  const r=[[a.x,a.z]];let[i,j]=best.s;r.push([X(i),Z(j)]);while(i!=best.e[0]){i+=Math.sign(best.e[0]-i);r.push([X(i),Z(j)])}while(j!=best.e[1]){j+=Math.sign(best.e[1]-j);r.push([X(i),Z(j)])}r.push([b.x,b.z]);r.len=best.d;return r}

export const doors=[],lamps=[],catSpots=[],parked=[];export const spots={};
export const M={};            // paylaşılan malzemeler
export const nightMats=[];    // gece parlayanlar [mat, gündüz, gece]
export const CARC=['#d8d8d6','#1f2226','#8c1d1d','#27486d','#b9bdc2','#e9e4d6','#4e5a3c','#c77a1c','#5a2d4a','#2f6f6a'];
const WALL=['#efe3cb','#e6c9a0','#d99a78','#c9705a','#e7b6a4','#9fb8b5','#b9c7a6','#dfd9cc','#c7b5d0','#8fb0c4','#e8d27c','#d8c4a8','#f2ede2'];
export function makeMats(){
  const f=[0,1,2].map(s=>T.facade(31+s*7,s)),si=T.signs(),fr=T.fronts(),vc={vertexColors:true};
  M.fac=f.map(t=>new THREE.MeshStandardMaterial({...vc,map:t.map,emissiveMap:t.em,emissive:0xffffff,roughnessMap:t.ro,roughness:1}));
  M.sign=new THREE.MeshStandardMaterial({map:si.map,emissiveMap:si.em,emissive:0xffffff,roughness:.5});
  M.front=new THREE.MeshStandardMaterial({map:fr.map,emissiveMap:fr.em,emissive:0xffffff,roughness:.25});
  M.plain=new THREE.MeshStandardMaterial({...vc,roughness:.82});
  M.shiny=new THREE.MeshStandardMaterial({...vc,roughness:.28,metalness:.25});
  M.tile=new THREE.MeshStandardMaterial({...vc,map:T.tiles(),roughness:.85});
  M.road=new THREE.MeshStandardMaterial({map:T.road(1),roughness:.92});M.asph=new THREE.MeshStandardMaterial({map:T.road(0),roughness:.92});
  M.mark=new THREE.MeshStandardMaterial({color:0xe6e3d8,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  M.pave=new THREE.MeshStandardMaterial({...vc,map:T.paving(),roughness:.9});
  M.grass=new THREE.MeshStandardMaterial({...vc,map:T.grass(),roughness:1});
  M.leaf=new THREE.MeshStandardMaterial({...vc,roughness:.9});
  M.bulb=new THREE.MeshStandardMaterial({color:0x888070,emissive:0xffc27a,roughness:.4});
  M.neon=new THREE.MeshBasicMaterial({vertexColors:true});
  M.pool=new THREE.MeshBasicMaterial({vertexColors:true,map:T.glow(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,fog:false});
  nightMats.push(...M.fac.map(m=>[m,0,1.05]),[M.sign,.12,2.1],[M.front,.1,1.3],[M.bulb,0,5]);
}
function patch(g,x0,x1,z0,z1,nx,nz,off,uvf,color){const o=g.nv,c=new THREE.Color(color||'#fff');for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=lerp(x0,x1,i/nx),z=lerp(z0,z1,j/nz);g.p.push(x,hill(x,z)+off,z);
    const a=hill(x-.5,z)-hill(x+.5,z),b=hill(x,z-.5)-hill(x,z+.5),l=Math.hypot(a,1,b);g.n.push(a/l,1/l,b/l);g.u.push(...uvf(x,z,i/nx,j/nz));g.c.push(c.r,c.g,c.b)}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=o+j*(nx+1)+i,b=a+1,d=a+nx+1,e=d+1;g.i.push(a,d,b,b,d,e)}}
const wuv=s=>(x,z)=>[x/s,z/s];
function curb(g,ax,az,bx,bz,ox,oz){const n=14;for(let k=0;k<n;k++){const a=k/n,b=(k+1)/n,x0=lerp(ax,bx,a),z0=lerp(az,bz,a),x1=lerp(ax,bx,b),z1=lerp(az,bz,b),y0=hill(x0,z0),y1=hill(x1,z1);
    const c=k%2?'#cfc9bb':'#bdb6a7';g.quad([x0,y0-.25,z0],[x1,y1-.25,z1],[x1,y1+.17,z1],[x0,y0+.17,z0],c);g.quad([x0,y0+.17,z0],[x1,y1+.17,z1],[x1+ox*.3,y1+.17,z1+oz*.3],[x0+ox*.3,y0+.17,z0+oz*.3],c)}}

export function buildWorld(scene){
  const R=RNG(2024);makeMats();const W=new THREE.Group();scene.add(W);const pools=new Geo(),neon=new Geo(),marks=new Geo();
  const pool=(x,z,r,c,off=.2)=>{const n=3;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const q=(u,v)=>{const a=x+(u*2-1)*r,b=z+(1-v*2)*r;return[a,hill(a,b)+off,b]};const u0=i/n,u1=(i+1)/n,v0=j/n,v1=(j+1)/n;pools.quad(q(u0,v0),q(u1,v0),q(u1,v1),q(u0,v1),c,[u0,v0,u1,v1])}};
  function lampPost(x,z,ox=0,oz=0){lamps.push({x,z,y:hill(x,z)+5.6,ox,oz,post:1,s:1});addBox(x-.12,x+.12,z-.12,z+.12,hill(x,z)-1,hill(x,z)+5,{thin:1});pool(x+ox*1.2,z+oz*1.2,7.5,'#7a5228')}
  // yollar
  {const r=new Geo(),a=new Geo();
   for(let i=0;i<=NX;i++)for(let j=0;j<NZ;j++)patch(r,X(i)-RW,X(i)+RW,Z(j)+RW,Z(j+1)-RW,4,20,0,(x,z,u,v)=>[u,v*5]);
   for(let j=0;j<=NZ;j++)for(let i=0;i<NX;i++)patch(r,X(i)+RW,X(i+1)-RW,Z(j)-RW,Z(j)+RW,20,4,0,(x,z,u,v)=>[v,u*5]);
   for(let i=0;i<=NX;i++)for(let j=0;j<=NZ;j++){patch(a,X(i)-RW,X(i)+RW,Z(j)-RW,Z(j)+RW,4,4,0,wuv(12));
     for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){if(i+dx<0||i+dx>NX||j+dz<0||j+dz>NZ)continue;for(let k=-5;k<=5;k++){const cx=X(i)+dx*8+(dz?k*1.05:0),cz=Z(j)+dz*8+(dx?k*1.05:0),w=dx?1.4:.28,d=dx?.28:1.4,q=(a,b)=>[cx+a,hill(cx+a,cz+b)+.025,cz+b];marks.quad(q(-w,d),q(w,d),q(w,-d),q(-w,-d),'#fff')}}}
   W.add(r.mesh(M.road,false),a.mesh(M.asph,false),marks.mesh(M.mark,false))}
  // dış arazi
  {const g=new Geo(),n=110,S=1700;for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=-S/2+S*i/n,z=-1150+(1150+PROM-1)*j/n,inC=Math.abs(x)<X1+14&&z>Z0-14;const y=hill(x,z)-(inC?1.2:0);g.p.push(x,y,z);const a=hill(x-2,z)-hill(x+2,z),b=hill(x,z-2)-hill(x,z+2),l=Math.hypot(a,4,b);g.n.push(a/l,4/l,b/l);g.u.push(x/7,z/7);const c=new THREE.Color().setHSL(.2+.05*Math.sin(x*.01+z*.02),.3,.55+.12*Math.sin(x*.03)*Math.cos(z*.027));g.c.push(c.r,c.g,c.b)}
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,d=a+n+1;g.i.push(a,d,b,b,d,d+1)}
   patch(g,X0-RW-18,X0-RW,Z0-RW-18,PROM,5,90,.03,wuv(7));patch(g,X1+RW,X1+RW+18,Z0-RW-18,PROM,5,90,.03,wuv(7));patch(g,X0-RW,X1+RW,Z0-RW-18,Z0-RW,100,5,.03,wuv(7));
   W.add(g.mesh(M.grass,false))}
  // sahil bandı
  {const g=new Geo(),q=new Geo();patch(g,X0-24,X1+24,Z1+RW,PROM,120,8,.15,wuv(4),'#f3e6cf');W.add(g.mesh(M.pave,false));curb(q,X0-6,Z1+RW,X1+6,Z1+RW,0,1);
   q.box(0,-1.95,PROM+.15,X1*2+48,7.5,.7,'#8f897d');for(let x=X0-20;x<X1+20;x+=7){q.cyl(x,2.25,PROM-.5,.16,.8,'#2c3036',8,.2);if(R()<.75)q.at(new THREE.IcosahedronGeometry(1.6,0),x+R.r(-2,2),.1,PROM+1.8+R()*1.2,R.pick(['#6d6a63','#7e7a70','#5c5a55']),R()*3,R()*3,0,1,.7,1)}
   W.add(q.mesh(M.plain))}
  // korkuluk
  {const g=new Geo();const rail=(x0,z0,x1,z1)=>{const n=Math.round(Math.hypot(x1-x0,z1-z0)/4);for(let k=0;k<n;k++){const ax=lerp(x0,x1,k/n),az=lerp(z0,z1,k/n),bx=lerp(x0,x1,(k+1)/n),bz=lerp(z0,z1,(k+1)/n),ya=hill(ax,az),yb=hill(bx,bz);const A=[ax,ya+.5,az],B=[bx,yb+.5,bz],C=[bx,yb+.85,bz],D=[ax,ya+.85,az];g.quad(A,B,C,D,'#c9ccd0');g.quad(B,A,D,C,'#c9ccd0');g.box(ax,ya+.4,az,.12,.9,.12,'#8b8f94')}
     addBox(Math.min(x0,x1)-.3,Math.max(x0,x1)+.3,Math.min(z0,z1)-.3,Math.max(z0,z1)+.3,-20,80,{thin:1})};
   rail(X0-9,Z0-9,X1+9,Z0-9);rail(X0-9,Z0-9,X0-9,PROM-1);rail(X1+9,Z0-9,X1+9,PROM-1);W.add(g.mesh(M.shiny))}
  const trees=[],pines=[],palms=[];
  const tree=(x,z,s=1)=>{trees.push([x,hill(x,z)+.1,z,s*R.r(.85,1.2)]);addBox(x-.18,x+.18,z-.18,z+.18,hill(x,z)-1,hill(x,z)+3,{thin:1})};

  // bina
  function building(B,cx,cz,w,d,nx,nz,o){const{g,fac,tile,sg,fr}=B,tx=nz,tz=-nx;
    const hx=tx?w/2:d/2,hz=tx?d/2:w/2,x0=cx-hx,x1=cx+hx,z0=cz-hz,z1=cz+hz;
    const fx=cx+nx*d/2,fz=cz+nz*d/2,y0=hill(fx+nx*.5,fz+nz*.5)+.2;
    const F=o.floors,gh=3.5,fh=3.05,top=y0+gh+(F-1)*fh,c=R.pick(WALL),st=o.gece?2:R.i(0,2);
    const pt=(s,u,y)=>[fx+tx*s+nx*u,y,fz+tz*s+nz*u];
    const bx=(s,u,y,a,h,b,k,geo=g)=>geo.box(fx+tx*s+nx*u,y,fz+tz*s+nz*u,tx?a:b,h,tx?b:a,k);
    const C=new THREE.Color(c),dark=C.clone().multiplyScalar(.62);
    const faces=[[x0,z1,x1,z1],[x1,z0,x0,z0],[x1,z1,x1,z0],[x0,z0,x0,z1]];
    for(const[a,b,e,f]of faces){const L=Math.hypot(e-a,f-b),n=Math.max(1,Math.round(L/3.1)),u=R.i(0,7)/8,v=R.i(0,7)/8;
      g.quad([a,y0-6,b],[e,y0-6,f],[e,y0+gh,f],[a,y0+gh,b],C,null,dark);
      if(F>1)fac[st].quad([a,y0+gh,b],[e,y0+gh,f],[e,top,f],[a,top,b],C,[u,v,u+n/8,v+(F-1)/8])}
    addBox(x0,x1,z0,z1,-20,top);
    const bays=Math.max(1,Math.round(w/3.1)),bw=w/bays,side=R()<.5?-1:1,ds=side*(w/2-bw/2);
    // kapı
    bx(ds,.04,y0+1.25,1.9,2.6,.16,'#d8cfbd');bx(ds,.12,y0+1.12,1.35,2.2,.1,R.pick(['#5b2f1c','#28483d','#3a3f45','#7a2a24']));bx(ds,.18,y0+1.35,.5,1.2,.06,'#9fb4b8');bx(ds+.5*side,.2,y0+1.1,.07,.3,.1,'#d9b24c');
    bx(ds,.55,y0+2.75,2.3,.12,1.2,'#cabfae');bx(ds,.45,y0-.05,1.9,.25,.9,'#a59d90');bx(ds-1.12,.06,y0+1.4,.28,.42,.1,'#33383c');
    const lampP=pt(ds,.5,y0+2.6);lamps.push({x:lampP[0],y:lampP[1],z:lampP[2],s:.5});pool(fx+tx*ds+nx*1.2,fz+tz*ds+nz*1.2,2.2,'#6a4a26');
    // dükkân
    if(o.shop){const sw=w-bw-.7,ss=-side*(bw/2+.1),id=R.i(0,30),k=R.i(0,7),a=pt(ss-sw/2,.06,y0+.05),b=pt(ss+sw/2,.06,y0+.05);const u=(k%4)/4,v=1-((k>>2)+1)/2;
      fr.quad(a,b,[b[0],y0+2.65,b[2]],[a[0],y0+2.65,a[2]],'#fff',[u,v,u+.25,v+.5]);
      bx(ss,.12,y0+3.08,sw+.1,.84,.22,'#2a2a2c');const A=pt(ss-sw/2,.24,y0+2.7),D=pt(ss+sw/2,.24,y0+2.7),su=(id%4)/4,sv=1-((id>>2)+1)/8;
      sg.quad(A,D,[D[0],y0+3.46,D[2]],[A[0],y0+3.46,A[2]],'#fff',[su,sv,su+.25,sv+.125]);
      const nc=T.NEON[id%8];pool(fx+tx*ss+nx*2.6,fz+tz*ss+nz*2.6,5.2,new THREE.Color(nc).multiplyScalar(.5));
      if(R()<.5){const aw=R.pick(['#b8322a','#1f6f5c','#d98a1e','#27527a']),n=Math.round(sw/.7);for(let q=0;q<n;q++){const s0=ss-sw/2+q*sw/n,s1=s0+sw/n,k=q%2?'#f3ecdc':aw,a=pt(s0,1.6,y0+2.25),b=pt(s1,1.6,y0+2.25),e=pt(s1,.2,y0+2.68),f=pt(s0,.2,y0+2.68);g.quad(a,b,e,f,k);g.quad(b,a,f,e,k);const a2=[a[0],a[1]-.22,a[2]],b2=[b[0],b[1]-.22,b[2]];g.quad(a2,b2,b,a,k)}}
      if(R()<.5)for(let q=0;q<3;q++){const s=ss-sw/2+1+q*1.1;bx(s,.75,y0+.35,.9,.5,.65,'#8a6238');for(let m=0;m<5;m++)bx(s-.3+m*.15,.6+R()*.3,y0+.64,.14,.14,.14,R.pick(['#e0402a','#f0a020','#7cb03a','#f2d04a','#8a3a78']))}
      if(R()<.35){const K=new THREE.Color(R.pick(T.NEON)).multiplyScalar(2);for(let q=0;q<7;q++)bx(-side*(w/2-.3),.45+(q%2)*.12,y0+3.8+q*.28,.07,.2,.5,K,neon)}
    }else if(w>7)for(let k=0;k<bays-1;k++){const s=ds-side*(k+1)*bw;bx(s,.03,y0+1.7,1.5,1.4,.1,'#efeae0');bx(s,.07,y0+1.7,1.25,1.15,.08,'#2c3a44');for(let q=-2;q<3;q++)bx(s+q*.25,.14,y0+1.7,.03,1.2,.03,'#3a3a3a')}
    // balkonlar: kapının üstü her zaman balkonlu (sepet oradan iner)
    const cols=[ds];for(let k=1;k<bays;k++)if(R()<.42)cols.push(ds-side*k*bw);const rail=R.pick(['#3a3f45','#e8e4da','#7a4a32','#46647d']);
    for(const s of cols)for(let f=1;f<F;f++){const y=y0+gh+(f-1)*fh;if(o.gece&&s!=ds)continue;bx(s,.6,y+.02,bw-.3,.16,1.2,'#cfc7b8');
      if(st==1){bx(s,1.16,y+.55,bw-.3,.95,.07,rail);for(const q of[-1,1])bx(s+q*(bw/2-.18),.6,y+.55,.07,.95,1.15,rail)}
      else{bx(s,1.16,y+1.02,bw-.3,.07,.08,rail);for(const q of[-1,1])bx(s+q*(bw/2-.18),.6,y+1.02,.07,.07,1.15,rail);for(let q=0;q<8;q++)bx(s-(bw-.4)/2+q*(bw-.4)/7,1.16,y+.55,.035,.95,.035,rail)}
      if(R()<.35)for(let q=0;q<4;q++)bx(s-.9+q*.6,1.3,y+.72,.42,R.r(.5,.75),.03,R.pick(['#e9e4da','#d0584a','#4f83a8','#e2b54a','#7b9b6a','#b887b0']));
      else if(R()<.4)for(let q=0;q<3;q++){bx(s-.8+q*.8,1.28,y+.95,.5,.2,.2,'#a4532f');bx(s-.8+q*.8,1.28,y+1.14,.45,.22,.22,R.pick(['#4f8a3c','#d23b58','#e66a9a']))}}
    for(let f=1;f<F;f++)if(R()<.4){const s=ds-side*(R.i(1,Math.max(1,bays-1))-.5)*bw;bx(s,.2,y0+gh+(f-1)*fh+.5,.8,.55,.32,'#dedcd5');bx(s,.37,y0+gh+(f-1)*fh+.5,.42,.42,.02,'#5a5d60')}
    // çatı
    if(o.hip||R()<.33){const e=.55,y=top,r=Math.min(hx,hz)*.5,a=[x0-e,y,z1+e],b=[x1+e,y,z1+e],c2=[x1+e,y,z0-e],d2=[x0-e,y,z0-e];g.box(cx,y-.06,cz,hx*2+1.1,.16,hz*2+1.1,'#d8cfbd');
      const rx=Math.max(0,hx-hz)+.01,rz=Math.max(0,hz-hx)+.01,p=[cx-rx,y+r,cz+rz],q=[cx+rx,y+r,cz+rz],s=[cx+rx,y+r,cz-rz],t=[cx-rx,y+r,cz-rz],U=hx/1.8;
      tile.quad(a,b,q,p,'#fff',[0,0,U,2]);tile.quad(b,c2,s,q,'#fff',[0,0,U,2]);tile.quad(c2,d2,t,s,'#fff',[0,0,U,2]);tile.quad(d2,a,p,t,'#fff',[0,0,U,2]);g.box(cx+hx*.4,y+r*.8,cz,.7,1.6,.7,'#9c5a44')}
    else{g.box(cx,top+.02,cz,hx*2,.1,hz*2,'#9a9388');for(const[a,b,e,f]of[[cx,z0,hx*2,.2],[cx,z1,hx*2,.2],[x0,cz,.2,hz*2],[x1,cz,.2,hz*2]])g.box(a,top+.4,b,e+.1,.8,f+.1,dark.clone().lerp(C,.6));
      const px=cx+R.r(-.4,.4)*hx,pz=cz+R.r(-.4,.4)*hz,nt=R.i(1,3);for(let q=0;q<nt;q++){g.box(px+q*1.5,top+.7,pz,1.1,.1,1.1,'#777');g.cyl(px+q*1.5,top+1.35,pz,.5,1.2,R.pick(['#dfe3e6','#4b7ca8','#e8e8e8']),12);
        const a=[px+q*1.5-.6,top+.3,pz+2.2],b=[px+q*1.5+.6,top+.3,pz+2.2];g.quad(a,b,[b[0],top+1.3,pz+.9],[a[0],top+1.3,pz+.9],'#16283c')}}
    for(let q=0,n=R.i(1,3);q<n;q++){const dx=cx+R.r(-.8,.8)*hx,dz=cz+R.r(-.8,.8)*hz;g.cyl(dx,top+.8,dz,.04,1.4,'#777',5);g.at(new THREE.SphereGeometry(.5,12,5,0,6.3,0,.9),dx,top+1.6,dz+.1,'#d5d7d8',-2.1,0,0)}
    doors.push({x:fx+tx*ds+nx*1.1,z:fz+tz*ds+nz*1.1,nx,nz,tx,tz,y:y0+.1,floors:F,fh,gh,side,bw,wx:fx+tx*ds,wz:fz+tz*ds,id:doors.length})}

  const SP={'3,6':'depo','5,3':'cami','2,3':'park','6,5':'saha','4,1':'park2','1,5':'pazar'};
  for(let i=0;i<NX;i++)for(let j=0;j<NZ;j++){
    const bx0=X(i)+RW,bx1=X(i+1)-RW,bz0=Z(j)+RW,bz1=Z(j+1)-RW,cx=(bx0+bx1)/2,cz=(bz0+bz1)/2,t=SP[i+','+j];
    const G=new THREE.Group();W.add(G);const B={g:new Geo(),fac:[new Geo(),new Geo(),new Geo()],tile:new Geo(),sg:new Geo(),fr:new Geo()},gr=new Geo(),pv=new Geo(),g=B.g,Y=(x,z)=>hill(x,z)+.15;
    curb(g,bx0,bz1,bx1,bz1,0,-1);curb(g,bx1,bz0,bx0,bz0,0,1);curb(g,bx1,bz1,bx1,bz0,-1,0);curb(g,bx0,bz0,bx0,bz1,1,0);
    const green=t=='park'||t=='park2'||t=='saha';patch(pv,bx0,bx1,bz0,bz1,20,20,.15,wuv(4));if(green)patch(gr,bx0+5,bx1-5,bz0+5,bz1-5,20,20,.19,wuv(6));
    const poor=j<2&&!t,sw=4;
    if(!t){const side=(nx,nz,n,d,len,a0)=>{const w=len/n;for(let k=0;k<n;k++){const s=a0+w*(k+.5);const px=nx?(nx>0?bx1-sw-d/2:bx0+sw+d/2):s,pz=nz?(nz>0?bz1-sw-d/2:bz0+sw+d/2):s;
          if(R()<(poor?.16:.07)){tree(px,pz,1.2);if(R()<.6)tree(px+2.5,pz+2);continue}
          const coast=j==NZ-1&&nz>0;building(B,px,pz,w-(poor?1.6:.04),d,nx,nz,poor?{floors:R.i(1,3),hip:R()<.85,gece:1,shop:R()<.08}:{floors:coast?R.i(3,5):R.i(3,j>4?6:7),shop:R()<(j>2?.72:.5)})}};
      const d=poor?9:12,n=poor?5:4,L=60-sw*2;side(0,-1,n,d,L,bx0+sw);side(0,1,n,d,L,bx0+sw);side(-1,0,poor?3:2,d,L-2*d-.4,bz0+sw+d+.2);side(1,0,poor?3:2,d,L-2*d-.4,bz0+sw+d+.2);
      for(let k=0;k<4;k++)tree(cx+R.r(-9,9),cz+R.r(-9,9),1.3)}
    else if(t=='depo'){const y=Y(cx,cz),bk=bz0+14;g.box(cx,y+3,bk,44,7,16,'#e9dcc2');g.box(cx,y+6.7,bk,45,.5,17,'#c34a16');addBox(cx-22,cx+22,bk-8,bk+8,-9,y+7);
      for(let k=-1;k<=1;k++){g.box(cx+k*13,y+2.2,bk+8.05,8,4.2,.2,'#3b4248');for(let q=0;q<8;q++)g.box(cx+k*13,y+.4+q*.52,bk+8.17,7.8,.06,.05,'#59636a')}
      const s=new THREE.Mesh(new THREE.PlaneGeometry(20,5),new THREE.MeshStandardMaterial({map:T.board('KIVILCIM TÜP','Ateşin bizden, çayın senden'),emissiveMap:T.board('KIVILCIM TÜP','Ateşin bizden, çayın senden','#3a1303','#ffb066'),emissive:0xffffff,roughness:.5}));s.position.set(cx,y+9.2,bk+8.3);W.add(s);nightMats.push([s.material,.1,1.5]);
      g.box(cx-8,y+7.5,bk+8,.3,4,.3,'#444');g.box(cx+8,y+7.5,bk+8,.3,4,.3,'#444');const K=new THREE.Color('#ff6a1f').multiplyScalar(2.2);for(const e of[-1,1]){neon.box(cx,y+9.2+e*2.65,bk+8.35,20.6,.1,.1,K);neon.box(cx+e*10.3,y+9.2,bk+8.35,.1,5.4,.1,K)}
      for(const e of[-1,1])for(let a=0;a<3;a++)for(let b=0;b<6;b++)for(let h=0;h<2;h++)tubeGeo(g,cx+e*(15+a*.55),y+.02+h*.78,bk+10+b*.55,R()<.5?0:1);
      addBox(cx+14.5,cx+16.6,bk+9.5,bk+13.3,-9,y+2);addBox(cx-16.6,cx-14.5,bk+9.5,bk+13.3,-9,y+2);
      for(const e of[-1,1])pool(cx+e*8,bk+14,11,'#8a4a1c');spots.depot={x:cx,z:bk+12.5,y};spots.start={x:cx+6,z:bk+26};for(const e of[-1,1]){tree(cx+e*25,bz1-4);lampPost(cx+e*12,bz1-6)}}
    else if(t=='cami'){const y=Y(cx,cz),s='#d9d2c3',l='#6f7f86';g.box(cx,y+4,cz,26,9,26,s);g.box(cx,y+10,cz,19,4,19,s);g.cyl(cx,y+13,cz,9.2,2.4,s,24);g.at(new THREE.SphereGeometry(9.2,28,12,0,6.3,0,1.57),cx,y+14,cz,l,0,0,0,1,.82,1);g.cyl(cx,y+23,cz,.12,2.6,'#e0b040',6);g.at(new THREE.TorusGeometry(.5,.1,6,14,4.6),cx,y+24.8,cz,'#e0b040',0,0,.9);
      for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])g.at(new THREE.SphereGeometry(3.2,16,8,0,6.3,0,1.57),cx+a*9.6,y+8.4,cz+b*9.6,l);
      for(const e of[-1,1]){const mx=cx+e*15.5,mz=cz+12;g.box(mx,y+3,mz,3.2,8,3.2,s);g.cyl(mx,y+19,mz,1.15,26,s,14,1);for(const h of[18,26]){g.cyl(mx,y+h,mz,1.1,.9,s,14,1.9);g.cyl(mx,y+h+.8,mz,1.9,.7,'#efe9dc',14)}g.cyl(mx,y+36,mz,1.25,7.5,l,14,.02);g.cyl(mx,y+40.4,mz,.07,1.5,'#e0b040',5);addBox(mx-1.6,mx+1.6,mz-1.6,mz+1.6,-9,y+36)}
      for(let k=-3;k<=3;k++){g.cyl(cx+k*3.6,y+2.6,cz+17,.28,5.2,'#efe9dc',10);g.box(cx+k*3.6,y+4.2,cz+13.06,1.5,3,.1,'#35505a')}g.box(cx,y+5.4,cz+15.6,25,.5,5,l);g.box(cx,y+2,cz+13.1,2.6,4.4,.2,'#5b2f1c');
      addBox(cx-13,cx+13,cz-13,cz+13,-9,y+14);for(const e of[-1,1]){tree(cx+e*23,cz+20,1.3);tree(cx+e*23,cz-20,1.4);tree(cx+e*23,cz,1.2)}
      g.cyl(cx,y+.5,cz+23,2.2,1,'#d9d2c3',10);g.cyl(cx,y+2.6,cz+23,2.8,.3,l,10,.4);for(let k=0;k<6;k++)g.cyl(cx+Math.cos(k*1.047)*2,y+1.6,cz+23+Math.sin(k*1.047)*2,.1,2,'#efe9dc',6);addBox(cx-2.2,cx+2.2,cz+20.8,cz+25.2,-9,y+3)}
    else if(t=='saha'){let y=0;for(const a of[-22,0,22])for(const b of[-15,0,15])y=Math.max(y,hill(cx+a,cz+b)+.28);plats.push({x0:cx-22,x1:cx+22,z0:cz-15,z1:cz+15,y});g.box(cx,y-1.55,cz,44,3.1,30,'#3f7d3a');for(let k=0;k<8;k+=2)g.box(cx-19.25+k*5.5,y-1.54,cz,5.5,3.1,30.02,'#4c9045');
      for(const[a,b,w,d]of[[0,0,.14,28],[0,14,42,.14],[0,-14,42,.14],[21,0,.14,28],[-21,0,.14,28]])g.box(cx+a,y+.02,cz+b,w,.03,d,'#f4f4ee');g.at(new THREE.TorusGeometry(4,.07,4,32),cx,y+.02,cz,'#f4f4ee',Math.PI/2);
      for(const e of[-1,1]){for(const q of[-1,1])g.box(cx+e*21,y+1.1,cz+q*2,.12,2.2,.12,'#fff');g.box(cx+e*21,y+2.2,cz,.12,.12,4.1,'#fff')}
      for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const px=cx+a*23.5,pz=cz+b*16.5;g.cyl(px,y+5,pz,.16,13,'#777',8);g.box(px,y+11.5,pz,1.8,.9,.3,'#444');neon.box(px,y+11.5,pz-b*.2,1.6,.7,.1,new THREE.Color(2.4,2.5,2.2));addBox(px-.2,px+.2,pz-.2,pz+.2,-9,y+9,{thin:1})}}
    else if(t=='pazar'){for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){if(a==0)continue;const x=cx+a*9.5,z=cz+b*9,y=Y(x,z),c=R.pick(['#c8452e','#2f7f8c','#e3a02c','#6b8f3a','#eee3cc']);for(const e of[-1,1])for(const f of[-1,1])g.cyl(x+e*2.6,y+1.2,z+f*2.6,.06,2.6,'#777',5);
        const ap=[x,y+3.5,z],q=[[x-3,y+2.5,z+3],[x+3,y+2.5,z+3],[x+3,y+2.5,z-3],[x-3,y+2.5,z-3]];for(let k=0;k<4;k++){g.tri(q[k],q[(k+1)%4],ap,c);g.tri(q[(k+1)%4],q[k],ap,c)}
        g.box(x,y+.45,z,4.4,.9,1.8,'#8a6238');for(let m=0;m<26;m++)g.at(new THREE.IcosahedronGeometry(.17,0),x+R.r(-2,2),y+1,z+R.r(-.8,.8),R.pick(['#e0402a','#f0a020','#7cb03a','#f2d04a','#6a2a58','#d8682a']));addBox(x-2.2,x+2.2,z-.9,z+.9,-9,y+1.2);
        neon.box(x,y+2.35,z,.16,.16,.16,new THREE.Color(3,2.1,1));pool(x,z,4,'#6b4420')}}
    else{const y=Y(cx,cz);for(let k=0;k<16;k++){const a=k/16*6.28,r=R.r(15,23);tree(cx+Math.cos(a)*r,cz+Math.sin(a)*r,R.r(1,1.6))}
      g.cyl(cx,y+.2,cz,5,.9,'#cfc9bb',28);g.cyl(cx,y+.66,cz,4.6,.06,'#3d8fa0',28);g.cyl(cx,y+1.4,cz,.5,2,'#cfc9bb',12,.3);g.cyl(cx,y+2.4,cz,.5,.3,'#cfc9bb',16,1.6);addBox(cx-4.3,cx+4.3,cz-4.3,cz+4.3,-9,y+1.3);spots[t]={x:cx,y:y+2.6,z:cz};
      for(let k=0;k<8;k++){const a=k/8*6.28+.4,x=cx+Math.cos(a)*9,z=cz+Math.sin(a)*9,yy=Y(x,z),r=-a+1.57;g.at(new THREE.BoxGeometry(2,.1,.6),x,yy+.5,z,'#9a5c30',0,r,0);g.at(new THREE.BoxGeometry(2,.5,.08),x+Math.cos(a)*.32,yy+.85,z+Math.sin(a)*.32,'#9a5c30',0,r,0);g.at(new THREE.BoxGeometry(1.7,.5,.1),x,yy+.22,z,'#333',0,r,0)}
      for(const e of[-1,1]){lampPost(cx+e*11,cz+11);lampPost(cx+e*11,cz-11)}}
    // kaldırım mobilyası
    for(const[ax,az,dx,dz]of[[bx0+1,bz0+1,1,0],[bx0+1,bz1-1,1,0],[bx0+1,bz0+1,0,1],[bx1-1,bz0+1,0,1]])for(let k=0;k<3;k++){const x=ax+dx*(9+k*20),z=az+dz*(9+k*20);if(t=='depo'&&az>cz)continue;
      if(k==1)lampPost(x,z,dz?(ax<cx?-1:1):0,dx?(az<cz?-1:1):0);else if(R()<.6)tree(x,z,.8);
      if(R()<.4){const q=x+dx*4,w=z+dz*4,y=Y(q,w);g.cyl(q,y+.45,w,.25,.9,'#2e6b4c',10,.3)}
      if(R()<.5)catSpots.push({x:x+dx*6+dz*(ax<cx?1.2:-1.2),z:z+dz*6+dx*(az<cz?1.2:-1.2)})}
    // park etmiş arabalar
    for(const[sx,sz,h]of[[bx0-1.1,0,0],[bx1+1.1,0,Math.PI],[0,bz0-1.1,-Math.PI/2],[0,bz1+1.1,Math.PI/2]])for(let k=0;k<5;k++)if(R()<.33&&t!='depo'){const x=sx||bx0+12+k*9,z=sz||bz0+12+k*9;parked.push({x,z,h,m:R.i(0,2),c:R.pick(CARC)});const a=sx?.9:2.1,b=sx?2.1:.9;addBox(x-a,x+a,z-b,z+b,hill(x,z)-1,hill(x,z)+1.45,{thin:1})}
    G.add(g.mesh(M.plain),pv.mesh(M.pave,false));B.fac.forEach((f,k)=>f.i.length&&G.add(f.mesh(M.fac[k])));if(B.tile.i.length)G.add(B.tile.mesh(M.tile));if(B.sg.i.length)G.add(B.sg.mesh(M.sign,false),B.fr.mesh(M.front,false));if(gr.i.length)G.add(gr.mesh(M.grass,false))}
  // sahil: palmiye, bank, çay bahçesi, iskele, fener, düğün sahnesi, rampalar
  {const g=new Geo();for(let x=X0+6;x<X1;x+=13){palms.push([x,hill(x,Z1+10)+.1,Z1+10,R.r(.9,1.25)]);addBox(x-.2,x+.2,Z1+9.8,Z1+10.2,0,7,{thin:1});lampPost(x+6.5,Z1+28,0,-1);if(R()<.7){const y=hill(x,PROM-4)+.15;g.box(x,y+.5,PROM-4,2.2,.1,.6,'#9a5c30');g.box(x,y+.9,PROM-4.3,2.2,.5,.08,'#9a5c30');g.box(x,y+.22,PROM-4,1.9,.5,.1,'#333')}}
   const tx=X(2)+20,tz=Z1+19,y=hill(tx,tz)+.15;g.box(tx,y+1.6,tz+6,7,3.3,4,'#2f6f64');g.box(tx,y+3.4,tz+5.4,8.4,.25,6.4,'#c8452e');addBox(tx-3.5,tx+3.5,tz+4,tz+8,0,y+3.4);g.box(tx,y+1.1,tz+3.8,6,.12,.9,'#caa06a');
   const s=new THREE.Mesh(new THREE.PlaneGeometry(7,1.75),new THREE.MeshStandardMaterial({map:T.board('LODOS ÇAY BAHÇESİ','tavşan kanı','#7a1620'),emissiveMap:T.board('LODOS ÇAY BAHÇESİ','tavşan kanı','#200408','#ff5f6a'),emissive:0xffffff}));s.position.set(tx,y+4.5,tz+2.3);s.rotation.y=Math.PI;W.add(s);nightMats.push([s.material,.1,2]);spots.tea={x:tx,z:tz+2.6,y};
   for(let k=0;k<7;k++){const x=tx-9+(k%4)*5.4,z=tz-5+(k>>2)*4.2,c=R.pick(['#c8452e','#e3a02c','#2f7f8c']);g.cyl(x,y+.75,z,.55,.06,'#eee',14);g.cyl(x,y+.37,z,.05,.75,'#555',6);for(let q=0;q<4;q++){const a=q*1.57;g.box(x+Math.cos(a),y+.42,z+Math.sin(a),.42,.06,.42,c);g.box(x+Math.cos(a)*1.2,y+.7,z+Math.sin(a)*1.2,q%2?.4:.06,.5,q%2?.06:.4,c);g.box(x+Math.cos(a),y+.2,z+Math.sin(a),.34,.4,.34,c)}g.cyl(x+.15,y+.86,z,.05,.14,'#a8321c',8,.07)}
   const px=X(6)+10;plats.push({x0:px-4,x1:px+4,z0:PROM-1,z1:PROM+58,y:1.9});g.box(px,1.7,PROM+28,8,.4,60,'#8a6a48');for(let z=PROM+2;z<PROM+58;z+=6)for(const e of[-1,1]){g.cyl(px+e*3.6,-.5,z,.28,4.2,'#5a4633',8);g.box(px+e*3.8,2.5,z,.1,1.1,.1,'#e8e4da')}for(const e of[-1,1])g.box(px+e*3.8,3,PROM+28,.08,.08,56,'#e8e4da');
   g.cyl(px,6,PROM+62,2.6,10,'#efece2',18,1.8);for(const h of[4,8])g.cyl(px,h,PROM+62,2.48-(h-4)*.09,1.6,'#c93a2a',18,2.36-(h-4)*.09);g.cyl(px,11.2,PROM+62,2.6,.4,'#333',18);neon.cyl(px,12.2,PROM+62,1,1.6,new THREE.Color(4,3.2,1.8),12);g.cyl(px,13.9,PROM+62,1.6,1.6,'#c93a2a',18,.05);plats.push({x0:px-4,x1:px+4,z0:PROM+57,z1:PROM+66,y:1.9});g.box(px,1.2,PROM+62,8,1.4,8,'#8f897d');addBox(px-2.4,px+2.4,PROM+59.6,PROM+64.4,-5,12);spots.light={x:px,y:12.2,z:PROM+62};
   const qx=X(4)+36,qz=Z1+20,yy=hill(qx,qz)+.15;g.box(qx,yy+.4,qz+4,16,.9,7,'#6d4a2c');addBox(qx-8,qx+8,qz+.5,qz+7.5,-5,yy+.8);for(const e of[-1,1]){g.box(qx+e*8,yy+3.4,qz+7,.4,6.5,.4,'#333');g.box(qx+e*7,yy+1.7,qz+2,1.2,1.8,1,'#1c1c20')}g.box(qx,yy+6.5,qz+7,16.4,.4,.4,'#333');
   for(let k=0;k<34;k++)neon.box(qx-7.8+k*.473,yy+3.6+Math.sin(k*.55)*1.6,qz+6.7,.2,.2,.1,new THREE.Color(T.NEON[k%8]).multiplyScalar(2.2));for(let k=0;k<5;k++)pool(qx-8+k*4,qz-3,5,new THREE.Color(T.NEON[k]).multiplyScalar(.6));spots.stage={x:qx,z:qz-2.2,y:yy};
   for(const[x,z,dx,dz]of[[X(4)-3,Z(2)-14,0,1],[X(1)+20,Z1+14,1,0],[X(7)-2.8,Z(4)+22,0,1],[px,PROM+30,0,1]]){const y0=(z>PROM?1.9:hill(x,z)),len=7,h=2.1,ex=x+dx*len,ez=z+dz*len,r={x,z,dx,dz,w:3.6,len,h,y:y0};ramps.push(r);const bh=z>PROM?1.9:hill(ex,ez);r.h=bh+h-y0;
     const sx=dz*1.8,sz=-dx*1.8,A=[x-sx,y0+.03,z-sz],B=[x+sx,y0+.03,z+sz],C=[ex+sx,y0+r.h,ez+sz],D=[ex-sx,y0+r.h,ez-sz];const l=(P,Q,t)=>P.map((v,i)=>lerp(v,Q[i],t));for(let k=0;k<8;k++){const c=k%2?'#f0b52a':'#b97a3c';g.quad(l(B,C,k/8),l(A,D,k/8),l(A,D,(k+1)/8),l(B,C,(k+1)/8),c);g.quad(l(A,D,k/8),l(B,C,k/8),l(B,C,(k+1)/8),l(A,D,(k+1)/8),c)}
     const c0=[C[0],bh-.2,C[2]],d0=[D[0],bh-.2,D[2]],a0=[A[0],y0-.4,A[2]],b0=[B[0],y0-.4,B[2]];for(const f of[[c0,d0,D,C],[d0,c0,C,D],[a0,d0,D,A],[d0,a0,A,D],[b0,c0,C,B],[c0,b0,B,C]])g.quad(...f,'#8a5a2c')}
   W.add(g.mesh(M.plain))}
  // ışık dizileri
  for(let k=0;k<16;k++){const i=R.i(1,NX-1),j=R.i(2,NZ-1),z=Z(j)+18+R()*36,x=X(i);for(let q=0;q<=22;q++){const t=q/22,xx=lerp(x-10,x+10,t),y=hill(x,z)+6.6-Math.sin(t*Math.PI)*1.3;neon.box(xx,y,z,.11,.14,.11,new THREE.Color(T.NEON[(q+k)%8]).multiplyScalar(2.4));neon.box(xx,y+.12,z,.95,.02,.02,'#111')}}
  // direkler
  {const pg=new Geo();for(const l of lamps)if(l.post){const y=l.y-5.6;pg.cyl(l.x,y+2.8,l.z,.09,5.7,'#2c3238',7,.06);pg.box(l.x+l.ox*.6,y+5.65,l.z+l.oz*.6,.1+Math.abs(l.ox)*1.2,.08,.1+Math.abs(l.oz)*1.2,'#2c3238');l.x+=l.ox*1.2;l.z+=l.oz*1.2;l.y=y+5.5}W.add(pg.mesh(M.plain));
   const im=new THREE.InstancedMesh(new THREE.SphereGeometry(.2,10,6),M.bulb,lamps.length),m=new THREE.Matrix4();lamps.forEach((l,i)=>im.setMatrixAt(i,m.makeScale(l.s,l.s*.7,l.s).setPosition(l.x,l.y,l.z)));im.frustumCulled=false;W.add(im)}
  // ağaçlar
  const inst=(geo,mat,arr,tint)=>{const im=new THREE.InstancedMesh(geo,mat,arr.length),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();arr.forEach((a,i)=>{q.setFromEuler(e.set(0,R()*6.28,0));m.compose(new THREE.Vector3(a[0],a[1],a[2]),q,new THREE.Vector3(a[3],a[3],a[3]));im.setMatrixAt(i,m);if(tint)im.setColorAt(i,new THREE.Color().setHSL(.08+R()*.05,.1+R()*.2,.7+R()*.3))});im.castShadow=im.receiveShadow=true;im.frustumCulled=false;W.add(im);return im};
  {const blob=(g,x,y,z,r,c)=>{const s=new THREE.IcosahedronGeometry(r,3),p=s.attributes.position,k=new Float32Array(p.count*3),n3=s.attributes.normal,A=new THREE.Color(c);for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),d=p.getZ(i),n=1+.14*Math.sin(a*5+x)*Math.sin(b*6)*Math.cos(d*5+z)+.08*Math.sin(a*14+b*11)*Math.cos(d*13);p.setXYZ(i,a*n,b*n*.85,d*n);n3.setXYZ(i,a/r,b/r,d/r);const t=(.5+.55*clamp(b/r*.5+.5,0,1))*(.8+(n-.86)*1.1);k.set([A.r*t,A.g*t,A.b*t],i*3)}
      s.setAttribute('color',new THREE.BufferAttribute(k,3));g.at(s,x,y,z,'#fff')};
   const g=new Geo();g.cyl(0,1.3,0,.16,2.8,'#5c4632',7,.1);blob(g,0,3.6,0,1.35,'#5f8a3a');blob(g,.8,3.1,.3,.95,'#4f7a34');blob(g,-.7,3.2,-.4,1,'#6c9440');blob(g,.1,4.4,-.3,.9,'#75a046');inst(g.geom(),M.leaf,trees,1);
   const p=new Geo();p.cyl(0,1,0,.2,2.4,'#4d3a28',6);for(let k=0;k<4;k++)p.cyl(0,2.4+k*1.5,0,2-k*.42,2.4,['#2f5233','#356039','#3c6b3f','#447646'][k],9,.05);const PR=RNG(77);for(let k=0;k<650;k++){const x=PR.r(-480,480),z=PR.r(-560,Z1-40);if(Math.abs(x)<X1+20&&z>Z0-20)continue;pines.push([x,hill(x,z)-.2,z,PR.r(.8,1.9)])}inst(p.geom(),M.leaf,pines,1).castShadow=false;
   const m=new Geo();for(let k=0;k<7;k++)m.cyl(Math.sin(k*.25)*.25,.5+k*.9,0,.2-k*.012,.95,k%2?'#7a6348':'#6a543c',8,.23-k*.012);for(let k=0;k<11;k++){const a=k/11*6.283;for(let s=0;s<5;s++){const r0=s*.62,r1=r0+.64,f=s=>6.6+Math.sin(s*.55)*.75-s*s*.1,y0=f(s),y1=f(s+1),w0=.36-s*.05,w1=.36-(s+1)*.065,c=Math.cos(a),n=Math.sin(a),Q=(r,w,y)=>[.3+c*r-n*w,y,n*r+c*w],K=s%2?'#5f8f3c':'#547f36';
       for(const e of[1,-1]){const A=Q(r0,e*w0,y0-.12),B=Q(r1,e*w1,y1-.12),C=Q(r1,0,y1),D=Q(r0,0,y0);m.quad(A,B,C,D,K);m.quad(B,A,D,C,K)}}}inst(m.geom(),M.leaf,palms)}
  const nm=neon.mesh(M.neon,false,false);W.add(nm);const pm=pools.mesh(M.pool,false,false);pm.renderOrder=2;W.add(pm);
  // karşı yaka + köprü
  {const g=new Geo(),n=new Geo(),r=RNG(8);for(let k=0;k<150;k++){const x=r.r(-1100,1100),z=760+r()*120,h=r.r(8,28)+30*Math.exp(-((x-300)**2)/60000)*r();g.box(x,h/2+6,z,r.r(14,34),h,20,r.pick(['#9a8f85','#a89f92','#85808a','#b09a88']));for(let q=0;q<6;q++)n.box(x+r.r(-8,8),8+r()*h*.9,z-11,1.5,1.5,.2,new THREE.Color(r.pick(['#ffc46a','#ffe2a8','#a8d8ff'])).multiplyScalar(1.5))}
   for(let k=0;k<26;k++)g.at(new THREE.SphereGeometry(1,16,8),-1200+k*95,-4,860+r()*80,'#5d6f5a',0,0,0,r.r(90,150),r.r(22,60),60);
   for(const e of[-1,1])for(const f of[-1,1])g.box(-420+e*170,50,500+f*8,7,110,5,'#8e979e');g.box(-420,34,500,900,3,18,'#7d868c');for(let k=-45;k<=45;k++){const t=k/45,a=Math.abs(t)<.42?(t/.42)**2:Math.max(0,1-(Math.abs(t)-.42)/.5),y=38+a*64,x=-420+t*420;g.box(x,(y+35)/2,492,.5,Math.max(1,y-35),.5,'#a7b0b5');n.box(x,y,490,2.2,2.2,.5,new THREE.Color(['#ff3d81','#27e6ff','#b06bff'][(k+45)%3]).multiplyScalar(1.6))}
   W.add(g.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),false,false));M.far=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});W.add(n.mesh(M.far,false,false))}
  W.traverse(o=>{if(o.isMesh)o.updateMatrix()});return W}
export function tubeGeo(g,x,y,z,kind){const c=kind==0?'#ff6a13':kind==1?'#12a8a0':'#9aa0a3';g.cyl(x,y+.31,z,.2,.46,c,14);g.at(new THREE.SphereGeometry(.2,14,5,0,6.3,0,1.57),x,y+.54,z,c,0,0,0,1,.6,1);g.cyl(x,y+.05,z,.17,.1,'#33373b',12);g.cyl(x,y+.33,z,.203,.1,'#f6efdf',14);g.cyl(x,y+.69,z,.045,.12,'#d0a53c',7);for(let k=0;k<3;k++)g.cyl(x+Math.cos(k*2.1)*.14,y+.68,z+Math.sin(k*2.1)*.14,.018,.16,c,5);g.at(new THREE.TorusGeometry(.145,.022,5,14),x,y+.76,z,c,Math.PI/2)}
export function carGeos(){const out=[];
  for(const m of[0,1,2]){const g=new Geo(),L=2.1;
    if(m<2)g.add(sideExtrude([[-L,.38],[L,.38],[L+.02,.62],[L-.12,.84],[1.05,.95],[-1.5,.98],[-L+.04,.9],[-L-.02,.6]],1.76,.07),null,'#fff');else g.add(sideExtrude([[-L,.38],[L,.38],[L,.95],[L-.2,1.12],[1.45,1.95],[1.2,2.02],[-L+.1,2.02],[-L,1.9]],1.8,.07),null,'#fff');
    if(m<2){const top=m?[[-1.95,.9],[1.1,.9],[.35,1.45],[-1.6,1.45]]:[[-1.6,.9],[1.1,.9],[.35,1.42],[-.95,1.42]];g.add(sideExtrude(top,1.52,.06),null,'#18222a');g.add(sideExtrude(m?[[-1.55,1.4],[.3,1.4],[.2,1.5],[-1.5,1.5]]:[[-.92,1.37],[.32,1.37],[.2,1.47],[-.85,1.47]],1.5,.04),null,'#fff');for(const s of[-1,1])g.box(s*.755,1.15,-.25,.06,.5,.09,'#ddd')}
    else{for(const s of[-1,1])g.box(s*.91,1.45,-.4,.03,.5,2.7,'#18222a');g.at(new THREE.BoxGeometry(1.6,.95,.04),0,1.5,1.76,'#18222a',-.45);g.box(0,1.5,-2.12,1.5,.5,.1,'#18222a')}
    for(const s of[-1,1])for(const z of[1.3,-1.3]){g.cyl(s*.8,.33,z,.33,.22,'#141416',16,.33,0,Math.PI/2);g.cyl(s*.9,.33,z,.19,.04,'#b6babd',10,.19,0,Math.PI/2)}
    g.box(0,.45,L+.02,1.7,.16,.12,'#26282b');g.box(0,.45,-L-.02,1.7,.16,.12,'#26282b');g.box(0,.55,L+.07,.5,.11,.02,'#f2f2f2');g.box(0,.55,-L-.07,.5,.11,.02,'#f2f2f2');for(const s of[-1,1]){g.box(s*.64,.7,L-.02,.34,.14,.1,'#fffbe8');g.box(s*.68,.74,-L+.02,.28,.15,.1,'#a01818');g.box(s*.93,1.02,.85,.16,.12,.1,'#222')}
    out.push(g.geom())}
  const l=new Geo();for(const s of[-1,1]){l.box(s*.64,.7,2.15,.34,.14,.02,new THREE.Color(5,4.6,3.6));l.box(s*.68,.74,-2.13,.28,.15,.02,new THREE.Color(3.2,.12,.08))}out.lights=l.geom();return out}
