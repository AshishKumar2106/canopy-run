import {clamp,smooth,solveLeg} from './chase.mjs';
const TAU=2*Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const cycle=q=>q-Math.floor(q);
function contact(phase,offset,duty,lead,trail,height){
 const v=cycle(phase/TAU+offset), planted=v<duty;
 const u=planted?v/duty:(v-duty)/(1-duty);
 return {v,u,planted,forward:planted?mix(lead,trail,u):mix(trail,lead,smooth(u)),
  lift:planted?0:Math.pow(Math.sin(Math.PI*u),1.4)*height};
}
export function humanStride(phase,side,pace){
 const reach=mix(.30,.44,clamp(pace));
 const foot=contact(phase,side>0?.5:0,.46,reach,-reach,mix(.23,.31,clamp(pace)));
 const hand=contact(phase,side>0?.61:.11,.46,.86,-.68,.0);
 return {foot,arm:-.15-hand.forward,elbow:-1.04-.21*hand.forward,
  toe:foot.planted?0:Math.sin(foot.u*Math.PI)*.29*(1-2*foot.u)};
}
export function knuckleStride(phase,side,front){
 const offset=(side>0?.44:0)+(front?0:.24);
 return front?contact(phase,offset,.46,1.04,.20,.47):contact(phase,offset,.39,-.16,-.88,.29);
}
// Negative bend uses an elbow behind the wrist instead of a knee ahead of the ankle.
export function limbAngles(forward,down,a,b,backBend=false){
 if(!backBend)return solveLeg(forward,down,a,b);
 const {hip,knee}=solveLeg(-forward,down,a,b);
 return {hip:-hip,knee:-knee};
}
