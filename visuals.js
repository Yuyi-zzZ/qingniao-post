"use strict";
(()=>{
const canvas=document.querySelector('#sky'),c=canvas.getContext('2d');
const PI=Math.PI,T=PI*2,cos=Math.cos,sin=Math.sin;
let W,H,D,S,X,Y,time=0,last=0,playing=true;
let seed=63821;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const R=(a,b)=>a+(b-a)*rand();
const ink='#194888';
let paper,planet,stars=[],dust=[],birds=[],shards=[];
const finder=document.getElementById('finder');
const compact=matchMedia('(max-width:700px), (pointer:coarse)');
let mobile=compact.matches;
let mouse={x:0,y:0,tx:0,ty:0,on:false};
const wake=[];
let previous=null;
function paintWake(){
 const x=W*(mouse.tx+1)/2,y=H*(mouse.ty+1)/2;
 if(mouse.on && previous && playing){
  const dx=x-previous.x,dy=y-previous.y,d=Math.hypot(dx,dy);
  if(d>=4 && d<180){
   const steps=Math.min(12,Math.ceil(d/6));
   for(let i=0;i<steps;i++){
    const phase=time*67+i*2.4;
    wake.push({x:x-dx*i/steps,y:y-dy*i/steps,t:time,phase});
   }
  }
 }
 previous=mouse.on?{x,y}:null;
 while(wake.length && (time-wake[0].t>.72 || wake.length>45))wake.shift();
 c.save();
 for(const p of wake){
  const age=(time-p.t)/.72,fade=1-age;
  const u=p.x+cos(p.phase)*(3+age*16),v=p.y+sin(p.phase)*(3+age*16)-age*9;
  c.globalAlpha=.72*fade*fade;
  dot(c,u,v,.6+fade*(.7+.5*cos(p.phase)));
  if(sin(p.phase)>.91){
   line(c,u-3*fade,v,u+3*fade,v,.8);
   line(c,u,v-5*fade,u,v+5*fade,.8);
  }
 }
 c.restore();
}
function layer(w,h){let e=document.createElement('canvas');e.width=w;e.height=h;return e}
function dot(g,x,y,r,col=ink){g.beginPath();g.arc(x,y,r,0,T);g.fillStyle=col;g.fill()}
function line(g,x,y,u,v,w=1,col=ink){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=col;g.stroke()}
function ring(g,x,y,r,w=1,a=1){g.save();g.globalAlpha*=a;g.strokeStyle=ink;g.lineWidth=w;g.beginPath();g.arc(x,y,r,0,T);g.stroke();g.restore()}
function texture(){
 const w=Math.min(2300,Math.ceil(W*D+100)),h=Math.min(2300,Math.ceil(H*D+100));
 paper=layer(w,h);
 const g=paper.getContext('2d'),im=g.createImageData(w,h),a=im.data;
 const fields=[8,24,78,210].map(n=>({n,v:Float32Array.from({length:n*n},()=>rand()-.5)}));
 function noise(x,y,f){
  let n=f.n,u=x*(n-1),v=y*(n-1),i=Math.floor(u),j=Math.floor(v),k=j*n+i;
  let p=u-i,q=v-j,b=f.v;
  return (b[k]*(1-p)+b[k+1]*p)*(1-q)+(b[k+n]*(1-p)+b[k+n+1]*p)*q;
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let u=x/w,v=y/h,i=(x+y*w)*4;
  let k=noise(u,v,fields[0])*14+noise(u,v,fields[1])*10+noise(u,v,fields[2])*7+noise(u,v,fields[3])*5+(rand()+rand()-1)*11;
  k*=.53;
  a[i]=236+k;a[i+1]=234+k;a[i+2]=228+k;a[i+3]=255;
 }
 g.putImageData(im,0,0);
 for(let i=0;i<w*h/19;i++){
  let x=R(0,w),y=R(0,h),s=R(.4,1.9);
  let f=.8+.25*sin(x*.008+y*.006)+.18*cos(y*.014-x*.007);
  g.fillStyle='rgba(29,68,125,'+Math.pow(rand(),3)*.22*f+')';
  g.fillRect(x,y,s*R(.8,1.8),s)
 }
 for(let i=0;i<w*h/340;i++){
  let x=R(0,w),y=R(0,h),s=R(1,5);
  let gr=g.createRadialGradient(x,y,0,x,y,s);
  gr.addColorStop(0,'rgba(41,80,131,'+R(.025,.14)+')');
  gr.addColorStop(1,'rgba(41,80,131,0)');
  g.fillStyle=gr;g.fillRect(x-s,y-s,s*2,s*2);
 }
}
function makePlanet(){
 planet=layer(600,600);
 let g=planet.getContext('2d');g.translate(300,300);
 g.beginPath();g.arc(0,0,277,0,T);g.clip();
 g.fillStyle='#1c4b92';g.fillRect(-300,-300,600,600);
 for(let y=-280;y<280;y+=2.3){
  let a=.44+.28*sin(y*.036)+.15*cos(y*.119)+.15*sin(y*.072);
  if(y>-61&&y<55)a=.89;
  if(y>137&&y<175)a=.16;
  g.globalAlpha=Math.max(.08,Math.min(1,a+R(-.15,.15)));
  g.strokeStyle='#eceae4';g.lineWidth=R(.9,2.25);g.beginPath();
  for(let x=-300;x<=300;x+=4){
   let yy=y+sin(x*.012+y*.016)*2.3+sin(x*.034)*.7+R(-.55,.55);
   if(x===-300||rand()<.024)g.moveTo(x,yy);else g.lineTo(x,yy)
  }
  g.stroke()
 }
 for(let i=0;i<135;i++){
  let x=R(-280,220),y=R(-270,270),l=R(25,300);
  g.globalAlpha=R(.3,.9);g.strokeStyle='#d3deeb';g.lineWidth=R(.6,2.5);
  g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+l*.35,y+R(-4,4),x+l*.7,y+R(-3,3),x+l,y+R(-2,2));g.stroke()
 }
 for(let i=0;i<(mobile?8000:24000);i++){
  g.fillStyle=rand()<.5?'#d6e0ef':'#153368';g.globalAlpha=R(.03,.18);
  g.fillRect(R(-280,280),R(-280,280),R(.4,2),R(.4,2))
 }
 g.globalAlpha=1;ring(g,0,0,275,3,.83);
}
function init(){
 seed=63821;W=canvas.clientWidth;H=canvas.clientHeight;mobile=compact.matches;D=Math.min(mobile?1.5:2,devicePixelRatio||1);
 canvas.width=W*D;canvas.height=H*D;
 const rail=document.querySelector('.site-sidebar').offsetWidth;
 const bar=document.querySelector('.atlas-head').offsetHeight;
 X=(W+rail)/2;
 Y=(H+bar-58)/2;
 S=.78*Math.min((W-rail)/1310,(H-bar-96)/980);
 chart.style.left=X+'px';
 chart.style.top=Y+'px';
 tracks.clear();
 positionLinks(490*S,W-rail,H-bar);
 texture();makePlanet();
 stars=[];dust=[];birds=[];shards=[];
 for(let i=0;i<Math.min(mobile?480:3800,W*H/(mobile?590:210));i++)stars.push({
 x:R(-30,W+30),y:R(-30,H+30),s:R(.45,1.55),a:R(.08,.67),p:R(0,T),v:R(.25,1.5),z:R(.2,1.2)});
 for(let i=0;i<(mobile?400:1450);i++)dust.push({
 a:R(0,T),d:R(30,1100),z:R(.2,1),v:R(.002,.012),s:R(.5,1.6),p:R(0,T),b:R(.12,.7)});
 for(let [x,y,rad] of [[20,-485,101],[-427,177,122],[244,396,85]]){
  let list=[];
  for(let i=0;i<(mobile?72:230);i++){
   let a=R(0,T),d=rad*Math.sqrt(rand()),xx=cos(a)*d,yy=sin(a)*d;
   if(sin(yy*.13+xx*.015)<-.28||rand()<.38)continue;
   list.push({x:xx,y:yy,l:Math.pow(rand(),4)*25+1.4,h:R(.8,3.4),p:R(0,T),a:R(.25,.85)})
  }
  shards.push({x,y,rad,list})
 }
 for(let i=0;i<(mobile?9:13);i++){
  let group=i<5?0:i<9?1:2;
  let j=group===0?i:group===1?i-5:i-9;
  birds.push({group,j,phase:R(0,T),size:R(.55,1.12)*(group===1?.72:1),dx:-j*R(27,44),dy:(j%2?1:-1)*j*R(9,17),flap:R(3.5,5.8),drift:R(0,T)})
 }
}
function moon(x,y,r,a,alpha=1){
 c.save();c.translate(x,y);c.rotate(a);c.globalAlpha*=alpha;
 dot(c,0,0,r,'#eceae4');
 c.beginPath();c.arc(0,0,r,0,PI);c.closePath();c.fillStyle=ink;c.fill();
 ring(c,0,0,r,1.7,.9);c.restore()
}
// Cache the orbital coordinates and phases. Rotate one coordinate system per track.
const tracks=new Map();
function orbit(r,alpha,width,mx,my){
 let dots=tracks.get(r);
 if(!dots){
  const count=Math.max(10,Math.round(T*r*S/(r<100?2.7:3.25)));
  dots=Array.from({length:count},(_,i)=>{
   const a=T*(i+.14*sin(i*32.7))/count;
   return [r*cos(a),r*sin(a),i*2.399+r,.74+.32*sin(i*5.4)];
  });
  tracks.set(r,dots);
 }
 const theta=time*(r%3===1?-1:1)*(.008+5/(r+50));
 const u=cos(theta)*mx+sin(theta)*my,v=cos(theta)*my-sin(theta)*mx;
 const scale=Math.min(1.88,.95+width*.31)/S;
 const reach=104/S;
 c.save();c.rotate(theta);c.fillStyle='#164693';
 for(const [x,y,phase,size] of dots){
  const dx=x-u,dy=y-v;
  const focus=mouse.on?Math.max(0,1-(dx*dx+dy*dy)/(reach*reach)):0;
  const light=.65+.19*sin(phase+time*1.22)+.14*sin(time*.74+phase*.037);
  const pulse=focus && focus*(.68+.32*cos(time*6-Math.sqrt(dx*dx+dy*dy)*S*.09));
  const k=scale*size*(1+pulse*1.25);
  const lift=pulse*4/(S*r);
  const px=x*(1+lift),py=y*(1+lift);
  c.globalAlpha=Math.min(1,alpha*light+focus*.42);
  c.fillRect(px-k/2,py-k/2,k,k);
  if(light>.78||focus>.1){
   c.globalAlpha*=.13;
   c.fillRect(px-1.55*k,py-1.55*k,3.1*k,3.1*k);
  }
 }
 c.restore();
}
function arrow(rad,a,l){
 c.save();c.rotate(a);c.translate(0,-rad);c.globalAlpha=.88;
 line(c,-l/2,0,l/2,0,1.9);
 line(c,-l/2,0,-l/2+13,-5,1.8);line(c,-l/2,0,-l/2+13,5,1.8);
 for(let i=0;i<3;i++){let x=l/2-i*7;line(c,x-7,0,x,-5,1.3);line(c,x-7,0,x,5,1.3)}
 c.restore()
}
function engravings(){
 for(let f of shards){
  c.save();c.translate(f.x,f.y);c.rotate(-.41);
  for(let k of f.list){
   c.globalAlpha=k.a*(.7+.3*sin(time*.65+k.p));c.fillStyle='#2a5696';
   let x=k.x+sin(time*.35+k.p)*1.5;
   c.fillRect(x,k.y,Math.min(k.l,Math.sqrt(Math.max(0,f.rad*f.rad-k.y*k.y))-x),k.h);
  }
  c.restore()
 }
}
const words=[
 ['ΕΡΜΗΣ',565,-2.57,.014,21],['ANIMA MUNDI',595,-1.05,-.011,21],['ΠΝΕΥΜΑ',365,-1.84,.019,20],['AETHER',402,-.37,-.016,19],['MYSTERIUM',570,.82,.012,20],['ΦΥΣΙΣ',331,1.68,-.019,19],['ALCHYMIA',399,2.59,.013,19],['ΔΑΙΜΩΝ',685,3.48,-.009,22],['ASTRUM',701,5.91,.011,21],['ΛΟΓΟΣ',215,4.28,-.028,16],['SOLVE ET COAGULA',740,1.23,.007,21],['HARMONIA',305,3.12,.016,17],['ΚΟΣΜΟΣ',638,2.44,-.013,21],['ARCANUM',655,4.78,.009,20],['NOUS',390,.98,.017,17]
];
const symbols=['☿','♄','☉','☽','♀','♃','♂','🜂','🜄','🜁','🜃','☉','☿','♄','☽','♀','♃'];
function orbitText(mx,my){
 for(let i=0;i<words.length;i++){
  let [str,rad,a,v,size]=words[i];
  a+=time*v;
  let rr=rad+sin(time*.35+i*2.7)*8;
  let x=cos(a)*rr,y=sin(a)*rr;
  let dist=mouse.on?Math.hypot(x-mx,y-my):0;
  let focus=mouse.on?Math.max(0,1-dist/195):0;
  let fade=.27+.17*sin(time*.38+i*1.9);
  c.save();c.translate(x,y);
  let angle=a+PI/2;
  if(cos(angle)<0)angle+=PI;
  c.rotate(angle);
  let fontSize=Math.max(size,10.5/S);
  c.font=fontSize+'px "Palatino Linotype","Book Antiqua",Georgia,"Times New Roman",serif';
  c.fillStyle='#21477e';c.textAlign='center';c.textBaseline='middle';
  c.globalAlpha=Math.min(.98,fade+focus*.79);
  if(focus>.2){c.shadowColor='#8ca8d4';c.shadowBlur=focus*9}
  let chars=Array.from(str),spacing=fontSize*.2;
  let widths=chars.map(ch=>c.measureText(ch).width+spacing);
  let total=widths.reduce((a,b)=>a+b,0),offset=-total/2;
  let sign=sin(a)<0?1:-1;
  for(let j=0;j<chars.length;j++){
   let u=offset+widths[j]/2;
   c.save();c.translate(u,sign*u*u/(2*rr));c.rotate(sign*u/rr);
   c.fillText(chars[j],0,0);c.restore();offset+=widths[j]
  }
  let edge=total/2+fontSize*.65;
  for(let k of [-1,1]){
   c.save();c.translate(k*edge,sign*edge*edge/(2*rr));c.rotate(PI/4);
   c.fillRect(-1.6,-1.6,3.2,3.2);c.restore();
  }
  c.restore()
 }
 for(let i=0;i<symbols.length;i++){
  let a=i*2.39996+time*(i%2?.014:-.017);
  let rr=278+(i*137)%485;
  let x=cos(a)*rr,y=sin(a)*rr;
  let focus=mouse.on?Math.max(0,1-Math.hypot(x-mx,y-my)/140):0;
  c.save();c.translate(x,y);c.rotate(.12*sin(time*.25+i));
  c.font=Math.max(20,12/S)+'px "Segoe UI Symbol","DejaVu Sans",serif';
  c.fillStyle='#244880';c.textAlign='center';c.textBaseline='middle';
  c.globalAlpha=Math.min(.95,.27+.12*sin(time*.5+i)+focus*.7);
  c.fillText(symbols[i],0,0);c.restore()
 }
}
function bird(b,mx,my){
 let duration=[43,59,51][b.group];
 let u=((time/duration+[.34,.73,.04][b.group])%1);
 let span=W/S+530;
 let dir=b.group===1?-1:1;
 let x=(u-.5)*span*dir+b.dx*dir;
 let y=[-332,245,-72][b.group]+sin(u*T*1.12+b.group)*85+(u-.5)*[-185,-128,210][b.group]+b.dy+sin(time*.64+b.drift)*6;
 let d=mouse.on?Math.hypot(x-mx,y-my):0;
 if(mouse.on&&d<180){
  let f=(1-d/180)**2;
  y+=(y-my)/(d+1)*70*f;
  x+=(x-mx)/(d+1)*35*f;
 }
 let glide=.5+.5*sin(time*.91+b.phase*.17);
 let flap=sin(time*b.flap+b.phase)*(.75+.25*glide);
 let fold=cos(time*b.flap+b.phase);
 let tilt=.12*cos(u*T*1.12+b.group)+.07*sin(time*.9+b.phase);
 c.save();c.translate(x,y);c.scale(dir,1);c.rotate(tilt);
 let k=b.size*(.94+.09*sin(time*.26+b.drift));
 c.scale(k,k);
 c.globalAlpha=b.group===1?.58:.88;
 c.fillStyle='#123b7a';c.strokeStyle='#224982';c.lineWidth=.7;
 c.beginPath();c.moveTo(-5,0);c.lineTo(-18,-4);c.lineTo(-13,.2);c.lineTo(-19,5);c.lineTo(-4,2);c.closePath();c.fill();
 function wing(side,far){
  c.save();
  let lift=(13+flap*12)*side;
  let tip=(19+flap*15+fold*3)*side;
  let sweep=-13+fold*5;
  if(far)c.globalAlpha*=.68;
  c.beginPath();c.moveTo(3,-.2);
  c.quadraticCurveTo(-1,lift*.7,-5,lift);
  c.quadraticCurveTo(sweep-2,tip*.88,sweep-10,tip);
  c.lineTo(sweep-4,tip*.79);c.lineTo(sweep-9,tip*.84);c.lineTo(sweep-2,tip*.65);c.lineTo(sweep-5,tip*.67);c.lineTo(sweep+1,tip*.48);
  c.quadraticCurveTo(-10,lift*.32,-6,1.4);
  c.closePath();c.fill();
  c.strokeStyle='#a6b9cf';c.lineWidth=.55;c.globalAlpha*=.76;
  for(let j=0;j<5;j++){
   c.beginPath();c.moveTo(-4-j*.6,side*1.7);
   c.quadraticCurveTo(-8-j*1.1,lift*.55,sweep-5+j*1.15,tip*(.9-j*.09));c.stroke()
  }
  c.restore()
 }
 wing(-1,true);
 c.beginPath();c.moveTo(-12,0);
 c.bezierCurveTo(-7,-2.2,-2,-3.1,4,-2.3);
 c.quadraticCurveTo(9,-5,11,-2);c.lineTo(16,-1.25);
 c.lineTo(11,.05);c.quadraticCurveTo(8,2,4,2.4);
 c.quadraticCurveTo(-3,3.6,-12,0);c.fill();
 wing(1,false);
 dot(c,8.5,-1.9,.65,'#eceae4');
 line(c,-9,.4,3,1.2,.55,'#bcc8df');c.restore();
}
function draw(){
 c.setTransform(D,0,0,D,0,0);c.globalAlpha=1;
 c.drawImage(paper,-30+mouse.x*3,-30+mouse.y*3,W+60,H+60);
 c.fillStyle='#335785';
 for(let s of stars){
  c.globalAlpha=s.a*.58*(.62+.38*sin(time*s.v+s.p));
  c.fillRect(Math.round(s.x+mouse.x*s.z*10+sin(time*.13+s.p)*1.7),Math.round(s.y+mouse.y*s.z*10+cos(time*.16+s.p)*1.5),s.s,s.s)
 }
 c.globalAlpha=1;
 let ox=X+mouse.x*8,oy=Y+mouse.y*8;
 chart.style.transform='translate('+mouse.x*8+'px,'+mouse.y*8+'px)';
 let mx=(W*(mouse.tx+1)/2-ox)/S,my=(H*(mouse.ty+1)/2-oy)/S;
 c.save();c.translate(ox,oy);c.scale(S,S);
 engravings();
 for(const r of [490,251,150,97,62,41,33,21]){
  orbit(r,r===490?(seals.some(s=>s.active)?1.48:1):.88,r>200?2.6:1.6,mx,my);
 }
 arrow(490,-1.22,60);arrow(251,-.56,53);
 c.save();c.translate(-463,-2);
 [56,96,136,176].forEach((r,i)=>{
  orbit(r,.92,3-i*.45,mx+463,my+2);
  let a=time*(.019+i*.006)+i*2;
  dot(c,cos(a)*r,sin(a)*r,1.4+i*.24);
 });
 dot(c,0,0,9.3);c.restore();
 c.save();c.strokeStyle='#1b4793';c.lineWidth=1.9;c.globalAlpha=.89;
 c.beginPath();c.moveTo(590,-1060);
 c.bezierCurveTo(230,-610,-37,-93,-42,-9);
 c.bezierCurveTo(-46,104,96,339,175,310);
 c.bezierCurveTo(271,270,119,37,6,-14);
 c.bezierCurveTo(185,-122,451,-331,835,-867);
 c.stroke();c.globalAlpha=.43;line(c,-262,0,244,0,.9);c.restore();
 orbitText(mx,my);
 for(let i=0;i<28;i++){
  let a=i*T/28+time*.026+.015*sin(i*9),r=131+sin(i*4.1)*5;
  moon(cos(a)*r,sin(a)*r,3.1+1.8*(1+sin(i*2.7))*.5,a+time*.04,.85)
 }
 for(let i=0;i<12;i++){
  let a=i*T/12-time*.049;moon(112*cos(a),112*sin(a),3.6,a+.5,.78)
 }
 for(let [r,a,v,size] of [[42,1.4,.082,5.3],[62,-1.22,-.061,7.3],[97,-2.03,.034,10],[150,-.92,-.019,18.5]]){
  a+=time*v;moon(cos(a)*r,sin(a)*r,size,a*.65+.9)
 }
 for(let [r,a,v,size,n] of [[490,-2.06,.009,20,7],[838,-1.72,-.006,19,2],[251,PI,-.015,16,9]]){
  a+=v*time;let x=cos(a)*r,y=sin(a)*r;
  moon(x,y,size,-.38+time*.018);
  for(let j=0;j<n;j++){
   let q=j*T/n+time*.035+r,d=36+10*sin(j*2.1);
   moon(x+d*cos(q),y+d*sin(q),4.5+2*sin(j*5+1),q,.87)
  }
 }
 let a=.043+.012*sin(time*.18);
 c.save();c.translate(490*cos(a),490*sin(a));dot(c,0,0,115,'#eceae4');
 c.rotate(.018*sin(time*.23));c.drawImage(planet,-120,-120,240,240);c.restore();
 c.save();c.rotate(time*.087);
 for(let i=0;i<12;i++){c.rotate(T/12);line(c,3,0,i%3===0?14:8,0,i%3===0?1.6:.7)}
 c.shadowColor='#5279b7';c.shadowBlur=13;dot(c,0,0,4.2+sin(time*1.2)*.7,'#0c3478');c.restore();
 c.fillStyle='#285590';
 paintSeals(c,S,time,playing);
 for(const k of dust){
  const a=k.a+time*k.v*(k.d<250?2:1), size=k.s/Math.max(.67,S);
  c.globalAlpha=k.b*.63*(.54+.42*sin(k.p+time*.7));
  c.fillRect(cos(a)*k.d,sin(a)*k.d,size,size);
 }
 c.globalAlpha=1;
 for(const b of birds)bird(b,mx,my);
 c.restore();
 if(!mobile)paintWake();
 c.globalAlpha=1;
 let vg=c.createRadialGradient(W*.5,H*.5,Math.min(W,H)*.23,W*.5,H*.5,Math.hypot(W,H)*.56);
 vg.addColorStop(0,'rgba(236,234,228,0)');vg.addColorStop(1,'rgba(236,234,228,.25)');
 c.fillStyle=vg;c.fillRect(0,0,W,H)
}
const chart=document.querySelector('.constellation');
const paths=[
'M4 33 Q31 4 60 33 Q32 60 4 33 Z M9 30 Q32 13 55 30 M32 3 V16 M18 9 L23 17 M46 9 L41 17 M32 47 V60 M26 54 L32 60 38 54 M32 21 A12 12 0 1 0 32.1 21 M32 24 Q33 32 40 33 Q33 34 32 42 Q31 34 24 33 Q31 32 32 24Z',
'M32 8 A24 24 0 1 0 32.01 8 M32 3 V12 M32 52 V61 M3 32 H12 M52 32 H61 M12 12 L52 52 M17 17 L16 11 M47 47 L53 48 M12 49 C-6 32 55 1 56 17 S14 66 8 45 M32 13 C16 13 16 51 32 51 S48 13 32 13 Z M27 32 H37 M32 27 V37',
'M40 6 C15 1 1 34 21 51 Q39 66 56 42 C30 52 16 20 40 6 Z M29 34 Q38 26 44 31 Q47 20 59 18 L51 27 L57 27 L45 35 L34 43 L38 35 Z M48 4 L49 10 L54 11 L49 12 L48 17 L47 12 L42 11 L47 10 Z M12 51 L12 60 M8 56 H16',
'M32 3 C35 16 16 20 24 32 Q16 30 16 23 C-2 57 46 65 50 37 Q53 25 43 15 Q46 26 38 30 C42 18 34 16 32 3 Z M31 32 C29 38 17 43 32 52 C43 47 36 39 31 32 Z M8 48 Q31 64 56 48 M32 53 V62 M8 12 V21 M4 16 H12 M52 5 V13 M48 9 H56',
'M6 58 Q28 32 51 12 M15 47 Q9 15 57 5 L52 23 L39 27 L49 27 Q42 40 22 44 L34 45 L16 49 Z M20 39 L21 24 M26 33 L30 17 M33 27 L39 13 M9 26 L3 16 L20 16 M39 40 L55 56 H19 M51 36 A12 12 0 0 1 39 48 M52 41 V51 M47 46 H57'
];
function addNavSeals(){
 document.querySelectorAll('#business-navigation a').forEach((link,i)=>{
  if(!paths[i] || link.querySelector('svg'))return;
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'), path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 64 64');
  svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',paths[i]);
  svg.append(path);
  link.prepend(svg);
 });
}
addNavSeals();
document.addEventListener('viewchange',addNavSeals,{once:true});
const seals=paths.map((path,i)=>{
 const sheet=document.createElement('canvas');
 sheet.width=sheet.height=144;
 const g=sheet.getContext('2d'), shape=new Path2D(path);
 g.translate(8,8);g.scale(2,2);
 g.lineJoin=g.lineCap='round';
 g.strokeStyle='#0e4189';
 g.filter='blur(2.5px)';g.lineWidth=2.9;g.globalAlpha=.25;g.stroke(shape);
 g.filter='blur(.68px)';g.lineWidth=1.85;g.globalAlpha=.95;g.stroke(shape);
 const pixels=g.getImageData(0,0,144,144);
 let seed=165+i;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let y=0;y<144;y++){
  const wear=rand()<.09?.27:1;
  for(let x=0;x<144;x++){
   pixels.data[(y*144+x)*4+3]*=wear*(.28+.72*rand())*(.88+.12*Math.sin(x*.23+y*.11));
  }
 }
 g.putImageData(pixels,0,0);
 return {sheet,light:0,active:false};
});
// Keep the painted symbols and their HTML hit areas on the same orbit.
function positionLinks(r,w,h){
 const lift=w<570 && h>=390 ? Math.min(1.4,(h-145)/(2.2*r)) : 1;
 const size=Math.min(66,Math.max(h<390?30:41,r*.255));
 const bottomLimit=document.getElementById('seek').offsetTop-Y-16;
 const centres=[[.13,-1.08],[-1.06,-.56],[1.1,-.59],[-.67,.91],[.96,.80]];
 chart.style.setProperty('--icon',size+'px');
 for(const link of chart.querySelectorAll('.portal')){
  const i=Number(link.dataset.seal)-1;
  const seal=seals[i];
  if(!seal)continue;
  const [dx,dy]=centres[i];
  seal.link=link;
  seal.x=dx*r;
  seal.size=size*1.125;
  link.style.left=seal.x+'px';
  const top=Math.min(dy*r*lift,bottomLimit-link.offsetHeight/2);
  link.style.top=top+'px';
  seal.y=top+(size-link.offsetHeight)/2;
 }
}
function updateSealFocus(){
 if(mobile || finder.open)return;
 for(const seal of seals){
  const active=seal.link?.matches(':hover,:focus-visible');
  if(active && !seal.active && playing)seal.pulseStart=time;
  seal.active=active;
 }
 if(!playing && paper && visible)draw();
}
for(const type of ['pointerover','pointerout','focusin','focusout']){
 chart.addEventListener(type,updateSealFocus);
}
chart.addEventListener('pointerdown',event=>{
 const link=event.target.closest('.portal');
 if(!link || !playing)return;
 const seal=seals[Number(link.dataset.seal)-1];
 if(seal){
  seal.pulseStart=time;
  if(mobile)draw();
 }
});
function paintSeals(ctx,scale,t,playing){

 ctx.save();ctx.scale(1/scale,1/scale);
 seals.forEach((seal,i)=>{
  if(!seal.link)return;
  const {sheet,x,y,size,active}=seal;
  const age=(t-seal.pulseStart)/1.12;
  if(age<1){
   const radius=size*(.42+.52*(1-(1-age)**2));
   for(let j=0;j<56;j++){
    const a=T*j/56+age*.32;
    ctx.globalAlpha=.6*(1-age)*(.7+.3*cos(7*a));
    dot(ctx,x+cos(a)*radius,y+sin(a)*radius,j%7===0?1.6:.85);
   }
  }
  seal.light+=((active?1:0)-seal.light)*(playing?.085:1);
  ctx.globalAlpha= .89+.045*Math.sin(.7*t+i*1.7)+.06*seal.light;
  ctx.drawImage(sheet,x-size/2,y-size/2,size,size);
  if(seal.light>.01){
   ctx.globalAlpha=.52*seal.light;
   ctx.drawImage(sheet,x-size/2,y-size/2,size,size);
  }
 });
 ctx.restore();
}
const pause=document.querySelector('#pause'),full=document.querySelector('#full');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let raf=0,visible=false,timer;
function sync(){
 cancelAnimationFrame(raf);
 if(!visible||finder.open||document.body.classList.contains('loading-entrance')||document.hidden||document.body.dataset.view!=='home')return;
 if(!chart.childElementCount)return;
 if(!paper||mobile!==compact.matches||W!==canvas.clientWidth||H!==canvas.clientHeight)init();
 else positionLinks(490*S,W-document.querySelector('.site-sidebar').offsetWidth,H-document.querySelector('.atlas-head').offsetHeight);
 last=performance.now();
 draw();
 if(playing)raf=requestAnimationFrame(frame);
}
function frame(ms){
 if(finder.open)return;
 if(ms-last<1000/(mobile?30:45)-1){raf=requestAnimationFrame(frame);return;}
 let dt=Math.min(.05,(ms-last)/1000);last=ms;
 if(playing){
  time+=dt;let f=1-Math.exp(-dt*3.5);
  mouse.x+=(mouse.tx-mouse.x)*f;mouse.y+=(mouse.ty-mouse.y)*f;draw()
 }
 raf=requestAnimationFrame(frame)
}
function move(e){
 if(!playing || mobile || finder.open || !W)return;
 const bounds=canvas.getBoundingClientRect();
 mouse.tx=(e.clientX-bounds.left)/W*2-1;
 mouse.ty=(e.clientY-bounds.top)/H*2-1;
 mouse.on=true;
}
const stage=canvas.parentElement;
stage.addEventListener('pointermove',move);
stage.addEventListener('pointerleave',()=>{mouse.on=false;mouse.tx=mouse.ty=0;previous=null});
document.addEventListener('finderchange',sync);
document.addEventListener('entranceend',sync);
compact.addEventListener('change',()=>{
 mouse={x:0,y:0,tx:0,ty:0,on:false};
 previous=null;wake.length=0;
 for(const seal of seals)seal.active=false;
 sync();
});
function playback(active){
 playing=active;
 if(!active){
  wake.length=0;previous=null;mouse.on=false;mouse.tx=mouse.ty=0;
  for(const seal of seals)seal.pulseStart=undefined;
 }
 pause.textContent=playing?'Ⅱ':'▷';
 pause.title=playing?'暂停动画':'播放动画';
 pause.setAttribute('aria-label',pause.title);
 sync();
}
pause.onclick=()=>playback(!playing);
reduced.addEventListener('change',()=>playback(!reduced.matches));
playback(!reduced.matches);
full.hidden=!document.fullscreenEnabled;
full.onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
 }catch{full.hidden=true}
};
document.addEventListener('fullscreenchange',()=>{
 full.setAttribute('aria-label',document.fullscreenElement?'退出全屏':'全屏');
});
document.addEventListener('visibilitychange',sync);
function tintHeader(){
 document.body.classList.toggle('atlas-scrolled',window.scrollY>18);
}
window.addEventListener('scroll',tintHeader,{passive:true});
document.addEventListener('viewchange',()=>{
 if(document.body.dataset.view!=='home'){
  for(const seal of seals){seal.pulseStart=undefined;seal.active=false;seal.light=0}
 }
 tintHeader();sync();
});
tintHeader();
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(canvas);
new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(sync,150)}).observe(canvas);
})();
