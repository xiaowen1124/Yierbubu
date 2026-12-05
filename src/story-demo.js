import {loadScore} from './story-music.js';
import {encodeStory} from './mp4-export.js';
import {T} from './geometry.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {meadow,trail} from './meadow.js';
import {parkStory,travel,duration} from './park-story.js';

const get=id=>document.getElementById(id);
const view=get('view'),play=get('play'),seek=get('seek');
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}
catch{document.querySelector('.error').hidden=false;document.querySelector('.player').hidden=true;document.querySelector('.export-tools').hidden=true}
if(renderer){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
 const canvas=renderer.domElement;canvas.setAttribute('aria-label','公园中的一二和布布，可拖动环视');view.append(canvas);
 const scene=new T.Scene();
 const weather=meadow(scene),story=parkStory(scene);
 scene.add(new T.HemisphereLight('#fffaf0','#e5d6bc',1.72));
 const sun=new T.DirectionalLight('#fff1d2',1.95);sun.position.set(-7,15,9);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-12,right:12,bottom:-12,top:12,near:.1,far:42});
 sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.00035;sun.shadow.normalBias=.02;scene.add(sun);
 const rim=new T.DirectionalLight('#e8f6ff',.62);rim.position.set(5,5,-7);scene.add(rim);
 const camera=new T.PerspectiveCamera(38,1,.075,150),controls=new OrbitControls(camera,canvas);
 controls.enablePan=false;controls.rotateSpeed=.85;controls.zoomSpeed=.84;controls.minDistance=2.75;
 controls.minPolarAngle=.09;controls.touches.TWO=T.TOUCH.DOLLY_ROTATE;
 let t=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,directed=true;
 const delta=new T.Vector3(),direction=new T.Vector3(),offset=new T.Vector3();
 let distance=8,dirty=true,last=null,lastShadow=-Infinity;
 function follow(){
  // The animated target follows both actors. A manual drag keeps its own direction and distance.
  if(directed){
   const {u}=travel(t);
   trail.getTangentAt(u%1,direction);
   const yaw=Math.atan2(direction.x,direction.z)+.32+.16*Math.cos(Math.PI*t/20);
   const pitch=.18+.07*(1-Math.cos(Math.PI*t/20))*.5;
   offset.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
   const dolly=1.20+.08*Math.cos(Math.PI*t/20);
   camera.position.copy(story.center).addScaledVector(offset,distance*dolly);
  }else{
   delta.subVectors(story.center,controls.target);camera.position.add(delta);
  }
  controls.target.copy(story.center);
  // Keep the lens above the ground at any allowed zoom distance.
  controls.maxPolarAngle=Math.acos(T.MathUtils.clamp((.20-story.center.y)/controls.getDistance(),-.96,.96));
  controls.update();
 }
 function pose(){
  get('label').textContent=story.update(t);weather(t);
  seek.value=String(t);get('time').textContent='0:'+String(Math.floor(t)).padStart(2,'0')+' / 0:40';
  follow();dirty=true;
 }
 const score=get('score'),music=get('music');
 let musicEnabled=false;
 function showMusic(enabled){
  musicEnabled=enabled;
  music.setAttribute('aria-pressed',String(enabled));
  music.textContent=enabled?'关闭音乐':'开启音乐';
 }
 function syncMusic(){
  if(!musicEnabled||!playing||document.hidden){score.pause();return}
  if(!score.src)loadScore(score);
  score.currentTime=t%duration;
  score.play().catch(error=>{
   if(error.name!=='AbortError'){showMusic(false);music.title='音乐未能播放，点击重试'}
  });
 }
 music.onclick=()=>{showMusic(!musicEnabled);syncMusic()};
 function setPlaying(value){playing=value;play.textContent=value?'暂停':'播放';last=null;syncMusic()}
 controls.addEventListener('start',()=>{directed=false});
 controls.addEventListener('change',()=>{dirty=true});
 play.onclick=()=>setPlaying(!playing);
 seek.oninput=()=>{t=Number(seek.value);last=null;lastShadow=-Infinity;syncMusic();pose()};
 get('restart').onclick=()=>{t=0;lastShadow=-Infinity;directed=true;setPlaying(true);pose()};
 get('reset').onclick=()=>{directed=true;follow();dirty=true};
 const stage=document.querySelector('main'),format=get('format'),options=get('options');
 const result=get('result'),download=get('download');
 let job=null,downloadUrl=null;
 const fullscreen=get('fullscreen');
 const nativeStage=()=>document.fullscreenElement||document.webkitFullscreenElement;
 function setViewingMode(active){
  stage.classList.toggle('scene-only',active);
  fullscreen.textContent=active?'退出全屏':'全屏观看';
  fullscreen.setAttribute('aria-pressed',String(active));
  resize();
 }
 function syncFullscreen(){setViewingMode(nativeStage()===stage)}
 document.addEventListener('fullscreenchange',syncFullscreen);
 document.addEventListener('webkitfullscreenchange',syncFullscreen);
 fullscreen.onclick=async()=>{
  if(stage.classList.contains('scene-only')){
   if(nativeStage()===stage){
    const exit=document.exitFullscreen||document.webkitExitFullscreen;
    await exit.call(document);
   }else setViewingMode(false);
   return;
  }
  const enter=stage.requestFullscreen||stage.webkitRequestFullscreen;
  if(enter){
   try{await enter.call(stage);return}catch{/* Use the full viewport when the host blocks native fullscreen. */}
  }
  setViewingMode(true);
 };
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!nativeStage()&&stage.classList.contains('scene-only'))setViewingMode(false);
 });
 function projection(w,h){
  camera.aspect=w/h;
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(Math.tan(T.MathUtils.degToRad(19)),.335/camera.aspect)));
  camera.updateProjectionMatrix();
  distance=Math.max(6.65,4.78/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2))*camera.aspect));
  controls.maxDistance=Math.max(18,distance*1.8);
 }
 function outputSize(){
  if(format.value==='window')return [stage.clientWidth,stage.clientHeight].map(n=>2*Math.round(n/2));
  if(format.value==='custom')return [get('width').valueAsNumber,get('height').valueAsNumber];
  return format.value.split('x').map(Number);
 }
 function resize(){
  if(job)return;
  const [w,h]=outputSize(),valid=[w,h].every(n=>Number.isInteger(n)&&n>=128&&n<=3840&&n%2===0)&&w*h<=3840*2160;
  get('dimensions').hidden=format.value!=='custom';
  get('encode').disabled=!valid;
  get('size-info').textContent=valid?w+' × '+h+' 像素 · 完整 40 秒 · 仅导出场景画面':'宽高须为 128 至 3840 的偶数，总像素最多为 3840 × 2160。';
  const fillStage=format.value==='window'||stage.classList.contains('scene-only');
  if(!valid&&!fillStage)return;
  const scale=Math.min(stage.clientWidth/w,stage.clientHeight/h);
  const pw=fillStage?stage.clientWidth:Math.max(1,Math.round(w*scale));
  const ph=fillStage?stage.clientHeight:Math.max(1,Math.round(h*scale));
  if(!pw||!ph)return;
  view.style.width=pw+'px';view.style.height=ph+'px';
  renderer.setSize(pw,ph,false);projection(pw,ph);lastShadow=-Infinity;pose();
 }
 get('settings').onclick=()=>{
  const panel=get('export-panel');
  panel.hidden=!panel.hidden;get('settings').setAttribute('aria-expanded',String(!panel.hidden));
 };
 options.addEventListener('input',()=>{result.textContent='';resize()});
 get('cancel').onclick=()=>job?.abort();
 get('encode').onclick=async()=>{
  if(job||get('encode').disabled)return;
  const [width,height]=outputSize(),fps=Number(get('fps').value);
  const saved={t,playing,position:camera.position.clone(),target:controls.target.clone(),ratio:renderer.getPixelRatio()};
  const player=document.querySelector('.player');
  job=new AbortController();
  setPlaying(false);controls.enabled=false;player.inert=true;fullscreen.disabled=true;
  options.disabled=true;get('encode').disabled=true;get('cancel').hidden=false;
  result.textContent='正在准备视频编码…';download.hidden=true;
  let percent=-1;
  try{
   renderer.setPixelRatio(1);renderer.setSize(width,height,false);projection(width,height);
   const blob=await encodeStory({canvas,width,height,fps,seconds:duration,signal:job.signal,includeMusic:get('include-music').checked,
    render(time){
     t=time;story.update(t);weather(t);follow();
     renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera);
    },
    progress(done,total){
     const value=Math.floor(100*done/total);
     if(value!==percent){percent=value;result.textContent='正在导出 '+value+'%'}
    }
   });
   if(downloadUrl)URL.revokeObjectURL(downloadUrl);
   downloadUrl=URL.createObjectURL(blob);download.href=downloadUrl;
   download.download='花间留影-'+width+'x'+height+'-'+fps+'fps.mp4';
   download.hidden=false;download.click();
   result.textContent='导出完成。如果下载没有自动开始，请点击下方链接。';
  }catch(e){
   result.textContent=job.signal.aborted?'已取消导出。':'导出失败。'+e.message;
  }finally{
   job=null;options.disabled=false;get('cancel').hidden=true;player.inert=false;controls.enabled=true;fullscreen.disabled=false;
   camera.position.copy(saved.position);controls.target.copy(saved.target);
   t=saved.t;renderer.setPixelRatio(saved.ratio);setPlaying(saved.playing);resize();
  }
 };
 setPlaying(playing);resize();new ResizeObserver(resize).observe(stage);
 document.addEventListener('visibilitychange',()=>{last=null;syncMusic()});
 renderer.setAnimationLoop(now=>{
  if(document.hidden||job)return;
  if(playing){const dt=last===null?0:(now-last)/1000;t=musicEnabled&&!score.paused&&score.readyState>=2?score.currentTime%duration:(t+dt)%duration;pose()}
  last=now;
  if(!dirty)return;
  if(now-lastShadow>=100){renderer.shadowMap.needsUpdate=true;lastShadow=now}
  renderer.render(scene,camera);dirty=false;
 });
}
