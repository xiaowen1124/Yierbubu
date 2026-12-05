import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js';
import {T,mesh,outline,decal,ink} from './geometry.js';
// A single closed surface joins the tummy and the two short legs in the neutral pose.
let surface;
function standingSurface(){
 if(surface)return surface;
 const n=68,cubes=new MarchingCubes(n,new T.MeshBasicMaterial(),false,false,40000);
 cubes.isolation=0;
 // Round the waist and lower tummy, tapering back into the existing shoulders and feet.
 for(let iy=0;iy<n;iy++){
  const y=iy*2/n-1+.59;
  const fullness=Math.exp(-(((y-.52)/.31)**2));
  const halfWidth=.60+.049*fullness;
  const halfDepth=.45+.048*fullness;
  const bellyForward=.014*fullness;
  const vertical=Math.abs((y-.665)/.54)**2.85;
  for(let iz=0;iz<n;iz++)for(let ix=0;ix<n;ix++){
   const x=ix*2/n-1,z=iz*2/n-1;
   const section=Math.hypot(x/halfWidth,(z-bellyForward)/halfDepth);
   const belly=(Math.pow(section**2.85+vertical,1/2.85)-1)*.49;
   const leg=(Math.hypot((Math.abs(x)-.365)/.212,(y-.205)/.223,(z-.035)/.24)-1)*.215;
   const blend=Math.max(.132-Math.abs(belly-leg),0);
   cubes.field[ix+n*(iy+n*iz)]=-Math.min(belly,leg)+blend*blend/(4*.132);
  }
 }
 cubes.update();surface=new T.BufferGeometry();
 for(const key of ['position','normal'])surface.setAttribute(key,new T.Float32BufferAttribute(cubes.geometry.attributes[key].array.slice(0,cubes.count*3),3));
 surface.translate(0,.59,0);surface.normalizeNormals();
 const uv=new Float32Array(cubes.count*2),p=surface.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),y=p.getY(i);
  uv[2*i]=.5;uv[2*i+1]=T.MathUtils.clamp(.5+(y-(.064+.01*Math.cos(z*9)+.013*Math.cos((Math.abs(x)-.365)*8))),.002,.998);
 }
 surface.setAttribute('uv',new T.Float32BufferAttribute(uv,2));cubes.geometry.dispose();cubes.material.dispose();return surface;
}
export function standingBody(p,skin,isWhite){
 let material=skin;
 if(isWhite){
  const map=decal((g,w,h)=>{g.fillStyle=skin;g.fillRect(0,0,w,h/2);g.fillStyle=ink;g.fillRect(0,h/2,w,h/2)},16,1024);
  material=new T.MeshStandardMaterial({map,roughness:.85});
 }
 const body=mesh(p,standingSurface(),material);body.name='身体与双脚';outline(body,.009);
}
