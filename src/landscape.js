import {T,ball,mesh,relief,tube,group,seedRand} from './geometry.js';

// Trace a strip between two curves. Coordinates end at the edge of the oval terrain.
function strip(p,color,points,y){
 const pos=[],indices=[];
 points.forEach(([x,near,far],i)=>{
  pos.push(x,y,near,x,y,far);
  if(i){const a=2*i-2;indices.push(a,a+2,a+1,a+1,a+2,a+3)}
 });
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals();
 return mesh(p,g,color);
}
function road(p,tilt){
 const points=[],curb=[];
 for(let i=0;i<=100;i++){
  const x=-3.29+6.58*i/100,limit=1.70*Math.sqrt(Math.max(0,1-(x/3.30)**2));
  const clip=z=>T.MathUtils.clamp(z,-limit,limit);
  const front=clip(.89+x*tilt),back=clip(-.53+x*tilt);
  points.push([x,front,back]);curb.push([x,front,clip(.77+x*tilt)]);
 }
 strip(p,'#d7c9be',points,.020);strip(p,'#f4e8d4',curb,.025);
 return points;
}
export function sidewalk(p,bus=false){
 const tilt=bus?0:.22;
 const rows=road(p,tilt);
 if(bus){
  for(let i=8;i<95;i+=8){
   const [x,near,far]=rows[i];tube(p,'#c6b9ab',[[x,.023,near-.12],[x,.023,far]],.006);
  }
 }
}
export function hedges(p){
 const rnd=seedRand(245);
 for(let i=0;i<14;i++){
  const x=-2.85+i*.44, z=-1.22+.055*x*x,r=.33+rnd()*.24;
  ball(p,['#a8c789','#94bd88','#b3d398'][i%3],x,.09+rnd()*.07,z,r*1.20,r*.82,r*.58);
  if(i%2===0){
   const yy=.17+r*.44;
   tube(p,'#81a675',[[x-.044,yy,.003+z+r*.47],[x,yy+.042,z+r*.43],[x+.048,yy,z+r*.47]],.012);
  }
 }
}
export function heartCloud(p){
 const s=new T.Shape();s.moveTo(0,-.47);
 s.bezierCurveTo(-.17,-.42,-.70,-.10,-.66,.23);s.bezierCurveTo(-.63,.58,-.20,.60,0,.34);
 s.bezierCurveTo(.24,.62,.66,.52,.66,.23);s.bezierCurveTo(.69,-.07,.24,-.40,0,-.47);
 const o=relief(p,'#fff8ee',s,.15,-2.50,2.52,-1.57);o.rotation.z=.15;o.scale.setScalar(.78);
}
export function beachfront(p,movers){
 const water=[],foam=[],foamLine=[];
 for(let i=0;i<=110;i++){
  const x=-3.22+6.44*i/110,limit=1.67*Math.sqrt(Math.max(0,1-(x/3.23)**2));
  const shore=-.30+.09*Math.cos(x*2.9)+.05*Math.sin(x*4.8);
  const clip=z=>T.MathUtils.clamp(z,-limit,limit);
  water.push([x,clip(shore),-limit]);foam.push([x,clip(shore+.036),clip(shore-.023)]);
  foamLine.push([x,clip(shore-.05),clip(shore-.104)]);
 }
 strip(p,'#6fcfdc',water,.021);strip(p,'#fff2d5',foam,.024);
 const ripple=strip(p,'#bee8e4',foamLine,.027);ripple.userData.moving=true;
 movers.push(t=>ripple.position.z=.026*Math.sin(t*1.4));
 // Build the pale tiled lookout at the front of the beach.
 const tile=[];
 for(let i=0;i<=90;i++){
  const x=-2.96+5.92*i/90,edge=1.67*Math.sqrt(1-(x/3.23)**2);
  tile.push([x,edge,Math.min(edge,.68+.048*x*x)]);
 }
 strip(p,'#f5e5bd',tile,.025);
 for(let i=8;i<85;i+=11){
  const [x,a,b]=tile[i];if(a>b+.06)tube(p,'#d9c69b',[[x,.028,a],[x-.14,.028,b]],.006);
 }
 ball(p,'#fff5d2',.12,2.98,-2.05,.30,.30,.08);
}
