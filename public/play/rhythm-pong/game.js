// Rhythm Pong: screens, the rally, setup, the mix and results. Difficulty comes from config/games/rhythm-pong.tiers.json.
const $=s=>document.querySelector(s),el=id=>document.getElementById(id),video=el('video')
const ROUND_S=120,LEG_S=180,REST_S=30       // one song; one song of the 10-minute mix with its count-in; the rest between two songs
const COURT_W=960,TRAVEL=410                // table size in config pixels: ball_speed, magnet_assist and angles are measured on it
const BALL=24/COURT_W,EDGE=.03,INTRO=8      // ball radius; side walls; two bars of count-in
const HOLD_MS=1500,DEBUG=query.get('debug')==='1'
let TIERS=RP_TIERS,tierName='GENTLE',tier=TIERS.GENTLE
const pickOne=a=>a[Math.floor(Math.random()*a.length)],rand=(a,b)=>a+Math.random()*(b-a)
const icon=d=>'<svg class="i" aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
const SONGS={retro_soul:['Sunday Soul','soul'],classic_disco:['Disco Lights','disco'],arcade_electro:['Arcade Electro','electro'],bossa_breeze:['Bossa Breeze','bossa'],malt_shop:['Malt Shop','malt']}
const songInfo=n=>SONGS[n.replace(/_\d+bpm$/,'')]||[n,'soul']
const songList=()=>tierName==='TURBO'?[tier.bgm_track,'classic_disco_106bpm','malt_shop_106bpm']:[tier.bgm_track,'bossa_breeze_'+tier.bpm+'bpm','malt_shop_'+tier.bpm+'bpm']
const calm=matchMedia('(prefers-reduced-motion:reduce)')

/* ---------- sound ---------- */
let sound=true,ctx,master,bus,speaking=false,sayTimer,noise
function unlock(){try{if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});master=ctx.createGain();master.gain.value=sound?1:0;master.connect(ctx.destination);bus=ctx.createGain();bus.gain.value=.5;bus.connect(master);noise=ctx.createBuffer(1,ctx.sampleRate*.1,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;ctx.onstatechange=()=>{if(ctx.state==='running')el('blocked').hidden=true}}if(ctx.state!=='running')ctx.resume().catch(()=>{})}catch(e){console.warn(e)}}
const canPlay=()=>sound&&ctx?.state==='running',hz=m=>440*2**((m-69)/12)
function tone(f,len=.5,vol=.12,wait=0,type='sine',at){if(!canPlay())return;const t=(at??ctx.currentTime)+wait,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+(type==='sine'?.012:.003));g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(master);o.start(t);o.stop(t+len+.05)}
// Bat on ball: the square-wave blip of the old arcade game, with a wooden knock, in tune with the song's chord.
function knock(at,vol,freq=1500){if(!canPlay())return;const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=2.2;g.gain.setValueAtTime(vol,at);g.gain.exponentialRampToValueAtTime(.001,at+.05);s.connect(f).connect(g).connect(master);s.start(at);s.stop(at+.08)}
function pock(at,beat,mine,gold){const c=music.chord(beat),n=(mine?c[1+P.returns%(c.length-1)]:c[1])+(mine?12:0);tone(hz(n),mine?.16:.1,mine?.1:.035,0,'square',at);tone(hz(n),.3,mine?.12:.05,0,'triangle',at);knock(at,mine?.9:.35);if(gold)c.slice(1).forEach((m,i)=>tone(hz(m+24),.7,.06,i*.06,'sine',at))}
const soft=()=>{const c=music.chord(music.beat);tone(hz(c[1]),.5,.06);tone(hz(c[1]-5),.6,.05,.14)}
function duck(on){if(bus)bus.gain.setTargetAtTime(on?.2:.5,ctx.currentTime,.12)}
function say(text,interrupt=true){
 if(!sound||!window.speechSynthesis||!interrupt&&speaking)return
 try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.92;const done=()=>{if(say.now===u){speaking=false;duck(false)}};say.now=u;speaking=true;duck(true);u.onend=u.onerror=done;clearTimeout(sayTimer);sayTimer=setTimeout(done,1500+text.length*95);speechSynthesis.speak(u)}catch{speaking=false}
}
function hush(){window.speechSynthesis?.cancel();speaking=false;duck(false)}
function drawSound(){for(const b of document.querySelectorAll('[data-sound]')){b.innerHTML=icon('M3 9h4l5-5v16l-5-5H3Z '+(sound?'M16 8q4 4 0 8M19 4q8 8 0 16':'M16 9l6 6M22 9l-6 6'));b.ariaLabel=sound?'Mute sound':'Turn on sound'}}
for(const b of document.querySelectorAll('[data-sound]'))b.onclick=()=>{sound=!sound;drawSound();unlock();if(master)master.gain.value=sound?1:0;sound?tone(660,.5):hush()}
el('blocked').onclick=()=>unlock()

/* ---------- state ---------- */
const S={phase:'home',cam:false,pose:'seated',song:0,mix:false,leg:0,log:[]}
let token=0,screenAt=0,scene,P={demo:true,returns:0}
function go(phase){
 S.phase=phase;document.body.dataset.phase=phase;document.body.dataset.cam=S.cam?'on':'off';screenAt=performance.now();hold=null;armed=[false,false];arcs()
 const m=el('mirror'),c=el('cam');if(phase==='align'||phase==='cal'){m.prepend(c);m.style.aspectRatio=(video.videoWidth||16)+'/'+(video.videoHeight||9)}else if(c.parentNode===m)document.body.append(c)
 if(S.cam&&video.srcObject&&video.paused)video.play().catch(()=>{}) // moving a video element pauses it
 if(phase!=='play'){hint('');el('pops').innerHTML='';el('number').textContent=''}
}
let hintUntil=0
function hint(t,ms=0){el('hint').hidden=!t;if(el('hint').textContent!==t)el('hint').textContent=t;hintUntil=ms?performance.now()+ms:0}
function pop(text,u,gold){const b=document.createElement('b'),[x,y]=scene.at(clamp(u,.12,.88),.86,40);b.textContent=text;if(gold)b.className='gold';b.style.left=x+'px';b.style.top=y+'px';el('pops').append(b);setTimeout(()=>b.remove(),1150)}
function message(title,text,buttons,detail=''){
 go('message');$('#message h2').textContent=title;$('#message p').textContent=text;$('#message small').textContent=detail
 const row=$('#message .row');row.innerHTML='';buttons.forEach(([label,fn],i)=>{const b=document.createElement('button');b.textContent=label;b.dataset.hand='';if(!i)b.className='main';b.onclick=fn;row.append(b)})
}

/* ---------- home ---------- */
function choose(i){S.song=i;[...document.querySelectorAll('.songs button')].forEach((b,k)=>b.setAttribute('aria-pressed',k===i));if(S.phase==='home')demo()}
function setTier(name){
 if(!TIERS[name])name='GENTLE';tierName=name;tier=TIERS[name];for(const b of document.querySelectorAll('.pace button'))b.setAttribute('aria-pressed',b.dataset.tier===name)
 const box=$('.songs');box.innerHTML='';songList().forEach((n,i)=>{const b=document.createElement('button'),c=document.createElement('canvas'),t=new Scene(c,document.createElement('canvas'),[300,200]);t.home=false;t.look=songInfo(n)[1];t.resize();b.append(c,songInfo(n)[0]);b.onclick=()=>choose(i);box.append(b)});choose(Math.min(S.song,2))
}
for(const b of document.querySelectorAll('.pace button'))b.onclick=()=>setTier(b.dataset.tier)
// Behind the start page the table plays by itself, without sound.
async function demo(){const n=songList()[S.song];scene.set(songInfo(n)[1],true);try{await music.load(n)}catch(e){return console.warn(e)}if(S.phase!=='home'||songList()[S.song]!==n)return;music.demo=true;music.start(6);P=newRound(1e9);P.demo=true}
function release(){token++;video.srcObject?.getTracks().forEach(t=>t.stop());video.srcObject=null;S.cam=false;body.reset();palms([])}
function home(){release();hush();music.stop();S.mix=false;go('home');demo()}
el('help').onclick=()=>message('How to play','The ball reaches you on the beat of the song. Glide your hand, or your whole body when standing, and the paddle glides with you. A soft ring shows where the ball will land. If one gets by, a new one comes along.',[['Got it',home]],'Without a camera, move the mouse, slide a finger, or use the left and right arrow keys.')
el('full').innerHTML=icon('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5');el('full').hidden=!document.fullscreenEnabled
el('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})
el('camera').onclick=()=>startCamera();el('tour').onclick=()=>{S.mix=true;startCamera()}
el('tap').onclick=()=>{unlock();const mix=S.mix;release();S.mix=mix;S.pose='tap';first()}

/* ---------- camera ---------- */
function problem(e,stage){
 const n=e?.name||'',code='('+stage+': '+(n||'Error')+(e?.message?' · '+String(e.message).slice(0,110):'')+')'
 if(stage==='model')return['The motion helper couldn’t load',LOCAL?'When this page is opened by double-click, it downloads the motion helper from the internet. Please check your connection and try again.':'Please check your connection and try again.',code]
 if(n==='Unsupported')return['This page can’t use the camera','Open the game in Chrome, Edge or Safari on your own computer or tablet.',code]
 if(n==='NotAllowedError'||n==='SecurityError')return['The camera is blocked','Click the camera icon in the address bar, choose Allow, then try again. On Windows, also check Settings, Privacy, Camera.',code]
 if(n==='NotReadableError'||n==='AbortError')return['The camera is busy','Another program is using it, such as Zoom or Teams. Close it, then try again.',code]
 if(n==='NotFoundError'||n==='OverconstrainedError')return['No camera found','Plug in or turn on a camera, then try again.',code]
 return['The camera couldn’t start','Please try again.',code]
}
async function startCamera(){
 unlock();const id=++token,mix=S.mix;let stage='camera'
 message('Allow camera access','Choose Allow when your browser asks. Your video stays on this device.',[['Cancel',home]])
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(new Error('no camera access here'),{name:'Unsupported'})
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:360}},audio:false})
  if(id!==token)return stream.getTracks().forEach(t=>t.stop())
  video.srcObject=stream;await video.play();if(id!==token)return
  S.camSize=[video.videoWidth,video.videoHeight];stage='model';message('Getting ready','The first visit may take a moment.',[['Cancel',home]])
  await engine.load(video,t=>{if(id===token)$('#message p').textContent=t});if(id!==token)return
  stream.getVideoTracks()[0].onended=()=>{if(id===token){release();message('The camera stopped','Check that it is plugged in, then try again.',[['Try again',()=>{S.mix=mix;startCamera()}],['Home',home]])}}
  S.cam=true;body.reset()
  const chosen=S.asked?null:query.get('pose');S.asked=true // seated or standing may already be chosen on the PlayRealm home page
  if(chosen==='seated'||chosen==='standing')pickPose(chosen);else{go('pose');say('Would you like to play seated, or standing? Hold a hand over your choice.')}
  navigator.wakeLock?.request('screen').catch(()=>{})
 }catch(e){
  if(id!==token)return
  console.error('[Rhythm Pong]',stage,e);release()
  const[a,b,c]=problem(e,stage);message(a,b,[['Try again',()=>{S.mix=mix;startCamera()}],['Play without camera',()=>el('tap').click()],['Home',home]],c)
 }
}
function pickPose(pose){S.pose=pose;if(S.pose==='standing'){go('safety');say('Before you stand, please keep a sturdy chair within easy reach.')}else align()}
for(const b of document.querySelectorAll('[data-pose]'))b.onclick=()=>pickPose(b.dataset.pose)
el('ready').onclick=()=>align();el('sit').onclick=()=>{S.pose='seated';align()}

/* ---------- fit in the outline, then learn how far this player reaches ---------- */
let goodSince=0,lastNote=''
function note(t,voice){if(t===lastNote)return;lastNote=t;el('setupNote').textContent=t;if(voice)say(voice===true?t:voice,false)}
function align(){
 go('align');goodSince=0;lastNote='';el('oSit').style.display=S.pose==='seated'?'':'none';el('oStand').style.display=S.pose==='seated'?'none':''
 el('setupTitle').textContent='Fit yourself inside the outline';note('Sit or stand about 5 to 6 feet from the screen');say('Please fit yourself inside the green outline, about five to six feet from the screen.');ring(0)
}
function ring(p,t=''){el('ring').style.setProperty('--p',p*360+'deg');el('ring').textContent=t}
function alignFrame(now,seen){
 const p=body.person;let issue=''
 if(!seen||!p)issue='Step into view, with both shoulders showing'
 else if(p.w>(S.pose==='seated'?.3:.24))issue='Please move back a little'
 else if(p.w<.065)issue='Please come a little closer'
 else if(p.x<.32||p.x>.68)issue=p.x<.32?'Move a little to your left':'Move a little to your right'
 if(issue&&p&&seen&&now-screenAt>18000)issue='' // close enough: nobody gets stuck here
 el('mirror').classList.toggle('good',!issue)
 if(issue){goodSince=0;ring(0);if(now-screenAt>2500)note(issue,true);return}
 goodSince||=now;const k=(now-goodSince)/2000;ring(Math.min(1,k),Math.max(1,Math.ceil(2-k*2)));note('Perfect. Stay right there.')
 if(k>=1&&now-screenAt>3500){tone(523);tone(784,.6,.12,.15);calibrate()}
}
let calAt=0,calNote=0
function calibrate(){
 go('cal');calAt=calNote=0;lastNote='';ring(0);el('try').firstElementChild.style.left='50%';const st=S.pose==='standing'
 el('setupTitle').textContent=st?'Shift gently from side to side':'Glide one hand from side to side'
 note(st?'Lean or step left, then right, then left again':'Left, right, and left again, as far as feels comfortable')
 say(st?'Now lean or step gently to the left, then to the right, and back again. Only as far as feels comfortable.':'Now glide one hand to the left, then to the right, and back again. Only as far as feels comfortable.')
}
function calFrame(now){
 const s=body.steer,wait=now-screenAt;if(!calAt){if(wait<900)return;calAt=now;s.start(S.pose==='standing')}
 const c=s.cal;if(!c)return;ring(c.k);el('try').firstElementChild.style.left=12+c.u*76+'%'
 if(c.legs>calNote&&c.mode){calNote=c.legs;tone(523+calNote*90,.2,.06)}
 if(!c.mode&&wait>10000)note(S.pose==='standing'?'A little further each way, or glide one hand instead':'A little further each way, with your hand in the picture',true)
 if(c.done||wait>40000){const r=S.range=s.finish();console.log('[Rhythm Pong] own reach',r);tone(523);tone(784,.6,.12,.15);first()}
}
el('skip').onclick=()=>{const s=body.steer;if(!s.cal)s.start(S.pose==='standing');s.finish();S.range=null;first()}

/* ---------- a song ---------- */
function first(){S.leg=0;S.log=[];beginSong()}
async function beginSong(){
 const list=songList(),name=list[S.mix?(S.song+S.leg)%3:S.song],[title,look]=songInfo(name),id=token;music.stop();music.demo=false
 if(!music.bufs[name])message('Getting the music ready','One moment.',[])
 try{await music.load(name)}catch(e){console.error('[Rhythm Pong]',e);if(id===token)message('The music couldn’t load','Please check that the whole folder was unzipped, then try again.',[['Home',home]]);return}
 if(id!==token)return
 S.name=name;S.title=title;scene.set(look,false);const bar=4*music.beatLen,bars=S.mix?Math.round(LEG_S/bar)-INTRO/4:Math.round(ROUND_S/bar)
 P=newRound(INTRO+bars*4);scene.dots=[];go('play');music.start(0);music.end=(P.end+1)*music.beatLen;hud()
 hint(S.cam?(body.steer.mode==='B'?'Shift side to side. The paddle follows you.':'Glide your hand side to side. The paddle follows it.'):'Move the mouse or your finger, or press ← and →',7500)
 say((S.mix?'Song '+(S.leg+1)+' of 3. ':'')+title+'.')
}
function newRound(end){
 const soft=tier.enable_dynamic_pacing,hw=tier.paddle_width_ratio/2
 const trip=2*Math.max(1,Math.round(TRAVEL/tier.ball_speed_px_per_sec/music.beatLen)) // there and back, rounded to whole beats
 const p={end,hw,trip,mag:tier.magnet_assist_px/COURT_W,reach:Math.tan(tier.max_bounce_angle_deg*Math.PI/180)*TRAVEL/COURT_W,grace:{GENTLE:.3,ACTIVE:.22}[tierName]||.12,
  spread:!soft?1:tierName==='GENTLE'?.6:.75,slow:soft?(tierName==='GENTLE'?.5:.2):0, // how wide the balls land; extra beats an incoming ball takes
  leg:null,next:null,ghost:null,events:[],far:.5,paddle:.5,pull:0,key:0,target:.5,flash:0,happy:0,travel:0,trail:[],
  returns:0,faced:0,onBeat:0,streak:0,best:0,combo:0,points:0,golds:0,swings:0,active:0,lateRow:0,goldNext:false,said:{},num:0}
 serve(p,INTRO+trip,INTRO-1)
 return p
}
const total=p=>p.trip,inBeats=p=>p.trip/2+p.slow*p.trip/4
const fold=x=>{const w=1-2*EDGE;let y=((x-EDGE)%(2*w)+2*w)%(2*w);return EDGE+(y>w?2*w-y:y)} // side walls
// Where the next ball should land: clearly away from the last spot, so the player keeps moving, but inside the current spread.
function wish(p,x){const lo=Math.max(.09,.5-p.spread/2),hi=Math.min(.91,.5+p.spread/2),far=[];for(let i=0;i<24;i++){const t=rand(lo,hi),d=Math.abs(t-x);if(d>Math.min(.24,p.spread*.36)&&d<p.reach*1.9)far.push(t)}return far.length?pickOne(far):x>.5?lo:hi}
function landing(p,x0){
 const t=clamp(p.aim??.5,x0-p.reach,x0+p.reach)
 if(tierName!=='GENTLE'&&Math.random()<.25){const bank=t<.5?2*EDGE-t:2*(1-EDGE)-t;if(Math.abs(bank-x0)<=p.reach)return bank} // off the side wall
 return t
}
const later=(p,beat,fn)=>p.events.push([beat,fn])
// A new ball rises in the middle of the table and floats over.
function serve(p,arrive,show,after=show+.3){
 const fly=Math.min(inBeats(p),arrive-after),x1=clamp(wish(p,p.aim??.5),.5-p.reach*.9,.5+p.reach*.9);p.aim=x1
 p.leg={kind:'serve',show,b0:arrive-fly,b1:arrive,x0:.5,x1,z0:.5,z1:1,tick:null,h0:58,gold:p.goldNext};p.next=null;p.trail=[]
 later(p,arrive-fly,at=>tone(hz(music.chord(arrive)[1]),.18,.05,0,'triangle',at))
}
function volley(p,b1,x0){ // the ball that comes back from the buddy
 const n=inBeats(p),leg={kind:'in',b0:b1-n,b1,x0,x1:landing(p,x0),z0:0,z1:1,tick:b1-1,h0:34,gold:p.goldNext};p.goldNext=false
 later(p,leg.b0,at=>pock(at,leg.b0,false));later(p,leg.tick,at=>knock(at,.22,2600));return leg
}
function ballAt(leg,b){
 const k=(b-leg.b0)/(leg.b1-leg.b0),u=fold(lerp(leg.x0,leg.x1,Math.min(k,1.08))),z=lerp(leg.z0,leg.z1,k);let h
 if(leg.tick!==null){const q=(leg.tick-leg.b0)/(leg.b1-leg.b0),i=k<q?k/q:(k-q)/(1-q);h=k<q?leg.h0*(1-i)+4*58*i*(1-i):30*i+4*44*i*(1-i)}else h=leg.kind==='serve'?lerp(leg.h0,28,clamp(k,0,1)):lerp(30,34,k)+4*52*k*(1-k)
 return{u,z,h:Math.max(0,h)}
}
const playerX=(p,u)=>lerp(p.hw*.75,1-p.hw*.75,u)
function hits(p,x){const r=p.hw+BALL*.6+p.mag;return Math.abs(p.paddle-x)<=r||Math.abs(p.target-x)<=r}
function returnBall(p,b,onBeat){
 const leg=p.leg,x=fold(leg.x1),off=clamp((x-p.paddle)/p.hw,-1,1);leg.done=true
 p.returns++;p.faced++;p.streak++;p.combo++;p.best=Math.max(p.best,p.streak);p.lateRow=0;if(onBeat)p.onBeat++
 const at=onBeat?music.when(leg.b1):music.when(b);if(!p.demo)pock(at,leg.b1,true,leg.gold)
 const swing=S.cam&&S.pose==='standing'&&performance.now()-body.steer.swing<350,mult=tierName==='TURBO'?Math.min(4,1+Math.floor(p.streak/10)):1
 if(swing)p.swings++;if(leg.gold)p.golds++;p.points+=(10+(onBeat?5:0)+(swing?5:0))*(leg.gold?2:1)*mult
 if(tier.enable_dynamic_pacing){p.spread=Math.min(.92,p.spread+(tierName==='GENTLE'?.025:.04));p.slow=Math.max(0,p.slow-.06)}else if(p.streak%6===0&&!p.demo)music.setRate(Math.min(1.18,1+.03*p.streak/6))
 const gold=p.combo===5||p.combo>0&&p.combo%10===0,next=leg.b1+total(p),b0=Math.max(b,leg.b1),stay=next>p.end
 p.goldNext=gold&&!stay
 p.aim=wish(p,p.paddle);const x1=clamp(x+(p.aim-x)*rand(.45,.65)+off*.25*p.reach,x-p.reach,x+p.reach),out={kind:'out',b0,b1:Math.max(b0+.75,next-inBeats(p)),x0:x,x1,z0:1,z1:0,tick:null,last:stay,arrive:next,
  fx:()=>{p.flash=1;p.happy=leg.gold||gold?2.2:Math.max(p.happy,.5);scene.burst(x,leg.gold);if(p.demo)return
   if(leg.gold)pop('Golden! ×2',x,true);else if(swing)pop('Nice swing!',x);else if(p.streak%10===0&&!gold)pop(p.streak+' in a row!',x);else if(onBeat&&p.returns%4===1)pop(pickOne(['On the beat!','Lovely!','Right on time!']),x)
   if(gold&&!p.said['g'+p.combo]){p.said['g'+p.combo]=1;const n=p.combo;hint('Golden ball coming. Double points!',3200);if(n<=10)say(n===5?'Five returns! Here comes a golden ball.':'Ten returns! Another golden ball.',false)}
   hud()}}
 p.next=out
}
function letGo(p,b){ // nobody loses anything here: the ball fades and a new one comes
 const leg=p.leg,away=p.away;p.ghost={leg,a:1};p.leg=p.next=null;p.trail=[];if(leg.gold)p.goldNext=!away&&tier.miss_penalty==='none'
 if(!away){p.faced++;p.streak=0;p.lateRow++;if(tier.miss_penalty!=='none')p.combo=0;if(tier.miss_penalty==='end_streak_and_speed_reset')music.setRate(1)
  // Easier for someone who is trying. Someone who is not moving yet gets a reminder, not balls that hit a resting paddle.
  if(tier.enable_dynamic_pacing){p.slow=Math.min(1,p.slow+.4);p.spread=p.travel>.12?Math.max(.3,p.spread*.78):Math.max(.62,p.spread)}
  if(!p.demo){soft();if((p.lateRow===3||p.lateRow>3&&p.lateRow%6===0)&&p.end-b>8){const t=p.travel>.12?'No hurry. Move toward the soft ring.':S.cam&&body.steer.mode==='B'?'Shift to the side, toward the soft ring.':'Glide your hand toward the soft ring.';hint(t,4500);say(t,false)}}}
 if(away){p.waiting=true;return}
 again(p,leg.b1)
}
function again(p,from){
 const pause=1.5/music.beatLen*music.rate;let at=from+4;while((at-from-pause)*music.beatLen<.75)at+=4 // 1.5 s, then on the first beat of a bar
 if(at<=p.end)serve(p,at,from+pause*.55,from+pause)
}
const put=(id,html)=>{const e=el(id);if(e.now!==html)e.innerHTML=e.now=html} // touch the page only when something changed
function hud(){
 const p=P;put('count',tier.miss_penalty==='none'?'<b>'+p.returns+'</b> '+(p.returns===1?'return':'returns'):'<b>'+p.streak+'</b> in a row');put('points','<b>'+p.points+'</b> points')
 const s=clamp(Math.ceil((p.end-Math.max(INTRO,music.beat))*music.beatLen-.05),0,999);put('time',Math.floor(s/60)+':'+String(s%60).padStart(2,'0'))
}
function rally(now,dt){
 const p=P,b=music.beat,bl=music.beatLen
 for(const e of[...p.events])if(b>=e[0]-.09/bl){p.events.splice(p.events.indexOf(e),1);if(!p.demo&&b<e[0]+.3)e[1](music.when(e[0]))}
 // where the player wants the paddle
 if(p.demo){const x=p.leg&&p.leg.kind!=='out'?fold(p.leg.x1):.5;p.target+=(x-p.target)*(1-Math.exp(-dt/.28))}
 else if(S.cam){const s=body.steer;p.target=clamp(playerX(p,s.u)+clamp(s.speed*.045,-.05,.05),p.hw*.6,1-p.hw*.6)}
 else{if(p.key)p.target+=p.key*dt*1.15;p.target=clamp(p.target,p.hw*.6,1-p.hw*.6)}
 const was=p.paddle;p.paddle+=(p.target-p.paddle)*(1-Math.exp(-dt/(S.cam?.045:.03)));p.travel=p.travel*Math.exp(-dt/6)+Math.max(0,Math.abs(p.paddle-was)-.02*dt)
 const fresh=!S.cam||p.demo||body.lost<1000&&now/1000-body.steer.at<1.2
 if(fresh){p.active+=b>INTRO?dt:0;if(p.away){p.away=false;hint('')}}else if(!p.away&&now-screenAt>1500){p.away=true;hint(body.lost>800?'We can’t see you. Please come back into view.':'Raise a hand so the camera can see it.');say(body.lost>800?'Please come back into view.':'Please raise a hand, so the camera can see it.',false)}
 if(p.waiting&&!p.away){p.waiting=false;again(p,Math.floor(b/4)*4)}
 if(!p.demo&&!S.mix&&S.cam&&body.lost>60000)return pause()
 // the ball
 let leg=p.leg,pull=0
 if(leg&&leg.kind!=='out'&&!leg.done){
  const x=fold(leg.x1),early=(Math.min(.06,music.live?music.lag:0)+.015)/bl,gap=Math.abs(x-p.paddle)-p.hw*.7,left=(leg.b1-b)*bl
  if(p.mag&&left<.35&&gap>0&&gap<p.mag+p.hw*.4)pull=Math.sign(x-p.paddle)*Math.min(gap,p.mag)
  if(b>=leg.b1-early){if(!p.away&&hits(p,x))returnBall(p,b,b<=leg.b1+.12/bl);else if(b>=leg.b1+p.grace/bl)letGo(p,b)}
 }
 p.pull+=(pull-p.pull)*(1-Math.exp(-dt/.07));leg=p.leg
 if(leg?.done&&p.next&&b>=p.next.b0){leg=p.leg=p.next;p.next=null;leg.fx()}
 if(leg?.kind==='out'&&b>=leg.b1){p.trail=[];if(leg.last){p.leg=leg=null;p.held=true;p.happy=3}else leg=p.leg=Object.assign(volley(p,leg.arrive,fold(leg.x1)),{b0:leg.b1})}
 // buddy follows the ball he has to reach
 const fx=leg?(leg.kind==='out'?fold(leg.x1):leg.kind==='in'&&b-leg.b0<.35?leg.x0:lerp(p.far,.5,.3)):.5;p.far+=(clamp(fx,.1,.9)-p.far)*(1-Math.exp(-dt/.16))
 p.flash=Math.max(0,p.flash-dt*3.2);p.happy=Math.max(0,p.happy-dt);if(p.ghost&&(p.ghost.a-=dt/.8)<=0)p.ghost=null
 if(!p.demo){
  const n=b<4?'':b<7?''+(3-Math.floor(b-4)):'';if(n!==el('number').textContent){el('number').textContent=n;const q=el('number');q.classList.remove('beat');void q.offsetWidth;if(n)q.classList.add('beat')}
  if(Math.floor(b)>p.num&&b>=4&&b<8){p.num=Math.floor(b);tone(p.num===7?1046:784,.25,.07)}
  hud();if(b>=p.end+.5)endSong()
 }
}
function picture(dt){
 const p=P,b=music.beat,o={ball:null,paddle:p.paddle===undefined?null:p.paddle+p.pull,width:tier.paddle_width_ratio,far:p.far??.5,beat:b,happy:p.happy>0,ring:null,playing:S.phase==='play'||p.demo,hit:p.flash||0}
 const leg=p.leg
 if(leg){
  if(leg.kind==='serve'&&b<leg.b0){const k=clamp((b-leg.show)/.7,0,1);if(k>0)o.ball={u:.5,z:.5,h:58+Math.sin(b*Math.PI)*6,a:k,size:.4+.6*k,gold:leg.gold}}
  else{const q=ballAt(leg,b);o.ball={...q,a:1,size:1,gold:leg.gold,trail:p.trail};p.trail.push([q.u,q.z,q.h,1]);for(const t of p.trail)t[3]-=dt*5;p.trail=p.trail.filter(t=>t[3]>0)}
  if(leg.kind!=='out'&&tierName!=='TURBO'&&!leg.done&&b>leg.b0-.8)o.ring={u:fold(leg.x1),k:clamp((leg.b1-b)/(leg.b1-leg.b0),0,1),a:p.demo?.5:tierName==='GENTLE'?.95:.7,gold:leg.gold}
 }else if(p.ghost){const g=p.ghost,q=ballAt(g.leg,Math.min(b,g.leg.b1+.5));o.ball={...q,z:Math.min(q.z,1.09),h:Math.max(0,q.h),a:Math.max(0,g.a),size:1,gold:g.leg.gold}}
 scene.render(o,dt)
}
// Marks on the camera picture show which joint steers.
const marks=el('marks'),pen=marks.getContext('2d')
function drawMarks(){
 const w=video.videoWidth,h=video.videoHeight,p=body.person;if(!S.cam||!w||!['align','cal','play'].includes(S.phase))return
 if(marks.width!==w){marks.width=w;marks.height=h}pen.clearRect(0,0,w,h);if(!p||body.lost>300)return
 const at=i=>[p.lm[i].x*w,p.lm[i].y*h],k=S.phase==='play'?1.8:1,s=body.steer,m=s.cal?s.cal.mode:s.mode,line=(a,b)=>{pen.beginPath();pen.moveTo(...at(a));pen.lineTo(...at(b));pen.stroke()}
 const dot=(x,y,on)=>{pen.beginPath();pen.arc(x,y,(on?14:8)*k,0,7);pen.fillStyle=on?'#f58232':'#ffffffc0';pen.fill();pen.lineWidth=3*k;pen.strokeStyle='#fff';pen.stroke()}
 pen.lineWidth=4*k;pen.lineCap='round';pen.strokeStyle='#ffffffb0';line(11,12);line(11,23);line(12,24)
 for(const[n,sh,e,i]of[['L',11,13,19],['R',12,14,20]])if(s.trust[n].ok){pen.strokeStyle='#ffffffb0';line(sh,e);line(e,i-4);dot(...at(i),m==='M'||m===n&&!s.hand||s.hand===n)}
 const[a,b]=[at(11),at(12)];dot((a[0]+b[0])/2,(a[1]+b[1])/2,m==='B')
}
// For testing: saves joint positions of the last 100 seconds as a small file. It holds no picture or sound.
function saveReport(){
 const a=document.createElement('a'),d={game:'rhythm_pong',version:'1.0',pose:S.pose,tier:tierName,range:S.range,mode:body.steer.mode,camera:[video.videoWidth||S.camSize?.[0],video.videoHeight||S.camSize?.[1]],stats:{...stats},log:S.log,joints:[0,11,12,13,14,15,16,23,24],frames:body.log}
 a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));a.download='rhythm-pong-movement-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
for(const b of document.querySelectorAll('.report'))b.onclick=saveReport

/* ---------- raised hands press buttons ---------- */
const dots=[...document.querySelectorAll('.palm')];let hold=null,armed=[false,false]
function arcs(p=0,k=-1){dots.forEach((d,i)=>d.style.setProperty('--arc',(i===k?p*360:0)+'deg'));for(const b of document.querySelectorAll('.hot'))b.classList.remove('hot')}
function palms(hands){dots.forEach((d,k)=>{const h=hands.find(h=>h.k===k);d.hidden=!h||h.y>.9;if(h){d.style.left=h.x*100+'%';d.style.top=h.y*100+'%'}})}
function targetOf(h){
 if(h.y>.83)return null // hands resting in the lap or at the sides never press anything
 const px=h.x*innerWidth,py=h.y*innerHeight
 return[...document.querySelectorAll('[data-hand]')].find(b=>{const r=b.getBoundingClientRect();return r.width&&px>r.left-12&&px<r.right+12&&py>r.top-12&&py<r.bottom+12})||null
}
function handFrame(now,dt){
 const on=['pose','safety','results','message'].includes(S.phase)&&S.cam;palms(on?body.hands:[]);if(!on)return false
 let best=null
 for(const h of[...body.hands].sort((a,b)=>a.y-b.y)){
  const b=targetOf(h);if(!b)armed[h.k]=true
  else if(armed[h.k]&&now-screenAt>700&&(!best||hold?.k===h.k))best={b,k:h.k}
 }
 if(!best){if(hold){hold.miss=(hold.miss||0)+dt;if(hold.miss>250){hold=null;arcs()}}return!!hold}
 if(!hold||hold.b!==best.b){hold={...best,t:0};arcs()}
 hold.k=best.k;hold.miss=0;hold.t+=dt;arcs(Math.min(1,hold.t/HOLD_MS),hold.k);hold.b.classList.add('hot')
 if(hold.t>=HOLD_MS){const b=hold.b;hold=null;arcs();tone(587,.3,.1);b.click()}
 return true
}


/* ---------- pause, rest, results ---------- */
function pause(){if(!['play','rest'].includes(S.phase))return;const from=S.phase,beat=music.beat,left=S.rest;hush();music.stop();const p=P
 message('Take a break','Continue whenever you feel ready.',[['Keep playing',()=>{unlock();go(from);if(from==='rest'){S.rest=left;return}
  // back in at the start of a bar, with time to get ready
  const bar=Math.floor(beat/4)*4;P=p;p.leg=p.next=p.ghost=null;p.events=[];p.waiting=false;music.start(bar);music.end=(p.end+1)*music.beatLen;if(bar<INTRO)serve(p,INTRO+p.trip,INTRO-1);else if(bar+8<=p.end)serve(p,bar+8,bar+3)}],['Finish',()=>{if(from==='play'){music.pos=beat*music.beatLen;P=p;saveSong()}results()}]])}
el('pause').innerHTML=icon('M8 5v14M16 5v14')+'Pause';el('pause').onclick=pause
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});addEventListener('pagehide',()=>{if(S.phase!=='home')home()})
function saveSong(){
 const p=P,secs=Math.round(clamp((Math.min(music.beat,p.end)-INTRO)*music.beatLen,0,999))
 // The shape asked for by POST /api/v1/game-sessions.
 const data={game_code:'rhythm_pong',difficulty_tier:tierName,duration_seconds:secs,played_date_local:new Date().toLocaleDateString('en-CA'),metrics_json:{max_rally_streak:p.best,beat_sync_accuracy:p.faced?+(p.onBeat/p.faced).toFixed(2):null,total_returns:p.returns,difficulty_tier:tierName,active_seconds:Math.round(Math.min(p.active,secs)),points:p.points,golden_returns:p.golds,balls:p.faced,track:S.name,mode:S.pose,input:S.cam?'camera':'tap'}}
 S.log.push(data);report(data)
}
// Set window.PLAYREALM_API (for example "https://playrealm.com") once the server exists. Until then nothing is sent.
function report(data){const base=window.PLAYREALM_API;if(typeof base!=='string')return console.log('[Rhythm Pong] session (not sent, no server set)',data);fetch(base+'/api/v1/game-sessions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),credentials:'include',keepalive:true}).catch(e=>console.warn('[Rhythm Pong] session not saved',e))}
const cheer=()=>[523,659,784,1047].forEach((f,i)=>tone(f,.9,.11,i*.13))
function endSong(){
 const c=music.chord(0);saveSong();music.stop(1.4);c.slice(1).forEach((m,i)=>tone(hz(m),1.8,.07,i*.05,'triangle'))
 if(S.mix&&S.leg<2){S.leg++;const n=songList()[(S.song+S.leg)%3];go('rest');S.rest=0;S.part=-1;S.going=false;el('next').textContent='Next: '+songInfo(n)[0];music.load(n).catch(()=>{});return}
 results()
}
const REST=[['Roll your shoulders','Lovely playing. Now let your arms rest, and roll your shoulders slowly.'],['Shake out your hands','Shake out your hands, nice and loose.'],['Breathe in, breathe out','And take a slow, deep breath.']]
function restFrame(dt){
 S.rest+=dt;const i=Math.min(2,Math.floor(S.rest/10)),t=S.rest%10,k=t<4?t/4:1-(t-4)/6;el('lung').style.transform='scale('+(.6+.4*(.5-.5*Math.cos(Math.PI*k)))+')'
 if(i!==S.part){S.part=i;el('breath').textContent=REST[i][0];say(REST[i][1]);tone(392,1.6,.05)}
 if(S.rest>=REST_S&&!S.going){S.going=true;beginSong()}
}
function results(){
 music.stop();go('results');P={demo:true,returns:0,far:.5};const m=S.log.map(l=>l.metrics_json),sum=k=>m.reduce((n,l)=>n+l[k],0),best=Math.max(0,...m.map(l=>l.max_rally_streak)),balls=sum('balls'),on=balls?Math.round(m.reduce((n,l)=>n+(l.beat_sync_accuracy||0)*l.balls,0)/balls*100):0,sec=sum('active_seconds'),returns=sum('total_returns'),points=sum('points'),golds=sum('golden_returns')
 $('.stats').innerHTML='<div><b>'+best+'</b>longest rally</div><div><b>'+on+'%</b>on the beat</div><div><b>'+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+'</b>active time</div>'
 let record=false;try{const k='playrealm.rp.best.'+tierName,old=+localStorage.getItem(k)||0;if(best>old){localStorage.setItem(k,best);record=old>0}}catch{}
 const saved=Players.award('rhythm-pong',points) // website points
 $('.sum').innerHTML=returns+(returns===1?' return':' returns')+' · '+points+' points'+(golds?' · '+golds+(golds===1?' golden ball':' golden balls'):'')+(record?'<br><span class="best">Your longest rally so far!</span>':'')+(saved&&'<br>'+saved)
 $('#results .report').hidden=!S.cam;el('other').hidden=S.mix;cheer();say('What a great rally! You sent the ball back '+returns+(returns===1?' time.':' times.')+' Rest your arms.');S.doneAt=performance.now()
}
el('again').onclick=()=>{unlock();first()};el('other').onclick=()=>{unlock();choose((S.song+1)%3);first()};el('end').onclick=home

/* ---------- without a camera ---------- */
addEventListener('pointermove',e=>{if(S.phase==='play'&&!S.cam)P.target=(e.clientX-scene.cx)/(2*scene.half)+.5})
addEventListener('pointerdown',e=>{unlock();if(S.phase==='play'&&!S.cam&&!e.target.closest('button'))P.target=(e.clientX-scene.cx)/(2*scene.half)+.5})
const keys=new Set
addEventListener('keydown',e=>{
 if(DEBUG&&e.key.toLowerCase()==='d')el('debug').hidden=!el('debug').hidden
 if(e.key==='Escape')return pause()
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){keys.add(e.key);if(S.phase==='play'){e.preventDefault();steerKeys()}}
})
addEventListener('keyup',e=>{keys.delete(e.key);steerKeys()});addEventListener('blur',()=>{keys.clear();steerKeys()})
function steerKeys(){P.key=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0)}

/* ---------- main loop ---------- */
let last=0,sampled=0,videoAt=-1,frames=0,tracked=0,fpsAt=0,slow=0,seen=false
function camera(now){
 if(!S.cam||now<sampled||video.readyState<2||video.currentTime===videoAt||S.phase==='rest')return
 if(engine.send(video,now)){sampled=now+(stats.where==='worker'?15:32);videoAt=video.currentTime;tracked++}
}
engine.onresult=(lists,at)=>{if(S.cam&&video.videoWidth)take(body.track(lists,at,video.videoWidth/video.videoHeight),performance.now())}
engine.onbroken=()=>{if(!S.cam)return;release();music.stop();engine.worker?.terminate();Object.assign(engine,{ready:false,busy:false,worker:null,lm:null});message('Tracking stopped','Please try again.',[['Try again',startCamera],['Home',home]])}
function take(ok,now){ // one camera result; the tests feed their own
 seen=ok;if(S.phase==='align')alignFrame(now,seen);else if(S.phase==='cal')calFrame(now)
}
function tick(now){
 requestAnimationFrame(tick);const ms=Math.min(100,now-last);last=now;frames++;camera(now);update(now,ms)
 if(now-fpsAt>1000){const f=frames*1000/(now-fpsAt);if(S.phase==='play'&&scene.quality>.6&&f<40&&!DEBUG){if(++slow>=3){slow=0;scene.quality-=.15;const k=scene.k=Math.min(devicePixelRatio||1,1.5)*scene.quality;scene.c.width=scene.W*k;scene.c.height=scene.H*k}}else slow=0 // slower computers get a lighter picture
  if(!el('debug').hidden){const s=body.steer,r=v=>v===null||v===undefined?'-':v.toFixed(2);el('debug').textContent='screen '+f.toFixed(0)+' fps · tracking '+(tracked*1000/(now-fpsAt)).toFixed(0)+' fps · pose '+stats.ms.toFixed(0)+' ms · '+stats.delegate+' in '+stats.where+' · people '+stats.poses+'\ntier '+tierName+' · '+S.pose+' · steering '+s.mode+(s.hand?' ('+s.hand+')':'')+' · u '+r(s.u)+' · L '+r(s.v.L)+' R '+r(s.v.R)+' body '+r(s.v.B)+'\nreach '+JSON.stringify(s.range,(k,v)=>typeof v==='number'?+v.toFixed(2):v)+'\nbeat '+r(music.beat)+' · tempo ×'+r(music.rate)+' · sound delay '+(music.lag*1000).toFixed(0)+' ms · spread '+r(P.spread)+' · incoming '+(P.trip?r(inBeats(P)):'-')+' beats'}
  frames=tracked=0;fpsAt=now}
}
function update(now,ms){
 const dt=ms/1000;handFrame(now,ms);if(hintUntil&&now>hintUntil)hint('')
 music.tick(dt)
 if(S.phase==='play'){if(ctx&&sound)el('blocked').hidden=ctx.state==='running'||now-screenAt<1500;if(music.on)rally(now,dt)}
 else if(P.demo&&P.trip&&music.on)rally(now,dt)
 if(S.phase!=='play')el('blocked').hidden=true
 if(S.phase==='play'){}
 else if(S.phase==='rest')restFrame(dt)
 else if(S.phase==='results'&&S.cam&&now-S.doneAt>90000)release() // camera off if nobody chooses
 picture(dt);drawMarks()
}
drawSound();scene=new Scene(el('back'),el('view'));scene.calm=calm.matches
let sizing;addEventListener('resize',()=>{clearTimeout(sizing);sizing=setTimeout(()=>scene.resize(),120)})
setTier((query.get('tier')||'GENTLE').toUpperCase())
// On a website the JSON file is the source; tiers.js is the same content for opening by double-click.
if(!LOCAL)fetch('config/games/rhythm-pong.tiers.json').then(r=>r.ok?r.json():Promise.reject(r.status)).then(j=>{if(JSON.stringify(j)===JSON.stringify(TIERS))return;TIERS=j;if(S.phase==='home')setTier(tierName)}).catch(e=>console.warn('[Rhythm Pong] using built-in tiers',e))
requestAnimationFrame(tick)
