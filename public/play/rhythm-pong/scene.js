// Draws the table, ball, paddles and the TV buddy. The room is painted once; only moving things are redrawn.
const TAU=Math.PI*2
const LOOKS={
 soul:{wall:['#f8e3c4','#f0bd8d'],band:['#7d2a16','#b8431a','#ee7a2e','#f8b67a','#fdeed6'],table:['#5f2114','#8e3a22'],rug:['#a9562f','#8d4122'],motif:'arcs'},
 bossa:{wall:['#fdeadb','#f5b79c'],band:['#1f6474','#5fa3a8','#fbe6d0','#ef7d55','#c94f3a'],table:['#133f4c','#1f6070'],rug:['#d98d62','#bf6d48'],motif:'waves'},
 malt:{wall:['#fdf0e6','#f3cfc3'],band:['#b5313f','#fff6ea','#5b97ab','#fff6ea','#e0673f'],table:['#6d1b2a','#97303c'],rug:['#fbeadb','#a83a44'],motif:'diner'},
 disco:{wall:['#3a1430','#8e2f45'],band:['#f58232','#e0503c','#c03a5a','#7e2a5c','#4a1a42'],table:['#3d1230','#6b1f44'],rug:['#54203c','#3d142e'],motif:'rays'},
 electro:{wall:['#140f2b','#3c1a4e'],band:['#ff7a3c','#ff4f79','#9d4bff','#4b5dff','#1d1a4a'],table:['#120e2a','#2b1a4c'],rug:['#1d1538','#130e28'],motif:'grid'}
}
class Scene{
 constructor(back,view,size){this.size=size;this.b=back;this.c=view;this.g=view.getContext('2d');this.dots=[];this.quality=1;this.look='soul';this.home=true;this.glow=this.sprite(256,(g,s)=>{const r=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);r.addColorStop(0,'#ffdcaaff');r.addColorStop(.35,'#ff9a4688');r.addColorStop(1,'#ff7a2600');g.fillStyle=r;g.fillRect(0,0,s,s)});this.balls={plain:this.ball(['#ffffff','#fff3df','#e3b98d']),gold:this.ball(['#fffbe0','#ffc23d','#c4690b'])};this.buddy=this.tv();this.resize()}
 sprite(s,draw,h=s){const c=document.createElement('canvas');c.width=s;c.height=h;draw(c.getContext('2d'),s,h);return c}
 ball(k){return this.sprite(160,(g,s)=>{const r=g.createRadialGradient(s*.37,s*.32,s*.03,s/2,s/2,s*.49);r.addColorStop(0,k[0]);r.addColorStop(.5,k[1]);r.addColorStop(1,k[2]);g.fillStyle=r;g.beginPath();g.arc(s/2,s/2,s*.48,0,TAU);g.fill()})}
 set(look,home){if(look===this.look&&home===this.home)return;this.look=look;this.home=home;this.resize()}
 resize(){
  const[W,H]=this.size||[innerWidth,innerHeight];this.W=W;this.H=H;const k=this.k=Math.min(devicePixelRatio||1,1.5)*this.quality
  this.c.width=W*k;this.c.height=H*k
  const wide=W/H>1.15,side=this.home&&wide?Math.min(620,W*.95):0,w=W-side
  this.cx=side+w/2;this.yn=H*(wide?.845:.8);this.half=Math.min(w*(side?.42:wide?.42:.455),H*.93);this.sf=.7;this.yf=this.yn-Math.min(H*.5,this.half*1.02);this.unit=this.half*2/960 // 960 = width of the table in config pixels
  this.paint()
 }
 // u: 0 to 1 across the table. z: 0 far edge, 1 the player's edge. h: height above the table.
 at(u,z,h=0){const s=1/(1/this.sf+(1-1/this.sf)*z),y=this.yf+(this.yn-this.yf)*(s-this.sf)/(1-this.sf);return[this.cx+(u-.5)*2*this.half*s,y-h*this.unit*s,s]}
 quad(g,u0,z0,u1,z1){g.beginPath();for(const[u,z,i]of[[u0,z0,0],[u1,z0,1],[u1,z1,1],[u0,z1,1]]){const[x,y]=this.at(u,z);i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()}
 paint(){
  const{W,H,cx,yf,yn,half,unit}=this,L=LOOKS[this.look],c=this.b,k=Math.min(devicePixelRatio||1,1.5);c.width=W*k;c.height=H*k;const g=c.getContext('2d');g.scale(k,k)
  const lin=(x0,y0,x1,y1,...s)=>{const r=g.createLinearGradient(x0,y0,x1,y1);s.forEach((v,i)=>r.addColorStop(i/(s.length-1),v));return r}
  const floor=yf+(yn-yf)*.3
  g.fillStyle=lin(0,0,0,floor,...L.wall);g.fillRect(0,0,W,floor+2);g.save();g.beginPath();g.rect(0,0,W,floor);g.clip()
  if(L.motif==='arcs'){
   const x=cx+half*.02,R=Math.max(half*1.12,(yf)*1.05),t=R*.105;L.band.forEach((b,i)=>{g.strokeStyle=b;g.lineWidth=t+1;g.beginPath();g.arc(x,floor,R-i*t,Math.PI,TAU);g.stroke()})
   g.fillStyle='#f58232';g.beginPath();g.arc(x,floor,R-L.band.length*t-t*.5+1,Math.PI,TAU);g.fill();g.fillStyle='#ffffff22';g.beginPath();g.arc(x,floor,R*.3,Math.PI,TAU);g.fill()
  }else if(L.motif==='waves'){
   g.fillStyle='#ef7d55';g.beginPath();g.arc(cx+half*.05,yf*.62,yf*.44,0,TAU);g.fill();g.fillStyle='#f9a478';g.beginPath();g.arc(cx+half*.05,yf*.62,yf*.33,0,TAU);g.fill()
   L.band.slice().reverse().forEach((b,i)=>{g.fillStyle=b;g.beginPath();g.moveTo(-5,H);const y=yf*(.66+i*.115);for(let x=-5;x<=W+20;x+=12)g.lineTo(x,y+Math.sin(x/W*TAU*1.6+i*.55)*yf*.075);g.lineTo(W+20,H);g.fill()})
  }else if(L.motif==='diner'){
   const s=Math.max(26,H*.045),y0=floor-s*4;for(let r=0;r<2;r++)for(let x=0;x*s<W;x++){g.fillStyle=(x+r)%2?L.band[0]:'#fff8ef';g.fillRect(x*s,y0+r*s-s*3,s+1,s+1)}
   g.fillStyle=L.band[2];g.fillRect(0,y0-s*3-10,W,8);g.fillRect(0,y0-s+2,W,8);g.fillStyle='#e9b6a8';g.fillRect(0,y0-s+10,W,H)
   const star=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();for(let i=0;i<16;i++){const q=i*Math.PI/8,d=i%2?r*.13:i%4?r*.55:r;g.lineTo(x+Math.cos(q)*d,y+Math.sin(q)*d)}g.fill()}
   ;[[.06,.42,.2,0],[.2,.24,.12,4],[.35,.5,.1,2],[.62,.22,.13,2],[.8,.42,.17,0],[.93,.2,.12,4],[.49,.16,.1,0]].forEach(([x,y,r,i])=>star(x*W,y*yf,r*yf*1.2,L.band[i]))
  }else if(L.motif==='rays'){
   const x=cx,y=yf*.3;for(let i=0;i<30;i++){const a=i/30*TAU;g.fillStyle=L.band[i%5]+'66';g.beginPath();g.moveTo(x,y);g.arc(x,y,W,a,a+TAU/60);g.fill()}
   const R=yf*.23;g.strokeStyle='#ffd9b0';g.lineWidth=2;g.beginPath();g.moveTo(x,0);g.lineTo(x,y);g.stroke();g.save();g.beginPath();g.arc(x,y,R,0,TAU);g.fillStyle='#5b3552';g.fill();g.clip()
   for(let r=-6;r<6;r++)for(let q=-9;q<9;q++){const v=(r+.5)/6,w=Math.sqrt(1-v*v),a=(q+.5)/9*Math.PI/2,tw=Math.PI/18*w*R*Math.cos(a);g.fillStyle=['#ffe9cf','#f9b27a','#d8657a','#fff','#9a5a86','#f58232'][(r*7+q*13+140)%6];g.globalAlpha=.5+.5*Math.cos(a-.5);g.fillRect(x+Math.sin(a)*w*R-tw/2,y+v*R-R/13,tw*.86,R/7.4)}g.restore();g.globalAlpha=1
   for(let i=0;i<46;i++){g.fillStyle=['#ffd9b055','#f5823255','#ff9db055'][i%3];g.beginPath();g.ellipse((i*.618%1)*W,(i*.381%1)*floor,9+i%5*3,6+i%4*2,.4,0,TAU);g.fill()}
  }else{
   const R=yf*.62;g.save();g.beginPath();g.arc(cx,yf*.82,R,0,TAU);g.clip();g.fillStyle=lin(0,yf*.2,0,yf*1.3,'#ffb35c','#ff4f79','#9d4bff');g.fillRect(0,0,W,H);g.fillStyle=L.wall[1];for(let i=0;i<7;i++)g.fillRect(0,yf*(.6+i*.11),W,3+i*2);g.restore()
   for(let i=0;i<70;i++){g.fillStyle='#ffffff'+(i%3?'66':'bb');g.fillRect((i*.618%1)*W,(i*.273%1)*yf*.7,2,2)}
  }
  g.restore()
  // floor
  if(L.motif==='diner'){g.fillStyle=L.rug[0];g.fillRect(0,floor,W,H);const n=11;for(let r=0;r<n;r++){const a=(r/n)**1.7,b=((r+1)/n)**1.7,y0=floor+(H-floor)*a,y1=floor+(H-floor)*b,f=v=>.5+v*1.5;for(let q=-14;q<14;q++)if((q+r)&1){g.fillStyle=L.rug[1];g.beginPath();g.moveTo(cx+q*W*.075*f(a),y0);g.lineTo(cx+(q+1)*W*.075*f(a),y0);g.lineTo(cx+(q+1)*W*.075*f(b),y1);g.lineTo(cx+q*W*.075*f(b),y1);g.fill()}}g.fillStyle=lin(0,floor,0,H,'#5b1a2455','#5b1a2411');g.fillRect(0,floor,W,H)}
  else{g.fillStyle=lin(0,floor,0,H,...L.rug);g.fillRect(0,floor,W,H);g.strokeStyle='#00000014';g.lineWidth=2;for(let i=-16;i<=16;i++){g.beginPath();g.moveTo(cx+i*W*.045,floor);g.lineTo(cx+i*W*.13,H);g.stroke()}}
  g.fillStyle='#0000002e';g.fillRect(0,floor-5,W,5)
  for(const s of[-1,1])this.speaker(g,cx+s*half*1.0,floor+H*.03,Math.min(half*.24,H*.17),L)
  // shadow, frame, surface
  g.fillStyle='#1b0a0644';g.beginPath();g.ellipse(cx,yn+H*.075,half*1.16,H*.06,0,0,TAU);g.fill()
  const m=.032,A=this.at(-m,-.05),B=this.at(1+m,-.05),C=this.at(1+m,1.075),D=this.at(-m,1.075),deep=H*.048
  g.fillStyle=lin(0,C[1],0,C[1]+deep,'#8a5230','#4c2713');g.beginPath();g.roundRect(D[0],D[1]-8,C[0]-D[0],deep+8,[0,0,16,16]);g.fill()
  g.fillStyle=lin(0,A[1],0,C[1],'#9c6238','#c28652');g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.lineTo(C[0],C[1]);g.lineTo(D[0],D[1]);g.closePath();g.fill();g.strokeStyle='#ffffff30';g.lineWidth=2;g.stroke()
  this.quad(g,0,-.02,1,1.05);g.fillStyle=lin(0,yf,0,yn,...L.table);g.fill();g.save();g.clip()
  const v=g.createRadialGradient(cx,(yf+yn)/2,half*.1,cx,(yf+yn)/2,half*1.15);v.addColorStop(0,'#ffffff1f');v.addColorStop(1,'#00000033');g.fillStyle=v;g.fillRect(0,0,W,H);g.restore()
  g.strokeStyle='#fdeedaa0';g.lineWidth=3;this.quad(g,.012,-.005,.988,1.035);g.stroke()
  g.fillStyle='#fdeedac0';for(let i=0;i<21;i++){this.quad(g,.02+i*.0466,.493,.02+i*.0466+.027,.512);g.fill()} // the dashed line of the 1972 game
  this.lamps=Array.from({length:4},(_,i)=>[lerp(D[0],C[0],.14+i*.24),C[1]+deep*.45,deep*.27])
  this.speakers=[-1,1].map(s=>[cx+s*half*1.0,floor+H*.03,Math.min(half*.24,H*.17)])
 }
 speaker(g,x,y,w,L){const h=w*1.75;y-=h*.62;g.fillStyle='#0000002b';g.beginPath();g.ellipse(x,y+h,w*.62,w*.1,0,0,TAU);g.fill();const r=g.createLinearGradient(x-w/2,0,x+w/2,0);r.addColorStop(0,'#6b3d20');r.addColorStop(.5,'#a06a3e');r.addColorStop(1,'#6b3d20');g.fillStyle=r;g.beginPath();g.roundRect(x-w/2,y,w,h,w*.08);g.fill();g.fillStyle='#2d1a12';g.beginPath();g.roundRect(x-w*.42,y+w*.08,w*.84,h-w*.16,w*.05);g.fill();for(const[cy,r]of[[.36,.19],[1.12,.34]]){g.fillStyle='#d9a066';g.beginPath();g.arc(x,y+w*cy,w*r+3,0,TAU);g.fill();g.fillStyle='#3a231a';g.beginPath();g.arc(x,y+w*cy,w*r,0,TAU);g.fill()}}
 tv(){return this.sprite(520,(g,s,h)=>{
  g.strokeStyle='#5b3018';g.lineWidth=9;g.lineCap='round';g.beginPath();g.moveTo(245,96);g.lineTo(170,16);g.moveTo(275,96);g.lineTo(350,16);g.stroke();g.fillStyle='#f58232';for(const x of[170,350]){g.beginPath();g.arc(x,16,14,0,TAU);g.fill()}
  g.fillStyle='#4c2713';for(const x of[140,350]){g.beginPath();g.roundRect(x,388,32,44,10);g.fill()}
  const w=g.createLinearGradient(0,90,0,400);w.addColorStop(0,'#d08d55');w.addColorStop(1,'#8f5229');g.fillStyle=w;g.beginPath();g.roundRect(40,90,440,310,58);g.fill();g.strokeStyle='#ffffff44';g.lineWidth=5;g.beginPath();g.roundRect(47,97,426,296,52);g.stroke()
  g.fillStyle='#fdeed6';g.beginPath();g.roundRect(66,116,300,258,54);g.fill();const k=g.createRadialGradient(216,220,20,216,245,190);k.addColorStop(0,'#5a3527');k.addColorStop(1,'#2b1610');g.fillStyle=k;g.beginPath();g.roundRect(82,132,268,226,46);g.fill()
  g.fillStyle='#fdeed6';for(const y of[164,226]){g.beginPath();g.arc(420,y,25,0,TAU);g.fill()}g.strokeStyle='#8f5229';g.lineWidth=7;g.beginPath();g.moveTo(420,164);g.lineTo(432,146);g.moveTo(420,226);g.lineTo(405,212);g.stroke();g.strokeStyle='#5b301888';g.lineWidth=6;for(let y=280;y<360;y+=18){g.beginPath();g.moveTo(396,y);g.lineTo(444,y);g.stroke()}
 },440)}
 burst(u,gold){if(this.calm)return;const[x,y,s]=this.at(u,1,24);for(let i=0;i<(gold?34:16);i++){const a=-Math.PI*(.08+.84*Math.random()),v=(gold?520:380)*this.unit*(.4+Math.random());this.dots.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,life:.5+Math.random()*.5,r:(4+Math.random()*6)*this.unit,c:pickOne(gold?['#ffc23d','#fff3c4','#f58232']:['#ff9a46','#f58232','#ffe3c0'])})}if(this.dots.length>120)this.dots.splice(0,this.dots.length-120)}
 bar(u,z,w,front,top){const g=this.g,[x,y,s]=this.at(u,z),W=w*2*this.half*s,h=26*this.unit*s,t=13*this.unit*s;g.fillStyle='#00000040';g.beginPath();g.roundRect(x-W/2+3,y-h*.1,W,h*.75,h*.35);g.fill();g.fillStyle=front;g.beginPath();g.roundRect(x-W/2,y-h,W,h*1.35,h*.5);g.fill();g.fillStyle=top;g.beginPath();g.roundRect(x-W/2,y-h-t*.25,W,h*.72,h*.36);g.fill()}
 // o: {ball, paddle, width, far, beat, happy, ring, playing}
 render(o,dt){
  const g=this.g,k=this.k,U=this.unit;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,this.c.width,this.c.height);g.setTransform(k,0,0,k,0,0)
  const f=((o.beat%1)+1)%1,pulse=this.calm?0:Math.exp(-f*5)
  for(const[x,y,w]of this.speakers){const h=w*1.75,y0=y-h*.62;for(const[cy,r]of[[.36,.19],[1.12,.34]]){const R=w*r*(.52+.16*pulse);g.fillStyle='#8b5a3a';g.beginPath();g.arc(x,y0+w*cy,R*1.35,0,TAU);g.fill();g.fillStyle='#f58232';g.beginPath();g.arc(x,y0+w*cy,R*.7,0,TAU);g.fill()}}
  // buddy
  {const[x,y,s]=this.at(clamp(o.far,.13,.87),-.03),w=205*U*s/.7*.82,h=w*440/520,sq=1-.035*pulse,yy=y-h*.965*sq;g.drawImage(this.buddy,x-w/2,yy,w,h*sq);const q=w/520,ex=x-w/2+216*q,ey=yy+232*q,look=clamp(((o.ball?.u??.5)-o.far)*60,-26,26)*q,blink=(performance.now()%4200)<130
   g.fillStyle='#ffe3bd';for(const e of[-48,48]){g.beginPath();blink?g.roundRect(ex+look+(e-17)*q,ey-4*q,34*q,9*q,4*q):g.roundRect(ex+look+(e-13)*q,ey-36*q,26*q,62*q,11*q);g.fill()}
   g.strokeStyle='#ffe3bd';g.lineWidth=11*q;g.lineCap='round';g.beginPath();o.happy?g.arc(ex+look*.6,ey+46*q,34*q,.1*Math.PI,.9*Math.PI):g.arc(ex+look*.6,ey+34*q,34*q,.25*Math.PI,.75*Math.PI);g.stroke()}
  this.lamps.forEach(([x,y,r],i)=>{const on=o.playing&&Math.floor(((o.beat%4)+4)%4)===i,b=on?1-f*.6:0;g.fillStyle='#3a1d10';g.beginPath();g.arc(x,y,r*1.25,0,TAU);g.fill();g.fillStyle='#b98457';g.beginPath();g.arc(x,y,r,0,TAU);g.fill();if(b){g.globalAlpha=b;g.drawImage(this.glow,x-r*3.4,y-r*3.4,r*6.8,r*6.8);g.fillStyle=i?'#ffd9a6':'#fff';g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.globalAlpha=1}})
  this.bar(o.far,-.005,.17,'#c9702f','#f9b981')
  const ring=o.ring;if(ring){const[x,y,s]=this.at(ring.u,1.0),r=30*U*(1+ring.k*2.1);g.globalAlpha=ring.a*(1-ring.k*.6);g.lineWidth=8*U;g.strokeStyle=ring.gold?'#ffc23d':'#fff0d8';g.beginPath();g.ellipse(x,y,r*1.35,r*.5,0,0,TAU);g.stroke();g.globalAlpha=ring.a*.38;g.fillStyle='#ffe3bd';g.beginPath();g.ellipse(x,y,42*U,15*U,0,0,TAU);g.fill();g.globalAlpha=1}
  const b=o.ball,front=b&&b.z>1.0,draw=()=>{const[x,y,s]=this.at(b.u,b.z,b.h),[sx,sy]=this.at(b.u,b.z),r=24*U*s*b.size;g.globalAlpha=b.a*.35;g.fillStyle='#000';g.beginPath();g.ellipse(sx,sy,r*Math.max(.3,1.05-b.h/500),r*.42,0,0,TAU);g.fill();g.globalAlpha=b.a
   if(b.trail)for(const[tu,tz,th,ta]of b.trail){const[tx,ty,ts]=this.at(tu,tz,th),tr=24*U*ts*(.35+.55*ta);g.globalAlpha=b.a*ta*.3;g.fillStyle=b.gold?'#ffc23d':'#ffb070';g.beginPath();g.arc(tx,ty,tr,0,TAU);g.fill()}
   g.globalAlpha=b.a*(b.gold?1:.55);const q=r*(b.gold?3.1:2.2);g.drawImage(this.glow,x-q,y-q,q*2,q*2);g.globalAlpha=b.a;g.drawImage(this.balls[b.gold?'gold':'plain'],x-r,y-r,r*2,r*2)
   if(b.gold){g.fillStyle='#fff8dc';g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,d=r*(i%2?.24:.56);g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}g.fill()}g.globalAlpha=1}
  if(b&&!front)draw()
  if(o.paddle!==null){if(o.hit>0){const[x,y]=this.at(o.paddle,1);g.globalAlpha=o.hit*.8;const w=o.width*2.6*this.half*1.25;g.drawImage(this.glow,x-w/2,y-w*.2,w,w*.4);g.globalAlpha=1}this.bar(o.paddle,1,o.width,'#bd4b06',o.hit>.1?'#ffd9a6':'#ff9440')}
  if(front)draw()
  for(const d of this.dots){d.t+=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=900*U*dt;g.globalAlpha=Math.max(0,1-d.t/d.life);g.fillStyle=d.c;g.beginPath();g.arc(d.x,d.y,d.r,0,TAU);g.fill()}g.globalAlpha=1;this.dots=this.dots.filter(d=>d.t<d.life)
 }
}
