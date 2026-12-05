import {T} from './geometry.js';

const ease=T.MathUtils.smoothstep;

// These offsets are relative to the sculpted resting pose, so pausing or replaying
// a gesture never accumulates translations or changes the distance between feet.
export function bearMotion(model,blink,shadows,side){
 const {root,head,shoulders}=model;
 const wavingArm=shoulders[side<0?0:1];
 const otherArm=shoulders[side<0?1:0];
 const armRest=wavingArm.rotation.clone(), otherRest=otherArm.rotation.z;
 const restTilt=head.rotation.z;
 const shadowOpacity=shadows.map(patch=>patch.material.opacity);
 const phase=side<0?0:1.85;
 let waveStart=side<0?.55:2.25, jumpStart=-Infinity;
 function wave(t){if(t>=waveStart+1.65||t<waveStart)waveStart=t}
 function hop(t){if(t>=jumpStart+1.12||t<jumpStart)jumpStart=t}
 function update(t){
  const breath=Math.sin(t*(side<0?1.9:1.67)+phase);
  const waveAge=t-waveStart;
  const greeting=ease(waveAge,0,.28)*(1-ease(waveAge,1.25,1.65));
  const jumpAge=t-jumpStart;
  let rise=0,squash=0;
  if(jumpAge>=0&&jumpAge<1.12){
   const takeoff=.23, landing=.80;
   const air=T.MathUtils.clamp((jumpAge-takeoff)/(landing-takeoff),0,1);
   rise=4*air*(1-air);
   const prep=ease(jumpAge,0,.15)*(1-ease(jumpAge,.15,takeoff));
   const settle=ease(jumpAge,.75,.86)*(1-ease(jumpAge,.86,1.12));
   squash=.14*prep+.11*settle-.062*rise;
  }
  root.position.y=.44*rise;
  root.scale.set(1+.45*squash-.003*breath,1-squash+.009*breath,1+.32*squash+.006*breath);
  const glance=(1+Math.cos((t+phase)*.71))**5/32;
  head.rotation.y=-side*.13*glance;
  head.rotation.x=.026*Math.sin(t*1.53+phase)-.066*rise;
  head.rotation.z=restTilt+.023*Math.sin(t*1.21+phase)-side*.060*greeting;
  const sway=.032*Math.sin(t*1.65+phase);
  wavingArm.rotation.z=armRest.z+side*(sway+greeting*(1.40+.26*Math.sin(waveAge*13))+.48*rise);
  wavingArm.rotation.x=T.MathUtils.lerp(armRest.x,-.84,greeting);
  otherArm.rotation.z=otherRest-side*(sway+.48*rise);
  const cycle=(t+(side<0?.4:2.1))%(side<0?3.95:4.63);
  blink.value=1-ease(cycle,0,.092)*(1-ease(cycle,.12,.25));
  shadows.forEach((patch,i)=>{
   patch.material.opacity=shadowOpacity[i]*(1-(i===0?.28:.88)*rise);
   patch.scale.setScalar(1+(i===0?.16:.05)*rise);
  });
 }
 return {root,update,wave,hop};
}
