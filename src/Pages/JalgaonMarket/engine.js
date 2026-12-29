/* eslint-disable */
// News reel maker engine: canvas drawing, preview, MP4 export and saving.
// Ported unchanged from public/jalgaonmarket/index.html. It talks to the page through element ids,
// which JalgaonMarketPage.jsx renders. startEngine() returns a cleanup function for unmounting.
import DEF_LOGO from './defaultLogo.js'

export function startEngine() {
  let alive = true
  const _raf = window.requestAnimationFrame.bind(window)
  const requestAnimationFrame = (f) => (alive ? _raf(f) : 0)
const $=id=>document.getElementById(id);
let cv=$('cv'),ctx=cv.getContext('2d');const W=1080;let H=1920,mode='reel',photo=null;
const vid=document.createElement('video');vid.playsInline=true;vid.preload='auto';
const vid2=document.createElement('video');vid2.playsInline=true;vid2.preload='auto';let hasVid2=false;
const aud=document.createElement('audio');aud.preload='auto';
let hasVid=false,hasAud=false,logo=null,playing=false,exporting=false,t0=0,ready=false,run=0,outBlob=null,outExt='mp4';
const BK='jnr-brand-v2',brandIds=['chMr','chTag','pillTxt','chName','handle','badgeTxt','dailyTxt','followTxt','c1','c2','tags'];

// ---- brand storage
function loadBrand(){setLogo(DEF_LOGO);try{let b=JSON.parse(localStorage.getItem(BK)||'null');if(!b){b=JSON.parse(localStorage.getItem('jnr-brand-v1')||'{}');delete b.logo}if(b.chTag==='City Explorer')delete b.chTag;if(b.c1==='#0b4fb3')delete b.c1;if(b.chName==='जळगाव लाइव्ह')delete b.chName;if(b.c1==='#d0101f')delete b.c1;if(b.handle==='@jalgaon.live')delete b.handle;brandIds.forEach(k=>{if(b[k]!=null)$(k).value=b[k]});if(b.logo)setLogo(b.logo)}catch(e){}}
function saveBrand(){try{const b={};brandIds.forEach(k=>b[k]=$(k).value);if(logo&&logo.src.startsWith('data:'))b.logo=logo.src;localStorage.setItem(BK,JSON.stringify(b))}catch(e){}}
function setLogo(src){const i=new Image();i.onload=()=>{logo=i};i.src=src}
$('logoIn').onchange=e=>{const f=e.target.files[0];if(!f)return;const i=new Image();i.onload=()=>{const s=Math.min(400,Math.max(i.width,i.height)),c=document.createElement('canvas');const r=s/Math.max(i.width,i.height);c.width=i.width*r;c.height=i.height*r;c.getContext('2d').drawImage(i,0,0,c.width,c.height);setLogo(c.toDataURL('image/png'));setTimeout(saveBrand,50)};i.src=URL.createObjectURL(f)};
brandIds.forEach(k=>$(k).addEventListener('input',()=>{saveBrand();buildCaption()}));

// ---- media inputs
$('vidIn').onchange=e=>{const f=e.target.files[0];if(!f)return;vid.src=URL.createObjectURL(f);hasVid=true;vid.onloadeddata=()=>{vid.currentTime=Math.min(1,vid.duration/3||0);status('Clip loaded: '+fmt(vid.duration)+'. Press Preview or Export.')}};
$('vid2In').onchange=e=>{const f=e.target.files[0];if(!f)return;vid2.src=URL.createObjectURL(f);hasVid2=true;vid2.onloadeddata=()=>{vid2.currentTime=Math.min(1,vid2.duration/3||0);status('Second video loaded: '+fmt(vid2.duration)+'.')}};
$('audIn').onchange=e=>{const f=e.target.files[0];if(!f)return;aud.src=URL.createObjectURL(f);hasAud=true;aud.onloadedmetadata=()=>status('Voice-over loaded: '+fmt(aud.duration)+'.')};
function fmt(s){s=Math.round(s||0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function status(m){$('status').textContent=m}
function clipLen(){const d=[];if(hasVid&&isFinite(vid.duration))d.push(vid.duration);if(mode==='dual'&&hasVid2&&isFinite(vid2.duration))d.push(vid2.duration);return d.length?Math.max(...d):0}
function dur(){if($('lenMode').value==='auto'&&hasAud&&isFinite(aud.duration))return aud.duration;return clipLen()||(hasAud&&isFinite(aud.duration)?aud.duration:8)}

// ---- audio graph
let ac,dest,mon,gV,gV2,gA;
function graph(){if(ac)return;ac=new (window.AudioContext||window.webkitAudioContext)();dest=ac.createMediaStreamDestination();mon=ac.createGain();mon.connect(ac.destination);
gV=ac.createGain();gA=ac.createGain();ac.createMediaElementSource(vid).connect(gV);gV2=ac.createGain();ac.createMediaElementSource(vid2).connect(gV2);ac.createMediaElementSource(aud).connect(gA);[gV,gV2,gA].forEach(g=>{g.connect(dest);g.connect(mon)});vols()}
function vols(){if(!gV)return;gV.gain.value=+$('vVol').value;gV2.gain.value=+$('v2Vol').value;gA.gain.value=+$('aVol').value}
$('vVol').oninput=vols;$('aVol').oninput=vols;$('v2Vol').oninput=vols;

// ---- drawing helpers
const F=(w,s)=>`${w} ${s}px Mukta, "Noto Sans Devanagari", sans-serif`;
const ease=(t,a,d=.5)=>{const e=Math.min(1,Math.max(0,(t-a)/d));return 1-(1-e)**3};
function fitImg(src,sw,sh,x,y,w,h,cover,ay=.5){const s=cover?Math.max(w/sw,h/sh):Math.min(w/sw,h/sh),dw=sw*s,dh=sh*s;ctx.drawImage(src,x+(w-dw)/2,y+(h-dh)*ay,dw,dh)}
function wrap(text,maxW){const ws=text.trim().split(/\s+/),L=[];let l='';for(const w of ws){const t=l?l+' '+w:w;if(ctx.measureText(t).width>maxW&&l){L.push(l);l=w}else l=t}if(l)L.push(l);return L}
function today(){const v=$('dateIn').value;if(v){const [y,m,d]=v.split('-');return d+'/'+m+'/'+y}const d=new Date();return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear()}
// headline colours for the chosen style; null keeps the original look
function headStyle(){const c1=$('c1').value,c2=$('c2').value,v=$('hStyle').value;
if(['highlight','ribbon','outline','card','twotone'].includes(v))return {design:v,badge:v==='ribbon'||v==='twotone'?'#111':c1};
return {
colour:{bg:c1,ink:'#fff',bar:c2,badge:'#111'},
yellow:{bg:c2,ink:'#111',bar:c1,badge:c1},
black:{bg:'#111',ink:c2,bar:c2,badge:c1},
glass:{bg:'rgba(0,0,0,.6)',ink:'#fff',bar:c2,badge:c1}}[v]||null}

// full headline designs, drawn inside the box x,y,w,h
function drawDesign(d,x,y,w,h,lines,size){const c1=$('c1').value,c2=$('c2').value,lh=size*1.25,cx=x+w/2,ty=y+(h-lines.length*lh)/2,base=i=>ty+size*.98+i*lh;
const poly=(pts,col)=>{ctx.fillStyle=col;ctx.beginPath();pts.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fill()};
ctx.save();ctx.font=F(800,size);ctx.textAlign='center';let ink=()=>'#111';
if(d==='highlight'){lines.forEach((l,i)=>{const tw=ctx.measureText(l).width+48;ctx.fillStyle=i%2?c2:c1;ctx.fillRect(cx-tw/2,ty+i*lh+4,tw,lh-6)});ink=i=>i%2?'#111':'#fff'}
else if(d==='ribbon'){poly([[x+36,y],[x+w,y],[x+w-36,y+h],[x,y+h]],c1);poly([[x+4,y+h+6],[x+w*.72,y+h+6],[x+w*.72-12,y+h+24],[x-8,y+h+24]],c2);ink=()=>'#fff'}
else if(d==='outline'){ctx.lineJoin='round';ctx.lineWidth=size*.24;ctx.strokeStyle='#000';lines.forEach((l,i)=>ctx.strokeText(l,cx,base(i)));ink=i=>i===lines.length-1?c2:'#fff'}
else if(d==='card'){ctx.fillStyle=c1;ctx.beginPath();ctx.roundRect(x+18,y+18,w-18,h-6,28);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.roundRect(x,y,w-18,h-6,28);ctx.fill();ctx.lineWidth=8;ctx.strokeStyle=c2;ctx.stroke()}
else{const cut=lines.length>1?ty+lh+6:y+h;ctx.fillStyle='#fff';ctx.fillRect(x,y,w,h);ctx.fillStyle=c1;ctx.fillRect(x,y,w,cut-y);ctx.fillStyle=c2;ctx.fillRect(x,cut,w,10);ink=i=>i?'#111':'#fff'}
lines.forEach((l,i)=>{ctx.fillStyle=ink(i);ctx.fillText(l,d==='card'?cx-9:cx,base(i)+(d==='twotone'&&i?8:0))});
ctx.restore()}

function drawLogo(x,y,s){ctx.save();
if(logo){ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=18;fitImg(logo,logo.width,logo.height,x,y,s,s,false)}else{ctx.beginPath();ctx.arc(x+s/2,y+s/2,s/2,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.fillStyle=$('c1').value;ctx.font=F(800,s*.5);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(($('chName').value.trim()[0]||'ज'),x+s/2,y+s/2+4);ctx.textAlign='left'}ctx.restore()}

function draw(t,tick){
if(jmOn()){drawJM(t,tick,'reel');drawOutro(t,dur());return}
const c1=$('c1').value,c2=$('c2').value,D=dur();
ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.filter='none';
// background clip
ctx.fillStyle='#111';ctx.fillRect(0,0,W,H);
if(hasVid&&vid.readyState>=2){const vw=vid.videoWidth,vh=vid.videoHeight;
 if($('fit').value==='blur'){softBg(vid,vw,vh,0,H);fitImg(vid,vw,vh,0,0,W,H,false)}
 else fitImg(vid,vw,vh,0,0,W,H,true)}
else{const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#2b2b2f');g.addColorStop(1,'#141416');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.fillStyle='rgba(255,255,255,.35)';ctx.font=F(600,54);ctx.textAlign='center';ctx.fillText('तुमचा व्हिडिओ इथे दिसेल',W/2,H/2-60);ctx.textAlign='left'}
// top shade + brand bar
let g=ctx.createLinearGradient(0,0,0,360);g.addColorStop(0,'rgba(0,0,0,.75)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,360);
const tb=ease(t,0,.5);ctx.save();ctx.globalAlpha=tb;ctx.translate(0,(1-tb)*-40);
drawLogo(44,50,210);
ctx.fillStyle='#fff';ctx.font=F(800,64);ctx.fillText($('chName').value,280,145);
ctx.font=F(600,38);ctx.fillStyle=c2;ctx.fillText(($('place').value?$('place').value+'  •  ':'')+today(),282,200);
ctx.restore();
// bottom shade
const TY=Math.round(900+920*$('rPos').value/100),TH=84,gy=TY-500;g=ctx.createLinearGradient(0,gy,0,TY+TH+200);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.8)');ctx.fillStyle=g;ctx.fillRect(0,gy,W,H-gy);
// headline box (sits above Instagram's bottom UI)
let size=78,lines;const maxW=W-112-72;
do{ctx.font=F(800,size);lines=wrap($('headline').value||' ',maxW);size-=4}while(lines.length>3&&size>46);
size+=4;const lh=size*1.25,boxH=lines.length*lh+48,boxY=TY-16-boxH;
const hs=headStyle();
const hx=ease(t,.35,.55);ctx.save();ctx.translate((1-hx)*-W,0);
if(hs&&hs.design)drawDesign(hs.design,56,boxY,W-112,boxH,lines,size);else{
ctx.fillStyle=hs?hs.bg:'#fff';ctx.beginPath();ctx.roundRect(56,boxY,W-112,boxH,14);ctx.fill();
ctx.fillStyle=hs?hs.bar:c1;ctx.fillRect(56,boxY,14,boxH);
ctx.fillStyle=hs?hs.ink:'#111';ctx.font=F(800,size);lines.forEach((l,i)=>ctx.fillText(l,56+44,boxY+30+size*.95+i*lh))}
ctx.restore();
// breaking badge
if($('breaking').checked){const bs=ease(t,.15,.4),txt=$('badgeTxt').value;ctx.font=F(800,44);const bw=ctx.measureText(txt).width+64;
 ctx.save();ctx.globalAlpha=bs;ctx.translate(56,boxY-86);ctx.scale(.8+.2*bs,.8+.2*bs);
 const pulse=.75+.25*Math.sin(tick*6);ctx.fillStyle=hs?hs.badge:c1;ctx.beginPath();ctx.roundRect(0,0,bw,70,10);ctx.fill();
 ctx.fillStyle='#fff';ctx.globalAlpha=bs*pulse;ctx.beginPath();ctx.arc(30,35,9,0,Math.PI*2);ctx.fill();ctx.globalAlpha=bs;
 ctx.fillText(txt,48,50);ctx.restore()}
// ticker
const tk=ease(t,.6,.4);ctx.save();ctx.globalAlpha=tk;
ctx.fillStyle=c2;ctx.fillRect(0,TY,W,TH);
const ttxt=$('ticker').value+'   •   '+$('handle').value+'   •   ';ctx.font=F(600,40);ctx.fillStyle='#111';
const tw=Math.max(200,ctx.measureText(ttxt).width);let off=-((tick*150)%tw);
ctx.save();ctx.beginPath();ctx.rect(0,TY,W,TH);ctx.clip();for(let x=off;x<W;x+=tw)ctx.fillText(ttxt,x,TY+56);ctx.restore();
ctx.fillStyle=c1;ctx.fillRect(0,TY,250,TH);ctx.fillStyle='#fff';ctx.font=F(800,40);ctx.textAlign='center';ctx.fillText($('place').value||'बातमी',125,TY+56);ctx.textAlign='left';
ctx.restore();
drawOutro(t,D);
}

function drawOutro(t,D){const c1=$('c1').value,c2=$('c2').value;
// follow card at end
if($('outro').checked&&D>5){const o=ease(t,D-2.6,.45);if(o>0){ctx.save();ctx.globalAlpha=o;ctx.fillStyle=c1;ctx.fillRect(0,0,W,H);
 drawLogo(W/2-220,480,440);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font=F(800,76);ctx.fillText($('chName').value,W/2,1010);
 ctx.font=F(600,50);ctx.fillText($('followTxt').value,W/2,1110);
 ctx.font=F(800,56);const hw=ctx.measureText($('handle').value).width+80;ctx.fillStyle=c2;ctx.beginPath();ctx.roundRect(W/2-hw/2,1170,hw,96,48);ctx.fill();
 ctx.fillStyle='#111';ctx.fillText($('handle').value,W/2,1236);ctx.textAlign='left';ctx.restore()}}}

// ---- a clip framed inside a horizontal band of the canvas
// blurred backdrop made on a small copy: blurring at full size twice per frame makes export choppy
const sm=document.createElement('canvas'),smx=sm.getContext('2d');sm.width=W/8;
function softBg(v,vw,vh,y,h,x=0,w=W){const sh=Math.max(1,Math.round(h/8)),sw=Math.max(1,Math.round(w/8));if(sm.height!==sh)sm.height=sh;if(sm.width!==sw)sm.width=sw;
 const k=Math.max(sw/vw,sh/vh)*1.15,dw=vw*k,dh=vh*k;smx.filter='blur(5px) brightness(.6)';smx.drawImage(v,(sw-dw)/2,(sh-dh)/2,dw,dh);ctx.drawImage(sm,x,y,w,h)}
function drawClip(v,ready,y,h,empty){ctx.save();ctx.beginPath();ctx.rect(0,y,W,h);ctx.clip();
if(ready&&v.readyState>=2){const vw=v.videoWidth,vh=v.videoHeight;
 if($('fit').value==='blur'){softBg(v,vw,vh,y,h);fitImg(v,vw,vh,0,y,W,h,false)}
 else fitImg(v,vw,vh,0,y,W,h,true)}
else{ctx.fillStyle='#2b2b2f';ctx.fillRect(0,y,W,h);ctx.fillStyle='rgba(255,255,255,.35)';ctx.font=F(600,54);ctx.textAlign='center';ctx.fillText(empty,W/2,y+h/2+40);ctx.textAlign='left'}
ctx.restore()}

// ---- video + photo, or two videos (9:16): clip on top, headline in the middle, photo or second clip below
function drawSplit(t,tick){
if(jmOn()){drawJMSplit(t,tick);return}
const c1=$('c1').value,c2=$('c2').value,D=dur(),TH=84;
ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.filter='none';
ctx.fillStyle='#111';ctx.fillRect(0,0,W,H);
// headline size decides the middle band, so measure it first
let size=76,lines;const mw=W-112;
do{ctx.font=F(800,size);lines=wrap($('headline').value||' ',mw);size-=4}while(lines.length>3&&size>44);
size+=4;const lh=size*1.25,bandH=lines.length*lh+90,mid=760+4*$('sPos').value,top=Math.round(mid-(bandH+TH)/2),tickY=top+bandH,imgY=tickY+TH;
drawClip(vid,hasVid,0,top,'तुमचा व्हिडिओ इथे दिसेल');
if(mode==='dual')drawClip(vid2,hasVid2,imgY,H-imgY,'दुसरा व्हिडिओ इथे दिसेल');
else{
// photo
const ph=H-imgY;ctx.save();ctx.beginPath();ctx.rect(0,imgY,W,ph);ctx.clip();
if(photo)fitImg(photo,photo.width,photo.height,0,imgY,W,ph,true,$('pPos').value/100);
else{ctx.fillStyle='#1b1b1e';ctx.fillRect(0,imgY,W,ph);ctx.fillStyle='rgba(255,255,255,.35)';ctx.font=F(600,54);ctx.textAlign='center';ctx.fillText('तुमचा फोटो इथे दिसेल',W/2,imgY+ph/2);ctx.textAlign='left'}
ctx.restore();}
// brand bar over the clip
const g=ctx.createLinearGradient(0,0,0,320);g.addColorStop(0,'rgba(0,0,0,.75)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,320);
drawLogo(44,50,170);
ctx.fillStyle='#fff';ctx.font=F(800,58);ctx.fillText($('chName').value,244,128);
ctx.font=F(600,36);ctx.fillStyle=c2;ctx.fillText(($('place').value?$('place').value+'  •  ':'')+today(),246,180);
// headline band
const hs=headStyle(),hx=ease(t,.35,.55);
if(hs&&hs.design){ctx.fillStyle='#111';ctx.fillRect(0,top,W,bandH);ctx.save();ctx.translate((1-hx)*-W,0);drawDesign(hs.design,40,top+40,W-80,bandH-64,lines,size);ctx.restore()}
else{
ctx.fillStyle=hs?hs.bg:'#fff';ctx.fillRect(0,top,W,bandH);ctx.fillStyle=hs?hs.bar:c1;ctx.fillRect(0,top,W,12);if(hs)ctx.fillRect(0,tickY-8,W,8);
ctx.save();ctx.translate((1-hx)*-W,0);ctx.fillStyle=hs?hs.ink:'#111';ctx.font=F(800,size);ctx.textAlign='center';
lines.forEach((l,i)=>ctx.fillText(l,W/2,top+52+size*.95+i*lh));ctx.restore();}
// breaking badge, sitting on the top edge of the band
if($('breaking').checked){const txt=$('badgeTxt').value;ctx.font=F(800,42);const bw=ctx.measureText(txt).width+88,bx=(W-bw)/2;
 ctx.save();ctx.globalAlpha=ease(t,.15,.4);ctx.fillStyle=hs?hs.badge:c1;ctx.beginPath();ctx.roundRect(bx,top-36,bw,72,10);ctx.fill();
 ctx.fillStyle='#fff';ctx.fillText(txt,bx+60,top+15);
 ctx.globalAlpha*=.75+.25*Math.sin(tick*6);ctx.beginPath();ctx.arc(bx+34,top,9,0,Math.PI*2);ctx.fill();ctx.restore()}
// ticker between headline and photo
ctx.fillStyle=c2;ctx.fillRect(0,tickY,W,TH);
const ttxt=$('ticker').value+'   •   '+$('handle').value+'   •   ';ctx.font=F(600,40);ctx.fillStyle='#111';
const tw=Math.max(200,ctx.measureText(ttxt).width);
ctx.save();ctx.beginPath();ctx.rect(0,tickY,W,TH);ctx.clip();for(let x=-((tick*150)%tw);x<W;x+=tw)ctx.fillText(ttxt,x,tickY+56);ctx.restore();
drawOutro(t,D)}

// ---- JalgaonMarket blue look (reel 9:16 and post 4:5), matching the old-logo kit pictures
const jmOn=()=>$('look').value==='jm';
function sparkle(cx,cy,r,col){ctx.fillStyle=col;ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,q=i%2?r*.3:r;ctx[i?'lineTo':'moveTo'](cx+Math.cos(a)*q,cy+Math.sin(a)*q)}ctx.closePath();ctx.fill()}
const onC=h=>{const n=parseInt(h.slice(1),16),l=((n>>16)*299+((n>>8)&255)*587+(n&255)*114)/1000;return l>150?'#111':'#fff'};
// headline text that grows and shrinks with its section; at 100% it is the normal size
function jmFit(cap,maxW,avail,f){let size=cap,lines;do{ctx.font=F(800,size);lines=wrap($('headline').value||' ',maxW);size-=4}while(lines.length>2&&size>cap*.5);size+=4;const s0=size,n0=lines.length;
if(f>1){const max=f>=1.2?3:2;size=Math.round(cap*f);for(;;){ctx.font=F(800,size);lines=wrap($('headline').value||' ',maxW);if(size<=s0||(lines.length<=max&&lines.length*size*1.2<=avail*f))break;size-=4}}
else if(f<1){size=Math.round(s0*f);ctx.font=F(800,size);lines=wrap($('headline').value||' ',maxW)}
return {size,lines,s0,n0}}
function jmBg(){let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#146EEB');g.addColorStop(1,'#002A8C');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
function jmLockup(T,L){const cx=W/2,post=L.b<150;
const la=ease(T,0,.4);ctx.save();ctx.globalAlpha=la;ctx.translate(0,(1-la)*-30);ctx.textAlign='center';
const nm=($('chName').value.replace(/\s+/g,'')||'JalgaonMarket');ctx.font=F(800,100);const nw0=ctx.measureText(nm).width,ns=Math.min(130,100*L.tw/nw0);ctx.font=F(800,ns);const nw=ctx.measureText(nm).width;
ctx.fillStyle='#fff';ctx.fillText(nm,cx,L.b);ctx.fillRect(cx-nw/2,L.u,nw,post?4:5);
ctx.font=F(800,L.ms);ctx.fillText($('chMr').value,cx,L.m);ctx.font=F(600,L.ts);ctx.fillStyle='#BBD3FF';ctx.fillText($('chTag').value,cx,L.tg);
L.st.forEach(([x,y,r])=>sparkle(x,y,r,'#8FB8FF'));ctx.restore();ctx.textAlign='left';}
// rounded dark box holding a clip or the photo; kind is 'vid', 'vid2' or 'photo'
// the box hugs the clip's own shape, so the border always sits on the video's edge
function jmFrame(x,y,w,h){const lw=+$('bdW').value;if(lw<=0)return;ctx.save();ctx.strokeStyle=$('bdC').value;ctx.lineWidth=lw;ctx.beginPath();ctx.roundRect(x+lw/2,y+lw/2,w-lw,h-lw,Math.max(0,Math.min(44,w/2,h/2)-lw/2));ctx.stroke();ctx.restore()}
function jmRect(v,bx,by,bw,bh,pos,ext,sz){const k=Math.min(bw/v.videoWidth,bh/v.videoHeight)*sz,m=Math.min(1,W/(v.videoWidth*k),(bh+2*ext)/(v.videoHeight*k)),w=v.videoWidth*k*m,h=v.videoHeight*k*m;return [bx+(bw-w)/2,by-ext+(bh+2*ext-h)*pos,w,h]}
function jmBox(bx,by,bw,bh,kind,empty,pos=.5,ext=0,sz=1){const isV=kind!=='photo',v=kind==='vid'?vid:vid2,ok=isV?(kind==='vid'?hasVid:hasVid2)&&v.readyState>=2:!!photo;
let [rx,ry,rw,rh]=ok&&isV?jmRect(v,bx,by,bw,bh,pos,ext,sz):[bx,by,bw,bh];
if(ok&&!isV&&sz!==1){const m=Math.min(sz,W/bw,Math.max(540,bh)/bh);rw=bw*m;rh=bh*m;rx=bx+(bw-rw)/2;ry=by+(bh-rh)/2}
ctx.save();ctx.beginPath();ctx.roundRect(rx,ry,rw,rh,Math.min(44,rw/2,rh/2));ctx.clip();ctx.fillStyle='#0A2158';ctx.fillRect(rx,ry,rw,rh);
if(ok&&isV)ctx.drawImage(v,rx,ry,rw,rh);
else if(ok)fitImg(photo,photo.width,photo.height,rx,ry,rw,rh,true,$('pPos').value/100);
else{ctx.textAlign='center';let y=by+bh/2-(empty.length-1)*30;empty.forEach(([tx,sz,col],i)=>{ctx.font=F(800,sz);ctx.fillStyle=col||'#BBD3FF';ctx.fillText(tx,bx+bw/2,y+sz*.35);y+=sz*1.2});ctx.textAlign='left'}
ctx.restore();jmFrame(rx,ry,rw,rh)}
function jmPill(cx,cy,T,tick,fs,h){const txt=$('pillTxt').value,pb=ease(T,.15,.35);ctx.font=F(800,fs);const pw=ctx.measureText(txt).width+h*1.2+h*.62+h*.22;
 ctx.save();ctx.globalAlpha=pb;ctx.translate(cx,cy);ctx.scale(.85+.15*pb,.85+.15*pb);ctx.translate(-pw/2,-h/2);
 const ac=$('c2').value;ctx.fillStyle=ac;ctx.beginPath();ctx.roundRect(0,0,pw,h,h/2);ctx.fill();
 ctx.fillStyle=onC(ac);ctx.globalAlpha=pb*(.8+.2*Math.sin(tick*6));ctx.beginPath();ctx.arc(h*.8,h/2,h*.2,0,Math.PI*2);ctx.fill();ctx.globalAlpha=pb;ctx.fillText(txt,h*1.22,h/2+fs*.35);ctx.restore()}
// video + photo, or two videos, in the blue look
function drawJMSplit(t,tick){const c1=$('c1').value,RED=$('c2').value,NAVY='#06235A',cx=W/2,two=mode==='dual',D=dur();
ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.filter='none';ctx.globalAlpha=1;jmBg();
jmLockup(t,{b:112,tw:560,u:136,m:178,ms:46,tg:224,ts:32,st:[[950,92,30]]});
const f=$('hSize').value/100,{size,lines,s0,n0}=jmFit(100,940,240,f);
const lh=size*1.2,bandH=Math.round(lines.length*lh+96*f),top=Math.round(770+($('sPos').value-50)*2-(bandH-(n0*s0*1.2+96))/2),by2=top+bandH+50,fullB=!two&&$('sFull').checked&&!!photo;
if(fullB){const y0=top+bandH-20;ctx.save();ctx.beginPath();ctx.rect(0,y0,W,H-y0);ctx.clip();fitImg(photo,photo.width,photo.height,0,y0,W,H-y0,true,$('pPos').value/100);ctx.restore()}
jmBox(60,270,960,top-50-270,'vid',[['तुमचा व्हिडिओ इथे ठेवा',54]],$('vPos').value/100,40,$('vSize').value/100);
if(!fullB)jmBox(60,by2,960,1780-by2,two?'vid2':'photo',[[two?'दुसरा व्हिडिओ इथे ठेवा':'तुमचा फोटो इथे ठेवा',54]],$('v2Pos').value/100,20,$('v2Size').value/100);
const hx=ease(t,.3,.5);ctx.save();ctx.translate((1-hx)*-W,0);ctx.fillStyle='#fff';ctx.fillRect(0,top,W,bandH);ctx.fillStyle=RED;ctx.fillRect(0,top,W,14);ctx.fillRect(0,top+bandH-14,W,14);
ctx.textAlign='center';ctx.font=F(800,size);ctx.fillStyle=NAVY;ctx.lineWidth=size*.035;ctx.lineJoin='round';ctx.strokeStyle=NAVY;
lines.forEach((l,i)=>{const y=top+48*f+size*.95+i*lh;ctx.strokeText(l,cx,y);ctx.fillText(l,cx,y)});ctx.restore();
if($('breaking').checked)jmPill(cx,top,t,tick,44,80);
const pl=($('place').value.trim()||'जळगाव'),loc=pl.includes('जळगाव')?pl:pl+', जळगाव';
ctx.fillStyle=c1;ctx.beginPath();ctx.roundRect(60,1800,960,86,26);ctx.fill();ctx.fillStyle='#fff';ctx.font=F(800,44);ctx.textAlign='center';ctx.fillText(today()+'  |  '+loc,cx,1859);ctx.textAlign='left';
drawOutro(t,D)}

function drawJM(t,tick,kind){const post=kind==='post',T=post?99:t,c1=$('c1').value,RED=$('c2').value,RI=onC(RED),NAVY='#06235A',cx=W/2;
ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.filter='none';ctx.globalAlpha=1;
const f=$('hSize').value/100,py=Math.round(H-(post?470:640)*f);
const full=!post&&hasVid&&vid.readyState>=2&&vid.videoWidth/vid.videoHeight<.7&&$('vSize').value>=100;
if(full){jmBg();const vp=$('vPos').value-50,z=$('vSize').value/100;fitImg(vid,vid.videoWidth,vid.videoHeight,-W*(z-1)/2,-H*(z-1)/2+(vp<0?vp*(H-py)/50:vp*6),W*z,H*z,true);const sh=ctx.createLinearGradient(0,0,0,560);sh.addColorStop(0,'rgba(0,20,80,.78)');sh.addColorStop(1,'rgba(0,20,80,0)');ctx.fillStyle=sh;ctx.fillRect(0,0,W,560)}else if(post&&$('pFull').checked&&photo){jmBg();const z=$('pSize').value/100,PH=py;ctx.save();ctx.beginPath();ctx.rect(0,0,W,PH);ctx.clip();fitImg(photo,photo.width,photo.height,W*(1-z)/2,PH*(1-z)/2,W*z,PH*z,true,$('pPos').value/100);ctx.restore();const sh=ctx.createLinearGradient(0,0,0,360);sh.addColorStop(0,'rgba(0,20,80,.78)');sh.addColorStop(1,'rgba(0,20,80,0)');ctx.fillStyle=sh;ctx.fillRect(0,0,W,360)}
else jmBg();
const fullP=post&&$('pFull').checked&&!!photo;
jmLockup(T,post?{b:125,tw:600,u:150,m:208,ms:50,tg:268,ts:36,st:[[950,100,32]]}:{b:155,tw:700,u:186,m:252,ms:62,tg:322,ts:40,st:[[950,120,36],[120,330,26]]});
// news pill (reel)
if(!post&&$('breaking').checked){const pb=ease(T,.15,.35),txt=$('pillTxt').value;ctx.font=F(800,60);const pw=ctx.measureText(txt).width+60+40+22+60;
 ctx.save();ctx.globalAlpha=pb;ctx.translate(cx,410);ctx.scale(.85+.15*pb,.85+.15*pb);ctx.translate(-pw/2,-50);
 ctx.fillStyle=RED;ctx.beginPath();ctx.roundRect(0,0,pw,100,50);ctx.fill();
 ctx.fillStyle=RI;ctx.globalAlpha=pb*(.8+.2*Math.sin(tick*6));ctx.beginPath();ctx.arc(80,50,20,0,Math.PI*2);ctx.fill();ctx.globalAlpha=pb;ctx.fillText(txt,122,70);ctx.restore()}
// media box
const bx=60,bw=960,by=post?360:520,bh=py-(post?420:590);
if(!full&&!fullP){if(post)jmBox(bx,by,bw,bh,'photo',[['तुमचा फोटो इथे ठेवा',60]],.5,0,$('pSize').value/100);
 else jmBox(bx,by,bw,bh,'vid',[['तुमचा फोटो / व्हिडिओ',64],['इथे ठेवा',50],['YOUR PHOTO / VIDEO HERE',30,'#7FA3E6']],$('vPos').value/100,40,$('vSize').value/100)}
// white headline panel
const pe=ease(T,.25,.5);ctx.save();ctx.translate(0,(1-pe)*(H-py));
ctx.fillStyle='#fff';ctx.fillRect(0,py,W,H-py);ctx.fillStyle=RED;ctx.fillRect(0,py,W,post?21:23);
const pl=($('place').value.trim()||'जळगाव'),loc=pl.includes('जळगाव')?pl:pl+', जळगाव';
const {size,lines}=jmFit(post?104:118,960,post?240:285,f);
const lh=size*1.2,hl=(l,x,y)=>{ctx.lineWidth=size*.035;ctx.lineJoin='round';ctx.strokeStyle=NAVY;ctx.strokeText(l,x,y);ctx.fillText(l,x,y)};ctx.textAlign='center';ctx.fillStyle=NAVY;ctx.font=F(800,size);
if(post){const first=py+150*f-(lines.length-1)*lh/2;lines.forEach((l,i)=>hl(l,cx,first+i*lh));
 ctx.font=F(800,48*f);ctx.fillStyle=c1;ctx.fillText(today()+'  |  '+loc,cx,first+(lines.length-1)*lh+98*f);
 ctx.font=F(700,44*f);ctx.fillStyle='#6B7FA6';ctx.fillText($('handle').value,cx,H-95*f)}
else{ctx.font=F(800,52*f);const lw=ctx.measureText(pl+' न्यूज').width+104*f;ctx.fillStyle=RED;ctx.beginPath();ctx.roundRect(60,py+80*f,lw,100*f,50*f);ctx.fill();ctx.fillStyle=RI;ctx.textAlign='left';ctx.fillText(pl+' न्यूज',60+52*f,py+148*f);
 ctx.textAlign='center';ctx.fillStyle=NAVY;ctx.font=F(800,size);const first=py+357*f-(lines.length-1)*lh/2+size*.3;lines.forEach((l,i)=>hl(l,cx,first+i*lh));
 ctx.fillStyle=c1;ctx.beginPath();ctx.roundRect(60,py+520*f,960,86*f,26*f);ctx.fill();ctx.fillStyle='#fff';ctx.font=F(800,44*f);ctx.fillText(today()+'  |  '+loc,cx,py+579*f)}
ctx.restore();ctx.textAlign='left'}

// ---- photo post (4:5)
function drawPost(){if(jmOn()){drawJM(0,0,'post');return}const c1=$('c1').value,c2=$('c2').value,daily=$('pStyle').value==='daily',PH=Math.round(560+300*$('pPanel').value/100);
ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.filter='none';
ctx.fillStyle='#1b1b1e';ctx.fillRect(0,0,W,H);
if(photo)fitImg(photo,photo.width,photo.height,0,0,W,PH,true,$('pPos').value/100);
else{ctx.fillStyle='rgba(255,255,255,.35)';ctx.font=F(600,50);ctx.textAlign='center';ctx.fillText('तुमचा फोटो इथे दिसेल',W/2,PH/2+20);ctx.textAlign='left'}
let g=ctx.createLinearGradient(0,0,0,300);g.addColorStop(0,'rgba(0,0,0,.75)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,300);
drawLogo(36,30,170);ctx.fillStyle='#fff';ctx.font=F(800,58);ctx.fillText($('chName').value,226,110);
ctx.font=F(600,34);ctx.fillStyle=c2;ctx.fillText(today(),228,160);
// panel
const st=headStyle(),hs=st&&!st.design?st:null,ink=hs?hs.ink:daily?'#111':'#fff';ctx.fillStyle=hs?hs.bg:daily?'#fff':c1;ctx.fillRect(0,PH,W,H-PH);
ctx.fillStyle=hs?hs.bar:daily?c1:c2;ctx.fillRect(0,PH,W,10);
const lab=daily?$('dailyTxt').value:$('badgeTxt').value;ctx.font=F(800,42);const bw=ctx.measureText(lab).width+(daily?56:84);
ctx.fillStyle=st?st.badge:daily?c1:'#111';ctx.beginPath();ctx.roundRect(56,PH-38,bw,76,12);ctx.fill();
ctx.fillStyle='#fff';let bx=84;if(!daily){ctx.fillStyle=c2;ctx.beginPath();ctx.arc(86,PH,10,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';bx=112}
ctx.fillText(lab,bx,PH+15);
// headline
let size=70,lines;const mw=W-112;do{ctx.font=F(800,size);lines=wrap($('headline').value||' ',mw);size-=4}while(lines.length>3&&size>44);size+=4;
ctx.font=F(800,size);ctx.fillStyle=ink;let y=PH+80+size;
if(st&&st.design){const bh=lines.length*size*1.25+40;drawDesign(st.design,40,PH+56,W-80,bh,lines,size);y=PH+56+bh+66}
else lines.forEach(l=>{ctx.fillText(l,56,y);y+=size*1.22});
// detail
const dt=$('detail').value.trim();if(dt){ctx.font=F(400,36);ctx.fillStyle=hs?hs.ink:daily?'#444':'rgba(255,255,255,.92)';const dl2=wrap(dt,mw).slice(0,PH>800||lines.length>2?1:2);y+=8;dl2.forEach(l=>{ctx.fillText(l,56,y);y+=46})}
// footer
ctx.fillStyle=hs?hs.bar:daily?'#e2e2e2':'rgba(255,255,255,.3)';ctx.fillRect(56,H-104,W-112,2);
ctx.font=F(600,32);ctx.fillStyle=hs?hs.ink:daily?'#555':'rgba(255,255,255,.9)';ctx.fillText('📍 '+($('place').value||'जळगाव')+'  •  '+today(),56,H-46);
ctx.textAlign='right';ctx.font=F(800,34);ctx.fillStyle=hs?hs.ink:daily?c1:c2;ctx.fillText($('handle').value,W-56,H-46);ctx.textAlign='left'}

// ---- mode switch
function applyLook(){document.querySelectorAll('[data-look=jm]').forEach(el=>el.classList.toggle('lk',!jmOn()));document.querySelectorAll('[data-look=classic]').forEach(el=>el.classList.toggle('lk',jmOn()))}
$('look').onchange=applyLook;
function setMode(m){if(exporting)return;if(playing)stopRun();mode=m;H=m==='post'?1350:1920;cv.height=H;cv.style.aspectRatio=m==='post'?'4/5':'9/16';
$('mReel').classList.toggle('on',m==='reel');$('mPost').classList.toggle('on',m==='post');
document.querySelectorAll('[data-m]').forEach(el=>el.classList.toggle('hide',!el.dataset.m.split(' ').includes(m)));
$('mSplit').classList.toggle('on',m==='split');$('mDual').classList.toggle('on',m==='dual');
$('reelCtl').classList.toggle('hide',m==='post');applyLook();$('postCtl').classList.toggle('hide',m!=='post');buildCaption()}
$('mReel').onclick=()=>setMode('reel');$('mPost').onclick=()=>setMode('post');$('mSplit').onclick=()=>setMode('split');$('mDual').onclick=()=>setMode('dual');
$('photoIn').onchange=e=>{const f=e.target.files[0];if(!f)return;const i=new Image();i.onload=()=>{photo=i};i.src=URL.createObjectURL(f)};
$('savePost').onclick=()=>{saveFile(canvasBlob(),'news-post-'+today().replace(/\//g,'-')+'.jpg',$('postNote'))};

// ---- loop
function frame(){if(!alive)return;if(offline){requestAnimationFrame(frame);return}if(mode==='post'){drawPost();requestAnimationFrame(frame);return}const now=performance.now()/1000;let t;
if(playing||exporting){const D=dur();t=ready?now-t0:0;
 if(ready&&hasVid&&hasAud&&$('lenMode').value==='auto'&&vid.ended){vid.currentTime=0;vid.play()}
 if(exporting)$('prog').style.width=Math.min(100,t/D*100)+'%';
 if(ready&&t>=D){stopRun();t=D}}
else t=3;
(mode==='reel'?draw:drawSplit)(t,now);if(exporting&&mb)mbFrame(now);requestAnimationFrame(frame)}

async function startMedia(){const id=++run;ready=false;graph();if(ac.state==='suspended')await ac.resume();vols();
const two=mode==='dual';vid.loop=two||(hasAud&&$('lenMode').value==='auto');vid2.loop=two;
vid.pause();vid2.pause();aud.pause();if(hasVid)vid.currentTime=0;if(two&&hasVid2)vid2.currentTime=0;if(hasAud)aud.currentTime=0;
await new Promise(r=>setTimeout(r,250));if(id!==run)return false;
const ps=[];if(hasVid)ps.push(vid.play());if(two&&hasVid2)ps.push(vid2.play());if(hasAud)ps.push(aud.play());await Promise.all(ps);if(id!==run){vid.pause();vid2.pause();aud.pause();return false}t0=performance.now()/1000;ready=true;return true}

let rec=null,chunks=[];
function stopRun(){run++;ready=false;vid.pause();vid2.pause();aud.pause();
if(playing){playing=false;$('playBtn').textContent='▶ Preview with sound'}
if(exporting){exporting=false;if(mb)finishMp4();else if(rec&&rec.state!=='inactive')rec.stop()}}

$('playBtn').onclick=async()=>{if(exporting)return;if(playing){stopRun();return}
if(!hasVid&&!hasAud&&!(mode==='dual'&&hasVid2)){status('Add a clip first.');return}
graph();mon.gain.value=1;playing=true;$('playBtn').textContent='■ Stop';await startMedia().catch(e=>{status('Could not play: '+e.message);stopRun()})};

$('exportBtn').onclick=async()=>{if(exporting||playing)return;if(!hasVid){status('Add a video clip first.');return}
if(mode==='dual'&&!hasVid2){status('Add the second video first.');return}
if(mode==='split'&&!photo){status('Add a photo first.');return}
graph();mon.gain.value=0;
$('exportBtn').disabled=true;$('playBtn').disabled=true;status('Preparing MP4 export…');
const M=await mbPrepare();
if(M){await exportMp4(M);return}
$('exportBtn').disabled=false;$('playBtn').disabled=false;
if(!window.MediaRecorder||!cv.captureStream){status('This browser cannot record video. Use Chrome on Android or a computer.');return}
const types=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.4d0028,mp4a.40.2','video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'];
const mime=types.find(m=>MediaRecorder.isTypeSupported(m))||'';outExt=mime.includes('mp4')?'mp4':'webm';
const stream=new MediaStream([...cv.captureStream(30).getVideoTracks(),...dest.stream.getAudioTracks()]);
chunks=[];rec=new MediaRecorder(stream,{mimeType:mime||undefined,videoBitsPerSecond:8e6,audioBitsPerSecond:160000});
rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
rec.onstop=()=>{outBlob=new Blob(chunks,{type:mime||'video/webm'});$('outVid').onloadedmetadata=()=>{const v=$('outVid'),w=v.videoWidth,h=v.videoHeight;if(w&&h)status($('status').textContent+' Video size '+w+'×'+h+(h>w?' (9:16 vertical).':' — this is NOT vertical, please tell us which phone/browser you used.'))};$('outVid').src=URL.createObjectURL(outBlob);$('outWrap').style.display='block';
 $('exportBtn').disabled=false;$('playBtn').disabled=false;mon.gain.value=1;
 const rm=(rec&&rec.mimeType)||mime||'',odd=outExt==='mp4'&&/vp8|vp9|av01|opus/i.test(rm);status('Done: '+(outBlob.size/1048576).toFixed(1)+' MB '+outExt.toUpperCase()+'.'+(outExt==='webm'?' This browser only makes WebM, which Instagram may not accept. Chrome on a computer or a recent Android phone gives MP4.':odd?' Warning: this browser saved the MP4 with unusual video or sound codecs ('+rm+'), so other phones or WhatsApp may not open it. Try Chrome on a recent Android phone or on a computer.':''));
 $('saveBtn').scrollIntoView({behavior:'smooth',block:'center'})};
$('exportBtn').disabled=true;$('playBtn').disabled=true;$('outWrap').style.display='none';$('prog').style.width='0';
status('Exporting… '+fmt(dur())+' reel. Keep this tab open in front.');
try{if(!(await startMedia())){$('exportBtn').disabled=false;$('playBtn').disabled=false;status('Export cancelled. Press Export reel again.');return}rec.start(1000);exporting=true}catch(e){status('Export failed: '+e.message);$('exportBtn').disabled=false;$('playBtn').disabled=false}};

// ---- proper MP4 export (H.264 + AAC, normal MP4 layout) with Mediabunny
let mb=null,mbLoad={},offline=false;
function loadScript(src){return mbLoad[src]||(mbLoad[src]=new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=()=>{delete mbLoad[src];no(new Error('load '+src))};document.head.appendChild(e)}))}
async function mbPrepare(){
 try{
  if(!window.VideoEncoder||typeof MediaStreamTrackProcessor==='undefined'||!window.isSecureContext)return null;
  await loadScript('/jalgaonmarket/mediabunny.min.js');const M=window.Mediabunny;if(!M)return null;
  if(!(await M.canEncodeVideo('avc',{width:W,height:cv.height,bitrate:8e6})))return null;
  if(!(await M.canEncodeAudio('aac'))){
   await loadScript('/jalgaonmarket/mediabunny-aac-encoder.min.js');window.MediabunnyAacEncoder.registerAacEncoder();
   if(!(await M.canEncodeAudio('aac')))return null}
  return M}catch(e){return null}}
// Frame-exact export: every frame is drawn at its exact time (seek, draw, encode), so it does not depend on
// the tab staying visible or on how fast the computer is. Sound is mixed offline from the original files.
function seekEl(v,time){return new Promise(res=>{
 if(!v.seeking&&Math.abs(v.currentTime-time)<0.0005){res();return}
 let done=false;const fin=()=>{if(done)return;done=true;v.removeEventListener('seeked',fin);clearTimeout(to);res()};
 const to=setTimeout(fin,4000);v.addEventListener('seeked',fin);v.currentTime=time})}
function clipTime(v,t,loop){const d=v.duration;if(!isFinite(d)||d<=0)return 0;return loop?t%d:Math.min(t,Math.max(0,d-0.04))}
async function mixAudio(D){
 const SR=48000,off=new OfflineAudioContext(2,Math.max(1,Math.ceil(D*SR)),SR);let any=false,missed=0;
 const add=async(el,vol,loop)=>{try{const ab=await (await fetch(el.src)).arrayBuffer();const buf=await off.decodeAudioData(ab);
  const src=off.createBufferSource(),g=off.createGain();src.buffer=buf;src.loop=loop;g.gain.value=vol;src.connect(g);g.connect(off.destination);src.start(0);any=true}catch(e){missed++}};
 const two=mode==='dual';
 if(hasVid)await add(vid,+$('vVol').value,two||(hasAud&&$('lenMode').value==='auto'));
 if(two&&hasVid2)await add(vid2,+$('v2Vol').value,true);
 if(hasAud)await add(aud,+$('aVol').value,false);
 return {buf:any?await off.startRendering():null,missed}}
async function exportMp4Offline(M){
 const FPS=30,D=dur(),N=Math.max(1,Math.round(D*FPS)),two=mode==='dual';
 const loop1=two||(hasAud&&$('lenMode').value==='auto');
 let out=null,started=false;
 const mainCv=cv,mainCtx=ctx;
 try{
  status('Preparing sound…');$('prog').style.width='0';
  const mix=await mixAudio(D);
  out=new M.Output({format:new M.Mp4OutputFormat({fastStart:'in-memory'}),target:new M.BufferTarget()});
  // Draw the export on its own CPU-backed canvas, one frame at a time. Reading a GPU-accelerated canvas while the next
  // frame is already being drawn can give black tiles on some graphics chips (seen as black sparkles in the file).
  const xc=document.createElement('canvas');xc.width=W;xc.height=H;xc.setAttribute('lang','mr');
  cv=xc;ctx=xc.getContext('2d',{willReadFrequently:true});
  const vs=new M.CanvasSource(xc,{codec:'avc',bitrate:8e6});out.addVideoTrack(vs,{frameRate:FPS});
  let as=null;if(mix.buf){as=new M.AudioBufferSource({codec:'aac',bitrate:160e3});out.addAudioTrack(as)}
  offline=true;exporting=true;ready=false;vid.pause();vid2.pause();aud.pause();
  await out.start();started=true;
  if(as)await as.add(mix.buf);
  const tStart=performance.now();
  for(let n=0;n<N;n++){
   const t=n/FPS;
   const jobs=[];if(hasVid)jobs.push(seekEl(vid,clipTime(vid,t,loop1)));if(two&&hasVid2)jobs.push(seekEl(vid2,clipTime(vid2,t,true)));
   await Promise.all(jobs);
   (mode==='reel'?draw:drawSplit)(t,t);
   await vs.add(t,1/FPS);
   if(n%6===0){$('prog').style.width=(n/N*100)+'%';const el=(performance.now()-tStart)/1000,eta=n>10?el/n*(N-n):0;status('Rendering… '+Math.round(n/N*100)+'%'+(eta>3?' (about '+Math.ceil(eta)+' s left)':'')+'. You can switch tabs, it keeps going.')}
  }
  $('prog').style.width='100%';
  cv=mainCv;ctx=mainCtx;
  offline=false;exporting=false;
  mb={out};
  await finishMp4(mix.missed?' Note: the sound of '+(mix.missed>1?'some clips':'a clip')+' could not be read (or it has no sound), so it was left out.':'',!mix.buf);
 }catch(e){
  cv=mainCv;ctx=mainCtx;
  offline=false;exporting=false;mb=null;try{if(out)await out.cancel()}catch(_){}
  throw e}}
async function exportMp4(M){
 try{await exportMp4Offline(M)}
 catch(e){status('Frame-exact export failed ('+(e&&e.message||e)+'), using live recording instead…');await exportMp4Live(M)}}
async function exportMp4Live(M){
 let out=null;
 try{
  out=new M.Output({format:new M.Mp4OutputFormat({fastStart:'in-memory'}),target:new M.BufferTarget()});
  const vs=new M.CanvasSource(cv,{codec:'avc',bitrate:8e6});
  const as=new M.MediaStreamAudioTrackSource(dest.stream.getAudioTracks()[0],{codec:'aac',bitrate:160e3});
  out.addVideoTrack(vs,{frameRate:30});out.addAudioTrack(as);
  $('outWrap').style.display='none';$('prog').style.width='0';
  status('Exporting… '+fmt(dur())+' reel. Keep this tab open in front.');
  if(!(await startMedia())){await out.cancel();$('exportBtn').disabled=false;$('playBtn').disabled=false;status('Export cancelled. Press Export reel again.');return}
  await out.start();
  mb={out,vs,base:performance.now()/1000,last:-1,busy:false,err:null};exporting=true
 }catch(e){
  mb=null;try{if(out)await out.cancel()}catch(_){}
  stopRun();$('exportBtn').disabled=false;$('playBtn').disabled=false;mon.gain.value=1;status('Export failed: '+(e&&e.message||e))}}
function mbFrame(now){const m=mb;if(!m||!ready)return;const slot=Math.round((now-m.base)*30);
 if(m.busy||slot<0||slot<=m.last)return;
 m.busy=true;m.last=slot;
 m.vs.add(slot/30,1/30).then(()=>{m.busy=false}).catch(e=>{m.err=e;m.busy=false})}
async function finishMp4(note='',silent=false){
 const m=mb;mb=null;if(!m)return;
 try{
  status('Finishing the MP4…');
  await m.out.finalize();
  const buf=m.out.target.buffer;if(!buf||!buf.byteLength)throw new Error('empty file');
  outBlob=new Blob([buf],{type:'video/mp4'});outExt='mp4';
  const v=$('outVid');v.onloadedmetadata=()=>{const w=v.videoWidth,h=v.videoHeight;if(w&&h)status($('status').textContent+' Video size '+w+'×'+h+(h>w?' (9:16 vertical).':' — this is NOT vertical, please tell us which phone/browser you used.'))};
  v.src=URL.createObjectURL(outBlob);$('outWrap').style.display='block';
  $('exportBtn').disabled=false;$('playBtn').disabled=false;mon.gain.value=1;
  status('Done: '+(outBlob.size/1048576).toFixed(1)+' MB MP4 (H.264 video'+(silent?', no sound':', AAC sound')+').'+note);
  $('saveBtn').scrollIntoView({behavior:'smooth',block:'center'})
 }catch(e){try{await m.out.cancel()}catch(_){}
  $('exportBtn').disabled=false;$('playBtn').disabled=false;mon.gain.value=1;status('Export failed: '+(e&&e.message||e))}}

// ---- save
let dl=null;
const standalone=!(window.claude&&window.claude.use);
function directSave(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
$('saveBtn').onclick=()=>{if(!outBlob)return;saveFile(outBlob,'news-reel-'+today().replace(/\//g,'-')+'.'+outExt,$('saveNote'))};
function saveFile(blob,name,note){
const type=name.endsWith('.jpg')?'image/jpeg':name.endsWith('.webm')?'video/webm':'video/mp4';
if(dl){dl.save({filename:name,data:blob}).then(()=>{note.textContent='Saved as '+name+'.'}).catch(e=>{note.textContent=e&&e.code==='declined'?'Download cancelled.':e&&e.code==='host_unavailable'?'This app cannot save files. Open the page in Chrome or Safari.':'Could not save here. Try again.'});return}
let file=null;try{file=new File([blob],name,{type})}catch(e){}
const mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
if(mobile&&file&&navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
 navigator.share({files:[file]}).then(()=>{note.textContent='Done. If you chose “Save video” or “Save image”, it is in your gallery.'}).catch(e=>{if(e&&e.name==='AbortError'){note.textContent='Cancelled.';return}directSave(blob,name);note.textContent='Downloaded as '+name+'. Check your Downloads folder.'});return}
directSave(blob,name);note.textContent='Downloaded as '+name+'. Check your Downloads folder.'}
function canvasBlob(){const d=cv.toDataURL('image/jpeg',.95),b=atob(d.split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Blob([u],{type:'image/jpeg'})}

// ---- caption
function buildCaption(){const h=$('headline').value.trim(),p=$('place').value.trim();
const post=mode==='post',brk=post?$('pStyle').value==='breaking':$('breaking').checked,dt=post?$('detail').value.trim():'';
$('caption').value=(brk?'🔴 '+$('badgeTxt').value+' | ':post?'📰 '+$('dailyTxt').value+' | ':'')+h+(dt?'\n\n'+dt:'')+'\n\n📍 '+(p?p+', ':'')+'जळगाव जिल्हा\n\nअशाच ताज्या बातम्यांसाठी फॉलो करा '+$('handle').value+'\n\n'+$('tags').value}
['headline','place','breaking','pStyle','detail'].forEach(k=>$(k).addEventListener('input',buildCaption));
$('copyBtn').onclick=async()=>{try{await navigator.clipboard.writeText($('caption').value);$('copyBtn').textContent='Copied'}catch(e){$('caption').select();$('copyBtn').textContent='Selected, press copy'}setTimeout(()=>$('copyBtn').textContent='Copy caption',1800)};

loadBrand();buildCaption();applyLook();
{const d=new Date();$('dateIn').value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
document.fonts&&document.fonts.load(F(800,60),'जळगाव').catch(()=>{});
requestAnimationFrame(frame);
if(window.claude&&claude.use)claude.use('downloads').then(d=>{dl=d}).catch(()=>{});

  return function cleanup() {
    alive = false
    try { run++; ready = false; offline = false; exporting = false; playing = false } catch (e) {}
    try { vid.pause(); vid2.pause(); aud.pause() } catch (e) {}
    try { if (ac && ac.state !== 'closed') ac.close() } catch (e) {}
  }
}
