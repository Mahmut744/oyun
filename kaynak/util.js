import * as THREE from 'three';
export const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
export const sstep=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const angDiff=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
export function RNG(s){const f=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  f.r=(a,b)=>a+(b-a)*f();f.i=(a,b)=>Math.floor(f.r(a,b+1));f.pick=a=>a[Math.floor(f()*a.length)];return f}
const cc=new Map();
export const col=h=>{if(h&&h.isColor)return h;if(!cc.has(h))cc.set(h,new THREE.Color(h));return cc.get(h)};
// Tek çizim çağrısında toplanan geometri kurucusu
export class Geo{
  constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[]}
  get nv(){return this.p.length/3}
  quad(a,b,c,d,color,uv,colorLow){
    const o=this.nv,C=col(color),L=colorLow?col(colorLow):C;
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    const q=uv||[0,0,1,1];
    this.p.push(...a,...b,...c,...d);for(let k=0;k<4;k++)this.n.push(nx,ny,nz);
    this.u.push(q[0],q[1],q[2],q[1],q[2],q[3],q[0],q[3]);
    this.c.push(L.r,L.g,L.b,L.r,L.g,L.b,C.r,C.g,C.b,C.r,C.g,C.b);
    this.i.push(o,o+1,o+2,o,o+2,o+3)}
  tri(a,b,c,color){const o=this.nv;this.quad(a,b,c,c,color);this.i.length-=6;this.i.push(o,o+1,o+2);
    // c==d olduğundan normal doğru: (b-a)x(c-a)
  }
  box(x,y,z,w,h,d,color){const X=x-w/2,Y=y-h/2,Z=z-d/2,A=x+w/2,B=y+h/2,C=z+d/2;
    this.quad([X,Y,C],[A,Y,C],[A,B,C],[X,B,C],color);this.quad([A,Y,Z],[X,Y,Z],[X,B,Z],[A,B,Z],color);
    this.quad([A,Y,C],[A,Y,Z],[A,B,Z],[A,B,C],color);this.quad([X,Y,Z],[X,Y,C],[X,B,C],[X,B,Z],color);
    this.quad([X,B,C],[A,B,C],[A,B,Z],[X,B,Z],color);this.quad([X,Y,Z],[A,Y,Z],[A,Y,C],[X,Y,C],color)}
  add(g,m,color){const o=this.nv,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,K=g.attributes.color,C=col(color??0xffffff);
    const v=new THREE.Vector3(),nm=new THREE.Matrix3();if(m)nm.getNormalMatrix(m);
    for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);if(m)v.applyMatrix4(m);this.p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(N,i);if(m)v.applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);
      U?this.u.push(U.getX(i),U.getY(i)):this.u.push(0,0);
      K?this.c.push(K.getX(i)*C.r,K.getY(i)*C.g,K.getZ(i)*C.b):this.c.push(C.r,C.g,C.b)}
    if(g.index)for(let i=0;i<g.index.count;i++)this.i.push(o+g.index.getX(i));else for(let i=0;i<P.count;i++)this.i.push(o+i);
    return this}
  at(g,x,y,z,color,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){
    return this.add(g,new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz)),color)}
  cyl(x,y,z,r,h,color,seg=10,r2=r,rx=0,rz=0){return this.at(new THREE.CylinderGeometry(r2,r,h,seg),x,y,z,color,rx,0,rz)}
  geom(){const g=new THREE.BufferGeometry(),f=(a,n)=>new THREE.BufferAttribute(new Float32Array(a),n);
    g.setAttribute('position',f(this.p,3));g.setAttribute('normal',f(this.n,3));g.setAttribute('uv',f(this.u,2));g.setAttribute('color',f(this.c,3));g.setIndex(this.i);g.computeBoundingSphere();return g}
  mesh(mat,cast=true,recv=true){const m=new THREE.Mesh(this.geom(),mat);m.castShadow=cast;m.receiveShadow=recv;m.matrixAutoUpdate=false;return m}
}
// (z,y) yan profilinden x yönünde kalınlığı olan gövde
export function sideExtrude(pts,w,bevel=.05){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));
  const g=new THREE.ExtrudeGeometry(s,{depth:w-bevel*2,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,steps:1});
  g.translate(0,0,-(w-bevel*2)/2);g.rotateY(-Math.PI/2);return g}
