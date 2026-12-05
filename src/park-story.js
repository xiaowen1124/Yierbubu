import {T,group,shadow,mesh,ball} from './geometry.js';
import {character} from './characters.js';
import {plushCoat} from './plush.js';
import {trail} from './meadow.js';

export const duration=40;
const tau=2*Math.PI;
const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
const gate=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));
// Integral of smoothstep gives a distance curve with a continuous speed at stops and starts.
function rampArea(t,a,b){
 if(t<=a)return 0;
 if(t>=b)return t-(a+b)*.5;
 const u=(t-a)/(b-a);
 return (b-a)*u*u*u*(1-u/2);
}
export function travel(t){
 const distance=t-rampArea(t,8.5,11.5)+rampArea(t,22,25);
 return {u:distance/26.5,speed:1-smooth(t,8.5,11.5)+smooth(t,22,25)};
}

function shoulderStrap(body,prop){
 const cords=[-1,1].map(side=>{
  const points=Array.from({length:6},()=>new T.Vector3());
  const bars=Array.from({length:5},()=>mesh(body,new T.CylinderGeometry(.026,.026,1,8),'#ead8bb'));
  return {side,points,bars};
 });
 const direction=new T.Vector3(),up=new T.Vector3(0,1,0);
 return lift=>{
  for(const {side,points,bars} of cords){
   const start=points[0].set(side*.43,1.025,.16);
   const end=points[5].copy(prop.position);end.x+=side*.235;end.y+=.09;
   for(let i=1;i<5;i++){
    const f=i/5,curve=Math.sin(f*Math.PI);
    points[i].lerpVectors(start,end,f);
    points[i].x+=side*.05*curve;
    points[i].z+=.20*curve;points[i].y-=(.035+.20*lift)*curve;
   }
   bars.forEach((bar,i)=>{
    const a=points[i],b=points[i+1];direction.subVectors(b,a);
    bar.position.addVectors(a,b).multiplyScalar(.5);bar.scale.y=direction.length()+.015;
    bar.quaternion.setFromUnitVectors(up,direction.normalize());
   });
  }
 };
}
export function parkStory(scene){
 const actors=[-1,1].map(side=>{
  const white=side<0;
  const model=character(scene,white,{style:'walk',movingCamera:true,beadEyes:true,mood:white?'open':'smile'});
  const eyes=plushCoat(model);
  const contact=shadow(scene,0,0,.86,.56,.25,.008);
  return {...model,side,eyes,contact};
 });
 const cameraProp=actors[1].cameraProp;
 const strap=shoulderStrap(actors[1].body,cameraProp);
 const lamp=ball(cameraProp,new T.MeshBasicMaterial({color:'#fff8d3'}),-.178,.096,.118,.064,.04,.018);
 const rayMaterial=new T.MeshBasicMaterial({color:'#fff1b4'});
 const rays=group(cameraProp,-.178,.096,.13);
 for(let i=0;i<7;i++){
  const a=i*tau/7,ray=ball(rays,rayMaterial,.14*Math.sin(a),.14*Math.cos(a),0,.013,.054,.008);ray.rotation.z=-a;
 }
 const target=new T.Vector3(),down=new T.Vector3(0,-1,0),grip=new T.Quaternion(),walkQ=new T.Quaternion(),walkRot=new T.Euler();
 const center=new T.Vector3(),point=new T.Vector3(),tangent=new T.Vector3();
 return {
  center,
  update(t){
   const {u,speed}=travel(t);
   trail.getPointAt(u%1,point);trail.getTangentAt(u%1,tangent);
   center.set(point.x,1.29,point.z);
   const yaw=Math.atan2(tangent.x,tangent.z);
   const turn=gate(t,9.65,12.7,21.2,24.5),lift=gate(t,12.8,15.7,19.3,21.5);
   const wave=gate(t,13.0,14.7,19.1,20.8);
   const flash=gate(t,17.05,17.13,17.2,17.52);
   cameraProp.position.set(.035*lift,.46+.69*lift,.548+.135*lift);
   cameraProp.rotation.set(-.045*lift,0,-.045+.045*lift);
   strap(lift);rays.visible=flash>.001;rays.scale.setScalar(.4+flash);lamp.visible=flash>.05;
   for(const actor of actors){
    const {side,root,head,body,feet,shoulders,eyes,contact}=actor;
    const gait=tau*28*u+(side>0?.85:0);
    const sway=Math.sin(gait),bounce=(1-Math.cos(gait*2))*.5;
    const sideOffset=side*(1.085+.27*turn);
    root.position.set(point.x+tangent.z*sideOffset,.025+speed*.045*bounce,point.z-tangent.x*sideOffset);
    root.rotation.y=yaw-side*turn*(side>0?1.57:1.37);
    contact.position.x=root.position.x;contact.position.z=root.position.z;contact.rotation.z=-root.rotation.y;
    body.rotation.z=.033*speed*sway;
    head.rotation.set(.017*Math.sin(t*tau/4)-.034*lift,side*.055*Math.sin(t*tau/8),.027*speed*sway+(side<0?.14:-.03)*wave);
    const blink=(t+(side<0?.7:1.85))%4;eyes(1-gate(blink,0,.09,.13,.26));
    for(let i=0;i<2;i++){
     const k=2*i-1,step=k*sway;
     feet[i].position.set(k*.365,.225+.107*Math.max(0,step)*speed,.045+.19*speed*Math.cos(gait)*k);
     feet[i].rotation.x=.04+.38*speed*step;
     const arm=shoulders[i];walkRot.set(-.19-.39*step*speed,0,k*(.22+.055*bounce*speed));
     if(side<0&&k<0){walkRot.z+=k*wave*(1.65+.20*Math.sin((t-14)*9));walkRot.x-=.40*wave}
     walkQ.setFromEuler(walkRot);arm.quaternion.copy(walkQ);
     if(side>0){
      target.copy(cameraProp.position);target.x+=k*.26;target.z-=.035;target.sub(arm.position).normalize();
      grip.setFromUnitVectors(down,target);arm.quaternion.slerp(grip,lift);
      arm.scale.y=1+.16*lift;
     }
    }
   }
   return t<9.65?'沿小径散步':t<12.8?'在花丛边停步':t<15.7?'举起相机':t<19.3?'给一二拍照':t<22?'放下相机':'继续散步';
  }
 };
}
