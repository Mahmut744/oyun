import * as THREE from 'three';
import {RNG} from './util.js';
export const SHOPS=['BEREKET MARKET','KÖŞE BAKKAL','ÇINAR FIRINI','KUAFÖR NURGÜL','DÜRÜMCÜ DAYI','KIRAATHANE','NÖBETÇİ ECZANE','TERZİ SABRİ','ÇEYİZ KONAĞI','DENİZ BALIK','ACI ÇİĞKÖFTE','BERBER KEMAL','LODOS TEKEL','GÜL PASTANESİ','NALBUR İSMET','TELEFONCU CAN','SEVGİ ÇİÇEKÇİLİK','ESNAF LOKANTASI','KASAP HÜSEYİN','KURU TEMİZLEME','MARTI KAFE','HALI YIKAMA','UCUZCU BAZAR','SAHAF PAPİRÜS','EMLAK DÜNYASI','TATLICI ŞERBET','OTO YIKAMA','PİDECİ ŞÜKRÜ','GÖZLÜKÇÜ NET','ÇORBACI GECE','SAATÇİ TİK TAK','KIVILCIM TÜP'];
export const NEON=['#ff3d81','#27e6ff','#ffb41f','#7dff5a','#ff5a2b','#b06bff','#37ff9f','#4d8dff'];
function cv(w,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]}
function tex(c,srgb=true,rep=true){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
function speckle(g,w,h,n,r,a,cols){for(let i=0;i<n;i++){g.globalAlpha=a*r();g.fillStyle=r.pick(cols);const s=r.r(1,3);g.fillRect(r()*w,r()*h,s,s)}g.globalAlpha=1}
export function facade(seed,style){const r=RNG(seed),S=1024,q=128,[c,g]=cv(S),[e,k]=cv(S),[o,f]=cv(S);
  g.fillStyle='#fff';g.fillRect(0,0,S,S);speckle(g,S,S,9000,r,.12,['#b9b2a4','#8d8a80','#fff']);
  for(let i=0;i<40;i++){g.globalAlpha=.05;g.fillStyle='#4a4236';g.fillRect(r()*S,r()*S,r.r(2,14),r.r(60,260))}g.globalAlpha=1;
  k.fillStyle='#000';k.fillRect(0,0,S,S);f.fillStyle='#e8e8e8';f.fillRect(0,0,S,S);
  for(let y=0;y<8;y++){g.fillStyle='rgba(70,60,50,.22)';g.fillRect(0,y*q,S,3);g.fillStyle='rgba(255,255,255,.7)';g.fillRect(0,y*q+3,S,2);
   for(let x=0;x<8;x++){const X=x*q,Y=y*q,W=style==1?92:style==2?54:72,H=style==2?82:76,wx=X+(q-W)/2,wy=Y+24;
    g.fillStyle='rgba(40,30,20,.3)';g.fillRect(wx-5,wy-3,W+14,H+13);g.fillStyle=style==2?'#e9dfc8':'#f4f2ec';g.fillRect(wx-6,wy-6,W+12,H+12);
    const gr=g.createLinearGradient(wx,wy,wx+W,wy+H);gr.addColorStop(0,'#31424f');gr.addColorStop(.5,'#5b7687');gr.addColorStop(1,'#1d2a33');g.fillStyle=gr;g.fillRect(wx,wy,W,H);
    const lit=r()<.5,warm=r.pick(['#ffc873','#ffb04d','#ffe0a6','#bfe0ff','#ffd08a']);
    if(lit){k.fillStyle=warm;k.globalAlpha=r.r(.45,1);k.fillRect(wx,wy,W,H);k.globalAlpha=1}
    if(r()<.65){const cu=r.pick(['#efe7d6','#d9b9a0','#c8d5d0','#e6d2d8','#f7f3ea']),cw=W*r.r(.15,.36);g.globalAlpha=.75;g.fillStyle=cu;g.fillRect(wx,wy,cw,H);g.fillRect(wx+W-cw,wy,cw,H);g.globalAlpha=1;
      if(lit){k.globalAlpha=.35;k.fillStyle='#3a1d08';k.fillRect(wx,wy,cw,H);k.fillRect(wx+W-cw,wy,cw,H);k.globalAlpha=1}}
    if(lit&&r()<.3){k.fillStyle='#000';k.globalAlpha=.75;const px=wx+W*r.r(.35,.6);k.beginPath();k.arc(px,wy+H*.5,9,0,7);k.fill();k.fillRect(px-13,wy+H*.62,26,H*.38);k.globalAlpha=1}
    g.fillStyle='#f6f4ee';k.fillStyle='#000';const bars=style==1?[1/3,2/3]:[.5];for(const b of bars){g.fillRect(wx+W*b-2.5,wy,5,H);k.fillRect(wx+W*b-2.5,wy,5,H)}
    g.fillRect(wx,wy+H*.3,W,4);k.fillRect(wx,wy+H*.3,W,4);
    g.fillStyle='#d5cfc2';g.fillRect(wx-10,wy+H+5,W+20,7);
    f.fillStyle='#222';f.fillRect(wx,wy,W,H);
    if(style==2){g.fillStyle=r.pick(['#4f7663','#7a4a32','#46647d']);for(const s of[-1,1]){const sx=s<0?wx-27:wx+W+6;g.fillRect(sx,wy-3,21,H+6);g.fillStyle='rgba(0,0,0,.2)';for(let i=0;i<9;i++)g.fillRect(sx+2,wy+2+i*9,17,3);g.fillStyle=r.pick(['#4f7663','#46647d'])}}}}
  return{map:tex(c),em:tex(e),ro:tex(o,false)}}
export function signs(){const[c,g]=cv(2048,1024),[e,k]=cv(2048,1024);k.fillStyle='#000';k.fillRect(0,0,2048,1024);const r=RNG(5);
  SHOPS.forEach((s,i)=>{const x=(i%4)*512,y=(i>>2)*128,n=NEON[i%NEON.length],dark=r()<.6;
    g.fillStyle=dark?r.pick(['#14222b','#2a1422','#1b2a1c','#2b1c12']):r.pick(['#f3ead7','#f7f7f2','#ffe9c2']);g.fillRect(x,y,512,128);
    g.strokeStyle=n;g.lineWidth=7;g.strokeRect(x+9,y+9,494,110);
    let fs=70;do{fs-=2;g.font=`800 ${fs}px "Barlow Condensed","Arial Narrow",Impact,sans-serif`}while(g.measureText(s).width>450);
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=dark?'#fff':'#26201a';g.fillText(s,x+256,y+68);
    k.fillStyle=n;k.globalAlpha=.10;k.fillRect(x,y,512,128);k.globalAlpha=1;k.strokeStyle=n;k.lineWidth=7;k.strokeRect(x+9,y+9,494,110);
    k.font=g.font;k.textAlign='center';k.textBaseline='middle';k.fillStyle=n;k.fillText(s,x+256,y+68);k.globalAlpha=.6;k.fillStyle='#fff';k.lineWidth=1;k.strokeStyle='#fff';k.strokeText(s,x+256,y+68);k.globalAlpha=1});
  return{map:tex(c,true,false),em:tex(e,true,false)}}
export function fronts(){const[c,g]=cv(2048,512),[e,k]=cv(2048,512),r=RNG(9);k.fillStyle='#000';k.fillRect(0,0,2048,512);
  for(let i=0;i<8;i++){const x=(i%4)*512,y=(i>>2)*256,fr=r.pick(['#3b3b3d','#6d4a2c','#e6e4de','#27485a']);g.fillStyle=fr;g.fillRect(x,y,512,256);
    const gl=g.createLinearGradient(x,y,x,y+256);gl.addColorStop(0,'#39474a');gl.addColorStop(1,'#222b2e');g.fillStyle=gl;g.fillRect(x+12,y+12,488,218);
    const wa=r.pick(['#ffd79a','#fff0cf','#d8ecff']);k.fillStyle=wa;k.globalAlpha=.42;k.fillRect(x+12,y+12,488,218);k.globalAlpha=1;
    for(let s=0;s<3;s++){const sy=y+82+s*58;for(let b=x+24;b<x+350;){const w=r.r(10,26),h=r.r(18,42),cc=`hsl(${r()*360|0} 65% ${r.r(40,68)|0}%)`;g.fillStyle=cc;g.fillRect(b,sy-h,w,h);k.globalAlpha=.6;k.fillStyle=cc;k.fillRect(b,sy-h,w,h);k.globalAlpha=1;b+=w+r.r(2,9)}
      g.fillStyle='#a8957a';g.fillRect(x+18,sy,340,5);k.fillStyle='#302010';k.fillRect(x+18,sy,340,5)}
    g.fillStyle=fr;g.fillRect(x+366,y+12,9,220);g.fillRect(x+180,y+12,6,220);k.fillStyle='#000';k.fillRect(x+366,y+12,9,220);k.fillRect(x+180,y+12,6,220);
    g.fillStyle='rgba(255,255,255,.75)';g.fillRect(x+388,y+110,7,60);g.fillStyle='#c33';g.fillRect(x+410,y+70,64,26);g.fillStyle='#fff';g.font='bold 20px Arial';g.fillText('AÇIK',x+417,y+90);k.fillStyle='#ff4040';k.fillRect(x+410,y+70,64,26)}
  return{map:tex(c,true,false),em:tex(e,true,false)}}
export function road(line){const[c,g]=cv(1024),r=RNG(line?3:4);g.fillStyle='#4b4c4f';g.fillRect(0,0,1024,1024);speckle(g,1024,1024,42000,r,.4,['#2d2e31','#75767a','#5b5a58','#3a3b3e']);
  for(let i=0;i<14;i++){g.globalAlpha=.16;g.fillStyle='#1f2023';const x=r()*1024,y=r()*1024;g.beginPath();g.ellipse(x,y,r.r(20,90),r.r(14,60),r()*3,0,7);g.fill()}
  g.globalAlpha=.5;g.strokeStyle='#26272a';for(let i=0;i<9;i++){g.lineWidth=r.r(1.5,4);let x=r()*1024,y=r()*1024;g.beginPath();g.moveTo(x,y);for(let k=0;k<8;k++){x+=r.r(-50,50);y+=r.r(10,60);g.lineTo(x,y)}g.stroke()}g.globalAlpha=1;
  if(line){for(const t of[.315,.685]){g.globalAlpha=.16;g.fillStyle='#1c1c1e';g.fillRect(1024*t-55,0,28,1024);g.fillRect(1024*t+25,0,28,1024)}g.globalAlpha=.85;g.fillStyle='#e9e6da';for(const y of[60,572])g.fillRect(505,y,14,300);g.globalAlpha=.55;for(const x of[176,842])g.fillRect(x,0,7,1024);
    g.globalAlpha=1;speckle(g,1024,1024,9000,r,.5,['#4b4c4f','#55565a'])}
  return tex(c)}
export function paving(){const[c,g]=cv(512),r=RNG(11);g.fillStyle='#8d877c';g.fillRect(0,0,512,512);for(let y=0;y<16;y++)for(let x=0;x<8;x++){const v=r.r(150,188)|0;g.fillStyle=`rgb(${v},${v-5},${v-16})`;g.fillRect((x*64+(y%2)*32)%512+1.5,y*32+1.5,61,29)}speckle(g,512,512,8000,r,.25,['#5f584c','#d8d2c4']);return tex(c)}
export function grass(){const[c,g]=cv(512),r=RNG(12);g.fillStyle='#6f8a45';g.fillRect(0,0,512,512);for(let i=0;i<16000;i++){g.globalAlpha=.35;g.strokeStyle=r.pick(['#4f6d2e','#8da658','#a3ad62','#5d7d3a']);const x=r()*512,y=r()*512;g.beginPath();g.moveTo(x,y);g.lineTo(x+r.r(-3,3),y-r.r(3,9));g.stroke()}g.globalAlpha=1;return tex(c)}
export function tiles(){const[c,g]=cv(256),r=RNG(13);g.fillStyle='#7c3522';g.fillRect(0,0,256,256);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const l=r.r(38,54);const gr=g.createLinearGradient(x*32,0,x*32+32,0);gr.addColorStop(0,`hsl(14 58% ${l-14}%)`);gr.addColorStop(.5,`hsl(15 62% ${l+6}%)`);gr.addColorStop(1,`hsl(12 55% ${l-16}%)`);g.fillStyle=gr;g.beginPath();g.roundRect(x*32+1,y*32,30,30,[0,0,12,12]);g.fill()}return tex(c)}
export function waterNormal(){const N=256,d=new Uint8Array(N*N*4),r=RNG(21),w=[];for(let i=0;i<26;i++)w.push([r.i(-9,9),r.i(-9,9),r()*6.28,r.r(.3,1)]);
  const H=(x,y)=>{let s=0;for(const q of w)s+=Math.sin((q[0]*x+q[1]*y)*6.2832/N+q[2])*q[3];return s};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=(H(x-1,y)-H(x+1,y))*.5,b=(H(x,y-1)-H(x,y+1))*.5,l=Math.hypot(a,b,1.6),i=(y*N+x)*4;d[i]=(a/l*.5+.5)*255;d[i+1]=(b/l*.5+.5)*255;d[i+2]=(1.6/l*.5+.5)*255;d[i+3]=255}
  const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
export function glow(){const[c,g]=cv(128);const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.42)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return tex(c,true,false)}
export function board(a,b,bg='#e85a12',fg='#fff6e0'){const[c,g]=cv(1024,256);g.fillStyle=bg;g.fillRect(0,0,1024,256);g.strokeStyle=fg;g.lineWidth=10;g.strokeRect(16,16,992,224);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='800 132px "Barlow Condensed","Arial Narrow",Impact,sans-serif';g.fillText(a,512,b?104:134,940);if(b){g.font='600 52px "Barlow Condensed","Arial Narrow",sans-serif';g.fillText(b,512,200,940)}return tex(c,true,false)}
