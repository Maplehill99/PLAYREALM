const $=s=>document.querySelector(s), el=id=>$('#'+id),field=el('field'),video=$('video'),dlg=$('dialog')
const icon=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
const head='M14 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z'
el('seat').innerHTML=icon('M3 6v10h12M5 16v6M8 8v5h9l2 8M10 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z')+'Seated'
el('stand').innerHTML=icon(head+'M5 8h14M10 8v6l-2 8M14 8v6l2 8M10 14h4')+'Standing'
el('camera').innerHTML=icon('M4 5h10q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM16 10l6-4v12l-6-4')+'Play with camera'
el('tap').innerHTML=icon('M4 3l5 17 3-7 7-3Z M13 14l6 6')+'Play by click or tap'
el('privacy').innerHTML=icon('M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3')+' Camera stays on your device'
const ROUND_MS=90000,BONUS_EVERY=10
let timeLeft=0,shownSec=-1,pending=false,angle=0,handUI=false,idleTimer
let standing=false,sound=true,ctx,live=false,cam=false,session=0,total,bonus,round,reach,times,age,delay,items=[],last=0,clock=0,prev,feedback
function mode(v){standing=v;el('seat').setAttribute('aria-pressed',!v);el('stand').setAttribute('aria-pressed',v)}
el('seat').onclick=()=>mode(false);el('stand').onclick=()=>mode(true)
if(query.get('pose')==='standing')mode(true) // chosen on the PlayRealm home page
function createSound(){
 const music=new Audio('background.wav'),check=new Audio('check.wav'),test=document.getElementById('testAudio'),alert=document.getElementById('audioAlert')
 music.loop=true;music.preload=check.preload='auto';music.volume=.85
 let enabled=true,wanted=false,context,master
 function unlock(){
  if(!enabled)return
  try{
   if(!context||context.state==='closed'){
    context=new (window.AudioContext||window.webkitAudioContext)()
    master=context.createGain();master.connect(context.destination)
   }
   if(context.state!=='running')context.resume().catch(()=>{})
  }catch{}
 }
 function play(a){
  if(!enabled)return
  a.play()?.catch(e=>{if(e.name!=='AbortError'&&enabled&&(a!==music||wanted))alert.hidden=false})
 }
 function start(){wanted=true;unlock();if(music.paused)play(music)}
 function pause(){wanted=false;music.pause();check.pause();test.textContent='Test sound';alert.hidden=true}
 function ping(){
  if(!enabled)return
  unlock();check.currentTime=0;play(check)
 }
 // Music drops while the voice is speaking, so the instructions stay easy to hear.
 function duck(on){music.volume=on?.2:.85}
 function set(value){
  enabled=value
  if(master)master.gain.value=value?1:0
  if(!value){check.pause();music.pause();alert.hidden=true;test.textContent='Test sound'}
  else{ping();if(wanted)start()}
 }
 function tone(f,dur=.55,type='sine',vol=.12,delay=0){
  if(!enabled)return
  unlock()
  if(!context||context.state!=='running'){if(!delay&&check.paused)ping();return}
  const t=context.currentTime+delay,o=context.createOscillator(),g=context.createGain()
  o.frequency.value=f;o.type=type
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(Math.min(.31,vol*1.65),t+.018)
  g.gain.exponentialRampToValueAtTime(.01,t+dur*.84);g.gain.linearRampToValueAtTime(0,t+dur)
  o.connect(g).connect(master);o.start(t);o.stop(t+dur+.02)
 }
 check.onplaying=()=>{test.textContent='Playing…';alert.hidden=true}
 check.onended=()=>{test.textContent='Test sound'}
 music.onplaying=()=>{alert.hidden=true}
 alert.onclick=()=>{ping();if(wanted)start()}
 document.addEventListener('pointerdown',()=>{if(enabled&&wanted){unlock();if(music.paused)start()}},{passive:true})
 window.addEventListener('pagehide',pause)
 return {duck,start,pause,unlock,tone,ping,set}
}

const gameAudio=createSound()
function audioStart(){gameAudio.start()}
function tone(f,len=.5,vol=.13,offset=0){gameAudio.tone(f,len,'sine',vol,offset)}
el('testAudio').onclick=()=>{sound=true;volume();gameAudio.set(true)}
let lastSay='',lastSayAt=0,speaking,duckTimer
function say(t){
if(!sound||!window.speechSynthesis)return
const now=performance.now();if(t===lastSay&&now-lastSayAt<7000)return
lastSay=t;lastSayAt=now
try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.9
speaking=u;gameAudio.duck(true);clearTimeout(duckTimer)
const done=()=>{if(speaking===u){speaking=null;gameAudio.duck(false)}}
u.onend=u.onerror=done;duckTimer=setTimeout(done,9000)
speechSynthesis.speak(u)}catch{}
}
function volume(){el('sound').innerHTML=icon('M3 9h4l5-5v16l-5-5H3Z '+(sound?'M16 8q4 4 0 8M19 4q8 8 0 16':'M16 9l6 6M22 9l-6 6'));el('sound').ariaLabel=sound?'Mute sound':'Turn on sound'}
volume();el('sound').onclick=()=>{sound=!sound;if(!sound)window.speechSynthesis?.cancel();volume();gameAudio.set(sound)}
function controls(){el('help').innerHTML=live?icon('M8 5v14M16 5v14')+'Pause':icon('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 17h.01')+'How to play'
el('home').hidden=el('brand').hidden=live;field.hidden=el('score').hidden=!live}
controls()
el('handpause').innerHTML=icon('M8 5v14M16 5v14')+'Pause';el('handpause').onclick=()=>pause()
// Dialogs sit above the page, so the hand cursors move into the dialog while it can be used by hand.
function handDialog(){if(!cam||!video.srcObject)return;handUI=true;resetUI();dlg.append(...dots);const n=document.createElement('small');n.id='handnote';n.textContent='Hold a hand on a button to choose it';dlg.append(n)}
function closeDlg(){handUI=false;resetUI();$('#handnote')?.remove();field.append(...dots);if(dlg.open)dlg.close()}
function modal(title,body,a,fn,b,back){el('reset').hidden=true;$('h2').textContent=title;$('dialog p').innerHTML=body;for(let [id,label,act] of [['yes',a,fn],['no',b,back]]){let btn=el(id);btn.hidden=!label;btn.textContent=label;btn.onclick=()=>{last=performance.now();closeDlg();prev=null;act?.()}}dlg.oncancel=e=>{e.preventDefault();el(b?'no':'yes').click()};if(!dlg.open)dlg.showModal()}
function pause(){gameAudio.pause();modal('Take a break',total+' picked so far. Take as long as you like.','Resume',audioStart,'Return home',home);el('reset').hidden=!cam||!!round||pending;resetHold();handDialog();say('Paused. Take as long as you like.');dlg.oncancel=e=>{e.preventDefault();el('yes').click()}}
el('help').onclick=()=>live?pause():modal('How to play','Choose Seated or Standing. Standing adds a few lower targets.<br><br>Move a hand to the fruit and hold briefly, or click or tap it. Let leaves drift by. Each round lasts 90 seconds. Every 10 fruits unlock a red apple challenge.<br><br>With the camera on, hold a hand on a button to press it.<br><br>Keep your feet steady and reach only as far as feels comfortable.','Got it')
function stop(){gameAudio.pause();clearTimeout(idleTimer);window.speechSynthesis?.cancel();handUI=false;cam=false;el('handpause').hidden=true;hideHands();el('skip').hidden=true;session++;video.srcObject?.getTracks().forEach(t=>t.stop());video.srcObject=null;video.hidden=true;prev=null}
function clear(){items.forEach(i=>i.remove());items=[]}
function home(){stop();clear();live=false;controls()}
function fail(model=false){home();modal(model?'Hand tracking unavailable':'Camera unavailable','You can play the whole game by clicking or tapping the fruit.','Play by click or tap',()=>start(false),'Return home',home)}
el('camera').onclick=async()=>{
audioStart();let id=++session;let loadingModel=false
modal('Allow camera access','Choose Allow in your browser. Sit or stand where both hands are visible. Your video stays on this device.','Use click or tap instead',()=>{stop();start(false)},'Cancel',home)
try{let stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:360}},audio:false})
if(id!==session)return stream.getTracks().forEach(t=>t.stop())
video.srcObject=stream;await video.play();if(id!==session)return
loadingModel=true
$('h2').textContent='Getting hands ready'
$('dialog p').textContent='The first visit may take a moment. Keep your shoulders and hands in view.'
await engine(video,t=>{if(id===session)$('dialog p').textContent=t});if(id!==session)return
if(stream.getVideoTracks()[0].readyState==='ended')return fail()
stream.getVideoTracks()[0].onended=()=>{if(id===session)fail()};closeDlg();start(true)
}catch{if(id===session){closeDlg();fail(loadingModel)}}}
el('tap').onclick=()=>{audioStart();start(false)}
el('skip').onclick=()=>ready()
el('reset').onclick=()=>{closeDlg();delay=round=0;audioStart();setup()}
function start(v){audioStart();clearTimeout(idleTimer);timeLeft=ROUND_MS;shownSec=-1;pending=false;last=performance.now();clear();cam=v;video.hidden=!v;live=true;controls();total=bonus=round=delay=age=feedback=0;reach=.245;times=[];prev=null;tone(392);tone(523,.5,.05,.14);if(v)setup();else{spawn();say('Pick the glowing fruit. Take your time.')}}
const colors={apple:['#ff9f67','#ed3122','#9f0e18'],green:['#eff58a','#91c51d','#48890c'],orange:['#ffeb79','#ff9d09','#de5404']}
function art(k){
let leaf='<path d="M51 28Q56 2 86 7Q78 34 51 28" fill="#448a2b"/><path d="M52 27L77 12" stroke="#a7ce4b" stroke-width="2"/>'
if(k==='leaf')return '<svg viewBox="0 0 100 100"><path fill="#bc691e" stroke="#fff5cb" stroke-width="4" d="M15 91L30 72Q6 23 89 6Q88 88 33 76Z"/><path d="M24 82L77 22M42 61L40 39M54 48L73 45" stroke="#ffe083" stroke-width="4"/></svg>'
let c=colors[k],shape=k==='orange'?'<circle cx="50" cy="58" r="38"/>':'<path d="M50 30C14 11 -3 50 22 85Q32 99 50 93Q69 99 79 84C103 45 84 12 50 30"/>'
return '<svg viewBox="0 0 100 100"><radialGradient id="'+k+'" cx="33%" cy="27%" r="76%"><stop stop-color="'+c[0]+'"/><stop offset=".55" stop-color="'+c[1]+'"/><stop offset="1" stop-color="'+c[2]+'"/></radialGradient><g fill="url(#'+k+')">'+shape+'</g><path d="M50 32Q51 17 40 9" stroke="#704222" fill="none" stroke-width="6" stroke-linecap="round"/>'+leaf+'<path d="M23 52Q24 42 33 39" stroke="#fff" opacity=".65" stroke-width="6" fill="none" stroke-linecap="round"/></svg>'}
function add(k,x,y){let b=document.createElement('button');b.className='item '+k;b.ariaLabel={apple:'Red apple',orange:'Orange',green:'Green apple',leaf:'Falling leaf'}[k];b.innerHTML=art(k);b.style.left=x*100+'%';b.style.top=y*100+'%';b.k=k;b.heat=0;b.onclick=()=>{if(!cam)hit(b)};items.push(b);field.append(b)}
function hint(t){el('hint').textContent=t}
function invite(){return 'Reach out to pick an '+(total%3===1?'orange!':'apple!')}
const HOLD=' Hold your hand on it.'
function guide(){hint(round?'Pick only the red apple!':cam?invite()+(total?' · Let leaves fall':HOLD):'Click or tap the glowing fruit · Let leaves fall')}
function score(){const s=Math.max(0,Math.ceil(timeLeft/1000));shownSec=s;el('score').textContent=round?'Bonus +'+bonus:total+' picked · '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function spawn(closer=false){clear();score();guide();age=delay=feedback=0;let side=total%2?1:-1
if(round){let left=!!(bonus%2),l=cam?.5-Math.max(.15,span(0)*.7):.27,r=cam?.5+Math.max(.15,span(1)*.7):.73;add('apple',left?l:r,.49);add('green',left?r:l,.49);return}
let high=total%3===2, low=standing&&total%4===3
let x=.5+side*reach*(high?.54:1),y=low?.66:high?Math.max(.32,.53-reach):.46+Math.random()*.1
if(cam){
// Fruit sits on an arc inside this player's own measured reach: at most 85% of it, closer when picking is slow.
if(!closer){const z=Math.random(),r=Math.random();angle=(z<.4?60+r*28:z<.8?25+r*35:r*25)*Math.PI/180}
const k=.85*(.6+.4*(reach-.15)/.165)
x=.5+side*(low?.6:Math.cos(angle))*span(side<0?0:1)*k
y=low?.66:Math.max(.2,.56-Math.sin(angle)*span(2)*k)
}
add(total%3===1?'orange':'apple',x,y);if(total>0)add('leaf',.5-side*.31,-.09)}
function hit(b){if(!live||dlg.open||delay||!items.includes(b))return
if(['green','leaf'].includes(b.k)){hint(round?'Look for the red apple':'Let the leaf float by');feedback=1200;b.remove();items=items.filter(i=>i!==b);return}
let p=document.createElement('div');p.className='pop';p.style.left=b.style.left;p.style.top=b.style.top;p.textContent='+1';field.append(p);setTimeout(()=>p.remove(),850)
tone(659);tone(880,.45,.05,.1);clear()
if(round){bonus++;delay=420}else{total++;times.push(age);if(times.length>5)times.shift();let avg=times.reduce((a,b)=>a+b)/times.length;reach=Math.max(.15,Math.min(.315,reach+(avg<2300?.018:avg>4200?-.04:0)));delay=740;if(total%BONUS_EVERY===0){pending=true;delay=2800}}
score();hint(pending?'Great picking! Get ready for red apples.':'Nicely picked!');if(pending)say('Great picking! Now pick only the red apples.')}
function finish(){const points=Players.award('garden-harvest',total*20+bonus*10) // website points
gameAudio.pause();clear();live=false;const withCam=cam;el('handpause').hidden=true;if(!cam)stop();[392,523,659,784].forEach((n,i)=>tone(n,.8,.06,i*.15));modal('Well done!',(total?'You picked <b>'+total+(total===1?' fruit':' fruits')+'</b>':'Thanks for moving with us today')+(bonus?' and <b>'+bonus+' bonus '+(bonus===1?'apple':'apples')+'</b>':'')+'.<br>Rest your arms and enjoy your harvest.'+(points&&'<br><br>'+points),'Play again',()=>withCam&&video.srcObject?start(true):el(withCam?'camera':'tap').click(),'Return home',home)
handDialog();say('Well done! '+(total?'You picked '+total+(total===1?' fruit. ':' fruits. '):'')+'Rest your arms.')
if(withCam)idleTimer=setTimeout(()=>{stop();$('#handnote')?.remove()},90000)} // camera off if nobody chooses
let sample=0
function tick(now){requestAnimationFrame(tick);let dt=Math.min(1500,now-last);last=now
if(cam&&video.srcObject&&(live&&!dlg.open||handUI)&&now>sample){sample=now+32;motion()}
if(!live||dlg.open)return
clock+=dt
if(cam&&(step<3||!trackingOK))return
age+=dt
timeLeft-=dt
if(round){round-=dt;if(round<=0){round=0;delay=0;if(timeLeft>0){spawn();say('Lovely! Keep picking.')}}}
if(timeLeft<=0&&!round&&!pending)return finish()
if(!round&&Math.ceil(timeLeft/1000)!==shownSec)score()
if(delay){delay-=dt;if(delay<=0){if(pending){pending=false;round=5000}spawn()}return}
if(feedback>0&&(feedback-=dt)<=0)guide()
for(let b of items)if(b.k==='leaf'){b.style.top=(-9+age/65)+'%';b.style.marginLeft=Math.sin(age/660)*22+'px'}
if(!round&&age>5500&&reach>.15&&(!cam||!hold)){reach=Math.max(.15,reach-.055);spawn(true);hint('A little closer · Take your time');say('A little closer. Take your time.')}
}
requestAnimationFrame(tick)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&live&&!dlg.open)pause()})
window.addEventListener('pagehide',home)
document.addEventListener('keydown',e=>{if(query.get('debug')==='1'&&(e.key==='d'||e.key==='D'))el('debug').hidden=!el('debug').hidden
if(e.key==='Escape'&&live&&!dlg.open){e.preventDefault();pause()}})
