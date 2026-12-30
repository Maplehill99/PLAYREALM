// The song is the game's clock: every ball flight is measured in beats of the track that is playing.
const music={
 name:null,meta:null,buf:null,lead:0,rate:1,want:null,src:[],on:false,pos:0,anchor:0,from:0,next:0,live:false,vol:null,bufs:{},end:Infinity,
 async load(name){
  if(!window.RP_AUDIO?.[name])await new Promise((ok,no)=>{const s=document.createElement('script');s.src='audio/'+name+'.js';s.onload=ok;s.onerror=()=>no(new Error('music '+name));document.head.append(s)})
  this.name=name;this.meta=RP_AUDIO[name];this.buf=this.bufs[name]||null
  if(!this.buf&&ctx)try{
   const raw=atob(this.meta.mp3),a=new Uint8Array(raw.length);for(let i=0;i<a.length;i++)a[i]=raw.charCodeAt(i)
   const b=await ctx.decodeAudioData(a.buffer);this.bufs={[name]:b};if(this.name===name)this.buf=b
  }catch(e){console.warn('[Rhythm Pong] music could not be read',e)}
  // MP3 decoders add their own short silence. Every track opens with a sharp drum hit, which gives the exact start.
  if(this.buf){const d=this.buf.getChannelData(0),n=this.buf.sampleRate;let i=0;while(i<n*.4&&Math.abs(d[i])<.04)i++;this.lead=i<n*.4?i/n:.1}
 },
 get beatLen(){return 60/(this.meta?.bpm||88)},get loop(){return this.meta.bars*4*this.beatLen},
 get lag(){return ctx?clamp(ctx.outputLatency||ctx.baseLatency||0,0,.3):0},
 // Position in the song, in seconds, that is heard at audio time t; and the reverse.
 posAt(t){return this.from+(t-this.anchor)*this.rate},timeAt(pos){return this.anchor+(pos-this.from)/this.rate},
 start(beat=0){this.stop(0);this.pos=beat*this.beatLen;this.on=true;this.rate=1;this.want=null;this.live=false;this.end=Infinity},
 begin(){ // sound became available: start the track where the game's clock is
  if(!this.buf)return;this.vol=ctx.createGain();this.vol.connect(bus);this.anchor=ctx.currentTime+.06;this.from=this.pos+(.06+this.lag)*this.rate;this.live=true;this.next=Math.floor(this.from/this.loop);this.copy(this.next++,this.from%this.loop,this.anchor)
 },
 copy(i,skip,when){const s=ctx.createBufferSource();s.buffer=this.buf;s.playbackRate.value=this.rate;s.connect(this.vol);s.start(when,this.lead+skip);this.src.push(s);s.onended=()=>this.src=this.src.filter(q=>q!==s)},
 setRate(r){if(this.want===null&&Math.abs(r-this.rate)<.001)return;this.want=r},
 tick(dt){ // smooth clock: moves with the screen, steered by the audio clock
  if(!this.on)return
  this.pos+=dt*this.rate
  if(ctx?.state==='running'&&!this.demo){
   if(!this.live)return this.begin()
   const heard=this.posAt(ctx.currentTime-this.lag),off=heard-this.pos;if(ctx.currentTime>this.anchor)this.pos+=Math.abs(off)>.12?off:off*.08
   const at=this.timeAt(this.next*this.loop),soon=at-ctx.currentTime<.4
   if(this.want!==null&&!soon&&ctx.currentTime>this.anchor){const t=ctx.currentTime;this.from=this.posAt(t);this.anchor=t;this.rate=this.want;this.want=null;for(const s of this.src)s.playbackRate.setValueAtTime(this.rate,t)}
   if(soon&&this.next*this.loop<this.end)this.copy(this.next++,0,Math.max(at,ctx.currentTime))
  }else{this.live=false;if(this.want!==null){this.rate=this.want;this.want=null}}
 },
 get beat(){return this.pos/this.beatLen},
 // Audio time at which a sound must start to be heard exactly on a beat.
 when(beat){return this.live?Math.max(ctx.currentTime,this.timeAt(beat*this.beatLen)):ctx?ctx.currentTime:0},
 chord(beat){const c=this.meta.chords;return c[Math.floor(beat/4+.01)%c.length]},
 stop(fade=.4){this.on=false;this.live=false;const v=this.vol,s=this.src;this.src=[];this.vol=null;if(!v)return;try{v.gain.setValueAtTime(1,ctx.currentTime);v.gain.linearRampToValueAtTime(0,ctx.currentTime+fade+.02);s.forEach(x=>x.stop(ctx.currentTime+fade+.05))}catch{}}
}
