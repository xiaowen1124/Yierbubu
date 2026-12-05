import {T,ball,group,seedRand,decal} from './geometry.js';
import {MeshSurfaceSampler} from 'three/addons/math/MeshSurfaceSampler.js';

const random=seedRand(86721);
let napTexture;
function nap(){
 if(napTexture)return napTexture;
 napTexture=decal((g,w,h)=>{
  g.fillStyle='#bcbcbc';g.fillRect(0,0,w,h);g.lineCap='round';
  // Wrap hairs across both edges so the pile tiles seamlessly on rounded surfaces.
  for(let i=0;i<54000;i++){
   const x=random()*w,y=random()*h;
   const tone=Math.round(60+random()*192);
   g.strokeStyle='rgba('+tone+','+tone+','+tone+',0.58)';
   g.lineWidth=.5+random()*1.15;
   const angle=.72*Math.sin(x/w*2*Math.PI)+.62*Math.cos(y/h*2*Math.PI)+1.6*(random()-.5);
   const len=1.2+random()*5.8,dx=len*Math.sin(angle),dy=len*Math.cos(angle);
   const ox=x<8?w:x>w-8?-w:0,oy=y<8?h:y>h-8?-h:0;
   for(const tx of ox?[0,ox]:[0])for(const ty of oy?[0,oy]:[0]){
    g.beginPath();g.moveTo(x+tx,y+ty);
    g.quadraticCurveTo(x+tx+.32*dx+.55,y+ty+.48*dy,x+tx+dx,y+ty+dy);g.stroke();
   }
  }
 },256,256);
 napTexture.wrapS=napTexture.wrapT=T.RepeatWrapping;
 napTexture.colorSpace=T.NoColorSpace;napTexture.anisotropy=4;
 return napTexture;
}

// The same texture density is used on the head, the little arms, and the feet.
// Triplanar projection is independent of the separate facial and sole artwork UVs.
function velvet(original,scale){
 const m=original.clone();m.roughness=1;m.metalness=0;
 m.onBeforeCompile=shader=>{
  shader.uniforms.napMap={value:nap()};
  shader.uniforms.napScale={value:scale.clone()};
  shader.vertexShader='uniform vec3 napScale; varying vec3 napPos; varying vec3 napNormal;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   napPos = position * napScale; napNormal = normalize(normal / napScale);`);
  shader.fragmentShader='uniform sampler2D napMap; varying vec3 napPos; varying vec3 napNormal;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 weights=pow(abs(normalize(napNormal)),vec3(4.));
   weights/=max(dot(weights,vec3(1.)),0.0001);
   vec3 coords=napPos*1.8;
   float pile=dot(weights,vec3(texture2D(napMap,coords.zy).r,texture2D(napMap,coords.xz).r,texture2D(napMap,coords.xy).r));
   diffuseColor.rgb *= clamp(0.97+(pile-0.69)*0.44,0.85,1.10);`);
 };
 return m;
}

const strandMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
// Both faces of each fine fibre inherit the light falling on the coat beneath it.
strandMaterial.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
  T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''));
};
function addPile(mesh,isFace){
 const source=mesh.material;
 const materials=Array.isArray(source)?source:[source];
 const coat=materials.map(m=>velvet(m,mesh.scale));
 mesh.material=Array.isArray(source)?coat:coat[0];

 const shape=mesh.geometry.clone();shape.scale(mesh.scale.x,mesh.scale.y,mesh.scale.z);
 const sampler=new MeshSurfaceSampler(new T.Mesh(shape)).setRandomGenerator(random).build();
 const cumulative=sampler.distribution,area=cumulative[cumulative.length-1];
 const count=Math.ceil(area*1450);
 const positions=[],colors=[],normals=[];
 const tex=materials[0].map?.image;
 const pixels=tex?.getContext('2d').getImageData(0,0,tex.width,tex.height).data;
 const p=new T.Vector3(),n=new T.Vector3(),uv=new T.Vector2(),axis=new T.Vector3(),across=new T.Vector3(),tip=new T.Vector3();
 const color=new T.Color();
 for(let i=0;i<count;i++){
  sampler.sample(p,n,undefined,uv);
  // All triangles in the ear cup lie behind the front rim.
  let material=materials[0];
  if(materials.length>1 && p.y>.054 && Math.hypot(p.x,p.z)<.14)material=materials[1];
  color.copy(material.color);
  if(pixels){
   const u=T.MathUtils.clamp(Math.round(uv.x*(tex.width-1)),0,tex.width-1);
   const v=T.MathUtils.clamp(Math.round((1-uv.y)*(tex.height-1)),0,tex.height-1);
   const k=(v*tex.width+u)*4;
   color.setRGB(pixels[k]/255,pixels[k+1]/255,pixels[k+2]/255,T.SRGBColorSpace);
  }
  const trimmed=isFace&&p.z>.4&&p.y>.34&&p.y<.77&&Math.abs(p.x)<.53;
  const length=(trimmed?.003:.012)*(.46+.87*random());
  const width=.0007+.0014*random();
  axis.set((random()-.5)*.57,-.55,.13+(random()-.5)*.48);
  axis.addScaledVector(n,-axis.dot(n));
  across.crossVectors(n,axis);
  if(across.lengthSq()<.00001)across.set(1,0,0);
  across.normalize().multiplyScalar(width);
  tip.copy(p).addScaledVector(n,length*.85).addScaledVector(axis,length);
  p.addScaledVector(n,-.001);
  const shade=.91+.11*random();
  for(const sign of [-1,1,0]){
   const point=sign===0?tip:p;
   positions.push((point.x+sign*across.x)/mesh.scale.x,(point.y+sign*across.y)/mesh.scale.y,(point.z+sign*across.z)/mesh.scale.z);
   normals.push(n.x*mesh.scale.x,n.y*mesh.scale.y,n.z*mesh.scale.z);
   const k=shade+(sign===0?.08:0);
   colors.push(color.r*k,color.g*k,color.b*k);
  }
 }
 // Smooth fur lighting follows the carrier surface instead of individual ribbon faces.
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 const pile=new T.Mesh(geometry,strandMaterial);pile.raycast=()=>{};mesh.add(pile);shape.dispose();
}
export function plushCoat(model,mood){
 const face=model.head.children.find(o=>o.isMesh);
 const surfaces=[];
 for(const part of model.coatParts)part.traverse(o=>{
  if(!o.isMesh)return;
  if(o.material.side===T.BackSide){o.visible=false;return}
  surfaces.push(o);
 });
 for(const mesh of surfaces)addPile(mesh,mesh===face);

 // Fit each eye to the actual curved face, including its existing depth scale.
 face.updateWorldMatrix(true,false);
 const ray=new T.Raycaster(),eyeMaterial=new T.MeshPhysicalMaterial({color:'#110e10',roughness:.14,clearcoat:.8,clearcoatRoughness:.12});
 const glint=new T.MeshBasicMaterial({color:'#fffdf7'});
 const eyes=[];
 for(const side of [-1,1]){
  if(mood==='sleep'||(side===1&&mood==='wink'))continue;
  const origin=model.head.localToWorld(new T.Vector3(side*.4,.642,2));
  const dir=new T.Vector3(0,0,-1).transformDirection(model.head.matrixWorld);
  ray.set(origin,dir);const hit=ray.intersectObject(face,false)[0];
  const pt=model.head.worldToLocal(hit.point.clone());
  const holder=group(model.head,pt.x,pt.y,pt.z+.004);holder.rotation.y=side*.31;
  const lid=group(holder);
  ball(lid,eyeMaterial,0,0,0,.086,.096,.055);
  const glints=group(lid);
  ball(glints,glint,-.023,.033,.049,.019,.021,.009);
  ball(glints,glint,.034,-.024,.049,.007,.008,.004);
  eyes.push({lid,glints});
 }
 return openness=>{
  for(const {lid,glints} of eyes){
   lid.scale.y=.14+.86*openness;lid.scale.z=.26+.74*openness;
   glints.visible=openness>.32;
  }
 };
}
