import * as T from 'three';
export { T };
export const ink = '#492923';
const materials = new Map();
const sphere = new T.SphereGeometry(1, 36, 24);
const detailSphere = new T.SphereGeometry(1, 20, 14);
export function mat(color) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({color, roughness:.83, metalness:0}));
  return materials.get(color);
}
export function group(parent, x=0,y=0,z=0) {
  const o=new T.Group(); parent.add(o); o.position.set(x,y,z); return o;
}
export function mesh(parent, geo, material, x=0,y=0,z=0) {
  const o=new T.Mesh(geo, typeof material==='string'?mat(material):material);
  parent.add(o); o.position.set(x,y,z); o.castShadow=true; o.receiveShadow=true; return o;
}
export function ball(p,c,x,y,z,rx,ry=rx,rz=rx) {
  const o=mesh(p,Math.max(rx,ry,rz)>.18?sphere:detailSphere,c,x,y,z);o.scale.set(rx,ry,rz);return o;
}
export function tube(p,c,pts,r=.025) {
  const vs=pts.map(v=>new T.Vector3(...v));
  const curve=vs.length===2?new T.LineCurve3(...vs):new T.CatmullRomCurve3(vs);
  return mesh(p,new T.TubeGeometry(curve,Math.max(8,pts.length*7),r,12,false),c);
}
export function lathe(p,c,profile,x=0,y=0,z=0,depth=1) {
  const curve=new T.SplineCurve(profile.map(([a,b])=>new T.Vector2(a,b)));
  const pts=curve.getPoints(72);pts.forEach(v=>v.x=Math.max(.0001,v.x));
  const o=mesh(p,new T.LatheGeometry(pts,96),c,x,y,z);o.scale.z=depth;return o;
}
export function plate(p,c,w,h,d,r,x=0,y=0,z=0) {
  const a=w/2-r,b=h/2-r,s=new T.Shape();
  s.moveTo(-a,-h/2);s.lineTo(a,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-b);s.lineTo(w/2,b);s.quadraticCurveTo(w/2,h/2,a,h/2);s.lineTo(-a,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,b);s.lineTo(-w/2,-b);s.quadraticCurveTo(-w/2,-h/2,-a,-h/2);
  return relief(p,c,s,d,x,y,z);
}
export function relief(p,c,shape,depth,x=0,y=0,z=0) {
  const bevel=Math.min(.025,depth*.28);
  const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:4,bevelSize:bevel,bevelThickness:bevel,curveSegments:20});
  g.translate(0,0,-depth/2);return mesh(p,g,c,x,y,z);
}
const hullMat=new T.MeshBasicMaterial({color:'#53362e',side:T.BackSide});
export function outline(o,width=.012) {
  // Move the inverted shell along the world-space normal, keeping the ink width even on flattened shapes.
  const g=o.geometry.clone(), pos=g.attributes.position,normal=g.attributes.normal;
  const v=new T.Vector3(),n=new T.Vector3();
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i);n.fromBufferAttribute(normal,i).divide(o.scale).normalize().multiplyScalar(width).divide(o.scale);
    pos.setXYZ(i,v.x+n.x,v.y+n.y,v.z+n.z);
  }
  const shell=new T.Mesh(g,hullMat);o.add(shell);return o;
}
export function decal(text,w=512,h=256) {
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');text(ctx,w,h);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
}
export function shadow(p,x,z,rx,rz,opacity=.2,y=.016) {
 const tex=shadow.texture??=decal((ctx,w,h)=>{const grad=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);grad.addColorStop(0,'#fff');grad.addColorStop(.4,'#ffffffbb');grad.addColorStop(1,'#ffffff00');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)},128,128);
 const m=new T.MeshBasicMaterial({color:'#4d5840',map:tex,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 const o=mesh(p,new T.PlaneGeometry(rx*2,rz*2),m,x,y,z);o.rotation.x=-Math.PI/2;o.castShadow=false;o.receiveShadow=false;return o;
}
export function seedRand(seed) {return ()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);}
export function cloud(p,x,y,z,size=1,c='#fffaf0') {
 const s=new T.Shape();s.moveTo(-.83,-.18);
 s.bezierCurveTo(-1.08,-.17,-1.04,.18,-.79,.2);s.bezierCurveTo(-.77,.52,-.43,.6,-.23,.39);
 s.bezierCurveTo(-.05,.88,.54,.74,.57,.32);s.bezierCurveTo(.84,.42,1.08,.16,.94,-.05);s.bezierCurveTo(.89,-.24,.69,-.25,.5,-.25);s.lineTo(-.68,-.25);s.quadraticCurveTo(-.78,-.25,-.83,-.18);
 const o=relief(p,c,s,.16,x,y,z);o.scale.setScalar(size);return o;
}
