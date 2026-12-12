import {smooth} from './chase.mjs';
export const ROSTER_KEY='canopyrun-roster-1';
export const RUNNERS={
 scout:{name:'Pahadi Scout',role:'THE RIDGE RUNNER',detail:'A wool cap, a coil of rope, and an easy mountain stride.',gear:'Wool cap · Rope pack',challenge:'Available from the start.',colors:[0x8d483c,0x535c48,0x584335,0xc39960,0xe0ad69],motion:{lean:.95,drive:.91,width:.19,counter:.92}},
 hunter:{name:'Relic Hunter',role:'THE LANTERN KEEPER',detail:'A tailored field coat, broad-brimmed hat, and a swinging brass lantern.',gear:'Field coat · Brass lantern',challenge:'Finish a run’s hidden shortcut.',colors:[0x37677c,0x285154,0x51415d,0xc59b66,0xc68135],motion:{lean:1.12,drive:.87,width:.15,counter:1.13}},
 escapee:{name:'Temple Escapee',role:'THE MASKED RUNNER',detail:'A carved jade-toned stone mask, wrapped bracers, and a torn sash.',gear:'Stone mask · Cloth bracers',challenge:'Cross the underground temple without stumbling.',colors:[0x593f6c,0x353946,0x3b494d,0x7bb5a1,0x9ad6ba],motion:{lean:1.38,drive:1.16,width:.25,counter:1.25}}
};
export function normalizeRoster(raw){
 let v;
 try{v=typeof raw==='string'?JSON.parse(raw):raw;}catch{}
 const unlocked=['scout',...['hunter','escapee'].filter(id=>Array.isArray(v?.unlocked)&&v.unlocked.includes(id))];
 return {unlocked,equipped:unlocked.includes(v?.equipped)?v.equipped:'scout'};
}
export function awardRunners(profile,events){
 const awards=[];
 for(const [event,id] of [['bonus','hunter'],['cave-clean','escapee']]){
  if(events.includes(event)&&!profile.unlocked.includes(id)){profile.unlocked.push(id);awards.push(id);}
 }
 return awards;
}
export function landingPose(elapsed){
 if(elapsed<0||elapsed>=.32)return 0;
 return elapsed<.072?smooth(elapsed/.072):1-smooth((elapsed-.072)/.248);
}
export function shoulderCheck(time,gap){
 if(gap>3.5)return 0;
 const phase=((time%2.8)+2.8)%2.8;
 return phase<.72?Math.sin(phase/.72*Math.PI)*(.78+.26*smooth((3.5-gap)/2.1)):0;
}
export function groundedTakeoff(jump){
 const elapsed=.86-jump;
 return jump>0&&elapsed<.17?Math.sin(Math.PI*elapsed/.17)*.70:0;
}
