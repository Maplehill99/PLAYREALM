// Camera tracking for Rhythm Pong. Everything runs on this computer; no video leaves it.
// Smoothing, player choice and the speed check come from Garden Harvest V3.1.1. New here: the pose model runs in a
// background worker, so the ball keeps moving smoothly while a camera picture is being read.
class LowPass { constructor() { this.y = null; } filter(x, a) { this.y = this.y === null ? x : a * x + (1 - a) * this.y; return this.y; } }
class OneEuro {
  constructor(p) { this.p = p; this.x = new LowPass(); this.dx = new LowPass(); this.t = null; }
  static alpha(cutoff, dt) { const tau = 1 / (2 * Math.PI * cutoff); return 1 / (1 + tau / dt); }
  reset() { this.x.y = null; this.dx.y = null; this.t = null; }
  filter(v, t) {
    if (this.t === null || this.x.y === null) { this.t = t; this.dx.y = 0; return this.x.filter(v, 1); }
    const dt = Math.max(t - this.t, 1e-3); this.t = t;
    const d = (v - this.x.y) / dt;
    const ed = this.dx.filter(d, OneEuro.alpha(this.p.dCutoff, dt));
    const cutoff = this.p.minCutoff + this.p.beta * Math.abs(ed);
    return this.x.filter(v, OneEuro.alpha(cutoff, dt));
  }
}
const FILTER_PARAMS={minCutoff:1.0,beta:.008,dCutoff:1.0}   // hands pressing buttons
const PADDLE_FILTER={minCutoff:1.4,beta:.022,dCutoff:1.6}   // higher beta: still when resting, quick when moving
const query=new URLSearchParams(location.search),BENCH_KEY='playrealm.rp.bench'
const stats={delegate:'-',bench:'-',ms:0,poses:2,where:'-'}
// Opened by double-click (file://), browsers refuse to load local modules, so the same
// MediaPipe version comes from its official hosts. On a website the bundled copy is used.
const LOCAL=location.protocol==='file:',CDN='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14',here=p=>new URL(p,location.href).href
const PATHS=LOCAL?{lib:CDN+'/vision_bundle.mjs',wasm:CDN+'/wasm',model:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'}
 :{lib:here('../../shared/vision/vision_bundle.mjs'),wasm:here('../../shared/vision/wasm'),model:here('../../shared/vision/pose.task')}

// Loads the model and picks the faster of GPU and CPU. The same code runs in the worker or, if that fails, in the page.
async function loadPose(paths,want,sample,status){
 const{PoseLandmarker,FilesetResolver}=await import(paths.lib)
 const files=await FilesetResolver.forVisionTasks(paths.wasm)
 const make=async delegate=>{try{return await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:paths.model,delegate},runningMode:'VIDEO',numPoses:2,minTrackingConfidence:.55})}catch(e){console.warn(delegate+' unavailable',e);return null}}
 let clock=performance.now(),best=null,bench=''
 const speed=async lm=>{const t=[];for(let i=0;i<12;i++){const f=await sample();clock=Math.max(clock+1,performance.now());const a=performance.now();lm.detectForVideo(f,clock);t.push(performance.now()-a)}return Math.round(t.slice(3).sort((a,b)=>a-b)[4])}
 if(want){const lm=await make(want);if(lm)try{best={d:want,lm,ms:await speed(lm)};bench='saved '+want+' '+best.ms+'ms'}catch(e){console.warn(want+' failed',e)}}
 if(!best){
  status('First time on this computer. Checking which mode runs fastest.')
  const all=[]
  for(const d of ['GPU','CPU']){const lm=await make(d);if(!lm)continue;try{all.push({d,lm,ms:await speed(lm)})}catch(e){console.warn(d+' failed',e);lm.close();continue}if(d==='GPU'&&all[0].ms<45)break}
  if(!all.length)throw new Error('Pose model failed to load')
  all.sort((a,b)=>a.ms-b.ms);best=all[0];all.slice(1).forEach(r=>r.lm.close());bench=all.map(r=>r.d+' '+r.ms+'ms').join(' / ')
 }
 // Following two people costs more; slower computers follow only one.
 const poses=best.ms>40?1:2;if(poses===1)await best.lm.setOptions({numPoses:1})
 return{lm:best.lm,d:best.d,ms:best.ms,bench,poses}
}
const WORKER='const loadPose='+loadPose.toString()+`
let lm,give=null,clock=0
onmessage=async e=>{const m=e.data
 if(m.init){try{const r=await loadPose(m.init,m.want,()=>new Promise(r=>{give=b=>{give=null;r(b)};postMessage({more:1})}),t=>postMessage({status:t}));lm=r.lm;clock=performance.now();delete r.lm;postMessage({ready:r})}catch(x){postMessage({failed:String(x&&x.message||x)})}return}
 if(give){give(m.frame);return}
 if(!lm){m.frame.close();postMessage({more:1});return}
 try{clock=Math.max(clock+1,performance.now());const a=performance.now(),r=lm.detectForVideo(m.frame,clock);postMessage({lists:r.landmarks,at:m.at,ms:performance.now()-a})}catch(x){postMessage({broken:String(x&&x.message||x)})}
 m.frame.close()
}`
const engine={
 ready:false,busy:false,worker:null,lm:null,loading:null,onresult:null,onbroken:null,
 load(video,status=()=>{}){if(this.ready)return Promise.resolve();return this.loading||=this.begin(video,status).finally(()=>this.loading=null)},
 async begin(video,status){
  const forced=(query.get('delegate')||'').toUpperCase();let want=null
  try{const s=JSON.parse(localStorage.getItem(BENCH_KEY));if(s&&['GPU','CPU'].includes(s.d)&&Date.now()-s.t<14*864e5&&query.get('rebench')!=='1')want=s.d}catch{}
  if(['GPU','CPU'].includes(forced))want=forced
  let r=null
  if(query.get('worker')!=='0'&&window.Worker&&window.createImageBitmap&&window.OffscreenCanvas)try{r=await this.inWorker(video,want,status);stats.where='worker'}catch(e){console.warn('[Rhythm Pong] worker not possible, using the page',e);this.worker?.terminate();this.worker=null}
  if(!r){r=await loadPose(PATHS,want,async()=>{await new Promise(r=>setTimeout(r,16));return video},status);this.lm=r.lm;stats.where='page'}
  Object.assign(stats,{delegate:r.d,bench:r.bench,poses:r.poses,ms:r.ms});try{localStorage.setItem(BENCH_KEY,JSON.stringify({d:r.d,t:Date.now()}))}catch{}
  this.ready=true
 },
 inWorker(video,want,status){return new Promise((done,fail)=>{
  const w=this.worker=new Worker(URL.createObjectURL(new Blob([WORKER],{type:'text/javascript'}))),timer=setTimeout(()=>fail(new Error('timeout')),60000)
  const feed=async()=>{try{if(!video.srcObject)throw new Error('camera closed');const frame=await createImageBitmap(video);w.postMessage({frame},[frame])}catch(e){clearTimeout(timer);fail(e)}}
  w.onerror=e=>{clearTimeout(timer);fail(new Error(e.message||'worker error'))}
  w.onmessage=e=>{const m=e.data
   if(m.more)feed();else if(m.status)status(m.status)
   else if(m.failed){clearTimeout(timer);fail(new Error(m.failed))}
   else if(m.ready){clearTimeout(timer);w.onmessage=e=>this.result(e.data);w.onerror=()=>this.onbroken?.();done(m.ready)}
  }
  w.postMessage({init:PATHS,want})
 })},
 result(m){this.busy=false;if(m.broken){console.error('[Rhythm Pong]',m.broken);return this.onbroken?.()}if(m.lists){stats.ms=stats.ms*.9+m.ms*.1;this.onresult?.(m.lists,m.at)}},
 // Hands over one camera picture. Returns false while the last one is still being read.
 send(video,now){
  if(this.busy)return false
  if(this.worker){this.busy=true;createImageBitmap(video).then(frame=>this.worker.postMessage({frame,at:now},[frame])).catch(()=>this.busy=false);return true}
  try{const a=performance.now(),r=this.lm.detectForVideo(video,now);stats.ms=stats.ms*.9+(performance.now()-a)*.1;this.onresult?.(r.landmarks,now)}catch(e){console.error(e);this.onbroken?.()}
  return true
 }
}

const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,k)=>a+(b-a)*k
const pct=(a,p)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.round((s.length-1)*p)]}
const DEFAULT={L:[-1.35,.35],R:[-.35,1.35],B:[-.45,.45],M:[-.8,.8]}
// Every way of steering is one number that grows to the player's right.
//   L, R  one hand, measured from the shoulders
//   M     both hands: moving together, or taking turns (left arm out steers left, right arm out steers right)
//   B     the whole upper body, moving sideways
class Steer{
 constructor(){this.f={L:new OneEuro(PADDLE_FILTER),R:new OneEuro(PADDLE_FILTER),B:new OneEuro(PADDLE_FILTER)};this.trust={L:{a:[],rough:0,ok:false},R:{a:[],rough:0,ok:false}};this.wipe()}
 wipe(){this.mode=null;this.range={};this.v={L:null,R:null,B:null};this.past=[];this.hand=null;this.u=.5;this.speed=0;this.at=0;this.cal=null;this.swing=-1e9;for(const k in this.f)this.f[k].reset()}
 // Joints outside the picture are guessed by the model and jump about. Such guesses are not used.
 sure(k,x,vis,dt){const s=this.trust[k];s.a.push(x);if(s.a.length>3)s.a.shift();if(s.a.length===3)s.rough+=(Math.abs(s.a[0]-2*s.a[1]+s.a[2])-s.rough)*Math.min(1,dt/.5);return s.ok=vis&&s.rough<(.2+30*dt*dt)*(s.ok?1.3:1)}
 feed(raw,t,dt){ // raw: {L,R,B} in shoulder widths, null when not visible
  for(const k of['L','R','B']){
   const x=raw[k];if(x===null){if(this.v[k]!==null&&t-this['seen'+k]>.35){this.v[k]=null;this.f[k].reset()}continue}
   this['seen'+k]=t;const was=this.v[k];this.v[k]=this.f[k].filter(x*285,t)/285
   if(k!=='B'&&was!==null&&dt>0&&Math.abs(this.v[k]-was)/dt>1.9)this.swing=t*1000
  }
  this.past.push([t,this.v.L,this.v.R,this.v.B]);while(this.past[0][0]<t-4)this.past.shift()
  if(this.cal){this.learn(t);return}
  this.rescue(t)
  const u=this.read(dt);if(u!==null){const s=dt>0?(u-this.u)/dt:0;this.speed+=(clamp(s,-4,4)-this.speed)*.5;this.u=u;this.at=t}
 }
 get(k){return this.range[k]||DEFAULT[k]}
 at01(k,v){const[a,b]=this.get(k);return clamp((v-a)/(b-a),0,1)}
 read(dt){
  const{L,R,B}=this.v,m=this.mode||'R'
  if(m==='B'){
   if(B===null)return null
   const r=this.range.B||=[...DEFAULT.B],over=B>r[1]?B-r[1]:B<r[0]?B-r[0]:0 // someone who has drifted to a new spot takes the range along
   if(over){r[0]+=over*dt*1.5;r[1]+=over*dt*1.5}
   return this.at01('B',B)
  }
  if(L===null&&R===null)return null
  if(m==='M'){const q=this.pair||{gap:1.4,together:true};return this.at01('M',((L??(q.together?R-q.gap:q.restL))+(R??(q.together?L+q.gap:q.restR)))/2)} // one hand out of the picture is filled in
  // One hand steers. If it leaves the picture, the other one takes over.
  if(!this.hand||this.v[this.hand]===null)this.hand=this.v[m]!=null?m:L===null?'R':'L'
  return this.at01(this.hand,this.v[this.hand])
 }
 span(i,secs=4){const t=this.past.at(-1)?.[0],a=this.past.filter(p=>p[0]>t-secs&&p[i]!==null).map(p=>p[i]);return a.length<15?0:pct(a,.95)-pct(a,.05)}
 // If the chosen joint rests while another one clearly moves, that one steers from now on.
 rescue(t){
  if(t-(this.checked||0)<.5||this.past.length<30)return;this.checked=t
  const s={L:this.span(1),R:this.span(2),B:this.span(3)},m=this.mode,now=m==='B'?s.B:m==='M'?Math.max(s.L,s.R):s[this.hand||m]||0
  if(now>(m==='B'?.1:.3)||t-(this.changed||0)<4)return
  const next=m!=='B'&&s.B>.45?'B':Math.max(s.L,s.R)>(m==='B'?.6:.8)?(s.R>=s.L?'R':'L'):null
  if(next&&next!==(m==='B'||m==='M'?m:this.hand)){this.changed=t;this.mode=next;this.hand=next==='B'?null:next}
 }
 // ---- setup: watch the player's own comfortable side-to-side movement
 start(standing){this.wipe();this.cal={standing,s:[],from:null,legs:0,done:false,k:0,u:.5}}
 // How often a signal has gone all the way from one side to the other.
 static sweeps(a,r){let n=0,dir=0,lo=a[0],hi=a[0];for(const v of a){lo=Math.min(lo,v);hi=Math.max(hi,v);if(dir<=0&&v-lo>r*.55){n+=1;dir=1;hi=v}else if(dir>=0&&hi-v>r*.55){n+=1;dir=-1;lo=v}}return n}
 learn(t){
  const c=this.cal,{L,R,B}=this.v;c.s.push([t,L,R,B]);while(c.s[0][0]<t-12)c.s.shift()
  const col=i=>c.s.map(p=>p[i]).filter(v=>v!==null),A={L:col(1),R:col(2),B:col(3)},r={}
  for(const k in A)r[k]=A[k].length<12?0:pct(A[k],.96)-pct(A[k],.04)
  const age=t-c.s[0][0];c.began??=t
  let mode=null
  if(c.standing&&r.B>.3)mode='B'
  else if(Math.max(r.L,r.R)>.65&&(!c.standing||t-c.began>7)){
   mode=r.R>=r.L?'R':'L'
   if(Math.min(r.L,r.R)>.6){ // both hands move: together, or taking turns?
    const p=c.s.filter(q=>q[1]!==null&&q[2]!==null);if(p.length>15){const ml=p.reduce((s,q)=>s+q[1],0)/p.length,mr=p.reduce((s,q)=>s+q[2],0)/p.length;let x=0,y=0,z=0;for(const q of p){const a=q[1]-ml,b=q[2]-mr;x+=a*b;y+=a*a;z+=b*b}c.co=x/Math.sqrt(y*z||1);if(c.co>.3)mode='M';else if(c.co<-.3)mode='R'}
   }
  }
  c.mode=mode;c.r=r
  if(!mode){c.k=0;c.from=null;c.u=.5;return}
  c.from??=t
  const sig=mode==='M'?c.s.filter(q=>q[1]!==null&&q[2]!==null).map(q=>(q[1]+q[2])/2):A[mode],lo=pct(sig,.03),hi=pct(sig,.97)
  c.legs=Steer.sweeps(sig,hi-lo);c.u=clamp((sig.at(-1)-lo)/(hi-lo),0,1);c.k=Math.min(1,(t-c.from)/2,c.legs/3)
  if(c.k>=1)c.done=true
 }
 // Turns what was seen into the width of the table: this player's own reach becomes the full width.
 finish(){
  const c=this.cal||{s:[]},col=i=>c.s.map(p=>p[i]).filter(v=>v!==null),fit=(a,least)=>{let lo=pct(a,.04),hi=pct(a,.96);const m=(lo+hi)/2,h=Math.max(least,(hi-lo)*.94)/2;return[m-h,m+h]}
  this.cal=null;this.mode=c.mode||(c.standing?'B':'R')
  if(c.mode){
   const L=col(1),R=col(2),B=col(3)
   if(this.mode==='B')this.range.B=fit(B,.5)
   if(this.mode==='M')this.range.M=fit(c.s.filter(q=>q[1]!==null&&q[2]!==null).map(q=>(q[1]+q[2])/2),.6)
   if(this.mode==='M')this.pair={together:c.co>.85,gap:pct(R,.5)-pct(L,.5),restL:pct(L,.8),restR:pct(R,.2)}
   const own=k=>c.r[k]>.65;if(own('L'))this.range.L=fit(L,.7);if(own('R'))this.range.R=fit(R,.7)
   if(own('R')&&!own('L'))this.range.L=[-this.range.R[1],-this.range.R[0]];if(own('L')&&!own('R'))this.range.R=[-this.range.L[1],-this.range.L[0]]
  }else if(this.mode==='B'&&this.v.B!==null)this.range.B=[this.v.B-.45,this.v.B+.45]
  this.hand=this.mode==='L'||this.mode==='R'?this.mode:null;this.changed=0;this.past=[]
  return{mode:this.mode,measured:!!c.mode,range:JSON.parse(JSON.stringify(this.range))}
 }
}
const body={
 person:null,lost:0,stamp:0,width:0,hands:[],steer:new Steer(),log:[],filters:[0,1].map(()=>[0,1].map(()=>new OneEuro(FILTER_PARAMS))),
 reset(){this.person=null;this.lost=0;this.width=0;this.hands=[];this.log=[];this.steer.wipe()},
 select(lists,aspect){
  let best=null,quality=-Infinity
  for(const lm of lists){
   const a=lm[11],b=lm[12];if(Math.min(a.visibility,b.visibility)<.5)continue
   const x=(a.x+b.x)/2,y=(a.y+b.y)/2,w=Math.hypot(a.x-b.x,(a.y-b.y)/aspect)
   if(w<.05||w>.7||x<.04||x>.96)continue
   const p=this.person,far=p?Math.hypot(x-p.x,(y-p.y)/aspect):0
   if(p&&(far>Math.max(.14,p.w*1.1)||w/p.w>1.8||w/p.w<.5))continue // helpers walking by are ignored
   const q=w*(1-Math.abs(x-.5))-far*2;if(q>quality){quality=q;best={x,y,w,lm}}
  }
  return best
 },
 track(lists,now,aspect){ // one camera picture; returns whether the player is in view
  const dt=clamp(now-this.stamp,0,200),t=now/1000;this.stamp=now
  const p=this.select(lists,aspect)
  if(!p){if((this.lost+=dt)>600)this.hands=[];if(this.lost>4000)this.person=null;return false}
  this.person=p;this.lost=0;this.width=this.width?this.width+(p.w-this.width)*Math.min(1,dt/900):p.w // turning a shoulder must not steer
  const W=this.width,unit=aspect*W,raw={B:(.5-p.x)/W}
  this.hands=[15,16].map((i,k)=>{
   const w=p.lm[i],a=p.lm[i+2],b=p.lm[i+4],f=this.filters[k],n=k?'R':'L',palm=c=>w[c]+((a[c]+b[c])/2-w[c])*.88
   const seen=this.steer.sure(n,(p.x-w.x)/W,w.visibility>.5&&Math.max(a.visibility,b.visibility)>.3&&w.x>.005&&w.x<.995&&w.y>0&&w.y<1,dt/1000)
   raw[n]=seen?(p.x-palm('x'))/W:null
   if(!seen){f.forEach(v=>v.reset());return null}
   const sx=f[0].filter(raw[n]*285,t)/285,sy=f[1].filter((palm('y')-p.y)/unit*310,t)/310
   return{k,sx,sy,x:clamp(.5+sx*.25,.04,.96),y:clamp(.56+sy*(sy<0?.36:.31),.08,.97)}
  }).filter(Boolean)
  this.steer.feed(raw,t,dt/1000)
  // Joint positions only, no picture: lets a test that went wrong be replayed. Kept for the last 100 seconds.
  this.log.push([Math.round(now),...[0,11,12,13,14,15,16,23,24].flatMap(i=>[Math.round(p.lm[i].x*1000),Math.round(p.lm[i].y*1000),Math.round(p.lm[i].visibility*100)]),Math.round(this.steer.u*1000)]);if(this.log.length>3000)this.log.shift()
  return true
 }
}
