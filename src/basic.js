import {T,group,shadow} from './geometry.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {character} from './characters.js';
import {bearMotion} from './bear-motion.js';
import {plushCoat} from './plush.js';
const plush=document.documentElement.dataset.finish==='plush';
const canvas=document.querySelector('canvas'), area=document.querySelector('main'), buttons=[...document.querySelectorAll('[data-angle]')];
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true})}catch{document.querySelector('#error').hidden=false}
if(renderer){
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0,0);
 const scene=new T.Scene(), pair=group(scene);
 const bears=[-1,1].map(side=>{
  const white=side<0, blink={value:1}, x=1.075*side;
  const model=character(pair,white,{mood:white?'smile':'open',tilt:white?0:-.023,standingBody:true,blink,beadEyes:plush});
  const setEyes=plush?plushCoat(model):null;
  model.root.position.set(x,0,white?.035:-.035);
  const {x:width,z:depth}=model.body.scale;
  const patches=[shadow(scene,x,-.07,1.03*width,.58*depth,.17,-.045)];
  for(const k of [-1,1])patches.push(shadow(scene,x+.365*k*width,.055*depth,.323*width,.30*depth,.24,-.042));
  const motion=bearMotion(model,blink,patches,side);
  return {...motion,update(t){motion.update(t);setEyes?.(blink.value)}};
 });
 const sky=new T.HemisphereLight('#ffffff','#eee9e7',2.18);scene.add(sky);
 const key=new T.DirectionalLight('#fff9f1',1.60);key.position.set(-3.9,6,4.8);scene.add(key);
 const bounce=new T.DirectionalLight('#e7f5ff',.74);bounce.position.set(3,3,-3);scene.add(bounce);
 const fill=new T.DirectionalLight(0xfff8f3,.43);fill.position.set(1,-.4,4);scene.add(fill);
 const camera=new T.OrthographicCamera(-3,3,2,-2,.01,70);
 const controls=new OrbitControls(camera,canvas);controls.enablePan=false;controls.enableDamping=false;
 controls.minPolarAngle=.08;controls.maxPolarAngle=Math.PI*.53;controls.minZoom=.65;controls.maxZoom=2.3;
 const draw=()=>renderer.render(scene,camera);
 controls.addEventListener('change',draw);
 function fit(){const w=area.clientWidth,h=area.clientHeight,r=w/h;
  const half=Math.max(1.93,2.58/r);Object.assign(camera,{left:-half*r,right:half*r,top:half,bottom:-half});
  camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw()}
 function angle(name){
  const angles={front:[0,.029],quarter:[.58,.116],back:[Math.PI,.089]};
  const [az,el]=angles[name];controls.target.set(0,1.49,0);camera.position.set(9*Math.sin(az)*Math.cos(el),1.49+9*Math.sin(el),9*Math.cos(az)*Math.cos(el));camera.zoom=1;camera.updateProjectionMatrix();controls.update();draw();
  buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.angle===name)));
 }
 buttons.forEach(btn=>btn.onclick=()=>angle(btn.dataset.angle));
 controls.addEventListener('change',()=>buttons.forEach(btn=>btn.setAttribute('aria-pressed','false')));
 angle('front');new ResizeObserver(fit).observe(area);fit();
 const pause=document.querySelector('#pause'), hop=document.querySelector('#hop');
 const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
 let playing=!motionPreference.matches, elapsed=0, previousFrame=null, frameId=0;
 function frame(now){
  if(previousFrame!==null)elapsed+=(now-previousFrame)/1000;
  previousFrame=now;
  for(const bear of bears)bear.update(elapsed);
  draw();
  frameId=requestAnimationFrame(frame);
 }
 function syncPlayback(){
  cancelAnimationFrame(frameId);previousFrame=null;
  if(playing&&!document.hidden)frameId=requestAnimationFrame(frame);
  pause.textContent=playing?'暂停动作':'播放动作';
  hop.disabled=!playing;
 }
 pause.onclick=()=>{playing=!playing;syncPlayback()};
 hop.onclick=()=>{bears[0].hop(elapsed);bears[1].hop(elapsed+.13)};
 document.addEventListener('visibilitychange',syncPlayback);
 motionPreference.addEventListener('change',e=>{playing=!e.matches;syncPlayback()});
 syncPlayback();

 const ray=new T.Raycaster(), pointer=new T.Vector2();
 let tap=null;
 canvas.addEventListener('pointerdown',e=>{
  tap=e.isPrimary&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;
 });
 canvas.addEventListener('pointermove',e=>{
  if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>6)tap=null;
 });
 canvas.addEventListener('pointercancel',()=>{tap=null});
 canvas.addEventListener('pointerup',e=>{
  const valid=tap?.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=6;
  tap=null;
  if(!valid||!playing)return;
  const r=canvas.getBoundingClientRect();
  pointer.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
  ray.setFromCamera(pointer,camera);
  const hit=ray.intersectObject(pair,true)[0];
  if(!hit)return;
  let owner=hit.object;
  while(owner.parent!==pair)owner=owner.parent;
  bears.find(bear=>bear.root===owner)?.wave(elapsed);
 });
 document.querySelector('#save').onclick=()=>{
 const temp=document.createElement('canvas');temp.width=canvas.width;temp.height=canvas.height;const g=temp.getContext('2d'),grad=g.createLinearGradient(0,0,0,temp.height);
 grad.addColorStop(0,'#f7f0e5');grad.addColorStop(1,'#e9ddc9');g.fillStyle=grad;g.fillRect(0,0,temp.width,temp.height);draw();g.drawImage(canvas,0,0);
 temp.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=plush?'一二布布-短绒毛版.png':'一二布布-基础造型.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)},'image/png');
 };
}
