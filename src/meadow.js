import {T,seedRand,group,mesh,shadow} from './geometry.js';

// A closed trail lets the actors complete the same journey without teleporting at the loop seam.
export const trail=new T.CatmullRomCurve3([
 [-5,0,-1],[-3.3,0,2.6],[1.0,0,3.7],[4.55,0,2.65],[6,0,-.5],[4.45,0,-4.5],[.7,0,-6],[-3.4,0,-5.2]
].map(v=>new T.Vector3(...v)),true);
trail.arcLengthDivisions=700;
const tau=2*Math.PI;
const rnd=seedRand(84635);
const oval=new T.SphereGeometry(1,14,10);
const bud=new T.SphereGeometry(1,8,6);
const pole=new T.CylinderGeometry(1,1,1,10);
const block=new T.BoxGeometry(1,1,1);

export function meadow(scene){
 scene.background=new T.Color('#ceeae6');
 scene.fog=new T.FogExp2('#d9eae0',.033);
 const sky=new T.Mesh(new T.SphereGeometry(100,32,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying float altitude;void main(){altitude=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying float altitude;void main(){vec3 c=mix(vec3(.77,.88,.78),vec3(.38,.72,.85),smoothstep(-.03,.61,altitude));gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }`
 }));scene.add(sky);
 const batches=new Map(),dummy=new T.Object3D(),up=new T.Vector3(0,1,0);
 function piece(geo,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
  if(geo===oval&&sx<.40)geo=bud;
  dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
  if(!batches.has(geo))batches.set(geo,[]);
  batches.get(geo).push([dummy.matrix.clone(),new T.Color(color)]);
 }
 function branch(a,b,r,c){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start);
  dummy.quaternion.setFromUnitVectors(up,dir.clone().normalize());
  const {x,y,z}=dummy.rotation;
  piece(pole,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,dir.length(),r,x,y,z);
 }
 const land=mesh(scene,new T.PlaneGeometry(170,170),'#accc86',0,-.055,0);land.rotation.x=-Math.PI/2;land.castShadow=false;
 const route=[],indices=[];
 for(let i=0;i<=240;i++){
  const u=i/240,p=trail.getPointAt(u),d=trail.getTangentAt(u),width=1.61+.065*Math.sin(u*tau*7);
  for(const sign of [-1,1])route.push(p.x+sign*d.z*width,-.012,p.z-sign*d.x*width);
  if(i){const a=2*i-2;indices.push(a,a+2,a+1,a+1,a+2,a+3)}
 }
 const ribbon=new T.BufferGeometry();ribbon.setAttribute('position',new T.Float32BufferAttribute(route,3));ribbon.setIndex(indices);ribbon.computeVertexNormals();
 mesh(scene,ribbon,new T.MeshStandardMaterial({color:'#e4cd9c',side:T.DoubleSide,roughness:1})).castShadow=false;
 for(let i=0;i<440;i++){
  const u=rnd(),p=trail.getPointAt(u),d=trail.getTangentAt(u),side=(rnd()-.5)*3.12;
  piece(oval,i%3?'#dbc18e':'#ecd9af',p.x+d.z*side,0,p.z-d.x*side,.014+rnd()*.052,.008,.016+rnd()*.028,0,rnd()*tau);
 }
 // Lake inside the path with a timber footbridge and lilies.
 const lake=group(scene,.4,-.012,-1.45);
 const water=mesh(lake,new T.SphereGeometry(1,64,20),'#82c8c1');water.scale.set(2.7,.033,1.65);water.castShadow=false;
 const ripples=[];
 for(let i=0;i<9;i++){
  const a=rnd()*tau,r=.35+rnd()*.53,x=2.45*Math.cos(a)*r,z=1.5*Math.sin(a)*r;
  const ring=mesh(lake,new T.TorusGeometry(.22+rnd()*.19,.009,5,40,Math.PI*1.55),'#bbe4d3',x,.042,z);
  ring.rotation.set(-Math.PI/2,0,a);ring.castShadow=false;ripples.push(ring);
  if(i<6){piece(oval,'#91b46d',x+.4,.035,z-1.45,.15,.02,.12);if(i%2===0)piece(oval,'#f7c6b5',x+.4,.067,z-1.45,.065,.05,.06)}
 }
 const bridgeZ=-1.67;
 const arch=x=>.19+.48*(1-(x/3.12)**2);
 for(let i=0;i<=25;i++){
  const x=-3.05+i*6.10/25;piece(block,i%3?'#be956e':'#caa27b',x+.4,arch(x),bridgeZ,.231,.092,.86,0,0,-.10*x);
 }
 for(const side of [-1,1])for(let i=0;i<7;i++){
  const x=-3+i,h=arch(x),z=bridgeZ+side*.44;
  branch([x+.4,h-.06,z],[x+.4,h+.47,z],.039,'#a48061');
  if(i<6)branch([x+.4,h+.40,z],[x+1.4,arch(x+1)+.40,z],.033,'#bb9770');
 }
 const treeColors=['#92b87b','#a3c780','#bbce85','#8db879','#a7bc7f'];
 function tree(x,z,s,flowering){
  const h=2.6*s;branch([x,0,z],[x+.13*s,h,z],.17*s,'#a38065');
  for(let k=0;k<5;k++){
   const a=k*tau/5+rnd()*.28,r=(.50+rnd()*.35)*s;
   const cx=x+r*Math.cos(a),cz=z+r*Math.sin(a),cy=h+(.20+rnd()*.48)*s;
   branch([x,h*.55,z],[cx,cy-.1*s,cz],.072*s,'#a38065');
   const palette=flowering?['#e9bbb2','#f0cbb9','#efc2b8','#e2b4a7','#f4d1bb']:treeColors;
   piece(oval,palette[k],cx,cy,cz,s*(.78+rnd()*.25),s*(.80+rnd()*.25),s*.89,.15*rnd(),a,.12*rnd());
  }
  piece(oval,flowering?'#f3cbbd':'#adca85',x+.1*s,h+.85*s,z,1.03*s,.90*s,.94*s);
 }
 for(let i=0;i<29;i++){
  const a=i*tau/29+.08*rnd(),r=11+rnd()*8;tree(Math.sin(a)*r,Math.cos(a)*r,1.05+rnd()*.72,i%5===1);
 }
 tree(-7.5,1.6,1.32,true);tree(7.9,-6.2,1.40,false);
 for(let i=0;i<35;i++){
  const a=i*tau/35;const r=32+rnd()*9;
  piece(oval,['#98bfa4','#a2c7ae','#a7c7a8'][i%3],r*Math.sin(a),-.83,r*Math.cos(a),6+rnd()*6,4+rnd()*6,5+rnd()*6,0,a);
 }
 for(let i=0;i<18;i++){
  const a=i*tau/18,r=30+9*rnd(),h=7+rnd()*7;
  for(let j=-1;j<=1;j++)piece(oval,'#fff5df',r*Math.sin(a)+j*1.35,h-.4*Math.abs(j),r*Math.cos(a),1.45,1.0-.27*Math.abs(j),1.1);
 }
 const petals=['#fff3d1','#f4b898','#faf4db','#eab4c2','#f0cf73'];
 for(let i=0;i<115;i++){
  const u=rnd(),p=trail.getPointAt(u),d=trail.getTangentAt(u),offset=(rnd()<.76?1:-1)*(1.82+rnd()*1.95);
  const x=p.x+d.z*offset,z=p.z-d.x*offset;
  if(((x-.4)/3.15)**2+((z+1.45)/2.0)**2<1)continue;
  const h=.16+.22*rnd(),color=petals[i%petals.length];
  for(let j=0;j<3;j++){
   const fx=x+(rnd()-.5)*.52,fz=z+(rnd()-.5)*.44,fy=h*(.8+.34*rnd());
   piece(pole,'#769c65',fx,fy*.48,fz,.012,fy,.012);
   piece(oval,'#86ab66',fx+.025,fy*.48,fz,.036,.082,.017,0,.4,-.49);
   for(let k=0;k<5;k++){
    const a=k*tau/5;piece(oval,color,fx+.058*Math.sin(a),fy+.031*Math.cos(a),fz+.040*Math.cos(a),.048,.039,.037,0,a);
   }
   piece(oval,'#e9b24a',fx,fy+.015,fz+.029,.033,.032,.030);
  }
 }
 for(let i=0;i<560;i++){
  const u=rnd(),p=trail.getPointAt(u),d=trail.getTangentAt(u),n=1.8+rnd()*5.2;
  const x=p.x+d.z*n,z=p.z-d.x*n;
  for(let j=0;j<3;j++)piece(oval,j===1?'#98b878':'#92b66e',x+j*.032,.042,z,.028,.075+rnd()*.07,.018,-.1,rnd(),(j-1)*.43);
 }
 // All static leaves, flowers and timber are batched by geometry to limit draw calls.
 for(const [geometry,parts] of batches){
  const inst=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:.96}),parts.length);
  parts.forEach(([m,c],i)=>{inst.setMatrixAt(i,m);inst.setColorAt(i,c)});
  inst.castShadow=true;inst.receiveShadow=true;scene.add(inst);
 }
 // A butterfly crosses the flower patch where the actors stop, with independently beating wings.
 const spot=trail.getPointAt(10/26.5),heading=trail.getTangentAt(10/26.5);
 const insect=group(scene),wings=[];
 for(const sign of [-1,1]){
  const wing=group(insect);wings.push(wing);
  for(const [x,y,sx,sy] of [[.105,.06,.088,.129],[.084,-.063,.072,.082]]){
   const feather=mesh(wing,oval,'#f2ad72',sign*x,y,0);feather.scale.set(sx,sy,.022);feather.rotation.z=-sign*.45;
  }
  const fleck=mesh(wing,bud,'#fff2b0',sign*.132,.108,.019);fleck.scale.set(.024,.034,.012);
 }
 const spine=mesh(insect,bud,'#88664c');spine.scale.set(.018,.101,.022);
 const shade=shadow(scene,.4,-1.67,3.35,.78,.16,.035);shade.renderOrder=1;
 return t=>{
  ripples.forEach((r,i)=>r.scale.setScalar(.96+.12*Math.sin(t*Math.PI/5+i)));
  const phase=t*tau/8;
  insect.position.set(spot.x-heading.z*2.28+.61*Math.sin(phase),1.37+.26*Math.sin(phase*2),spot.z+heading.x*2.28+.47*Math.cos(phase));
  insect.rotation.set(-.08,.42*Math.cos(phase),.19*Math.sin(phase));
  wings.forEach((wing,i)=>wing.rotation.y=(i*2-1)*(.64+.54*Math.sin(t*tau*3.25)));
 };
}
