import {T} from './geometry.js';
import {makeScene} from './world.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

const view=document.querySelector('#view');
const spin=document.querySelector('#spin');
const home=document.querySelector('#home');
const azimuth=document.querySelector('#azimuth');
const zoom=document.querySelector('#zoom');
let renderer;
try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
}catch{
 document.querySelector('#failure').hidden=false;
 document.querySelector('footer').hidden=true;
 document.querySelector('.readout').hidden=true;
}

if(renderer){
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75));
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFShadowMap;
 renderer.shadowMap.autoUpdate=false;
 const canvas=renderer.domElement;
 canvas.tabIndex=0;
 canvas.setAttribute('aria-label','春日散步三维场景，拖动旋转，滚轮缩放');
 view.append(canvas);
 const scene=new T.Scene();
 const island=new T.Group();
 scene.add(island);
 const {movers}=makeScene(island,'walk');
 scene.add(new T.HemisphereLight('#fffaf3','#ebdbce',1.7));
 const sun=new T.DirectionalLight('#fff1dd',2.05);
 sun.position.set(-3.8,7.7,5.4);sun.castShadow=true;
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.012;sun.shadow.bias=-.00035;
 Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:25});
 scene.add(sun);
 const rim=new T.DirectionalLight('#e6f5ff',.75);
 rim.position.set(3,4,-4);scene.add(rim);

 const camera=new T.PerspectiveCamera(35,1,.05,150);
 const controls=new OrbitControls(camera,canvas);
 controls.target.set(0,1.14,0);
 controls.enablePan=false;
 controls.rotateSpeed=.84;controls.zoomSpeed=.86;controls.autoRotateSpeed=1.05;
 // OrbitControls wraps azimuth continuously. The two pole limits only avoid camera singularities.
 controls.minPolarAngle=.01;controls.maxPolarAngle=Math.PI-.01;
 controls.touches.TWO=T.TOUCH.DOLLY_ROTATE;
 let homeDistance=0;
 const offset=new T.Vector3();
 function resize(){
  const w=view.clientWidth,h=view.clientHeight;
  camera.aspect=w/h;camera.updateProjectionMatrix();
  const halfFov=Math.tan(T.MathUtils.degToRad(camera.fov*.5));
  const distance=Math.max(2.52/halfFov,4.40/(halfFov*camera.aspect))+1.15;
  if(homeDistance){
   offset.subVectors(camera.position,controls.target).multiplyScalar(distance/homeDistance);
   camera.position.copy(controls.target).add(offset);
  }else{
   camera.position.copy(controls.target).add(new T.Vector3(0,.19,1).normalize().multiplyScalar(distance));
  }
  homeDistance=distance;controls.minDistance=2.35;controls.maxDistance=distance*2.7;
  renderer.setSize(w,h,false);controls.update();readout();
 }
 function readout(){
  azimuth.textContent=((Math.round(T.MathUtils.radToDeg(controls.getAzimuthalAngle()))%360+360)%360)+'°';
  zoom.textContent=Math.round(homeDistance/controls.getDistance()*100)+'%';
 }
 function auto(on){controls.autoRotate=on;spin.setAttribute('aria-pressed',String(on))}
 spin.onclick=()=>auto(!controls.autoRotate);
 controls.addEventListener('start',()=>auto(false));
 home.onclick=()=>{
  auto(false);camera.position.copy(controls.target).add(offset.set(0,.19,1).normalize().multiplyScalar(homeDistance));
  controls.update();
 };
 controls.addEventListener('change',readout);
 resize();new ResizeObserver(resize).observe(view);
 let last=0,clock=0,lastShadow=-1;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 renderer.setAnimationLoop(now=>{
  if(document.hidden){last=0;return}
  const dt=last?Math.min((now-last)/1000,.12):0;
  last=now;clock+=dt;
  if(!reduced.matches)for(const move of movers)move(clock);
  if(clock-lastShadow>.22){renderer.shadowMap.needsUpdate=true;lastShadow=clock}
  controls.update(dt);renderer.render(scene,camera);
 });
}
