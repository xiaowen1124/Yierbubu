import {T} from './geometry.js';
import {scenes,palettes,makeScene} from './world.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const $=id=>document.getElementById(id);
const icons={camera:'<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="3.7"/>',
 images:'<rect x="6" y="4" width="14" height="14" rx="2"/><path d="M3 8v12h13M7 15l4-5 3 3 2-2 3 4"/><circle cx="16.5" cy="8" r="1"/>',
 orbit:'<path d="M8 9c-4 .4-6.8 2.2-6.8 4.3 0 2.6 4.8 4.7 10.8 4.7s10.8-2.1 10.8-4.7c0-1.9-2.5-3.6-6.2-4.3M9 4l3-2 3 2M12 2v10"/>',
 spin:'<path d="M7 8c-3.5 1-5.5 2.5-5.5 4.6 0 2.7 4.7 4.9 10.5 4.9s10.5-2.2 10.5-4.9c0-2-2.5-3.9-6.2-4.6M8.2 14.6l3.8 3.1-3.8 3M14 3l4.5 3.5L14 10z"/>',
 minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',reset:'<path d="M4 10a8 8 0 1 1 1.6 7M4 4v6h6"/>',
 album:'<rect x="5" y="5" width="15.5" height="16" rx="2.5"/><path d="M3 17V5a2 2 0 0 1 2-2h12M6 16l4-4 3 2 3-3 4 5"/><circle cx="11" cy="9.5" r="1"/>',
 left:'<path d="m14 6-6 6 6 6"/>',right:'<path d="m10 6 6 6-6 6"/>',check:'<path d="m5 12 4 4 10-10"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>'};
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const refURL=n=>'assets/references/'+String(n).padStart(2,'0')+'.jpg';
const previewURL=id=>'assets/previews/'+id+'.jpg';
let index=0,renderer,world,state,controls,camera,lighting,noticeTimer,simulation=0;
let supported=true;
const surface=$('surface'),stage=$('stage'),cards=$('cards');
const cardButtons=scenes.map(([id,title],i)=>{
 const button=document.createElement('button');button.className='card';button.setAttribute('aria-label','查看'+title);
 button.innerHTML='<span class="thumb"><img draggable="false" alt="" src="'+previewURL(id)+'"></span><span class="card-label">'+title+'<span class="selected"><i data-icon="check">'+icon('check')+'</i></span></span>';
 button.querySelector('img').onerror=e=>{e.target.onerror=null;e.target.src=refURL(scenes[i][2][0])};
 button.onclick=()=>select(i);cards.append(button);return button;
});
function albumRange(){
 const box=cards.getBoundingClientRect();const visible=cardButtons.map((b,i)=>{const r=b.getBoundingClientRect();return r.left<box.right-10&&r.right>box.left+10?i+1:0}).filter(Boolean);
 if(!visible.length)return;$('range').textContent=visible[0]+'–'+visible.at(-1)+' / '+scenes.length;
 $('prev').disabled=cards.scrollLeft<3;$('next').disabled=cards.scrollLeft+cards.clientWidth>=cards.scrollWidth-3;
}
cards.addEventListener('scroll',albumRange,{passive:true});
for(const [id,sign] of [['prev',-1],['next',1]])$(id).onclick=()=>cards.scrollBy({left:sign*Math.max(1,Math.floor(cards.clientWidth/(cardButtons[1].offsetLeft-cardButtons[0].offsetLeft)))*(cardButtons[1].offsetLeft-cardButtons[0].offsetLeft),behavior:'instant'});
function communicate(s){$('notice').textContent=s;$('notice').classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').classList.remove('show'),2300)}
function disposeTree(root){
 const geos=new Set(),mats=new Set(),tex=new Set();
 root.traverse(o=>{if(!o.isMesh)return;geos.add(o.geometry);for(const m of [].concat(o.material)){mats.add(m);if(m.map)tex.add(m.map)}});
 geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());tex.forEach(t=>t.dispose());
}
function combine(root){
 root.updateMatrixWorld(true);const sets=new Map();
 root.traverse(o=>{if(!o.isMesh||!o.visible||Array.isArray(o.material)||o.material.transparent)return;
  let parent=o;while(parent!==root){if(parent.userData.moving)return;parent=parent.parent}
  const key=[o.material.uuid,o.castShadow,o.receiveShadow].join('/');
  if(!sets.has(key))sets.set(key,[]);sets.get(key).push(o);
 });
 // Keep original hierarchy intact for independently animated pieces.
 for(const objects of sets.values()){
  if(objects.length<2)continue;
  const geos=objects.map(o=>{let g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);
   if(!g.index){const n=g.attributes.position.count;g.setIndex(Array.from({length:n},(_,i)=>i))}
   return g});
  const geo=mergeGeometries(geos);geos.forEach(g=>g.dispose());if(!geo)continue;
  const first=objects[0],merged=new T.Mesh(geo,first.material);merged.castShadow=first.castShadow;merged.receiveShadow=first.receiveShadow;root.add(merged);
  // Only suppress the original draw. Children (including outline meshes) keep their transforms.
  objects.forEach(o=>o.layers.set(2));
 }
}
try{
 renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setClearColor(0x000000,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.outputColorSpace=T.SRGBColorSpace;
 surface.append(renderer.domElement);renderer.domElement.setAttribute('aria-label','一二和布布的三维模型，可拖动旋转');
 lighting=new T.Scene();camera=new T.OrthographicCamera(-4,4,2,-2,.1,60);
 controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.13;controls.enablePan=false;controls.minZoom=.63;controls.maxZoom=2.45;controls.rotateSpeed=.65;controls.zoomSpeed=.8;controls.minPolarAngle=.16;controls.maxPolarAngle=Math.PI*.515;controls.autoRotateSpeed=.95;
 const hemi=new T.HemisphereLight('#fffaf0','#f5dfce',1.65);lighting.add(hemi);
 const key=new T.DirectionalLight('#fff2e1',2.08);key.position.set(-3.8,7.7,5.4);key.castShadow=true;
 key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,far:24,near:.1});
 key.shadow.bias=-.00034;key.shadow.normalBias=.011;key.shadow.radius=3;lighting.add(key);
 const rim=new T.DirectionalLight('#e4f8ff',.73);rim.position.set(3.7,3.9,-3.4);lighting.add(rim);
}catch(error){supported=false;console.warn('三维视图初始化失败',error)}
function frameSize(){
 if(!supported||!state)return;const w=surface.clientWidth,h=surface.clientHeight,ratio=w/h;
 const extent=Math.max(state.height, (ratio<1.05?6.45:7.48)/ratio);
 camera.left=-extent*ratio/2;camera.right=-camera.left;camera.top=extent/2;camera.bottom=-camera.top;
 camera.updateProjectionMatrix();renderer.setSize(w,h,false);
}
function resetView(){
 if(!supported)return;
 controls.reset();controls.target.set(0,state.view==='above'?.54:1.23,0);
 const offset=state.view==='above'?[.01,8.15,3.68]:[.48,1.32,9.1];
 camera.position.copy(controls.target).add(new T.Vector3(...offset));camera.zoom=1;camera.updateProjectionMatrix();controls.update();
 controls.autoRotate=false;$('spin').setAttribute('aria-pressed','false');
}
function select(i){
 index=i;const [id,title]=scenes[i];$('title').textContent=title;$('ordinal').textContent=String(i+1).padStart(2,'0')+' / '+scenes.length;
 cardButtons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
 if(supported){
  if(world){lighting.remove(world);disposeTree(world)}
  world=new T.Group();lighting.add(world);state=makeScene(world,id);combine(world);
  const [sky,ground]=palettes[state.kind];stage.style.background='linear-gradient(180deg,'+sky+' 0%,'+ground+' 100%)';
  frameSize();resetView();renderer.shadowMap.needsUpdate=true;renderer.render(lighting,camera);
 }else{
  surface.innerHTML='<img class="fallback" alt="'+title+'场景预览" src="'+previewURL(id)+'">';$('viewerError').hidden=false;
  $('viewerError').textContent='当前浏览器无法启动 WebGL 2，正在显示场景照片。';
 }
}
function zoom(f){if(!supported)return;camera.zoom=T.MathUtils.clamp(camera.zoom*f,controls.minZoom,controls.maxZoom);camera.updateProjectionMatrix();controls.update()}
$('plus').onclick=()=>zoom(1.18);$('minus').onclick=()=>zoom(1/1.18);$('reset').onclick=resetView;
$('spin').onclick=()=>{if(supported){controls.autoRotate=!controls.autoRotate;$('spin').setAttribute('aria-pressed',String(controls.autoRotate))}};
function showRef(j){
 const [id,title,refs]=scenes[index];$('refTitle').textContent=title+' · 原图对照';
 const img=document.createElement('img');img.src=refURL(refs[j]);img.alt=title+'参考图 '+(j+1);$('refView').replaceChildren(img);$('refNav').replaceChildren();
 if(refs.length>1)refs.forEach((r,k)=>{const b=document.createElement('button');b.textContent='图 '+(k+1);b.classList.toggle('active',k===j);b.onclick=()=>showRef(k);$('refNav').append(b)});
}
$('reference').onclick=()=>{showRef(0);$('refs').showModal()};$('closeRef').onclick=()=>$('refs').close();$('refs').onclick=e=>{if(e.target===$('refs')&&!e.target.closest('.dialog-head')&&(e.offsetX<0||e.offsetY<0||e.offsetX>e.target.clientWidth||e.offsetY>e.target.clientHeight))$('refs').close()};
$('save').onclick=()=>{
 if(!supported){const a=document.createElement('a');a.href=previewURL(scenes[index][0]);a.download=scenes[index][1]+'.jpg';a.click();return}
 renderer.render(lighting,camera);const c=document.createElement('canvas'),src=renderer.domElement;c.width=src.width;c.height=src.height;const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,0,c.height);const [sky,ground]=palettes[state.kind];grad.addColorStop(0,sky);grad.addColorStop(1,ground);g.fillStyle=grad;g.fillRect(0,0,c.width,c.height);g.drawImage(src,0,0);
 c.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='一二布布-'+scenes[index][1]+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);communicate('照片已生成')},'image/png');
};
if(matchMedia('(pointer:coarse)').matches)$('gestures').innerHTML='拖动旋转<span class="sep">·</span>双指缩放';
if(!supported)document.querySelectorAll('.tools button').forEach(b=>b.disabled=true);
const requested=scenes.findIndex(([id])=>'#'+id===location.hash);
select(Math.max(0,requested));albumRange();new ResizeObserver(()=>{frameSize();albumRange()}).observe(stage);
let last=0,lastShadow=0;function loop(ms){requestAnimationFrame(loop);if(!supported||document.hidden||ms-last<32||$('refs').open)return;
 const dt=Math.min(.075,(ms-last)/1000);last=ms;simulation+=dt;
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)state.movers.forEach(fn=>fn(simulation));
 if(['walk','swing','fly','picnic','trip'].includes(scenes[index][0])&&ms-lastShadow>220){renderer.shadowMap.needsUpdate=true;lastShadow=ms}
 controls.update(dt);renderer.render(lighting,camera);
}requestAnimationFrame(loop);
