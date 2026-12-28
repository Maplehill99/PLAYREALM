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
// Filtering happens in a 1000-unit reference space (normalised coords × 1000).
const FILTER_PARAMS = { minCutoff: 1.0, beta: 0.008, dCutoff: 1.0, enabled: true };
let detector, loading
const stats={delegate:'-',bench:'-',ms:0,poses:2}
const query=new URLSearchParams(location.search),BENCH_KEY='playrealm.gh3.bench'
// Opened by double-click (file://), browsers refuse to load local modules, so the same
// MediaPipe version comes from its official hosts. On a website the bundled copy is used.
const LOCAL=location.protocol==='file:',CDN='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'
const LIB=LOCAL?CDN+'/vision_bundle.mjs':'../../shared/vision/vision_bundle.mjs',WASM=LOCAL?CDN+'/wasm':'../../shared/vision/wasm'
const MODEL=LOCAL?'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task':'../../shared/vision/pose.task'
async function speed(lm,video){
 const times=[]
 for(let i=0;i<12;i++){
 await new Promise(r=>setTimeout(r,16))
 const t=performance.now();lm.detectForVideo(video,t);times.push(performance.now()-t)
 }
 return times.slice(3).sort((a,b)=>a-b)[4]
}
async function engine(video,status=()=>{}){
 if(detector)return detector
 if(!loading)loading=(async()=>{
 const {PoseLandmarker,FilesetResolver}=await import(LIB)
 const files=await FilesetResolver.forVisionTasks(WASM)
 const make=async delegate=>{
 try{return await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:MODEL,delegate},runningMode:'VIDEO',numPoses:2,minTrackingConfidence:.55})}
 catch(e){console.warn(delegate+' unavailable',e);return null}
 }
 const forced=(query.get('delegate')||'').toUpperCase()
 let saved=null
 try{saved=JSON.parse(localStorage.getItem(BENCH_KEY))}catch{}
 if(['GPU','CPU'].includes(forced))saved={d:forced,ms:0,t:Date.now()}
 else if(!saved||!['GPU','CPU'].includes(saved.d)||Date.now()-saved.t>14*864e5||query.get('rebench')==='1')saved=null
 let best=null
 if(saved){const lm=await make(saved.d);if(lm){best={d:saved.d,ms:saved.ms,lm};stats.bench='saved '+saved.d+' '+saved.ms+'ms'}}
 if(!best){
 status('First time on this computer. Checking which mode runs fastest.')
 const results=[]
 for(const d of ['GPU','CPU']){
 const lm=await make(d);if(!lm)continue
 try{results.push({d,lm,ms:Math.round(await speed(lm,video))})}catch(e){console.warn(d+' failed',e);lm.close();continue}
 if(d==='GPU'&&results[0].ms<45)break
 }
 if(!results.length)throw new Error('Pose model failed to load')
 results.sort((a,b)=>a.ms-b.ms);best=results[0]
 results.slice(1).forEach(r=>r.lm.close())
 stats.bench=results.map(r=>r.d+' '+r.ms+'ms').join(' / ')
 try{localStorage.setItem(BENCH_KEY,JSON.stringify({d:best.d,ms:best.ms,t:Date.now()}))}catch{}
 }
 // Following two people costs more; slower computers follow only one.
 if(best.ms>40){await best.lm.setOptions({numPoses:1});stats.poses=1}
 stats.delegate=best.d
 return detector=best.lm
 })().finally(()=>loading=null)
 return loading
}
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x))
const filters=Array.from({length:2},()=>[new OneEuro(FILTER_PARAMS),new OneEuro(FILTER_PARAMS)])
let player,hands,step,hold,ext,frame,stamp,trackingOK,lastCue,aim,missed,oldTime
// Hand positions are measured in shoulder widths from the shoulders. gain turns them into screen
// distance [left, right, up], so each player's own full reach lands near the edge of the screen.
const WIDE=[.2,.2,.2]
let gain=WIDE,stepTime=0,peak=0,lost=0
const span=i=>ext[i]*gain[i]
let ui=null,uiArmed=[false,false]
function resetUI(){ui?.b.classList.remove('hot');ui=null;uiArmed=[false,false]}
// Press a button by resting a hand on it for 1.5 s. A hand must first be seen off the buttons.
function dwellUI(buttons,dt){
 let on=null
 for(const h of hands){
 const px=h.x*innerWidth,py=h.y*innerHeight
 const b=h.y<.87&&buttons.find(b=>{const r=b.getBoundingClientRect();return r.width&&px>r.left-8&&px<r.right+8&&py>r.top-6&&py<r.bottom+6})
 if(!b)uiArmed[h.k]=true
 else if(uiArmed[h.k]&&(!on||ui?.k===h.k))on={b,k:h.k}
 }
 if(!on||ui&&(ui.b!==on.b||ui.k!==on.k)){if(ui){ui.b.classList.remove('hot');dots[ui.k].style.setProperty('--arc','0deg')}ui=null}
 if(!on)return false
 if(!ui){resetHold();ui={...on,t:0};on.b.classList.add('hot')}
 ui.t+=dt;dots[ui.k].style.setProperty('--arc',Math.min(360,ui.t*.24)+'deg')
 if(ui.t>=1500){const b=ui.b;dots[ui.k].style.setProperty('--arc','0deg');resetUI();tone(587);b.click()}
 return true
}
const dots=[...document.querySelectorAll('.palm')]
function resetHold(){
 hold=0;aim=null
 for(const d of dots)d.style.setProperty('--arc','0deg')
 for(const b of items)b.classList.remove('near')
}
function hideHands(){
 dots.forEach(d=>d.hidden=true);filters.flat().forEach(f=>f.reset());resetHold()
}
function setup(){
 player=null;hands=[];step=0;ext=[.88,.88,.71];gain=WIDE;stepTime=0;peak=0;resetUI();el('handpause').hidden=true;frame=-1;stamp=0;trackingOK=false;missed=0;oldTime=0;lastCue=''
 hideHands();clear();el('skip').hidden=false;el('score').textContent='Set up';cue('Face the camera with both shoulders in view','Face the camera, with both shoulders in view.')
}
function cue(s,voice){if(dlg.open||s===lastCue)return;hint(s);lastCue=s;if(voice)say(voice)}
function nextStep(v){
 ext[step]=clamp(v,.45,3);tone(523+step*80);step++;stepTime=0;peak=0;resetHold();if(step===3)ready()
}
function ready(){
 step=3;gain=[Math.min(.285,.42/ext[0]),Math.min(.285,.42/ext[1]),Math.min(.31,.37/ext[2])];resetHold();resetUI();el('handpause').hidden=false;el('skip').hidden=true;lastCue='';spawn();say('All set. Hold a hand on the fruit to pick it. Let the leaves fall.')
}
function select(lists,aspect){
 let best=null,quality=-Infinity
 for(const lm of lists){
 const a=lm[11],b=lm[12]
 if(Math.min(a.visibility,b.visibility)<.55)continue
 const x=(a.x+b.x)/2,y=(a.y+b.y)/2,w=Math.hypot(a.x-b.x,(a.y-b.y)/aspect)
 if(w<.095||w>.74||x<.08||x>.92)continue
 const delta=player?Math.hypot(x-player.x,(y-player.y)/aspect):0
 if(player&&(delta>Math.max(.12,player.w*.65)||w/player.w>1.65||w/player.w<.58))continue
 const q=w*(1-Math.abs(x-.5))-delta*2
 if(q>quality){best={x,y,w,lm};quality=q}
 }
 return best
}
function track(lists,now,aspect){
 const dt=Math.min(120,now-stamp)
 if(now-stamp>300)hideHands()
 stamp=now
 const p=select(lists,aspect)
 // After 4 s without the player, accept whoever is in view, so a player who moved is found again.
 if(!p){if((lost+=dt)>4000)player=null;hideHands();hands=[];trackingOK=false;cue(player?'Move back to your spot, or pause to reset':'Center your shoulders in view',player?'Please move back to your spot.':'Please center your shoulders in view.');return}
 player=p;lost=0
 hands=[15,16].map((wr,k)=>{
 const [w,a,b]=[wr,wr+2,wr+4].map(i=>p.lm[i]),d=dots[k],f=filters[k]
 if(w.visibility<.52||Math.max(a.visibility,b.visibility)<.38||w.x<0||w.x>1||w.y<0||w.y>1){
 d.hidden=true;f.forEach(v=>v.reset());return null}
 const palm=axis=>w[axis]+((a[axis]+b[axis])*.5-w[axis])*.88
 const sx=f[0].filter((p.x-palm('x'))/p.w*285,now/1000)/285
 const sy=f[1].filter((palm('y')-p.y)/(p.w*aspect)*310,now/1000)/310
 const h={k,sx,sy,x:clamp(.5+sx*gain[sx<0?0:1],.04,.96),y:clamp(.56+sy*(sy<0?gain[2]:.31),.1,.89)}
 d.hidden=false;d.style.left=h.x*100+'%';d.style.top=h.y*100+'%';return h
 }).filter(Boolean)
 if(handUI){dwellUI([...dlg.querySelectorAll('button')],dt);return}
 if(!hands.length){resetUI();trackingOK=false;resetHold();cue('Raise a hand where the camera can see it','Raise a hand where the camera can see it.');return}
 if(!trackingOK&&step===3){lastCue='';guide()}
 trackingOK=true
 if(step<3){
 const dir=['left','right','up'][step],dist=h=>[-h.sx,h.sx,-h.sy][step]
 const h=hands.reduce((a,b)=>dist(a)>dist(b)?a:b)
 const r=dist(h)
 if(p.w>.34){resetHold();cue('Move back a little so both arms fit in view','Please move back a little, so both arms fit in view.');return}
 cue('Reach '+dir+' comfortably and hold · '+(step+1)+' of 3',step===2?'Now reach up, as far as is comfortable, and hold.':(step?'Now reach':'Reach')+' to your '+dir+', as far as is comfortable, and hold.')
 // Nobody gets stuck here: after 12 s the furthest reach seen so far is used.
 stepTime+=dt;if(step===2||h.sy<.26)peak=Math.max(peak,r)
 if(stepTime>12000){nextStep(peak);return}
 if(r<(step===2?.32:.70)||h.sy>.26){resetHold();return}
 if(aim!==h.k){resetHold();aim=h.k;missed=r}
 if(r>missed+.12){hold=0;missed=r}
 missed=Math.max(missed,r);hold+=dt
 dots[h.k].style.setProperty('--arc',Math.min(360,hold*.45)+'deg')
 if(hold>=800){nextStep(missed)}
 return
 }
 if(dwellUI([el('handpause')],dt))return
 if(delay){resetHold();return}
 if(age<220){
 for(const b of items){
 const r=b.getBoundingClientRect()
 b.armed=[true,true]
 for(const h of hands)if(Math.hypot(h.x*innerWidth-r.x-r.width/2,h.y*innerHeight-r.y-r.height/2)<r.width*.55)b.armed[h.k]=false
 }
 resetHold();return
 }
 let choice=null
 for(const b of items){
 const r=b.getBoundingClientRect()
 for(const h of hands){
 const gap=Math.hypot(h.x*innerWidth-r.x-r.width/2,h.y*innerHeight-r.y-r.height/2)
 if(!b.armed)b.armed=[true,true]
 if(gap>r.width*.66&&!b.armed[h.k]){b.armed[h.k]=true;lastCue='';guide()}
 if(!b.armed[h.k]&&b.k!=='leaf'){if(age>1300)cue('Move your hand away, then back to the fruit');continue}
 const active=aim?.b===b&&aim.k===h.k
 if(gap<r.width*(active?.71:.56)&&(!choice||active||gap<choice.gap))choice={b,k:h.k,gap}
 }}
 if(!choice){resetHold();return}
 if(aim?.b!==choice.b||aim.k!==choice.k){resetHold();aim=choice}
 hold+=dt;choice.b.classList.add('near')
 dots[choice.k].style.setProperty('--arc',Math.min(360,hold*1.2)+'deg')
 if(hold>=300){resetHold();hit(choice.b)}
}
function motion(){
 if(video.readyState<2||frame===video.currentTime)return
 frame=video.currentTime
 const now=performance.now()
 try{const result=detector.detectForVideo(video,now);const ms=performance.now()-now;stats.ms=stats.ms?stats.ms*.9+ms*.1:ms
 track(result.landmarks,now,video.videoWidth/video.videoHeight)}
 catch(e){console.error(e);fail(true)}
}

// D shows performance figures for testing.
let drawn=0,tracked=0,lastFrame=-1,mark=performance.now()
;(function meter(now){
 requestAnimationFrame(meter);drawn++;if(frame!==lastFrame){tracked++;lastFrame=frame}
 if(now-mark<1000)return
 const s=(now-mark)/1000
 if(!$('#debug').hidden)$('#debug').textContent='screen '+Math.round(drawn/s)+' fps · tracking '+Math.round(tracked/s)+' fps\npose '+stats.ms.toFixed(0)+' ms · '+stats.delegate+' · people '+stats.poses+'\nspeed check: '+stats.bench+'\nreach L/R/up: '+(ext||[]).map(v=>v.toFixed(2)).join(' / ')
 drawn=tracked=0;mark=now
})(performance.now())
