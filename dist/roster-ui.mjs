import {ROSTER_KEY,RUNNERS,normalizeRoster,awardRunners} from './runners.mjs';
const $=id=>document.getElementById(id);
export function makeWardrobe(onOpen){
 let profile=normalizeRoster(null),open=false,preview='scout',timer;
 try{profile=normalizeRoster(localStorage.getItem(ROSTER_KEY));}catch{}
 const buttons=Array.from(document.querySelectorAll('[data-runner]'));
 const save=()=>{try{localStorage.setItem(ROSTER_KEY,JSON.stringify(profile));}catch{}};
 function refresh(){
  $('equipped-runner').textContent=RUNNERS[profile.equipped].name;
  if(!open)return;
  const r=RUNNERS[preview], unlocked=profile.unlocked.includes(preview), equipped=profile.equipped===preview;
  for(const b of buttons){
   const id=b.dataset.runner;
   b.setAttribute('aria-pressed',String(id===preview));
   b.querySelector('small').textContent=id===profile.equipped?'EQUIPPED':profile.unlocked.includes(id)?'UNLOCKED':'LOCKED · PREVIEW';
  }
  $('runner-role').textContent=r.role+' · '+r.gear;
  $('runner-desc').textContent=r.detail;
  $('runner-rule').textContent=unlocked?'Ready to run.':r.challenge;
  $('equip-runner').textContent=equipped?'Equipped':unlocked?'Equip runner':'Locked';
  $('equip-runner').disabled=equipped||!unlocked;
 }
 function setOpen(value){
   open=value;
   $('roster').hidden=!open;$('main-menu').hidden=open;
   $('overlay').dataset.roster=String(open);
   if(open){
    preview=profile.equipped;
    $('unlock-toast').hidden=true;
   }
   refresh();onOpen(open);
   if(open)buttons.find(b=>b.dataset.runner===preview).focus({preventScroll:true});
   else $('wardrobe').focus({preventScroll:true});
 }
 $('wardrobe').disabled=false;
 $('wardrobe').onclick=()=>setOpen(true);
 $('close-roster').onclick=()=>setOpen(false);
 $('equip-runner').onclick=()=>{
  if(!profile.unlocked.includes(preview))return;
  profile.equipped=preview;save();setOpen(false);
 };
 for(const b of buttons)b.onclick=()=>{preview=b.dataset.runner;refresh();};
 refresh();
 return {
  get open(){return open;},get preview(){return preview;},get equipped(){return profile.equipped;},
  close(){if(open)setOpen(false);},
  award(events){
   const awards=awardRunners(profile,events);
   if(!awards.length)return awards;
   save();refresh();clearTimeout(timer);
   $('unlock-name').textContent=awards.map(id=>RUNNERS[id].name).join(' + ');
   $('unlock-toast').hidden=false;
   timer=setTimeout(()=>$('unlock-toast').hidden=true,3900);return awards;
  }
 };
}
