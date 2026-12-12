import {worldAt,sectionAt} from './course.mjs';
import {introDistance,smooth,INTRO} from './chase.mjs';
import {WORLD} from './route.mjs';

export const SOUND_KEY='canopyrun-sound-v1';
const EPS=.0001, clip=(n,a,b)=>Math.max(a,Math.min(b,n));
const hz=n=>440*2**((n-69)/12);
const rng=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
export function strikeIndex(distance,step=1){return Math.floor(distance*.407/Math.PI*step);}
export function createMixer(ctx){
 const random=rng(2820514), sr=ctx.sampleRate, mix=ctx.createGain(), master=ctx.createGain(), wet=ctx.createGain(), room=ctx.createConvolver(), limiter=ctx.createDynamicsCompressor();
 limiter.threshold.value=-14;limiter.knee.value=12;limiter.ratio.value=5;limiter.attack.value=.007;limiter.release.value=.17;
 master.gain.value=0;
 wet.gain.value=.05;
 mix.connect(limiter);mix.connect(room);room.connect(wet).connect(limiter);limiter.connect(master).connect(ctx.destination);
 const grain=ctx.createBuffer(1,sr*4,sr), ir=ctx.createBuffer(2,Math.floor(sr*1.38),sr);
 const samples=grain.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=random()*2-1;
 for(let c=0;c<2;c++){
  const v=ir.getChannelData(c), sp=Math.floor(sr*(c?.049:.034));
  for(let i=sp;i<v.length;i++){const phase=(i-sp)/(v.length-sp);v[i]=(random()*2-1)*Math.pow(1-phase,4)*.47;}
  for(const [t,p] of [[.057,.71],[.103,-.47],[.161,.31],[.22,-.20],[.31,.13]])v[Math.floor(sr*(t+c*.012))]+=p;
 }
 room.buffer=ir;
 const gain=(value)=>{const g=ctx.createGain();g.gain.value=value;return g;};
 function filter(type,f,q=.75){
  const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b;
 }
 function link(src,nodes,p){
  let destination=mix;
  if(p&&typeof ctx.createStereoPanner==='function'){const pan=ctx.createStereoPanner();pan.pan.value=clip(p,-1,1);nodes.push(pan);}
  let now=src;
  for(const n of [...nodes,destination]){now.connect(n);now=n;}
  src.onended=()=>{src.disconnect();for(const n of nodes)n.disconnect();};
 }
 function env(a,t,vol,d,attack=.008,hold=.22){
  const g=a.gain;g.setValueAtTime(EPS,t);
  g.exponentialRampToValueAtTime(Math.max(vol,EPS),t+Math.min(attack,d*.25));
  g.exponentialRampToValueAtTime(Math.max(vol*hold,EPS),t+d*.63);
  g.exponentialRampToValueAtTime(EPS,t+d);
 }
 function note(t,start,end,d,v,type='sine',p=0,shape={}){
  const o=ctx.createOscillator(), g=gain(0);o.type=type;
  o.frequency.setValueAtTime(Math.max(20,start),t);
  if(shape.bend){
   o.frequency.exponentialRampToValueAtTime(Math.max(20,start*shape.bend),t+d*.42);
  }
  o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+d);
  env(g,t,v,d,shape.attack??.010,shape.hold??.23);
  link(o,[g],p);o.start(t);o.stop(t+d+.015);
 }
 function brush(t,f,d,v,p=0,q=.95,type='bandpass',attack=.012){
  const s=ctx.createBufferSource(), b=filter(type,f,q), g=gain(0);
  s.buffer=grain;s.playbackRate.value=.87+random()*.26;
  env(g,t,v,d,attack,.32);link(s,[b,g],p);
  s.start(t,random()*2.1);s.stop(t+d+.02);
 }
 function wind(){
  const s=ctx.createBufferSource(), b=filter('bandpass',480,.57), g=gain(0);
  const low=filter('lowpass',960);s.loop=true;s.buffer=grain;
  s.connect(b).connect(low).connect(g).connect(mix);s.start();
  return {g,b,low};
 }
 const bed=wind();let current=null;
 function scene(mode,{muted=false,visible=true,section='jungle',danger=0}={}){
  const lit=visible&&!muted, active=mode==='running'||mode==='intro', key=[lit,mode,section,Math.round(danger*5)].join(':');
  if(current===key)return;current=key;
  const t=ctx.currentTime;
  master.gain.setTargetAtTime(lit&&mode!=='paused'?.67:0,t,.021);
  wet.gain.setTargetAtTime(section==='cave'?.32:section==='bridge'?.085:.055,t,.17);
  bed.g.gain.setTargetAtTime(!active?0:section==='cave'?.077:section==='bridge'?.12:.095,t,.17);
  bed.b.frequency.setTargetAtTime(section==='cave'?195:section==='bridge'?520:620,t,.17);
  bed.low.frequency.setTargetAtTime(section==='cave'?570:1350+danger*1050,t,.23);
 }
 function foot(t,section,p,heavy=false){
  const velocity=(heavy?.21:.101)*(.83+random()*.34);
  if(section==='bridge'){
   note(t,heavy?112:153,heavy?56:89,.135,velocity,'triangle',p);
   brush(t+.006,880,.13,velocity*.95,p,1.9);
   if(random()>.49)brush(t+.031,1470,.105,velocity*.54,p,1.7);
  }else{
   note(t,heavy?88:126,heavy?37:58,.12,velocity,'sine',p);
   brush(t+.001,section==='cave'?1800:980,.145,velocity*.95,p,section==='cave'?1.2:.76);
   brush(t+.026,section==='cave'?3400:2450,.096,velocity*.24,p,1.17);
  }
 }
 function growl(t,close=1,p=-.29){
  // Separate pulses, inharmonic partials and a filtered breath make the low voice.
  for(let i=0;i<5;i++){
   const at=t+i*.084, pitch=(64-i*4)*(1+random()*.09);
   note(at,pitch,pitch*.79,.175,(.13-i*.014)*close,'sawtooth',p,{bend:1.15,attack:.031,hold:.44});
   note(at,pitch*1.63,pitch*1.32,.15,.046*close,'triangle',p,{attack:.025});
  }
  brush(t+.014,400,.51,.23*close,p,1.9,'lowpass',.054);
  brush(t+.20,840,.29,.09*close,p,1.7);
 }
 function pluck(t,nn,v,d=.30,p=0){
  const f=hz(nn);
  note(t,f,f*.996,d,v,'sine',p);
  note(t+.003,f*2.002,f*1.996,d*.71,v*.33,'sine',p);
  note(t+.005,f*3.014,f*2.998,d*.38,v*.19,'triangle',p);
 }
 function drum(t,i,danger){
  if(i%4===0||danger>.46&&i%4===2){
   note(t,114-(i%8)*4,47,.21,.088+danger*.047,'sine',-.07);
   brush(t,360,.11,.078+danger*.03,.12,.85);
  }else if(i%2===1){
   note(t,275,108,.12,.041+danger*.047,'triangle',i%4===1?-.19:.22);
   brush(t+.018,1850,.115,.039+danger*.034,.16,1.36);
  }
  if(i%8===0)pluck(t+.055,[45,48,50,43][Math.floor(i/8)%4],.07,.52,-.21);
 }
 function habitat(t,section,danger){
  if(section==='cave'){
   const f=1150+random()*630,p=random()*1.06-.53;
   note(t,f*1.27,f,.075,.09,'sine',p,{bend:1.54});
   note(t+.004,f*.54,f*.83,.105,.043,'sine',p);
   brush(t+.012,2700,.08,.047,p,2.2);
  }else if(section==='bridge'){
   brush(t,1300,.20,.11,.51,2.8,'bandpass',.026);
   note(t,207,96,.29,.075,'triangle',.34,{bend:1.11,attack:.034});
  }else if(danger<.6){
   const f=1430+random()*800,p=random()*1.35-.68;
   for(let i=0;i<2+(random()>.55?1:0);i++)note(t+i*.084,f+i*190,f*.80,.092,.039,'sine',p,{bend:1.24,attack:.014});
  }else brush(t,580,.17,.065,-.29);
 }
 function event(kind,{section='jungle',pan=0}={}){
  const t=ctx.currentTime+.012;
  switch(kind){
   case 'foot':foot(t,section,pan);break;
   case 'heavy':foot(t,section,pan,true);break;
   case 'guard':growl(t,.54,pan||-.32);break;
   case 'coin':pluck(t,81,.115,.16,pan);pluck(t+.050,88,.078,.24,pan);break;
   case 'bonus':[74,81,86,90].forEach((n,i)=>pluck(t+i*.072,n,.11,.43,.18));break;
   case 'unlocked':[69,74,78,81,86].forEach((n,i)=>pluck(t+i*.078,n,.085,.35,.17));break;
   case 'chase':growl(t,.92);drum(t,0,.85);break;
   case 'start':pluck(t,57,.12,.31);pluck(t+.105,64,.078,.31);break;
   case 'jump':brush(t,1240,.23,.12,pan,.74,'bandpass',.045);note(t,157,309,.17,.058,'sine',pan);break;
   case 'slide':brush(t,section==='bridge'?850:1830,.34,.17,pan,.88,'bandpass',.022);break;
   case 'land':foot(t,section,pan,true);brush(t+.04,1120,.18,.089,pan,.81);break;
   case 'turn':brush(t,1240,.25,.12,pan,1.26,'bandpass',.055);break;
   case 'stumble':foot(t,section,pan,true);brush(t+.034,720,.21,.21,pan);growl(t+.13,.56,-.41);break;
   case 'bridge-leap':
    habitat(t,'bridge',.6);brush(t,950,.24,.25,0,1.5);brush(t+.12,1730,.29,.17,.23);note(t,196,80,.25,.09,'triangle',-.20);break;
   case 'bridge-fall':
    for(let i=0;i<5;i++){brush(t+i*.087,1060-i*120,.20+i*.031,.26-i*.031,(i-2)*.18,1.28);note(t+i*.085,188-i*18,82-i*8,.21,.102-i*.014,'triangle');}
    note(t+.38,72,33,.63,.24,'sine');brush(t+.45,380,.44,.22,0,.72,'lowpass');break;
   case 'caught':growl(t,1.02,-.32);note(t+.06,75,38,.55,.202,'triangle');brush(t,880,.31,.23,-.16);break;
   case 'crash':note(t,98,40,.58,.23,'triangle');brush(t,680,.36,.28,0,1.21);brush(t+.10,320,.51,.17,0,.70,'lowpass');break;
   default:break;
  }
 }
 return {scene,event,drum,habitat};
}
export function createGameSound(button,stage){
 let enabled=true,mixer=null,ctx=null,pending=null,hero=-1,beast=-1,lastLand=-1,musicAt=0,step=0,nextAir=0,roarAt=2.9,lastMode='menu';
 let settings={mode:'menu',visible:true,section:'jungle',danger:0};
 try{enabled=localStorage.getItem(SOUND_KEY)!=='off';}catch{}
 const label=()=>{button.setAttribute('aria-pressed',String(enabled));button.setAttribute('aria-label',enabled?'Mute sound':'Turn sound on');button.title=enabled?'Mute sound (M)':'Turn sound on (M)';};
 const apply=()=>{
  mixer?.scene(settings.mode,{...settings,muted:!enabled});
  const status=!enabled?'muted':!ctx?'ready':ctx.state==='running'?(settings.mode==='paused'||!settings.visible?'paused':'on'):'ready';
  if(stage.dataset.audio!==status)stage.dataset.audio=status;
 };
 function prime(){
  if(!enabled)return;
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Audio){stage.dataset.audio='unavailable';return;}
  try{
   if(!ctx){ctx=new Audio();mixer=createMixer(ctx);ctx.onstatechange=apply;apply();}
   if(ctx.state!=='running'&&!pending){pending=ctx.resume().then(apply,()=>{}).finally(()=>{pending=null;});}
  }catch{stage.dataset.audio='unavailable';}
 }
 function play(kind,details={}){
  if(!enabled||ctx?.state!=='running'||!mixer||!settings.visible)return;
  mixer.event(kind,{section:settings.section,...details});
 }
 function toggle(){
  enabled=!enabled;
  try{localStorage.setItem(SOUND_KEY,enabled?'on':'off');}catch{}
  label();apply();
  if(enabled){prime();if(ctx?.state==='running')play('coin');}
 }
 function reset(){hero=-1;beast=-1;musicAt=0;step=0;nextAir=1.3;roarAt=2.9;lastLand=-1;}
 function mode(change,visible=!document.hidden){settings.mode=change;settings.visible=visible;apply();}
 function frame(run,phase,introTime=0){
  const active=phase==='running'||phase==='intro';
  const routeDistance=phase==='intro'?introDistance(introTime):run.meters+introDistance(INTRO);
  const section=active?sectionAt(worldAt(run.meters)):'jungle', danger=phase==='intro'?smooth(introTime/1.6):clip((4.8-run.gapVisual)/3.55,0,1);
  settings={mode:phase,section,danger,visible:!document.hidden};
  apply();
  if(phase!==lastMode){if(phase==='running'&&lastMode==='intro'){musicAt=0;nextAir=1.7;roarAt=2.9;}lastMode=phase;}
  if(!enabled||ctx?.state!=='running'||!active||!settings.visible)return;
  const age=phase==='intro'?introTime:run.time;
  const g=phase==='intro'?2.9:run.gapVisual;
  const footstep=strikeIndex(routeDistance), follow=strikeIndex(routeDistance-g/WORLD,.84);
  if(footstep!==hero){hero=footstep;if(!run.jump&&!run.slide&&run.bridgeLeap<0)play('foot',{pan:clip(run.visualLane*.23+(hero%2?.095:-.095),-.52,.52)});}
  if(follow!==beast){
   beast=follow;
   if(phase!=='intro'||introTime>1.10){
    const behind=phase==='intro'?'jungle':sectionAt(worldAt(run.meters)-g);
    if(danger>.23||beast%2===0)play('heavy',{section:behind,pan:-.44});
   }
  }
  if(run.landAt>=0&&run.landAt!==lastLand&&phase==='running'){
   lastLand=run.landAt;play('land',{pan:run.landLane*.23});
  }
  const t=ctx.currentTime+.012;
  if(age>=musicAt){mixer.drum(t,step++,danger);musicAt=age+clip(.31-(run.speed-38)*.002-danger*.054,.15,.31);}
  if(age>=nextAir){mixer.habitat(t,section,danger);nextAir=age+(section==='bridge'?.47:section==='cave'?1.20:2.03)+(step%4)*.13;}
  if(phase==='running'&&age>=roarAt){if(danger>.39)play('guard',{pan:-.28});roarAt=age+(danger>.39?2.45:1.1);}
 }
 button.onclick=toggle;label();apply();
 return {prime,play,frame,toggle,mode,reset};
}
