import {T,ink,mat,group,mesh,ball,tube,lathe,plate,relief,outline,decal} from './geometry.js';
import {standingBody} from './standing-body.js';
const white='#fff9f3', cocoa='#d9a080', rose='#ffa8a9', honey='#ffc975';
const headProfile=[[.001,0],[.38,.012],[.68,.065],[.89,.16],[.986,.32],[1.0,.49],[.988,.64],[.984,.82],[.952,1.05],[.881,1.25],[.745,1.44],[.54,1.60],[.29,1.699],[.148,1.725],[.002,1.733]];
function face(isWhite,mood,brows,blink,beadEyes) {
 const base=isWhite?white:cocoa;
 const tex=decal((g,w,h)=>{
  g.fillStyle=base;g.fillRect(0,0,w,h);
  // Draw in frontal model coordinates. The UVs project this artwork onto the curved surface.
  g.setTransform(w/2.04,0,0,-h/1.75,w/2,h);
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
  const stroke=(fn,l=.035)=>{g.beginPath();fn();g.lineWidth=l;g.lineCap='round';g.lineJoin='round';g.strokeStyle=ink;g.stroke()};
  for(const side of [-1,1]){
   const x=side*.40; dot(side*.704,.337,.18,isWhite?'#ffc2bc':'#f9c37f');
   if(mood==='sleep'||(mood==='wink'&&side===1)) {
    stroke(()=>{g.moveTo(x-.068,.632);g.quadraticCurveTo(x,.655,x+.068,.632)},.047);
   } else if(!blink&&!beadEyes){dot(x,.643,.092,ink);if(mood==='spark'){dot(x-.018,.673,.024,'#fffbee');dot(x+.024,.627,.012,'#fffbee')}}
   if(brows)stroke(()=>{g.moveTo(x-side*.023,.899);g.lineTo(x+side*.049,.93)},.031);
  }
  if(['open','wink','spark','sleepBubble'].includes(mood)){
   g.beginPath();g.moveTo(-.069,.60);g.bezierCurveTo(-.084,.53,-.114,.421,-.006,.411);
   g.bezierCurveTo(.104,.403,.097,.508,.071,.604);g.quadraticCurveTo(.026,.593,0,.62);g.quadraticCurveTo(-.034,.593,-.069,.60);
   g.fillStyle=isWhite?'#ff9f9f':'#f78d86';g.fill();g.strokeStyle=ink;g.lineWidth=.031;g.stroke();
  }
  stroke(()=>{g.moveTo(-.1,.633);g.bezierCurveTo(-.101,.567,-.046,.573,0,.622);g.bezierCurveTo(.043,.576,.101,.568,.101,.633)},.035);
 },1024,1024);
 const material=new T.MeshStandardMaterial({map:tex,roughness:.84});
 if(blink&&!beadEyes){
  material.onBeforeCompile=shader=>{
   shader.uniforms.eyeOpen=blink;
   shader.uniforms.eyeInk={value:new T.Color(ink)};
   shader.fragmentShader='uniform float eyeOpen;\nuniform vec3 eyeInk;\n'+shader.fragmentShader;
   // Use the same frontal coordinates as the painted face. The closed eyelid makes a small arc.
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    vec2 eye = vec2(abs((vMapUv.x - 0.5) * 2.04) - 0.40, vMapUv.y * 1.75 - 0.643);
    eye.y += (1.0-eyeOpen) * (0.015 + 0.018 * pow(min(abs(eye.x)/0.092,1.0),2.0));
    float radius = length(eye / vec2(0.092, mix(0.014,0.092,eyeOpen)));
    float aa = max(fwidth(radius), 0.008);
    diffuseColor.rgb = mix(diffuseColor.rgb, eyeInk, 1.0-smoothstep(1.0-aa,1.0+aa,radius));`);
  };
 }
 return material;
}
function sculptEar(parent,skin){
 const profile=[[.0001,-.125],[.08,-.116],[.15,-.080],[.195,-.02],[.203,.035],[.19,.084],[.167,.112],[.148,.118],[.136,.108],[.125,.087],[.098,.067],[.058,.057],[.0001,.055]];
 const g=new T.LatheGeometry(profile.map(([r,v])=>new T.Vector2(r,v)),64);
 // Batch the recessed cup and the outer skin into two draw calls.
 const skinIndices=[],cupIndices=[],indices=g.index.array;
 for(let i=0;i<64;i++){
  const start=i*(profile.length-1)*6;
  skinIndices.push(...indices.subarray(start,start+48));
  cupIndices.push(...indices.subarray(start+48,start+(profile.length-1)*6));
 }
 g.setIndex([...skinIndices,...cupIndices]);g.clearGroups();
 g.addGroup(0,skinIndices.length,0);g.addGroup(skinIndices.length,cupIndices.length,1);
 const o=mesh(parent,g,[mat(skin),mat(ink)]);o.rotation.x=Math.PI/2;outline(o,.011);
}
function makeHead(p,isWhite,style,opt){
 const h=group(p,0,.94,0);h.name='头部';const skin=isWhite?white:cocoa;
 const geom=lathe(h,face(isWhite,opt.mood??(isWhite?'smile':'open'),opt.brows,opt.blink,opt.beadEyes),headProfile,0,0,0,.78);
 const indexed=geom.geometry;geom.geometry=indexed.toNonIndexed();indexed.dispose();
 const uv=geom.geometry.attributes.uv,pos=geom.geometry.attributes.position;
 for(let i=0;i<pos.count;i+=3){
  const front=pos.getZ(i)+pos.getZ(i+1)+pos.getZ(i+2)>0;
  for(let j=i;j<i+3;j++)uv.setXY(j,front?.5+pos.getX(j)/2.04:.002,front?.005+pos.getY(j)/1.75:.985);
 }
 outline(geom,.016);
 for(const side of [-1,1]){
  const ear=group(h,side*.752,1.535,-.012);ear.rotation.z=-side*.21;ear.rotation.y=side*.22;
  if(isWhite)outline(ball(ear,ink,0,0,0,.204,.207,.135),.011);
  else sculptEar(ear,skin);
 }
 const headSurfaces=[...h.children];
 h.rotation.z=opt.tilt??(isWhite?.045:-.045);h.rotation.y=opt.turn??0;
 if(style==='trip'){
  if(isWhite){
   lathe(h,'#91d6e8',[[1.018,.86],[1.043,.90],[.985,1.11],[.925,1.25],[.81,1.46],[.59,1.64],[.33,1.735],[.001,1.765]],0,0,0,.81);
   lathe(h,'#77c7db',[[1.031,.9],[1.044,.905],[1.047,.92],[1.034,.927]],0,0,0,.81);
   lathe(h,'#77c7db',[[.934,1.245],[.935,1.255],[.919,1.269]],0,0,0,.81);
  }else{
   const hat=group(h,.15,1.69,0);hat.rotation.z=-.12;
   ball(hat,'#ffce6d',0,0,0,.32,.2,.28);ball(hat,'#ffe28d',-.14,-.025,.18,.29,.047,.23);
  }
 }
 if(style==='flowerdress'){
  const cap=lathe(h,'#afcf77',[[1.01,.85],[1.05,.93],[.94,1.24],[.76,1.49],[.46,1.69],[.001,1.76]],0,0,0,.82);
  for(let i=0;i<32;i++){const a=i/32*Math.PI*2;ball(cap,'#b8d784',1.015*Math.sin(a),.906,1.015*Math.cos(a),.096,.052,.094)}
  for(const k of [-1,1])tube(h,ink,[[k*.45-.066,1.27,.627],[k*.45,1.30,.65],[k*.45+.066,1.27,.627]],.023);
  tube(h,ink,[[-.09,1.245,.739],[-.045,1.22,.741],[0,1.249,.745],[.045,1.226,.742],[.09,1.248,.738]],.015);
 }
 return {head:h,headSurfaces};
}
function foot(p,skin,isWhite,side,step,sitting){
 const f=group(p,side*(sitting?.48:.365),sitting?.2:.225,step?.24:.045);
 f.rotation.x=sitting?.98:(step? .69: .04); f.rotation.z=side*(sitting?.17:.06);
 outline(ball(f,skin,0,.025,0,.227,.265,.253),.009);
 if(isWhite)ball(f,ink,0,-.142,.018,.212,.107,.237);
 if(step)f.position.y+=.095;
 return f;
}
function arm(p,skin,side,pose){
 const angles={relax:.20,walk:.77,raised:1.94,front:.36,peace:2.66,hold:.7};
 const a=group(p,side*.485,.852,.035);a.rotation.z=side*(angles[pose]??.2);
 a.rotation.x=['hold','front','peace'].includes(pose)?-.97:-.19;
 const hand=ball(a,skin,0,-.211,0,.158,.302,.174);outline(hand,.009);
 if(pose==='peace'){
  for(const k of [-1,1])ball(a,skin,k*.061,-.462,0,.068,.107,.085);
  tube(a,ink,[[-.06,-.36,.124],[-.017,-.34,.15],[.02,-.365,.153]],.012);
 }
 return a;
}
function bag(p,c='#f6c65d',side=-1) {
 const x=side*.48;
 const pts=[[-side*.42,1.06,.20],[-side*.32,.926,.369],[0,.736,.496],[side*.29,.523,.491],[x,.388,.39]];
 tube(p,'#d89d4c',pts,.054);tube(p,c,pts.map(([a,b,d])=>[a,b,d+.012]),.047);
 tube(p,c,[[-side*.42,1.055,.2],[-side*.43,1.05,-.14],[-side*.19,.87,-.382],[side*.27,.59,-.392],[x,.375,-.16],[x,.35,.37]],.041);
 const b=group(p,x,.36,.397);b.rotation.z=side*.21;
 outline(plate(b,c,.38,.30,.13,.12),.009);
 tube(b,'#d79c45',[[-.143,.041,.087],[0,-.019,.096],[.145,.04,.087]],.012);
 ball(b,'#fff0b1',0,-.045,.095,.022,.019,.009);
}
function camera(p,up=false,moving=false){
 const o=group(p,up?.16:0,up?1.47:.46,up?.85:.548);o.rotation.z=-.045;
 if(!up&&!moving)for(const k of [-1,1]) {
 const pts=[[k*.49,1.07,.17],[k*.48,.95,.307],[k*.367,.733,.432],[k*.237,.559,.55]];
 tube(p,'#816356',pts,.038);tube(p,'#fff4dc',pts.map(([x,y,z])=>[x,y,z+.015]),.028);
 }
 outline(plate(o,'#f3a6aa',.56,.355,.146,.067),.010);
 ball(o,'#8e625a',.034,-.008,.095,.119,.119,.036);
 ball(o,'#a1e2e5',.034,-.008,.13,.085,.085,.022);
 ball(o,'#e6fcf2',.003,.024,.151,.025,.019,.004);
 plate(o,ink,.091,.055,.018,.015,-.178,.095,.088);plate(o,'#fff9df',.057,.030,.014,.007,-.181,.097,.105);
 plate(o,'#674138',.069,.046,.012,.012,.181,.099,.09);
 plate(o,'#ca7e84',.099,.027,.057,.012,-.147,.193,0);
 return o;
}
function backpack(p,c){
 outline(plate(p,c,.87,.67,.29,.18,0,.603,-.4),.013);
 for(const k of [-1,1])tube(p,c,[[k*.34,.91,-.46],[k*.46,1.06,-.145],[k*.5,1.01,.16],[k*.52,.78,.344],[k*.52,.54,.265],[k*.52,.49,-.26]],.05);
}
function spoon(p){
 const s=group(p,-.52,.55,.49);s.rotation.z=.75;
 ball(s,'#e6b389',0,-.2,0,.112,.145,.056);ball(s,'#c49674',0,-.19,.046,.073,.09,.019);
 tube(s,'#e2b58e',[[0,-.13,0],[0,.30,0]],.04);
}
function costume(p,style){
 const tunic=group(p);tunic.scale.set(1.09,1,1.14);
 const dress=lathe(tunic,style==='book'?'#ffcf71':'#bedc8a',[[.001,.19],[.64,.205],[.69,.26],[.662,.53],[.595,.88],[.505,1.02],[.001,1.04]],0,0,0,.79);
 if(style==='flowerdress')for(let i=0;i<11;i++){
  const a=i*Math.PI*2/11,y=.30+(i%3)*.085,r=.692-(y-.26)*.10;const f=group(tunic,r*Math.sin(a),y,r*.79*Math.cos(a));f.rotation.y=a;
  for(let j=0;j<5;j++){const t=j*Math.PI*2/5;ball(f,'#fff8e2',.036*Math.sin(t),.036*Math.cos(t),.007,.034,.035,.01)}ball(f,'#f1c972',0,0,.019,.025,.024,.009);
 }
 if(style==='book'){
  const b=group(p,.10,.635,.60);b.rotation.z=-.12;
  plate(b,'#6caec6',.57,.71,.10,.035);plate(b,'#fff1d6',.526,.669,.092,.022,0,.012,.028);
  plate(b,'#88d2e4',.56,.69,.027,.031,0,-.003,.093);
  for(const k of [-1,1])plate(b,'#d7f0ed',.087,.075,.009,.017,k*.103,.12,.115);
  const charm=group(p,-.45,.42,.43);
  ball(charm,cocoa,0,0,0,.135,.114,.043);for(const k of [-1,1]){ball(charm,cocoa,k*.109,.083,0,.052);ball(charm,ink,k*.042,.01,.045,.011)}
 }
 return dress;
}
export function character(parent,isWhite,opt={}){
 const style=opt.style??'bare', skin=isWhite?white:cocoa;
 const root=group(parent);root.name=isWhite?'一二':'布布';
 const feet=[];let cameraProp;
 const body=group(root),p=body;body.name='躯干与四肢';
 body.scale.set(1.14,1,1.18);
 if(opt.standingBody){
  standingBody(body,skin,isWhite);
 }
 else{
 lathe(p,skin,[[.001,.108],[.28,.124],[.474,.184],[.568,.293],[.606,.52],[.596,.75],[.52,.954],[.37,1.10],[.001,1.15]],0,0,0,.77);
 const sit=style==='sit'||style==='swing';
 for(const k of [-1,1])feet.push(foot(p,skin,isWhite,k,opt.step===k,sit));
 }
 ball(body,skin,.025,.39,-.449,.142,.142,.134);
 if(isWhite){
  ball(body,ink,0,.961,.014,.543,.105,.43);
  for(const k of [-1,1]){const l=ball(body,ink,k*.072,.883,.422,.088,.132,.059);l.rotation.z=k*.42}
 }
 const {head:h,headSurfaces}=makeHead(root,isWhite,style,opt);
 const arms=opt.arms??['relax','relax'];
 const shoulders=[arm(body,skin,-1,arms[0]),arm(body,skin,1,arms[1])];
 for(const [i,shoulder] of shoulders.entries()){
   const side=i*2-1;
   // Anchor the arm at the neck seam. Its local downward axis defines the resting pose.
   shoulder.position.set(side*.555,h.position.y,.105);
 }
 const coatParts=[...body.children,...headSurfaces];
 if(style==='walk'||style==='camera'){
  if(isWhite)bag(p);else cameraProp=camera(p,style==='camera',opt.movingCamera);
 }
 if(style==='selfie'||style==='portrait'||style==='cake'&&isWhite)bag(p,isWhite?'#ffda72':'#74c6db',isWhite?-1:1);
 if(style==='hungry'){bag(p,'#ffcf65',1);spoon(p)}
 if(style==='trip'){
  backpack(p,isWhite?'#fa9c9e':'#82cde2');
  if(isWhite){const f=group(p,-.67,.63,.23);f.rotation.z=.47;
   tube(f,'#e1b265',[[0,-.07,0],[0,.66,0]],.025);
   const s=new T.Shape();s.moveTo(-.018,.63);s.lineTo(-.314,.404);s.lineTo(-.018,.362);s.closePath();relief(f,'#f28788',s,.023);}
 }
 if(style==='fly')for(const k of [-1,1]){
  const w=group(p,k*.57,.87,-.28);w.rotation.z=k*-.20;
  for(let i=0;i<3;i++){const f=ball(w,'#fffdf7',k*(.10+i*.092),.04+i*.073,-i*.013,.122,.088+i*.009,.06);f.rotation.z=k*(.33+i*.1)}
 }
 if(style==='book'||style==='flowerdress')costume(p,style);
 if(style==='bus'){
  const b=group(p,isWhite?.69:-.67,.33,.215);
  plate(b,'#99d5e7',.31,.274,.145,.102);
  tube(b,'#cda877',[[-.091,.11,0],[-.086,.217,0],[0,.254,0],[.09,.217,0],[.094,.10,0]],.021);
  if(isWhite)bag(p,'#ffa7ac',-1);
 }
 return {root,body,head:h,shoulders,feet,cameraProp,coatParts};
}
