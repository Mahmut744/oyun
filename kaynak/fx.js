import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {clamp,lerp,sstep} from './util.js';
import {M,nightMats,PROM} from './world.js';
import {waterNormal} from './textures.js';
export const env={night:0,sunY:1,wet:0,rain:0};
const K={ // güneş yüksekliği -> renkler
  s:[-.22,-.03,.12,.5],zen:['#060a1c','#22305e','#4a7cb5','#3f8bd0'],hor:['#141c38','#c9643c','#f3b27a','#bcd9ea'],sun:['#7f9bd8','#ff6a2c','#ffb066','#fff2dc'],int:[.5,.7,3.2,3.9],hemi:[.4,.6,1.25,1.9],amb:[.55,.6,.95,1.25],ex:[1.3,1.2,1.15,1.08]};
for(const k of['zen','hor','sun'])K[k]=K[k].map(c=>new THREE.Color(c));
export function makeFx(renderer,scene,camera){
  const U={zen:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunC:{value:new THREE.Color()},sd:{value:new THREE.Vector3()},md:{value:new THREE.Vector3()},night:{value:0},t:{value:0},cl:{value:.5},envp:{value:0}};
  const sm=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:U,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:`varying vec3 d;uniform vec3 zen,hor,sunC,sd,md;uniform float night,t,cl,envp;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,zen,1.-exp(-y*3.6));float s=max(dot(v,sd),0.);
   c+=sunC*(pow(s,6.)*.16+pow(s,60.)*.35)*(1.-night*.9);c+=sunC*smoothstep(.9993,.9997,s)*18.*(1.-night)*(1.-envp);
   float m=max(dot(v,md),0.);c+=vec3(.75,.85,1.)*(smoothstep(.9994,.9997,m)*2.2+pow(m,220.)*.16)*night;
   if(v.y>0.){vec2 p=v.xz/(v.y+.16);float q=fb(p*1.5+vec2(t*.008,t*.003));float k=smoothstep(1.-cl*.72,1.18-cl*.45,q+.25);float li=fb(p*1.5+sd.xz*.16+vec2(t*.008,t*.003));
     vec3 cc=mix(hor*1.1+sunC*.28*(1.-night),hor*.5+zen*.25,clamp((li-q)*2.+.45+cl*.25,0.,1.));cc+=sunC*pow(s,8.)*.35*(1.-night);c=mix(c,cc,k*smoothstep(0.,.16,v.y)*.9);
     vec2 g=v.xz/(v.y+.3)*95.;float st=h(floor(g));vec2 o=fract(g)-.5;c+=step(.985,st)*smoothstep(.22,.0,length(o))*night*(1.-k)*(1.2+sin(t*3.+st*900.)*.5)*smoothstep(.04,.3,v.y);}
   gl_FragColor=vec4(c,1.);}`});
  const sky=new THREE.Mesh(new THREE.SphereGeometry(10,32,20),sm);sky.frustumCulled=false;sky.renderOrder=50;scene.add(sky);
  const envS=new THREE.Scene(),s2=new THREE.Mesh(sky.geometry,sm);s2.frustumCulled=false;envS.add(s2);const pm=new THREE.PMREMGenerator(renderer);let rt=null,lastEnv=-99;
  const sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:1,far:420});sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
  const hemi=new THREE.HemisphereLight(0xffffff,0x6b5a48,1);scene.add(hemi);scene.fog=new THREE.FogExp2(0xffffff,.0021);
  // deniz
  const wn=waterNormal();wn.anisotropy=8;wn.repeat.set(46,24);const wm=new THREE.MeshStandardMaterial({color:0x0d4a5c,roughness:.12,metalness:.15,normalMap:wn,normalScale:new THREE.Vector2(.4,.4)});const sea=new THREE.Mesh(new THREE.PlaneGeometry(3200,1500),wm);sea.rotation.x=-Math.PI/2;sea.position.set(0,0,PROM+749);sea.receiveShadow=true;scene.add(sea);
  // parçacıklar
  function pool(N,add){const g=new THREE.BufferGeometry(),P=new Float32Array(N*3),Cc=new Float32Array(N*4),Sz=new Float32Array(N);g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('c',new THREE.BufferAttribute(Cc,4));g.setAttribute('s',new THREE.BufferAttribute(Sz,1));
    const pt=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{h:{value:800}},vertexShader:'attribute vec4 c;attribute float s;uniform float h;varying vec4 k;void main(){k=c;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=s*h/max(.1,-p.z);}',fragmentShader:'varying vec4 k;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.1,d);gl_FragColor=vec4(k.rgb,k.a*a);}'}));pt.frustumCulled=false;pt.renderOrder=5;scene.add(pt);const ps=Array.from({length:N},()=>({l:0}));let ix=0;const cc=new THREE.Color();
    return{pt,emit(x,y,z,vx,vy,vz,life,size,color,a=1,grow=0,grav=0,drag=0){const p=ps[ix=(ix+1)%N];cc.set(color);Object.assign(p,{x,y,z,vx,vy,vz,l:life,L:life,size,r:cc.r,g:cc.g,b:cc.b,a,grow,grav,drag})},
      up(dt){for(let i=0;i<N;i++){const p=ps[i];if(p.l<=0){Sz[i]=0;Cc[i*4+3]=0;continue}p.l-=dt;p.vy-=p.grav*dt;const d=Math.exp(-p.drag*dt);p.vx*=d;p.vy*=d;p.vz*=d;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.size+=p.grow*dt;P[i*3]=p.x;P[i*3+1]=p.y;P[i*3+2]=p.z;const t=clamp(p.l/p.L,0,1);const k=add?2.2:1-env.night*.8;Cc[i*4]=p.r*k;Cc[i*4+1]=p.g*k;Cc[i*4+2]=p.b*k;Cc[i*4+3]=p.a*Math.min(1,t*1.6);Sz[i]=p.size}for(const k in g.attributes)g.attributes[k].needsUpdate=true}}}
  const smoke=pool(500,false),spark=pool(1600,true);
  // yağmur
  const RN=2600,rg=new THREE.BufferGeometry(),rp=new Float32Array(RN*6),re=new Float32Array(RN*2);for(let i=0;i<RN;i++){const a=Math.random()*40,b=Math.random()*22,c=Math.random()*40;rp.set([a,b,c,a,b,c],i*6);re[i*2+1]=1}rg.setAttribute('position',new THREE.BufferAttribute(rp,3));rg.setAttribute('e',new THREE.BufferAttribute(re,1));
  const rm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},o:{value:new THREE.Vector3()},a:{value:0}},vertexShader:'attribute float e;uniform float t;uniform vec3 o;varying float k;void main(){vec3 s=vec3(40.,22.,40.);vec3 q=position-vec3(t*1.5,t*24.,0.);vec3 w=mod(q-o+s*.5,s)-s*.5+o;w+=vec3(.035,.55,0.)*e;k=1.-e;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:'uniform float a;varying float k;void main(){gl_FragColor=vec4(.72,.82,.95,a*(.12+.35*k));}'});const rain=new THREE.LineSegments(rg,rm);rain.frustumCulled=false;scene.add(rain);
  // son işlem
  const tgt=new THREE.WebGLRenderTarget(8,8,{type:THREE.HalfFloatType,samples:4});const comp=new EffectComposer(renderer,tgt);comp.addPass(new RenderPass(scene,camera));const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.4,.55,.95);comp.addPass(bloom);comp.addPass(new OutputPass());
  const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},t:{value:0},sp:{value:0},n:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;uniform float t,sp,n;void main(){vec2 d=u-.5;float r=dot(d,d);vec3 c;vec2 o=d*r*(.006+sp*.03);c.r=texture2D(tDiffuse,u+o).r;c.g=texture2D(tDiffuse,u).g;c.b=texture2D(tDiffuse,u-o).b;
   if(sp>.02){vec3 q=c;for(int i=1;i<6;i++)q+=texture2D(tDiffuse,u-d*float(i)*.014*sp*smoothstep(.02,.3,r)).rgb;c=q/6.;}
   float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.13);c=mix(c,c*c*(3.-2.*c),.28);c+=mix(vec3(.018,.006,-.014),vec3(-.008,.0,.026),n)*(1.-l);c*=1.-r*.72;c+=(fract(sin(dot(u*vec2(1731.,977.)+t,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;gl_FragColor=vec4(c,1.);}`});comp.addPass(grade);
  const tmp=new THREE.Color(),mix=(a,i,f,o)=>o.copy(a[i]).lerp(a[i+1],f);
  const fx={sun,sky,smoke,spark,comp,bloom,grade,q:2,boost:0,
    time(hour,dt,focus,T){const a=(hour-6)/12*Math.PI,sy=Math.sin(a);const sd=U.sd.value.set(Math.cos(a)*.85,sy*.8,.42).normalize(),md=U.md.value.set(-Math.cos(a)*.6,Math.max(.25,-sy*.8),.75).normalize();
      let i=0;while(i<2&&sd.y>K.s[i+1])i++;const f=clamp((sd.y-K.s[i])/(K.s[i+1]-K.s[i]),0,1),L=k=>lerp(K[k][i],K[k][i+1],f);const cl=env.rain;env.sunY=sd.y;env.night=1-sstep(-.12,.1,sd.y);
      mix(K.zen,i,f,U.zen.value).lerp(tmp.set('#5a6672').multiplyScalar(1-env.night*.86),cl*.75);mix(K.hor,i,f,U.hor.value).lerp(tmp.set('#8d979f').multiplyScalar(1-env.night*.86),cl*.75);mix(K.sun,i,f,U.sunC.value);U.night.value=env.night;U.t.value=T;U.cl.value=.42+cl*.55;
      scene.fog.color.copy(U.hor.value).lerp(U.zen.value,.18);scene.fog.density=.0019+cl*.0035+env.night*.0006;
      const useMoon=sd.y<-.04,dir=useMoon?md:sd;sun.color.copy(U.sunC.value);const fade=useMoon?sstep(-.04,-.14,sd.y):sstep(-.04,.08,sd.y);sun.intensity=(useMoon?.55:L('int'))*fade*(1-cl*.8);
      const tx=150/2048;const fxp=Math.round(focus.x/tx/8)*tx*8,fzp=Math.round(focus.z/tx/8)*tx*8;sun.target.position.set(fxp,focus.y,fzp);sun.position.copy(dir).multiplyScalar(200).add(sun.target.position);
      hemi.intensity=L('hemi')*.62;hemi.color.copy(U.zen.value).lerp(U.hor.value,.45).lerp(tmp.set('#fff'),.25);hemi.groundColor.copy(U.hor.value).multiplyScalar(.35);renderer.toneMappingExposure=L('ex');
      env.wet+=((env.rain>.2?1:0)-env.wet)*Math.min(1,dt*.18);M.road.roughness=lerp(.92,.2,env.wet);M.asph.roughness=lerp(.92,.2,env.wet);M.mark.roughness=lerp(.8,.2,env.wet);M.pave.roughness=lerp(.9,.35,env.wet);const dk=lerp(1,.55,env.wet);M.road.color.setScalar(dk);M.asph.color.setScalar(dk);M.pave.color.setScalar(lerp(1,.72,env.wet));
      for(const[m,d,n]of nightMats)m.emissiveIntensity=lerp(d,n,env.night);M.pool.opacity=env.night*(.85+env.wet*.5);M.pool.visible=env.night>.03;M.neon.color.setScalar(lerp(.5,1.15,env.night));M.far.opacity=env.night;
      wn.offset.set(T*.004,T*.007);wm.color.set('#0d5266').lerp(tmp.set('#04121f'),env.night);rm.uniforms.t.value=T;rm.uniforms.o.value.copy(camera.position);rm.uniforms.a.value=env.rain;rain.visible=env.rain>.03;
      scene.environmentIntensity=L('amb')*.75;bloom.strength=lerp(.16,.48,env.night);bloom.threshold=lerp(1.05,.85,env.night);
      if(Math.abs(T-lastEnv)>6){lastEnv=T;U.envp.value=1;const n=pm.fromScene(envS,0,.1,100);U.envp.value=0;scene.environment=n.texture;rt?.dispose();rt=n}
      grade.uniforms.t.value=T%10;grade.uniforms.n.value=env.night;grade.uniforms.sp.value+=(fx.boost-grade.uniforms.sp.value)*Math.min(1,dt*6)},
    quality(q){fx.q=q;const pr=[.75,1,Math.min(devicePixelRatio,1.5),Math.min(devicePixelRatio,2)][q];renderer.setPixelRatio(pr);comp.setPixelRatio(pr);const s=[1024,2048,2048,4096][q];if(sun.shadow.mapSize.x!=s){sun.shadow.mapSize.set(s,s);sun.shadow.map?.dispose();sun.shadow.map=null}bloom.enabled=q>0;tgt.samples=comp.renderTarget1.samples=comp.renderTarget2.samples=q>1?4:q?2:0;comp.renderTarget1.dispose();comp.renderTarget2.dispose();fx.size()},
    size(){const w=innerWidth,h=innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);comp.setSize(w,h);const ph=h*renderer.getPixelRatio()*.9;smoke.pt.material.uniforms.h.value=spark.pt.material.uniforms.h.value=ph},
    render(dt){smoke.up(dt);spark.up(dt);comp.render()}};
  return fx}
export function firework(fx,x,y,z){const c=['#ff3d81','#27e6ff','#ffb41f','#7dff5a','#b06bff','#ffffff'],a=c[Math.random()*6|0],b=c[Math.random()*6|0],n=90;for(let i=0;i<n;i++){const u=Math.random()*2-1,t=Math.random()*6.28,s=Math.sqrt(1-u*u),v=11+Math.random()*5;fx.spark.emit(x,y,z,s*Math.cos(t)*v,u*v,s*Math.sin(t)*v,1.6+Math.random(),1.25,i%3?a:b,1,-.15,4,1.1)}}
