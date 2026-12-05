import {T,ink,group,mesh,ball,tube,lathe,plate,relief,cloud,shadow,seedRand,decal} from './geometry.js';
import {character} from './characters.js';
import {plushCoat} from './plush.js';
import {sidewalk,hedges,heartCloud,beachfront} from './landscape.js';
export const scenes=[
 ['walk','春日散步',[21,22,23]],['beach','海边合影',[1]],['picnic','蝴蝶野餐',[13]],['trip','结伴郊游',[8,15,16]],['swing','林间秋千',[5]],['fly','云上飞行',[3,9,10]],
 ['nap','草地午睡',[2,20]],['bus','等公交',[4]],['hungry','肚子饿啦',[6,7]],['book','一二读书',[11]],['flowerdress','花草裙',[12]],['selfie','一二自拍',[17]],['cake','草莓蛋糕',[18]],['portrait','贴贴合照',[19]],['camera','给一二拍照',[25]],['stand','正面站姿',[24]],['sit','乖乖坐好',[14]]
];
export const palettes={
 earth:['#b9dfe3','#e3efdb','#a8c779','#d6b78e'],beach:['#96d9ee','#d9f0ee','#f2d491','#e2b27c'],
 fly:['#b0e1ec','#e9f7f5','#f1f5e4','#c9dde2'],studio:['#eadcd1','#faf1e3','#efddba','#dac2a6'],
 nap:['#cedead','#deecd1','#a3c77a','#ceb58b']
};
function platform(p,kind){
 const palette=palettes[kind];
 const profile=[[.001,-.386],[.83,-.386],[.947,-.347],[.991,-.275],[1,-.207],[.994,-.10],[.97,-.063],[.001,-.063]];
 const lower=lathe(p,palette[3],profile);lower.scale.set(3.41,1,1.77);
 const top=lathe(p,palette[2],[[.001,-.177],[.94,-.177],[.99,-.155],[1.013,-.097],[1.008,-.049],[.988,-.006],[.947,.012],[.001,.012]]);top.scale.set(3.4,1,1.78);
 // Fine biscuit-coloured strata along the cut edge of the miniature landscape.
 const band=lathe(p,kind==='fly'?'#d7e6e6':'#e8cfaa',[[.985,-.269],[.999,-.25],[1,-.235],[.997,-.228]]);band.scale.set(3.42,1,1.78);
 shadow(p,0,0,3.95,2.22,.20,-.415);
}
function leaf(p,c,x,y,z,rx,ry,rz,angle,turn=0){
 const v=ball(p,c,x,y,z,rx,ry,rz);v.rotation.z=angle;v.rotation.y=turn;return v;
}
function grass(p,x,z,s,angle=0){
 const g=group(p,x,.012,z);g.scale.setScalar(s);g.rotation.y=angle;
 [[-.058,.098,.046,.131,.49],[.025,.145,.044,.16,-.18],[.094,.074,.043,.096,-.68]].forEach(([a,b,c,d,e],i)=>leaf(g,['#73a969','#85b56d','#94bd76'][i],a,b,.005*i,c,d,.035,e));
}
function flower(p,x,z,h,c,angle=0){
 const o=group(p,x,.018,z);o.rotation.y=angle;
 tube(o,'#80a667',[[0,.008,0],[.014,h*.59,-.009],[.045,h,0]],.016);
 leaf(o,'#86b36c',-.041,h*.38,0,.034,.093,.027,.76);
 leaf(o,'#a2be74',.07,h*.53,-.001,.03,.085,.026,-.79);
 const f=group(o,.045,h,.006);f.rotation.x=-.20;f.rotation.z=angle*.4;
 const r=Math.max(.035,Math.min(.089,h*.20));
 for(let i=0;i<6;i++){const a=i*Math.PI/3;leaf(f,c,r*.85*Math.sin(a),r*.85*Math.cos(a),0,r*.58,r*.83,r*.30,-a)}
 ball(f,'#f5bf53',0,0,.022,r*.53,r*.51,r*.34);
}
function butterfly(p,x,y,z,s,c,rot){
 const b=group(p,x,y,z);b.rotation.set(-.12,rot,.22);b.scale.setScalar(s);
 for(const k of [-1,1]){
  const w=group(b,0,0,0);w.rotation.y=k*-.34;
  const wing=(xx,yy,rx,ry,rz)=>{
   const a=ball(w,'#885d49',k*xx,yy,0,rx,ry,.027);a.rotation.z=k*rz;
   const b=ball(w,c,k*xx,yy,.02,rx*.89,ry*.89,.018);b.rotation.z=k*rz;
  };wing(.103,.067,.075,.133,-.6);wing(.084,-.052,.069,.082,.52);
  ball(w,'#fff3ca',k*.15,.129,.044,.014,.023,.008);
  tube(b,'#875946',[[k*.008,.044,0],[k*.025,.095,0],[k*.046,.113,0]],.006);
 }
 ball(b,'#76513c',0,-.012,.026,.016,.089,.019);return b;
}
function decorate(p,kind){
 const rnd=seedRand(184);
 if(kind==='earth'||kind==='nap'){
  const sites=[[-2.62,.48,.46,'#fff9dc'],[-2.47,.64,.31,'#ffbb93'],[-2.78,.38,.27,'#ffe18b'],[2.51,.56,.54,'#fff9eb'],[2.71,.41,.37,'#f9c85e'],[2.39,.76,.32,'#ffc3b0'],[-1.76,1.16,.245,'#fff4d2'],[1.44,1.30,.21,'#fff8e4'],[-.47,1.41,.135,'#fffce6'],[-2.52,-.94,.35,'#f8d98b'],[2.65,-.64,.275,'#fff4dc']];
  sites.forEach(([x,z,h,c])=>flower(p,x,z,h,c,(rnd()-.5)*.95));
  for(let i=0;i<45;i++){
   const a=rnd()*Math.PI*2,r=.59+rnd()*.37,x=3.32*r*Math.cos(a),z=1.72*r*Math.sin(a);
   if(Math.abs(x)<2&&Math.abs(z)<.79)continue;
   if(i%2===0)grass(p,x,z,.42+rnd()*.62,rnd()*6);
   else {const peb=ball(p,i%3?'#bad389':'#dbd9a6',x,.03,z,.045+rnd()*.07,.024+rnd()*.024,.047+rnd()*.04);peb.rotation.y=rnd()*6}
  }
 }
}
function basket(p){
 const b=group(p,-.66,.42,.25);b.rotation.z=.08;
 lathe(b,'#e0ac65',[[.001,-.18],[.21,-.18],[.27,-.125],[.3,.135],[.32,.15],[.32,.169],[.272,.16],[.249,-.117],[.001,-.13]],0,0,0,.72);
 for(let j=0;j<4;j++){
 const ring=mesh(b,new T.TorusGeometry(.248+j*.011,.009,8,48),'#c2894d',0,-.115+j*.06,0);ring.rotation.x=Math.PI/2;ring.scale.y=.71;
 }
 tube(b,'#c89253',[[-.279,.143,0],[-.24,.39,0],[0,.56,0],[.24,.39,0],[.28,.143,0]],.034);
 for(let i=0;i<3;i++){const pk=plate(b,['#f49078','#f7ca70','#79c4d0'][i],.134,.20,.09,.022,(i-1)*.129,.206,(i%2)*.025);pk.rotation.z=(i-1)*-.22}
 const cloth=plate(b,'#f3b2a5',.29,.19,.028,.012,.045,.12,.198);cloth.rotation.z=-.15;
 for(let i=-1;i<=1;i++)tube(cloth,'#ffddd3',[[i*.08,-.087,.023],[i*.08,.087,.023]],.008);
}
function tree(p,x,z,size){
 const t=group(p,x,0,z);t.scale.setScalar(size);
 tube(t,'#b58c67',[[0,0,0],[-.02,.9,0],[.08,1.91,0]],.092);
 tube(t,'#b58c67',[[.005,.82,0],[-.22,1.14,0],[-.39,1.44,.01]],.062);
 for(const [a,b,d,r,c] of [[-.4,1.7,0,.56,'#9ac684'],[.28,1.89,.02,.64,'#b2d494'],[-.1,2.16,-.07,.62,'#b3d895'],[.02,1.59,.17,.49,'#9fc984']])ball(t,c,a,b,d,r,r*.95,r*.68);
}
function cake(p){
 const o=group(p,0,.04,.99);
 lathe(o,'#f1a29b',[[.001,0],[.41,0],[.432,.035],[.434,.31],[.412,.34],[.001,.34]]);
 lathe(o,'#fff3db',[[.001,.26],[.425,.262],[.451,.285],[.45,.344],[.418,.366],[.001,.368]]);
 for(let i=0;i<14;i++){const a=i*Math.PI/7;ball(o,'#fff3db',.432*Math.cos(a),.268,.432*Math.sin(a),.038,.035+(i%3)*.018,.037)}
 for(let i=0;i<5;i++){const a=i*1.257;const f=group(o,.26*Math.cos(a),.367,.26*Math.sin(a));
 lathe(f,'#e86b51',[[.001,0],[.086,.012],[.098,.068],[.071,.148],[.001,.208]]);
 for(let j=0;j<7;j++){const t=j*.898;ball(f,'#ffc17a',.091*Math.cos(t),.075,.091*Math.sin(t),.007,.013,.007)}}
}
function sign(p){
 const o=group(p,-2.62,0,.44);
 tube(o,'#e3ac81',[[0,0,0],[0,2.0,0]],.055);
 const label=decal((g,w,h)=>{g.fillStyle='#fff6dc';g.fillRect(0,0,w,h);g.fillStyle='#74c6d2';g.fillRect(0,0,w,65);g.fillStyle='#f2cb77';g.fillRect(0,190,w,66);g.fillStyle='#6c524d';g.font='bold 93px sans-serif';g.textAlign='center';g.fillText('公交',w/2,159)},256,256);
 const disk=mesh(o,new T.CylinderGeometry(.313,.313,.08,64),'#cb9c72',0,1.92,0);
 disk.rotation.x=Math.PI/2;
 mesh(o,new T.CircleGeometry(.301,64),new T.MeshStandardMaterial({map:label}),0,1.92,.042);
 const board=group(p,2.14,0,-.78);
 for(const k of [-1,1])tube(board,'#94b8ac',[[k*.52,0,0],[k*.52,1.16,0]],.044);
 plate(board,'#9fcdd1',1.32,.78,.10,.085,0,1.14,0);
 plate(board,'#fff7e7',1.20,.66,.035,.055,0,1.14,.078);
 plate(board,'#eea18f',.53,.22,.025,.054,.09,1.13,.115);
 for(let j=0;j<3;j++)plate(board,'#fff5de',.075,.068,.01,.008,-.07+j*.145,1.155,.137);
 for(const k of [-1,1])ball(board,ink,.09+k*.17,1.015,.13,.044,.045,.018);
}
function shell(p,x,z,c,s){
 const o=group(p,x,.036,z);o.scale.setScalar(s);o.rotation.x=-1.13;
 for(let i=-2;i<=2;i++){const a=i*.25;const rib=ball(o,c,Math.sin(a)*.09,Math.cos(a)*.09,0,.040,.108,.028);rib.rotation.z=-a}
}
function ocean(p){
 shell(p,-2.45,.54,'#f6ad9d',1.52);shell(p,2.58,.58,'#f7c998',1.37);shell(p,1.85,1.03,'#fff0d0',.90);
 const star=group(p,-1.83,.046,1.04);for(let j=0;j<5;j++){const a=j*Math.PI*2/5;const l=ball(star,'#ea9d75',.085*Math.sin(a),0,.085*Math.cos(a),.052,.034,.14);l.rotation.y=a}
}
function sleepProps(p){
 const bottle=group(p,-2.24,.1,-.8);lathe(bottle,'#fff1d7',[[.001,0],[.112,.01],[.12,.20],[.09,.25],[.001,.25]]);ball(bottle,'#bed797',0,.26,0,.102,.037,.098);ball(bottle,'#d4e2b4',0,.30,0,.046,.047,.046);
 for(const [x,z,c] of [[2.23,-.6,'#dedad0'],[2.64,-.45,'#e8b689']]){const cat=group(p,x,0,z);ball(cat,c,0,.15,0,.163,.18,.13);ball(cat,c,0,.32,.01,.167,.133,.125);for(const k of [-1,1]){const e=mesh(cat,new T.ConeGeometry(.061,.119,20),c,k*.107,.427,.009);e.rotation.z=-k*.20;ball(cat,ink,k*.060,.328,.127,.012)}}
 const duck=group(p,0,.09,-1.05);ball(duck,'#fff8e6',0,.06,0,.223,.105,.12);ball(duck,'#fff8e6',-.157,.15,0,.10);ball(duck,'#edb665',-.244,.134,.037,.062,.031,.039);ball(duck,ink,-.186,.173,.078,.014);
}
function glint(p,x,y,z,s){
 const sh=new T.Shape();sh.moveTo(0,s);sh.quadraticCurveTo(s*.14,s*.12,s*.66,0);sh.quadraticCurveTo(s*.12,-s*.15,0,-s);sh.quadraticCurveTo(-s*.12,-s*.15,-s*.66,0);sh.quadraticCurveTo(-s*.12,s*.14,0,s);return relief(p,'#fff4cc',sh,.012,x,y,z);
}
export function makeScene(p,id){
 const studio=['stand','sit','hungry','book'].includes(id);
 const kind=studio?'studio':id==='beach'?'beach':id==='fly'?'fly':id==='nap'?'nap':'earth';
 platform(p,kind);decorate(p,kind);const movers=[];
 const model=(parent,white,opt)=>{
  const standingBody=!opt.step&&!['sit','swing'].includes(opt.style);
  const ch=character(parent,white,{...opt,standingBody,beadEyes:true});
  const setEyes=plushCoat(ch,opt.mood);
  ch.root.userData.moving=true;
  const phase=white?.25:1.51,tilt=ch.head.rotation.z;
  movers.push(t=>{
   const cycle=(t+phase)%(white?4.05:4.71);
   setEyes(1-T.MathUtils.smoothstep(cycle,0,.09)*(1-T.MathUtils.smoothstep(cycle,.12,.26)));
   ch.head.rotation.z=tilt+.011*Math.sin(t*1.3+phase);
   if(opt.step){
    const stride=Math.sin(t*2.35+phase);
    ch.body.rotation.z=.028*stride;
    ch.root.position.y=.02+.033*stride*stride;
   }
  });
  return ch;
 };
 const put=(w,x,z,opt)=>{
  const ch=model(p,w,opt);ch.root.position.set(x,.018,z);shadow(p,x,z,.83,.48,.23);return ch;
 };
 let a,b;
 switch(id){
 case 'walk':
  sidewalk(p);hedges(p);heartCloud(p);
  a=put(true,-.99,.10,{style:id,step:1,arms:['front','raised'],tilt:.077,turn:.10});
  b=put(false,1.00,-.055,{style:id,step:-1,arms:['walk','relax'],tilt:-.069,turn:-.115});break;
 case 'beach':
  a=put(true,-.98,.25,{brows:true,arms:['peace','front'],turn:.09});
  a.shoulders[0].rotation.set(-1.85,0,-.38);
  b=put(false,.97,-.25,{arms:['hold','relax']});beachfront(p,movers);ocean(p);break;
 case 'picnic':
  a=put(true,.98,.21,{mood:'open',step:1,arms:['walk','raised'],tilt:.09});b=put(false,-.99,-.15,{mood:'smile',step:1,arms:['hold','relax']});basket(b.root);break;
 case 'trip':
  a=put(true,-1.08,.03,{style:id,mood:'open',step:-1,arms:['hold','hold']});b=put(false,1.12,-.03,{style:id,mood:'smile',step:1,arms:['hold','relax']});
  tube(p,'#dfb65e',[[-.40,.66,.24],[-.24,.575,.30],[.02,.36,.31],[.24,.43,.30],[.49,.67,.22]],.031);break;
 case 'swing': {
  const rig=group(p,-1.02,3.54,.055);rig.userData.moving=true;const drop=3.02;const seat=group(rig,0,-drop,0);
  a=model(seat,true,{style:'swing',mood:'open',arms:['walk','raised']});a.root.position.y=-.07;
  const board=plate(seat,'#d9a96e',2.22,.83,.106,.085,0,0,0);board.rotation.x=-Math.PI/2;
  for(const k of [-1,1])for(const v of [-1,1])tube(seat,'#be9d74',[[k*1.065,.01,v*.288],[k*1.065,drop,v*.023]],.024);
  tree(p,-2.56,-.53,1.29);tree(p,2.61,-.83,.95);tube(p,'#bd9770',[[-2.49,2.42,-.54],[-2.18,3.42,-.14],[-1.95,3.54,.04],[.12,3.54,.05]],.071);
  b=put(false,1.04,-.27,{arms:['raised','hold'],turn:-.38,mood:'smile'});shadow(p,-1.02,.10,1.05,.47,.19);movers.push(t=>rig.rotation.x=.123*Math.sin(t*1.15));break;}
 case 'fly':
  a=put(true,-.98,.01,{style:id,mood:'open',arms:['raised','raised'],tilt:.06});b=put(false,1.05,-.06,{style:id,arms:['front','hold']});
  for(const [ch,angle,height] of [[a,.19,.63],[b,-.16,.32]]){ch.root.userData.moving=true;ch.root.rotation.z=angle;movers.push(t=>ch.root.position.y=height+.055*Math.sin(t*1.6+angle*7))}
  for(const [x,z,s] of [[-2,.24,.64],[2.2,-.25,.73],[-.28,.67,.42]])cloud(p,x,.19,z,s);
  {const sun=group(p,-2.6,2.64,-.72);ball(sun,'#ffda77',0,0,0,.337,.336,.118);for(let i=0;i<9;i++){let t=i*Math.PI*2/9;leaf(sun,'#f8bf69',.44*Math.sin(t),.44*Math.cos(t),0,.036,.078,.027,-t)}for(const k of [-1,1])ball(sun,ink,k*.104,.012,.115,.019);tube(sun,ink,[[-.034,-.038,.119],[0,-.054,.12],[.034,-.038,.119]],.01)}break;
 case 'nap':
  a=put(true,-1.04,.59,{arms:['walk','walk']});b=put(false,.99,.50,{mood:'sleep',arms:['walk','raised']});
  for(const [ch,t] of [[a,-.17],[b,.17]]){ch.root.rotation.set(-1.22,0,t,'ZXY');ch.root.position.y=.63;ch.root.position.z=1.12;}
  sleepProps(p);break;
 case 'bus':sidewalk(p,true);tree(p,-2.30,-.89,1.20);hedges(p);a=put(true,.92,.36,{style:id,mood:'open',arms:['front','hold']});b=put(false,-1.03,.18,{style:id,mood:'smile',arms:['hold','relax']});sign(p);break;
 case 'hungry':a=put(true,-1.04,.1,{style:id,mood:'spark',arms:['hold','front']});b=put(false,1.04,-.04,{style:id,mood:'spark',arms:['hold','front']});break;
 case 'book':case 'flowerdress':case 'selfie':case 'stand':case 'sit':
 a=put(true,0,.095,{style:id,mood:['stand','sit'].includes(id)?'smile':'open',arms:id==='book'?['hold','hold']:id==='selfie'?['relax','peace']:id==='sit'?['front','front']:['relax','relax'],tilt:id==='stand'||id==='sit'?0:.065});break;
 case 'cake':case 'portrait': {
  const pose=id==='portrait';a=put(true,.93,.085,{style:id,mood:pose?'spark':'open',arms:['hold','peace'],tilt:.12});
  b=put(false,-.96,-.18,{style:id,mood:pose?'spark':'wink',arms:['peace','front'],tilt:-.12});
  if(!pose){
   const cloth=plate(p,'#d2ecf2',1.75,.98,.035,.068,0,.044,.95);cloth.rotation.x=-Math.PI/2;
   for(let j=-2;j<=2;j++)plate(cloth,'#95c9df',.064,.88,.008,.005,j*.31,0,.029);
   cake(p);
  }const h=pose?a.head:b.head;butterfly(h,-.38,1.76,.175,.76,pose?'#f6c6c4':'#96cbea',.2);break;}
 case 'camera':a=put(true,.99,.20,{turn:0});a.root.rotation.y=Math.PI+.18;b=put(false,-1.00,-.06,{style:id,mood:'wink',arms:['hold','hold'],turn:.17});break;
 }
 if(kind==='earth'&&!['bus','swing','walk','trip','camera','portrait','cake'].includes(id)){
  const bugs=[[-2.45,1.44,-.32,.90,'#f2b979',.28],[2.34,1.87,-.46,.88,'#f3b2a8',-.33]];
  if(id==='picnic')bugs.push([-2.24,.55,.95,1.08,'#91c8e5',.25]);
  for(const [x,y,z,s,c,r] of bugs){const o=butterfly(p,x,y,z,s,c,r);o.userData.moving=true;movers.push(t=>{o.position.y=y+.034*Math.sin(t*1.55+x);o.rotation.z=.19+.085*Math.sin(t*1.3+x)})}
 }
 if(kind!=='studio'){
  if(id!=='walk')cloud(p,-3.49,2.43,-1.67,.48);cloud(p,3.31,2.63,-1.94,.65);
  cloud(p,2.55,2.18,-1.77,.23);glint(p,-2.68,2.03,-.63,.085);glint(p,2.83,1.67,-.69,.068);
 }
 movers.forEach(fn=>fn(0));
 return {movers,kind,view:id==='nap'?'above':'front',height:id==='swing'||id==='fly'?4.54:3.92};
}
