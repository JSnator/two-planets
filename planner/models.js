// All models are built from simple shapes in code. One unit = one tile. +z is the front.
function Builder(){
  const solid={p:[],n:[],c:[]},glow={p:[],n:[],c:[]},lights=[];
  const M=new THREE.Matrix4(),E=new THREE.Euler(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S=new THREE.Vector3(),NM=new THREE.Matrix3(),K=new THREE.Color();
  function add(g,x,y,z,col,o={}){
    if(g.index)g=g.toNonIndexed();
    E.set(o.rx||0,o.ry||0,o.rz||0);Q.setFromEuler(E);S.set(o.sx||1,o.sy||1,o.sz||1);
    M.compose(V.set(x,y,z),Q,S);NM.getNormalMatrix(M);
    const out=o.glow?glow:solid,P=g.attributes.position,N=g.attributes.normal;K.set(col);
    for(let i=0;i<P.count;i++){
      V.fromBufferAttribute(P,i).applyMatrix4(M);out.p.push(V.x,V.y,V.z);
      V.fromBufferAttribute(N,i).applyMatrix3(NM).normalize();out.n.push(V.x,V.y,V.z);
      const k=o.glow?1:.93+.09*V.y;out.c.push(Math.min(1,K.r*k),Math.min(1,K.g*k),Math.min(1,K.b*k));
    }
    g.dispose();
  }
  const b={
    // rounded box, y is its bottom
    box(w,h,d,x,y,z,col,o={}){
      const r=Math.min(o.r===undefined?.05:o.r,w/2.01,h/2.01,d/2.01),g=new THREE.BoxGeometry(3,3,3,3,3,3),P=g.attributes.position,N=g.attributes.normal,v=new THREE.Vector3(),H=[w/2,h/2,d/2];
      if(r<.012){add(new THREE.BoxGeometry(w,h,d),x,y+h/2,z,col,o);return b}
      for(let i=0;i<P.count;i++){
        const a=[P.getX(i),P.getY(i),P.getZ(i)].map((q,k)=>Math.abs(q)>1?Math.sign(q)*H[k]:Math.sign(q)*(H[k]-r)),c=a.map((q,k)=>Math.max(-H[k]+r,Math.min(H[k]-r,q)));
        v.set(a[0]-c[0],a[1]-c[1],a[2]-c[2]).normalize();
        P.setXYZ(i,c[0]+v.x*r,c[1]+v.y*r,c[2]+v.z*r);N.setXYZ(i,v.x,v.y,v.z);
      }
      add(g,x,y+h/2,z,col,o);return b},
    cyl(rt,rb,h,x,y,z,col,o={}){add(new THREE.CylinderGeometry(rt,rb,h,o.seg||14),x,y+(o.mid?0:h/2),z,col,o);return b},
    cone(r,h,x,y,z,col,o={}){return b.cyl(.001,r,h,x,y,z,col,o)},
    ball(r,x,y,z,col,o={}){add(new THREE.IcosahedronGeometry(r,o.lo?1:2),x,y,z,col,o);return b},
    dome(r,x,y,z,col,o={}){add(new THREE.SphereGeometry(r,18,8,0,Math.PI*2,0,Math.PI/2),x,y,z,col,o);return b},
    ring(r,t,x,y,z,col,o={}){add(new THREE.TorusGeometry(r,t,8,20),x,y,z,col,{rx:Math.PI/2,...o});return b},
    // gable roof, ridge runs along x
    gable(w,h,d,x,y,z,col,o={}){
      const s=new THREE.Shape();s.moveTo(-d/2,0);s.lineTo(d/2,0);s.lineTo(0,h);
      const g=new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:false});g.translate(0,0,-w/2);g.rotateY(Math.PI/2);add(g,x,y,z,col,o);return b},
    light(x,z,r){lights.push([x,z,r]);return b}
  };
  function geo(o){if(!o.p.length)return null;const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));g.computeBoundingBox();return g}
  b.done=()=>{const g=geo(solid),l=geo(glow);return{g,l,lights,h:Math.max(.1,g?g.boundingBox.max.y:0,l?l.boundingBox.max.y:0)}};
  return b;
}
const WIN='#ffe7a3',BARK='#8a5f48',LEAF='#4c9a58',WOOD='#c18a5a',SOIL='#8b5e45',STONE='#aeb0c2',STEEL='#8d93ad',WHITE='#fbf7f2';

function house(b,c,o){ // o: w,d footprint, floors, roof, chimney
  const w=o.w-.6,d=o.d-.7,fh=1.35,H=.15+fh*o.floors,[wall,roof,door,trim]=c,round=o.roof==='mushroom'||o.roof==='dome';
  if(round){
    const r=Math.min(w,d)/2,sx=w/2/r,sz=d/2/r;
    b.cyl(r*1.02,r*1.05,.16,0,0,0,STONE,{sx,sz,seg:24});
    b.cyl(r*.86,r*.96,H,0,.1,0,wall,{sx,sz,seg:24});
    if(o.roof==='dome')b.dome(r*.98,0,H+.08,0,roof,{sx,sz,sy:.95});
    else{b.dome(r*1.28,0,H-.12,0,roof,{sx,sz,sy:1.02});b.cyl(r*1.26,r*.95,.16,0,H-.26,0,WHITE,{sx,sz,seg:24});
      [[.5,.7,.9],[-.62,.75,.72],[.05,1,.55],[.9,.45,.25],[-.95,.42,.1],[-.2,.8,-.85],[.55,.75,-.7]].forEach(([x,y,z],i)=>{const v=new THREE.Vector3(x,y,z).normalize().multiplyScalar(r*1.25);b.ball(.2+.05*(i%3),v.x*sx,H-.12+v.y*1.02,v.z*sz,WHITE,{lo:1})})}
  }else{
    b.box(w+.16,.18,d+.16,0,0,0,STONE);b.box(w,H,d,0,.1,0,wall,{r:.08});
    for(const x of[-1,1])for(const z of[-1,1])b.box(.13,H,.13,x*(w/2-.02),.1,z*(d/2-.02),trim);
    if(o.roof==='gable'){const h=d*.5;b.gable(w-.05,h-.1,d,0,H+.08,0,wall);for(const s of[-1,1]){const a=Math.atan2(h,d/2),L=Math.hypot(h,d/2)+.38;b.box(w+.5,.16,L,0,H+h/2+.02,s*(d/4+.1),roof,{rx:s*a})}b.box(w+.54,.14,.2,0,H+h+.06,0,trim)}
    else if(o.roof==='hip'){const h=Math.min(w,d)*.55;b.box(w+.45,.14,d+.45,0,H+.06,0,trim);b.cyl(.12,.72,h,0,H+.18,0,roof,{seg:4,ry:Math.PI/4,sx:1,sz:1,...{}});b.cyl(.2,Math.SQRT1_2,h,0,H+.18,0,roof,{seg:4,sx:1,sz:1});
      const g=1;b.box(w*.96,h*.33,d*.96,0,H+.18,0,roof,{r:.12*g});b.box(w*.7,h*.33,d*.7,0,H+.18+h*.3,0,roof,{r:.12});b.box(w*.42,h*.34,d*.42,0,H+.18+h*.6,0,roof,{r:.12})}
    else if(o.roof==='cone'){b.cone(Math.max(w,d)*.72,Math.max(w,d)*.85,0,H+.06,0,roof,{seg:20});b.ball(.12,0,H+.1+Math.max(w,d)*.85,0,trim)}
    else{b.box(w+.3,.18,d+.3,0,H+.05,0,roof);b.box(w*.6,.1,.08,0,H+.5,d/2,trim);b.box(.06,.4,.06,-w*.28,H+.2,d/2,trim);b.box(.06,.4,.06,w*.28,H+.2,d/2,trim)}
  }
  const f=(round?Math.min(w,d)/2*.95*(d/Math.min(w,d)):d/2)+.02;
  b.box(.66,1.02,.14,0,.12,f-.02,trim);b.box(.52,.93,.16,0,.12,f,door,{r:.06});b.ball(.045,.17,.58,f+.1,WIN,{lo:1});b.box(.95,.1,.42,0,0,f+.22,STONE);
  const n=Math.max(1,Math.floor((w-1)/1.1));
  for(let k=0;k<o.floors;k++)for(const s of[-1,1])for(let i=0;i<Math.ceil(n/2);i++){
    const x=s*(.85+i*1.05);if(Math.abs(x)+.32>w/2*(round?.8:1))continue;const zz=round?f-Math.pow(Math.abs(x)/(w/2),2)*d/2*.8:f;
    b.box(.56,.56,.1,x,.5+k*fh,zz-.03,trim);b.box(.44,.44,.12,x,.56+k*fh,zz-.02,WIN,{glow:1,r:.02});b.box(.05,.44,.13,x,.56+k*fh,zz-.02,trim,{r:0})}
  if(o.floors>1)for(let k=1;k<o.floors;k++){b.box(.56,.56,.1,0,.5+k*fh,f-.03,trim);b.box(.44,.44,.12,0,.56+k*fh,f-.02,WIN,{glow:1,r:.02})}
  if(!round)for(const s of[-1,1]){b.box(.1,.56,.56,s*w/2,.5,0,trim);b.box(.13,.44,.44,s*w/2,.56,0,WIN,{glow:1,r:.02})}
  if(o.chimney)b.box(.36,1.1,.36,w*.28,H+.35,-d*.2,STONE).box(.46,.12,.46,w*.28,H+1.42,-d*.2,trim);
  b.light(0,f+.5,2.2);
}
function trunk(b,h,r=.13,col=BARK){b.cyl(r*.75,r*1.35,h,0,0,0,col,{seg:9})}
const TREES={
  round(b,c){trunk(b,1.1);b.ball(.72,0,1.65,0,c[0]).ball(.5,.42,1.35,.2,c[0]).ball(.5,-.4,1.4,-.12,c[0]).ball(.42,.05,2.15,-.05,c[0])},
  blossom(b,c){trunk(b,1.1,.12,'#77504c');b.cyl(.05,.07,.7,.2,.8,0,'#77504c',{rz:-.7});b.ball(.6,0,1.7,0,c[0]).ball(.48,.5,1.5,.1,c[0]).ball(.5,-.48,1.45,.05,c[0]).ball(.4,.1,2.1,-.15,c[0]);[[.4,1.9,.4],[-.3,1.95,.4],[.1,1.5,.62],[-.6,1.75,.3],[.75,1.55,.4]].forEach(p=>b.ball(.09,...p,WHITE,{lo:1}))},
  pine(b,c){trunk(b,.6);[[.8,.95,.4],[.64,.9,.95],[.46,.85,1.5]].forEach(([r,h,y])=>b.cone(r,h,0,y,0,c[0]))},
  birch(b,c){b.cyl(.08,.13,1.6,0,0,0,'#f0ece6',{seg:9});[.3,.65,1].forEach((y,i)=>b.box(.12,.05,.05,i%2?.05:-.05,y,.09,'#5b5060',{r:0}));b.ball(.5,0,1.7,0,c[0],{sy:1.3}).ball(.36,.2,2.25,0,c[0],{sy:1.2})},
  palm(b,c){for(let i=0;i<6;i++)b.cyl(.09,.12,.36,Math.sin(i*.28)*.35,i*.33,0,'#b58a63',{seg:8,rz:-.12-i*.03});for(let i=0;i<7;i++){const a=i/7*Math.PI*2;b.ball(.5,.38+Math.cos(a)*.42,2.02,Math.sin(a)*.42,c[0],{lo:1,sy:.14,sz:.3,ry:-a,rz:-.32})}b.ball(.1,.42,1.92,.12,SOIL,{lo:1}).ball(.1,.3,1.92,-.1,SOIL,{lo:1})},
  willow(b,c){trunk(b,1.4,.17);b.ball(.8,0,1.9,0,c[0],{sy:.7});for(let i=0;i<10;i++){const a=i/10*Math.PI*2;b.ball(.2,Math.cos(a)*.72,1.35,Math.sin(a)*.72,c[0],{lo:1,sy:3})}},
  fruit(b,c){TREES.round(b,c);[[.5,1.5,.55],[-.35,1.6,.55],[.1,1.95,.5],[-.7,1.45,.2],[.7,1.25,-.2],[0,1.3,.62],[-.1,1.6,-.72]].forEach(p=>b.ball(.12,...p,c[1],{lo:1}))}
};
const HOLD=[[0,.05,1],[-.27,-.2,.85],[.27,-.17,.8]];
const FL={
  ray(b,c,s=1){b.cyl(.17*s,.17*s,.03,0,0,0,c,{seg:8});b.ball(.075*s,0,.03,0,'#f2b632',{lo:1,sy:.6})},
  trumpet(b,c){b.cyl(.17,.04,.17,0,-.03,0,c,{seg:6});b.ball(.045,0,.13,0,'#f7d35c',{lo:1})},
  ball(b,c){b.ball(.14,0,.05,0,c,{sy:.8})},
  crown(b,c){b.cyl(.2,.09,.16,0,-.02,0,c,{seg:9});b.dome(.11,0,.12,0,WHITE)},
  spike(b,c){for(let i=0;i<4;i++)b.ball(.115-.018*i,i%2?.02:-.02,-.12+i*.11,0,c,{lo:1})},
  globe(b,c){b.ball(.16,0,.04,0,c,{lo:1});for(let i=0;i<5;i++)b.ball(.055,Math.cos(i*1.26)*.14,.09,Math.sin(i*1.26)*.14,c,{lo:1})},
  bells(b,c){for(let i=0;i<3;i++)b.cyl(.03,.085,.12,(i-1)*.09,-.1+i*.07,.05,c,{seg:7})}
};
function flower(b,c,o){const col=c[0],h=o.h;HOLD.forEach(([x,z,k])=>{const y=h*k;b.cyl(.02,.03,y,x,0,z,LEAF,{seg:5});b.ball(.11,x+.08,y*.35,z,LEAF,{lo:1,sy:.35,rz:.5});
  const at={};for(const f of['cyl','ball','dome'])at[f]=(...a)=>{const i=f==='cyl'?3:1;a[i]+=x;a[i+1]+=y;a[i+2]+=z;b[f](...a);return at};
  FL[o.f](at,col,o.k||1)})}
function crop(b,c,o){b.box(.9,.1,.9,0,0,0,SOIL,{r:.05});const col=c[0],g=o.g||LEAF;
  if(o.f==='grain')for(let i=0;i<9;i++){const x=(i%3-1)*.27,z=((i/3|0)-1)*.27;b.cyl(.018,.025,.6,x,.1,z,g,{seg:5}).ball(.07,x,.75,z,col,{lo:1,sy:2})}
  else if(o.f==='tall'){for(const x of[-.22,.22]){b.cyl(.035,.045,1.05,x,.1,0,g,{seg:6});b.ball(.22,x,.55,.05,g,{lo:1,sy:.3,rz:.6});b.ball(.1,x+.1,.72,.08,col,{lo:1,sy:1.8});b.ball(.2,x,1.1,0,g,{lo:1,sy:.4})}}
  else if(o.f==='bush'){b.ball(.34,0,.36,0,g);[[.2,.45,.25],[-.2,.4,.27],[0,.62,.2],[.32,.35,0],[-.3,.52,.05],[.05,.3,.34]].forEach(p=>b.ball(o.k||.1,...p,col,{lo:1,sy:o.sy||1}))}
  else if(o.f==='head'){b.ball(.3,0,.28,0,col,{sy:.85});for(let i=0;i<5;i++)b.ball(.2,Math.cos(i*1.26)*.26,.2,Math.sin(i*1.26)*.26,g,{lo:1,sy:.6})}
  else for(const x of[-.22,.22])for(const z of[-.22,.22]){b.ball(.1,x,.12,z,col,{lo:1});for(let i=0;i<3;i++)b.cone(.05,.32,x+(i-1)*.05,.17,z,g,{rz:(1-i)*.35,seg:5})}}
const legs=(b,w,d,h,col,t=.08)=>{for(const x of[-1,1])for(const z of[-1,1])b.box(t,h,t,x*(w/2-t),0,z*(d/2-t),col,{r:.02})};
function shape(b,c,o){const w=o.w-.1,d=o.d-.1,h=o.h,r=Math.min(w,d)/2,s={sx:w/2/r,sz:d/2/r},k=o.shape;
  if(k==='cylinder')b.cyl(r,r,h,0,0,0,c[0],{seg:26,...s});else if(k==='cone')b.cone(r,h,0,0,0,c[0],{seg:26,...s});
  else if(k==='dome')b.dome(r,0,0,0,c[0],{...s,sy:h/r});else if(k==='ball')b.ball(r,0,h/2,0,c[0],{...s,sy:h/2/r});
  else if(k==='roof')b.gable(w,h,d,0,0,0,c[0]);else if(k==='table'){legs(b,w,d,h-.1,c[1],.1);b.box(w,.12,d,0,h-.12,0,c[0])}
  else if(k==='tree'){b.cyl(.1,.16,h*.5,0,0,0,c[1],{seg:9});const R=Math.min(r*1.1,h*.35);b.ball(R,0,h-R,0,c[0],{sx:s.sx,sz:s.sz}).ball(R*.7,R*.6,h-R*1.4,0,c[0]).ball(R*.7,-R*.6,h-R*1.35,R*.2,c[0])}
  else if(k==='lamp'){b.cyl(.16,.2,.08,0,0,0,c[1]);b.cyl(.04,.05,h-.3,0,.05,0,c[1]);b.ball(.2,0,h-.18,0,c[0],{glow:1}).light(0,0,2.6)}
  else b.box(w,h,d,0,0,0,c[0],{r:.07})}

// name, category, w, d, colours, draw, extra: flat (goes under things), water (needs water), solid (blocks walking)
const T={},CATS=['Homes','Trees','Flowers','Crops','Garden','Structures','Living','Bedroom','Kitchen & bath','Decor'];
const def=(id,n,cat,w,d,c,f,x={})=>T[id]={id,n,cat,w,d,c,f,...x};
const H=(id,n,w,d,floors,roof,c,chimney)=>def(id,n,'Homes',w,d,c,(b,c)=>house(b,c,{w,d,floors,roof,chimney}),{solid:1});
def('arbor','Luca Arbor','Homes',5,5,['#5aa9ee','#9ad7ff','#7b8fd0'],(b,c)=>{b.cyl(2.25,2.35,.16,0,0,0,'#e9e2f4',{seg:32});b.ring(2.05,.09,0,.2,0,c[2]);b.cyl(.36,.75,2.4,0,.1,0,'#a78fb8',{seg:12});
  for(let i=0;i<5;i++){const a=i*1.257;b.cyl(.08,.2,1,Math.cos(a)*.62,.1,Math.sin(a)*.62,'#a78fb8',{rx:-Math.sin(a)*-.9,rz:Math.cos(a)*.9,seg:7})}
  b.ball(1.45,0,3.5,0,c[0]);for(let i=0;i<6;i++){const a=i*1.047;b.ball(.88,Math.cos(a)*1.25,3+.25*(i%2),Math.sin(a)*1.25,i%2?c[0]:c[1])}b.ball(.85,.2,4.6,-.1,c[1]);
  for(let i=0;i<9;i++){const a=i*.698;b.ball(.13,Math.cos(a)*1.95,2.5+.5*(i%3),Math.sin(a)*1.95,'#fff3b8',{glow:1,lo:1})}b.light(0,0,4.5)},{solid:1});
H('myhouse','My house',5,4,2,'gable',['#fbeedb','#e8705f','#4f86c6','#a5674a'],1);
H('neighbor','Neighbor house',4,4,1,'gable',['#dff0ea','#3f9c94','#e39a3b','#ffffff'],1);
H('cottage','Cottage',4,3,1,'gable',['#f6dfe4','#8c6bb8','#5b8c5a','#fff6e8'],1);
H('mushroom','Mushroom house',4,4,1,'mushroom',['#fff2dc','#e25b5b','#8a5f48','#c99b6d']);
H('dome','Dome house',4,4,1,'dome',['#f4efe6','#6fb7d6','#e0775c','#ffffff']);
H('tower','Tower house',3,3,3,'cone',['#efe4d2','#5b6fc0','#a5674a','#ffffff']);
H('modern','Modern house',5,4,2,'flat',['#ffffff','#5c6485','#e39a3b','#b98a63']);
H('villa','Villa',6,5,2,'hip',['#fff4e2','#d98a5b','#4b7f79','#ffffff'],1);
def('barn','Barn','Homes',5,4,['#c9513f','#6e5563','#fff6ea'],(b,c)=>{b.box(4.3,1.7,3.3,0,0,0,c[0]);b.gable(4.25,1.5,3.3,0,1.68,0,c[0]);for(const s of[-1,1])b.box(4.8,.15,2.5,0,2.42,s*.88,c[1],{rx:s*.74});b.box(1.5,1.4,.12,0,0,1.65,c[2]);b.box(1.3,1.25,.15,0,.02,1.66,c[0]);b.box(1.75,.12,.18,0,.6,1.67,c[2],{rz:.72}).box(1.75,.12,.18,0,.6,1.67,c[2],{rz:-.72})},{solid:1});
def('greenhouse','Greenhouse','Homes',4,3,['#cdeee6','#ffffff'],(b,c)=>{b.box(3.5,.35,2.5,0,0,0,c[1]);b.box(3.4,1.2,2.4,0,.3,0,c[0]);b.gable(3.4,.9,2.4,0,1.5,0,c[0]);for(let i=0;i<5;i++)for(const s of[-1,1])b.box(.07,1.25,.07,-1.7+i*.85,.3,s*1.21,c[1],{r:0});b.box(3.5,.08,.1,0,2.38,0,c[1]);b.box(.7,1.15,.1,0,.1,1.22,c[1]);b.box(.55,1,.13,0,.15,1.22,'#8fd0b4')},{solid:1});
def('tent','Tent','Homes',3,3,['#f0b35a','#fff3dc'],(b,c)=>{b.gable(2.4,1.8,2.5,0,0,0,c[0],{ry:Math.PI/2});b.gable(.06,1.35,1.4,0,.02,1.21,c[1],{ry:Math.PI/2});b.box(.07,.12,2.6,0,1.74,0,WOOD)},{solid:1});
def('stall','Market stall','Homes',3,2,['#ef6f6c','#ffffff',WOOD],(b,c)=>{b.box(2.6,.8,.8,0,0,.3,c[2]);for(const x of[-1.25,1.25])for(const z of[-.6,.75])b.box(.1,1.9,.1,x,0,z,c[2]);for(let i=0;i<6;i++)b.box(.46,.1,1.75,-1.15+i*.46,1.88,.1,c[i%2],{rx:.2,r:.02});[['#e85d5d',-.9],['#f0b93a',-.3],['#73b65a',.35],['#a07bd0',.95]].forEach(([k,x])=>b.ball(.14,x,.9,.3,k,{lo:1}).ball(.14,x+.18,.9,.15,k,{lo:1}))},{solid:1});
def('windmill','Windmill','Homes',3,3,['#fff4e4','#d96b55','#8a5f48'],(b,c)=>{b.cyl(.75,1.2,3.1,0,0,0,c[0],{seg:12});b.cone(1,1.1,0,3.1,0,c[1],{seg:12});b.box(.6,1,.14,0,0,1.14,c[2]);b.cyl(.09,.09,.5,0,3,.95,c[2],{rx:Math.PI/2,mid:1});for(let i=0;i<4;i++){const a=i*Math.PI/2+.35;b.box(.4,1.5,.05,Math.sin(a)*-.95,3-.75+Math.cos(a)*.95,1.2,WHITE,{rz:a})}},{solid:1});
def('lighthouse','Lighthouse','Homes',3,3,['#ffffff','#e2574f'],(b,c)=>{b.cyl(1.2,1.3,.3,0,0,0,STONE);for(let i=0;i<5;i++)b.cyl(.9-.1*(i+1),.9-.1*i,.85,0,.3+i*.85,0,c[i%2],{seg:18});b.cyl(.62,.62,.12,0,4.55,0,STEEL);b.cyl(.32,.32,.55,0,4.65,0,'#fff0a8',{glow:1});b.cone(.55,.55,0,5.2,0,c[1]);b.box(.55,.95,.14,0,.3,.86,c[1]);b.light(0,0,4)},{solid:1});
const TR=(id,n,k,c)=>def(id,n,'Trees',1,1,c,TREES[k],{solid:.3});
TR('oak','Round tree','round',['#5aa84f']);TR('pine','Pine','pine',['#3c8466']);TR('cherry','Cherry blossom','blossom',['#f4a9c4']);TR('birch','Birch','birch',['#a4c84f']);TR('palm','Palm','palm',['#4fae6a']);TR('willow','Willow','willow',['#86b95a']);TR('maple','Maple','round',['#e5793f']);TR('apple','Fruit tree','fruit',['#58a350','#e4504e']);TR('snowpine','Snowy pine','pine',['#dfecf4']);
def('cactus','Cactus','Trees',1,1,['#5da06c','#f283a8'],(b,c)=>{b.cyl(.17,.19,1.3,0,0,0,c[0]);b.ball(.17,0,1.3,0,c[0]);for(const s of[-1,1]){b.cyl(.09,.09,.35,s*.28,.5+.12*s,0,c[0],{rz:Math.PI/2,mid:1});b.cyl(.09,.1,.45,s*.42,.45+.12*s,0,c[0]);b.ball(.09,s*.42,.9+.12*s,0,c[0],{lo:1})}b.ball(.1,.02,1.49,.03,c[1],{lo:1})},{solid:.25});
def('bush','Bush','Trees',1,1,['#64ad58'],(b,c)=>b.ball(.36,0,.3,0,c[0]).ball(.26,.24,.22,.12,c[0]).ball(.26,-.24,.24,.06,c[0]),{solid:.35});
def('hedge','Hedge','Trees',1,1,['#4f9554'],(b,c)=>b.box(1,.85,.6,0,0,0,c[0],{r:.12}),{solid:1});
def('bamboo','Bamboo','Trees',1,1,['#8cbf5a'],(b,c)=>[[-.25,.1,2.2],[.05,-.2,2.6],[.28,.15,1.9],[0,.25,1.5]].forEach(([x,z,h])=>{b.cyl(.05,.06,h,x,0,z,c[0],{seg:7});for(let y=.4;y<h;y+=.45)b.cyl(.065,.065,.04,x,y,z,'#6fa045',{seg:7});b.ball(.2,x+.1,h-.1,z,c[0],{lo:1,sy:.25,rz:.4}).ball(.18,x-.12,h-.45,z,c[0],{lo:1,sy:.25,rz:-.4})}),{solid:.4});
def('tuft','Tall grass','Trees',1,1,['#7cc05e'],(b,c)=>{for(let i=0;i<9;i++)b.cone(.06,.35+.08*(i%4),Math.cos(i*2.4)*.06*i**.7,0,Math.sin(i*2.4)*.06*i**.7,c[0],{seg:4,rz:Math.cos(i*2.4)*-.25})});
def('mushrooms','Mushrooms','Trees',1,1,['#e25b5b'],(b,c)=>[[0,0,.4,.22],[.26,.16,.25,.14],[-.24,.2,.2,.12]].forEach(([x,z,h,r])=>b.cyl(r*.35,r*.45,h,x,0,z,WHITE,{seg:8}).dome(r,x,h-.03,z,c[0],{sy:.8})));
def('reeds','Reeds','Trees',1,1,['#7faa58'],(b,c)=>{for(let i=0;i<6;i++){const x=Math.cos(i*2.1)*.26,z=Math.sin(i*2.1)*.26,h=.7+.1*(i%3);b.cyl(.02,.025,h,x,0,z,c[0],{seg:5});if(i%2)b.cyl(.045,.045,.22,x,h-.1,z,BARK,{seg:7})}},{water:1});
def('lilypad','Water lily','Trees',1,1,['#f59ec0'],(b,c)=>{b.cyl(.3,.3,.03,-.08,.0,.05,'#5caa62').cyl(.17,.17,.03,.3,0,-.25,'#6bb56c');b.cyl(.15,.05,.12,-.08,.04,.05,c[0],{seg:7}).ball(.05,-.08,.15,.05,'#f7d35c',{lo:1})},{water:1});
const HEX={White:'#fffdf8',Yellow:'#ffd84d',Teal:'#3bb5ad','Pastel Pink':'#ffc4d8',Lime:'#b5e04a',Violet:'#8a5fd3','Golden Yellow':'#f5b21f',Mauve:'#c08bc9','Black Velvet':'#3d2a45',Pink:'#f683ae',Blue:'#4f83e6',Cream:'#fff0cf',Red:'#e4454a',Green:'#73bf5a',Tangerine:'#ff9339',Purple:'#9259c9',Blush:'#f7a99f',Russet:'#a9512f',Sunset:'#ff7a5c',Orange:'#ff8a2b',Canary:'#ffee6b',Saffron:'#f4a51c','Jade Gold':'#b9c25a',Champagne:'#f2dcb3','Blue Ice':'#c3e6f7','Baby Blue':'#9cc9f5',Coral:'#ff8068','Sky Blue':'#79bdf2','Rose Pink':'#ef6f9d',Starlace:'#cdb8f5',Amethyst:'#a06ce0',Fuchsia:'#e23fa0',Amberglow:'#ffb347',Alpenglow:'#f78fa7',Primrose:'#fbe88a',Twilight:'#5a55a8',Dusty:'#c9a3ae',Nightstar:'#34407e',Frostwhite:'#eaf6ff'};
[['Daisy','ray',.42,1,'White/Yellow/Teal/Pastel Pink/Lime/Violet'],['Lily','trumpet',.6,1,'White/Yellow/Teal/Golden Yellow/Mauve/Black Velvet'],['Mooncycle Rose','ball',.5,1,'Pink/Blue/Teal/Mauve/Cream/Black Velvet'],['Sunflower','ray',.95,1.35,'Yellow/Red/Green/Tangerine/Cream/Pastel Pink'],['King Protea','crown',.5,1,'Red/Purple/White/Blush/Russet/Sunset'],['Amaryllis','trumpet',.55,1,'Red/Orange/White/Blush/Canary/Lime'],['Canna','spike',.75,1,'Red/Yellow/Orange/Blush/Saffron/Jade Gold/Champagne'],['Agapanthus','globe',.65,1,'Blue/Purple/White/Blue Ice/Blush/Baby Blue/Black Velvet'],['Bellflower','bells',.5,1,'White/Yellow/Teal/Coral/Sky Blue/Rose Pink/Starlace'],['Dwarf Dahlia','ball',.34,1,'Yellow/Orange/Teal/Cream/Pastel Pink/Blush/Amethyst'],['Moss Rose','ball',.2,1,'White/Purple/Yellow/Fuchsia/Tangerine/Blush/Amberglow/Alpenglow'],['Stock','spike',.6,1,'Pink/Purple/Teal/Fuchsia/Primrose/Twilight/Dusty/Nightstar'],['Winter Adonis','ray',.26,1,'Red/Orange/White/Cream/Blush/Sky Blue/Frostwhite']]
.forEach(([n,f,h,k,v])=>{v=v.split('/');def('f-'+n.toLowerCase().replace(/ /g,'-'),n,'Flowers',1,1,[HEX[v[0]]],(b,c)=>flower(b,c,{f,h,k}),{vars:v.map(x=>[x,HEX[x]])})});
[['Blueberry','bush','#5a6fd0',.08],['Cabbage','head','#a9d67c'],['Carrot','root','#f28b38'],['Corn','tall','#f7cf4d'],['Cucumber','bush','#4f9e4b',.09,1.7],['Dragon Fruit','bush','#e84c8a',.12],['Eggplant','bush','#6d4a9c',.11,1.5],['Garlic','root','#fbf3ea'],['Melon','head','#8ccf6a'],['Passion Fruit','bush','#8d4a86',.1],['Pepper','bush','#e84f3d',.08,1.6],['Pineapple','head','#f0b63f'],['Potato','root','#cfa06a'],['Rice','grain','#efe2b0'],['Strawberry','bush','#ea4a55',.09],['Tomato','bush','#ec5442',.12],['Wheat','grain','#e8bd5a']]
.forEach(([n,f,col,k,sy])=>def('c-'+n.toLowerCase().replace(/ /g,'-'),n,'Crops',1,1,[col],(b,c)=>crop(b,c,{f,k,sy,g:f==='grain'?'#a9b85c':LEAF}),{crop:1}));
const G=(id,n,w,d,c,f,x)=>def(id,n,'Garden',w,d,c,f,x);
G('fence','Wooden fence',1,1,['#fff8ee'],(b,c)=>{for(const x of[-.36,-.12,.12,.36])b.box(.13,.62,.07,x,0,0,c[0],{r:.03});b.box(1,.08,.05,0,.18,-.04,c[0]).box(1,.08,.05,0,.42,-.04,c[0])},{solid:.2});
G('wall','Stone wall',1,1,['#b7b4c6'],(b,c)=>b.box(1,.6,.42,0,0,0,c[0],{r:.08}).box(.5,.14,.48,-.24,.56,0,c[0]).box(.46,.12,.48,.26,.56,0,c[0]),{solid:.3});
G('arch','Flower arch',3,1,['#ffffff','#f58fb4'],(b,c)=>{for(const x of[-1.15,1.15])b.box(.12,1.9,.3,x,0,0,c[0]);for(let i=0;i<=12;i++){const a=i/12*Math.PI;b.ball(.2,Math.cos(a)*1.15,1.8+Math.sin(a)*.65,0,i%2?LEAF:c[1],{lo:1})}for(const x of[-1.15,1.15])for(let y=.4;y<1.7;y+=.45)b.ball(.14,x,y,.08,y%.9<.45?c[1]:LEAF,{lo:1})});
G('lamp','Street lamp',1,1,['#4c4f74','#fff0b0'],(b,c)=>{b.cyl(.16,.2,.12,0,0,0,c[0]).cyl(.045,.06,1.8,0,.1,0,c[0]);b.box(.3,.4,.3,0,1.9,0,c[1],{glow:1,r:.06});b.cone(.28,.2,0,2.28,0,c[0],{seg:4,ry:Math.PI/4});b.light(0,0,3)},{solid:.2});
G('lantern','Garden lantern',1,1,['#b9b8c9','#ffd98a'],(b,c)=>{b.box(.4,.12,.4,0,0,0,c[0]).box(.18,.35,.18,0,.1,0,c[0]).box(.42,.08,.42,0,.42,0,c[0]);b.box(.28,.24,.28,0,.5,0,c[1],{glow:1});b.cone(.42,.24,0,.73,0,c[0],{seg:4,ry:Math.PI/4});b.light(0,0,2)},{solid:.25});
G('bench','Bench',2,1,[WOOD,'#565a7d'],(b,c)=>{for(const z of[-.12,.08,.28])b.box(1.7,.07,.16,0,.42,z,c[0]);for(const y of[.62,.82])b.box(1.7,.14,.06,0,y,-.27,c[0],{rx:-.1});for(const x of[-.7,.7])b.box(.08,.44,.5,x,0,.06,c[1]).box(.08,.95,.08,x,0,-.24,c[1])},{solid:1});
G('picnic','Picnic table',2,2,[WOOD],(b,c)=>{b.box(1.7,.09,.8,0,.72,0,c[0]);for(const s of[-1,1])b.box(1.7,.08,.3,0,.42,s*.72,c[0]);for(const x of[-.6,.6])b.box(.09,.74,.09,x,0,.25,c[0],{rx:.35}).box(.09,.74,.09,x,0,-.25,c[0],{rx:-.35}).box(.08,.08,1.5,x,.36,0,c[0])},{solid:1});
G('parasol','Parasol table',2,2,['#ef7f6a','#ffffff'],(b,c)=>{b.cyl(.62,.62,.07,0,.62,0,c[1],{seg:20}).cyl(.04,.05,2,0,0,0,c[1]);for(let i=0;i<8;i++){const g=new THREE.CylinderGeometry(.01,1,.5,3,1,false,i*Math.PI/4,Math.PI/4);g.dispose()}b.cone(1.02,.5,0,1.7,0,c[0],{seg:12});b.ball(.07,0,2.22,0,c[1],{lo:1});for(const [x,z] of[[.72,.4],[-.72,-.4]])b.cyl(.2,.17,.4,x,0,z,c[0])},{solid:1});
G('fountain','Fountain',3,3,['#d5d2e4','#7fcff0'],(b,c)=>{b.cyl(1.3,1.38,.42,0,0,0,c[0],{seg:28});b.cyl(1.14,1.14,.04,0,.4,0,c[1],{seg:28});b.cyl(.16,.28,.95,0,.3,0,c[0]);b.cyl(.62,.25,.2,0,1.1,0,c[0],{seg:20}).cyl(.54,.54,.03,0,1.29,0,c[1],{seg:20});b.cyl(.09,.14,.4,0,1.3,0,c[0]);b.ball(.17,0,1.82,0,c[1]);for(let i=0;i<8;i++)b.cyl(.025,.05,.85,Math.cos(i*.785)*.63,.42,Math.sin(i*.785)*.63,'#c9ecfb',{seg:5})},{solid:1});
G('well','Well',2,2,['#b7b4c6','#d96b55'],(b,c)=>{b.cyl(.66,.72,.62,0,0,0,c[0],{seg:16}).cyl(.52,.52,.02,0,.62,0,'#4a8fc0',{seg:16});for(const x of[-.62,.62])b.box(.1,1.5,.1,x,.1,0,WOOD);b.gable(1.6,.5,1.2,0,1.5,0,c[1]);b.cyl(.05,.05,1.2,0,1.2,0,WOOD,{rz:Math.PI/2,mid:1})},{solid:1});
G('campfire','Campfire',1,1,['#ff9a3d'],(b,c)=>{for(let i=0;i<7;i++)b.ball(.1,Math.cos(i*.9)*.34,.05,Math.sin(i*.9)*.34,STONE,{lo:1});for(let i=0;i<3;i++)b.cyl(.05,.05,.55,0,.1,0,BARK,{rz:Math.PI/2,ry:i*1.05,mid:1,seg:7});b.cone(.17,.5,0,.12,0,c[0],{glow:1,seg:8}).cone(.1,.32,.08,.12,.06,'#ffe27a',{glow:1,seg:7});b.light(0,0,2.8)},{solid:.3});
G('mailbox','Mailbox',1,1,['#e8615c'],(b,c)=>b.box(.09,.7,.09,0,0,0,WOOD).box(.34,.3,.5,0,.68,0,c[0],{r:.12}).box(.05,.2,.05,.2,.85,0,'#ffd34d'),{solid:.2});
G('sign','Signpost',1,1,[WOOD],(b,c)=>b.box(.09,.95,.09,0,0,0,BARK).box(.78,.36,.08,0,.62,.04,c[0]).box(.56,.04,.1,0,.84,.05,WHITE,{r:0}).box(.4,.04,.1,-.08,.74,.05,WHITE,{r:0}),{solid:.2});
G('swing','Swing',2,1,['#5a8fd6',WOOD],(b,c)=>{for(const x of[-.85,.85])for(const s of[-1,1])b.box(.09,1.9,.09,x,0,s*.24,c[0],{rx:-s*.22});b.box(1.85,.1,.1,0,1.82,0,c[0]);for(const x of[-.28,.28])b.cyl(.015,.015,1.4,x,.45,0,STEEL,{seg:5});b.box(.7,.06,.26,0,.42,0,c[1])},{solid:1});
G('hammock','Hammock',3,1,['#f2a65a','#ffffff'],(b,c)=>{for(const x of[-1.3,1.3])b.cyl(.07,.09,1.3,x,0,0,WOOD);for(let i=0;i<9;i++){const u=(i-4)/4;b.box(.27,.05,.72-.25*u*u,u*1.08,.42+.6*u*u,0,c[i%2],{rz:u*.8,r:.02})}},{solid:1});
G('lounger','Beach lounger',1,2,['#63c1cf','#ffffff'],(b,c)=>{b.box(.68,.09,1.15,0,.28,.3,c[0]).box(.68,.09,.75,0,.46,-.55,c[0],{rx:.6}).box(.5,.09,.2,0,.72,-.68,c[1],{rx:.6});for(const x of[-.26,.26])for(const z of[-.3,.75])b.box(.07,.3,.07,x,0,z,c[1])},{solid:1});
G('statue','Statue',1,1,['#c9c6da'],(b,c)=>b.box(.7,.4,.7,0,0,0,c[0]).cyl(.13,.24,.65,0,.4,0,c[0]).ball(.2,0,1.2,0,c[0]).box(.07,.45,.07,.2,.8,0,c[0],{rz:-.5}),{solid:.4});
G('birdbath','Bird bath',1,1,['#d5d2e4'],(b,c)=>b.cyl(.1,.22,.6,0,0,0,c[0]).cyl(.36,.12,.14,0,.58,0,c[0],{seg:18}).cyl(.3,.3,.02,0,.71,0,'#7fcff0',{seg:18}),{solid:.3});
G('telescope','Telescope',1,1,['#5560a8'],(b,c)=>{for(let i=0;i<3;i++)b.cyl(.025,.03,.85,Math.cos(i*2.1)*.15,0,Math.sin(i*2.1)*.15,WOOD,{seg:6,rx:-Math.sin(i*2.1)*.35,rz:Math.cos(i*2.1)*.35});b.cyl(.12,.09,.85,0,1.02,.06,c[0],{rx:.95,mid:1}).cyl(.14,.14,.09,0,1.24,.38,'#ffd34d',{rx:.95,mid:1})},{solid:.3});
G('barrel','Barrel',1,1,['#b27a4e'],(b,c)=>b.cyl(.27,.31,.36,0,.34,0,c[0]).cyl(.31,.27,.36,0,0,0,c[0]).cyl(.325,.325,.06,0,.32,0,STEEL).cyl(.24,.24,.02,0,.7,0,BARK),{solid:.35});
G('crate','Crate',1,1,['#cf9d68'],(b,c)=>{b.box(.68,.62,.68,0,0,0,c[0],{r:.03});for(const y of[.02,.5])b.box(.74,.1,.74,0,y,0,BARK,{r:.02})},{solid:.4});
G('rock','Rock',1,1,['#a4a5b8'],(b,c)=>b.ball(.38,0,.2,0,c[0],{lo:1,sy:.75,sx:1.1}).ball(.2,.28,.1,.18,c[0],{lo:1}),{solid:.35});
G('boulder','Boulder',2,2,['#9a9bb0'],(b,c)=>b.ball(.8,-.05,.45,0,c[0],{lo:1,sy:.95}).ball(.45,.55,.2,.3,c[0],{lo:1}).ball(.3,-.6,.12,.5,c[0],{lo:1}),{solid:1});
G('log','Log seat',2,1,['#9a6b4d'],(b,c)=>b.cyl(.24,.24,1.6,0,.24,0,c[0],{rz:Math.PI/2,mid:1}).cyl(.18,.18,1.63,0,.24,0,'#e6c79a',{rz:Math.PI/2,mid:1}),{solid:1});
G('snowman','Snowman',1,1,['#ffffff','#e2574f'],(b,c)=>b.ball(.36,0,.3,0,c[0]).ball(.26,0,.78,0,c[0]).ball(.18,0,1.13,0,c[0]).cyl(.2,.2,.08,0,.93,0,c[1]).cone(.04,.18,0,1.13,.24,'#f28b38',{rx:Math.PI/2,mid:1,seg:6}).ball(.025,.07,1.18,.16,'#333',{lo:1}).ball(.025,-.07,1.18,.16,'#333',{lo:1}),{solid:.35});
const X=(id,n,w,d,c,f,x)=>def(id,n,'Structures',w,d,c,f,x);
const bridge=(w,d)=>(b,c)=>{const n=d*4;for(let i=0;i<n;i++){const u=(i+.5)/n*2-1;b.box(w-.12,.09,d/n-.03,0,.02+(1-u*u)*.16,u*d/2,c[0],{r:.02})}for(const s of[-1,1]){for(let i=0;i<=d;i++){const u=i/d*2-1;b.box(.1,.6,.1,s*(w/2-.1),(1-u*u)*.16,u*(d/2-.08),c[1])}for(let i=0;i<d;i++){const u=(i+.5)/d*2-1;b.box(.07,.08,1.02,s*(w/2-.1),.5+(1-u*u)*.16,u*d/2*.97,c[1],{rx:u*.16})}}};
for(const[id,n,w,d]of[['bridge','Simple Wooden Bridge',1,4],['bridge2','Wide bridge',2,4],['bridge3','Long bridge',2,6]])X(id,n,w,d,[WOOD,'#9a6b4d'],bridge(w,d),{bridge:1});
const ramp=w=>(b,c)=>{const L=2,a=Math.atan2(.75,L);b.box(w-.1,.1,Math.hypot(L,.75)+.04,0,.33,.5,c[0],{rx:a});for(let i=0;i<8;i++)b.box(w-.16,.05,.07,0,.07+(.75*(i+.5)/8),1.5-L*(i+.5)/8,c[1],{r:.01});b.box(w-.1,.07,.9,0,.74,-1,c[0]);for(const s of[-1,1])b.box(.08,.16,Math.hypot(L,.75),s*(w/2-.07),.35,.5,c[1],{rx:a})};
X('ramp','Simple Wooden Ramp',1,3,[WOOD,'#9a6b4d'],ramp(1),{ramp:1});X('ramp2','Wide ramp',2,3,['#c4c1d2','#9f9cb4'],ramp(2),{ramp:1});
X('dock','Dock',1,3,[WOOD],(b,c)=>{for(let i=0;i<9;i++)b.box(.92,.08,.29,0,.24,-1.34+i*.335,c[0],{r:.02});for(const x of[-.4,.4])for(const z of[-1.3,1.3])b.cyl(.07,.07,.9,x,-.4,z,BARK,{seg:8})},{water:1,deck:.32});
X('boat','Rowing boat',1,2,['#e8615c','#fff4e4'],(b,c)=>{b.ball(.5,0,.16,0,c[0],{sy:.55,sx:.8,sz:1.75}).ball(.42,0,.32,0,'#8a5f48',{sy:.4,sx:.8,sz:1.75}).box(.6,.06,.2,0,.42,.25,c[1]).box(.55,.06,.2,0,.42,-.3,c[1])},{water:1});
X('deck','Raised deck',3,3,['#d3a271'],(b,c)=>{for(let i=0;i<12;i++)b.box(2.94,.1,.235,0,.2,-1.36+i*.247,c[0],{r:.02});legs(b,2.9,2.9,.22,BARK,.16)},{flat:1,deck:.3});
X('pergola','Pergola',3,3,['#ffffff','#7ab66a'],(b,c)=>{for(const x of[-1.3,1.3])for(const z of[-1.3,1.3])b.box(.14,2,.14,x,0,z,c[0]);for(const z of[-1.3,1.3])b.box(3,.14,.12,0,1.95,z,c[0]);for(let i=0;i<7;i++)b.box(.09,.1,3,-1.3+i*.433,2.07,0,c[0]);for(let i=0;i<8;i++)b.ball(.24,-1.2+(i%4)*.75,2.2,i<4?1.1:-1,c[1],{lo:1,sy:.6})},{flat:1});
X('stage','Stone plinth',2,2,['#cfcce0'],(b,c)=>b.box(1.96,.4,1.96,0,0,0,c[0]),{flat:1,deck:.4});
const L=(cat)=>(id,n,w,d,c,f,x)=>def(id,n,cat,w,d,c,f,{solid:1,...x});let F=L('Living');
F('sofa','Sofa',2,1,['#ef8f7a','#fff3e4'],(b,c)=>{b.box(1.85,.32,.8,0,.08,0,c[0],{r:.1}).box(1.85,.6,.26,0,.25,-.29,c[0],{r:.12});for(const s of[-1,1])b.box(.24,.5,.8,s*.82,.08,0,c[0],{r:.11}).box(.66,.14,.56,s*.35,.38,.08,c[1],{r:.06})});
F('armchair','Armchair',1,1,['#6ca9c9','#fff3e4'],(b,c)=>{b.box(.84,.32,.78,0,.08,0,c[0],{r:.1}).box(.84,.66,.24,0,.25,-.28,c[0],{r:.11});for(const s of[-1,1])b.box(.18,.46,.76,s*.34,.1,0,c[0],{r:.08});b.box(.48,.12,.52,0,.38,.08,c[1])});
F('chair','Chair',1,1,[WOOD],(b,c)=>{legs(b,.56,.56,.42,c[0]);b.box(.56,.08,.56,0,.4,0,c[0]).box(.56,.12,.07,0,.85,-.24,c[0]);for(const x of[-.2,.2])b.box(.07,.5,.07,x,.44,-.24,c[0])});
F('stool','Stool',1,1,['#f2b84b'],(b,c)=>{for(let i=0;i<3;i++)b.cyl(.03,.035,.42,Math.cos(i*2.1)*.16,0,Math.sin(i*2.1)*.16,WOOD,{seg:7});b.cyl(.25,.25,.1,0,.4,0,c[0])});
F('table','Dining table',2,2,[WOOD],(b,c)=>{legs(b,1.7,1.5,.68,c[0],.11);b.box(1.8,.1,1.6,0,.66,0,c[0])});
F('roundtable','Round table',2,2,['#fff6ea',WOOD],(b,c)=>b.cyl(.75,.75,.08,0,.66,0,c[0],{seg:26}).cyl(.07,.1,.66,0,0,0,c[1]).cyl(.4,.45,.06,0,0,0,c[1]));
F('coffee','Coffee table',2,1,['#d9a26c'],(b,c)=>{legs(b,1.4,.7,.32,c[0]);b.box(1.5,.08,.78,0,.32,0,c[0]).box(.3,.05,.2,.3,.4,0,'#6ca9c9').cyl(.06,.05,.1,-.3,.4,.05,WHITE)});
F('shelf','Bookshelf',1,1,[WOOD],(b,c)=>{b.box(.9,1.7,.08,0,0,-.2,c[0]);for(const s of[-1,1])b.box(.07,1.7,.38,s*.42,0,-.05,c[0]);for(let k=0;k<4;k++){b.box(.86,.06,.36,0,k*.54,-.05,c[0]);if(k<3)for(let i=0;i<6;i++)b.box(.1,.3+.05*((i+k)%3),.24,-.32+i*.125,k*.54+.06,-.05,['#e8615c','#5b86cf','#f2b84b','#6cb089','#b07fcf'][(i*2+k)%5],{r:.01})}});
F('tv','TV stand',2,1,['#c9925f'],(b,c)=>b.box(1.6,.4,.5,0,.06,0,c[0]).box(1.3,.76,.08,0,.54,-.02,'#3a3957').box(1.18,.64,.09,0,.6,-.018,'#8fc7ef',{glow:1,r:.02}));
F('piano','Piano',2,1,['#4b3f5e'],(b,c)=>{b.box(1.6,1.05,.42,0,0,-.2,c[0]).box(1.6,.12,.34,0,.56,.14,c[0]).box(1.4,.05,.2,0,.67,.18,WHITE,{r:.01});for(let i=0;i<9;i++)b.box(.05,.04,.12,-.6+i*.15,.71,.14,'#222',{r:0});for(const x of[-.72,.72])b.box(.09,.56,.09,x,0,.24,c[0])});
F('fireplace','Fireplace',2,1,['#c98f7d'],(b,c)=>{for(const s of[-1,1])b.box(.42,1.05,.6,s*.6,0,-.1,c[0]);b.box(1.7,.3,.66,0,.95,-.1,c[0]).box(.9,1,.2,0,0,-.3,'#4a3b48').cone(.2,.5,0,.05,-.05,'#ff9a3d',{glow:1,seg:8});b.box(.8,1,.4,0,1.2,-.15,c[0]).light(0,.8,2)});
F('floorlamp','Floor lamp',1,1,['#ffe3a1','#6b5f86'],(b,c)=>b.cyl(.17,.2,.06,0,0,0,c[1]).cyl(.025,.03,1.4,0,.05,0,c[1]).cyl(.16,.28,.34,0,1.35,0,c[0],{glow:1}).light(0,0,2.2));
F('rug','Rug',3,2,['#e98ba6','#fff3e4'],(b,c)=>b.box(2.8,.04,1.8,0,0,0,c[0],{r:.018}).box(2.3,.045,1.35,0,0,0,c[1],{r:.018}).box(2,.05,1.05,0,0,0,c[0],{r:.018}),{flat:1,solid:0});
F('roundrug','Round rug',3,3,['#7dbdb4','#fff3e4'],(b,c)=>b.cyl(1.4,1.4,.035,0,0,0,c[0],{seg:32}).cyl(1.05,1.05,.042,0,0,0,c[1],{seg:32}).cyl(.65,.65,.05,0,0,0,c[0],{seg:32}),{flat:1,solid:0});
F('partition','Room wall',1,1,['#fbeedb','#c9925f'],(b,c)=>b.box(1,2.2,.14,0,0,0,c[0],{r:0}).box(1,.14,.18,0,0,0,c[1],{r:0}));
F=L('Bedroom');
F('bed','Single bed',1,2,['#7fa8e0','#ffffff',WOOD],(b,c)=>b.box(.92,.24,1.85,0,.08,0,c[2]).box(.86,.18,1.75,0,.3,0,c[1]).box(.92,.2,1.15,0,.32,.32,c[0],{r:.08}).box(.62,.14,.34,0,.46,-.62,c[1],{r:.06}).box(.94,.85,.1,0,.05,-.9,c[2]));
F('doublebed','Double bed',2,2,['#ef9ab3','#ffffff',WOOD],(b,c)=>{b.box(1.8,.24,1.85,0,.08,0,c[2]).box(1.74,.18,1.75,0,.3,0,c[1]).box(1.82,.2,1.15,0,.32,.32,c[0],{r:.08}).box(1.84,.95,.1,0,.05,-.9,c[2]);for(const s of[-1,1])b.box(.68,.14,.36,s*.42,.46,-.62,c[1],{r:.06})});
F('wardrobe','Wardrobe',2,1,['#d9a26c','#fff3e4'],(b,c)=>{b.box(1.6,1.9,.62,0,0,-.1,c[0]);for(const s of[-1,1])b.box(.72,1.6,.06,s*.38,.15,.22,c[1]).ball(.04,s*.08,.95,.28,'#8a5f48',{lo:1})});
F('dresser','Dresser',2,1,['#fff3e4','#d9a26c'],(b,c)=>{b.box(1.5,.85,.56,0,.05,-.08,c[0]);for(let k=0;k<2;k++)for(const s of[-1,1])b.box(.66,.32,.05,s*.36,.12+k*.38,.21,c[1]).ball(.035,s*.36,.28+k*.38,.26,c[0],{lo:1})});
F('nightstand','Nightstand',1,1,[WOOD],(b,c)=>b.box(.56,.55,.5,0,0,-.05,c[0]).box(.44,.18,.05,0,.28,.2,WHITE).cyl(.03,.06,.14,0,.55,-.05,STEEL).cyl(.1,.17,.18,0,.68,-.05,'#ffe3a1',{glow:1}).light(0,0,1.4));
F('desk','Desk',2,1,['#d9a26c'],(b,c)=>{legs(b,1.6,.75,.66,c[0]);b.box(1.7,.08,.8,0,.66,0,c[0]).box(.5,.36,.04,-.2,.76,-.1,'#4b4a6e').box(.5,.03,.32,-.2,.74,.12,'#8d93ad').box(.24,.12,.3,.5,.74,0,'#e8615c')});
F('mirror','Mirror',1,1,['#f2b84b'],(b,c)=>b.box(.64,1.55,.08,0,.08,-.1,c[0],{rx:-.08,r:.04}).box(.52,1.4,.09,0,.15,-.09,'#cfe9f7',{rx:-.08,r:.02}));
F('teddy','Plush toy',1,1,['#c98f5f'],(b,c)=>{b.ball(.24,0,.26,0,c[0]).ball(.19,0,.62,0,c[0]);for(const s of[-1,1])b.ball(.07,s*.14,.78,0,c[0],{lo:1}).ball(.09,s*.24,.32,.06,c[0],{lo:1}).ball(.1,s*.15,.1,.2,c[0],{lo:1}).ball(.02,s*.07,.65,.18,'#222',{lo:1});b.ball(.07,0,.57,.15,WHITE,{lo:1})});
F=L('Kitchen & bath');
F('counter','Kitchen counter',1,1,['#fff3e4','#c9925f'],(b,c)=>b.box(1,.78,.8,0,0,-.05,c[0],{r:.02}).box(1,.08,.86,0,.78,-.03,c[1],{r:.02}).box(.84,.6,.04,0,.08,.35,c[0]).box(.3,.04,.05,0,.58,.38,STEEL,{r:.01}));
F('stove','Stove',1,1,['#e8615c'],(b,c)=>{b.box(.96,.86,.8,0,0,-.05,c[0]).box(.7,.4,.04,0,.14,.35,'#3a3957').box(.96,.2,.08,0,.86,-.4,c[0]);for(const x of[-.22,.22])for(const z of[-.24,.12])b.cyl(.13,.13,.03,x,.86,z,'#3a3957')});
F('fridge','Fridge',1,1,['#9fd6cf'],(b,c)=>b.box(.86,1.75,.76,0,0,-.05,c[0],{r:.09}).box(.88,.03,.78,0,1.12,-.05,WHITE,{r:0}).box(.05,.35,.06,-.3,1.25,.36,STEEL).box(.05,.4,.06,-.3,.6,.36,STEEL));
F('sink','Sink',1,1,['#ffffff'],(b,c)=>b.cyl(.13,.17,.6,0,0,-.05,c[0]).box(.7,.2,.54,0,.58,-.05,c[0],{r:.09}).box(.5,.02,.34,0,.78,0,'#a7dcf2').box(.06,.24,.06,0,.76,-.25,STEEL));
F('bath','Bathtub',2,1,['#ffffff','#a7dcf2'],(b,c)=>b.box(1.75,.55,.82,0,.08,0,c[0],{r:.2}).box(1.45,.03,.56,0,.61,0,c[1],{r:.01}).ball(.12,.4,.65,.1,WHITE,{lo:1}).ball(.1,.25,.65,-.05,WHITE,{lo:1}).box(.06,.3,.06,-.8,.6,0,STEEL));
F('toilet','Toilet',1,1,['#ffffff'],(b,c)=>b.cyl(.23,.16,.4,0,0,.08,c[0],{sz:1.2}).cyl(.25,.25,.06,0,.4,.08,'#d7e6f2',{sz:1.2}).box(.5,.5,.2,0,.3,-.28,c[0]));
F('washer','Washing machine',1,1,['#ffffff'],(b,c)=>b.box(.8,.86,.74,0,0,-.05,c[0]).cyl(.26,.26,.05,0,.4,.33,STEEL,{rx:Math.PI/2,mid:1}).cyl(.2,.2,.06,0,.4,.34,'#8fc7ef',{rx:Math.PI/2,mid:1}));
F('trolley','Tea trolley',1,1,['#f2b84b'],(b,c)=>{legs(b,.8,.5,.75,c[0],.05);b.box(.8,.05,.5,0,.25,0,c[0]).box(.8,.05,.5,0,.7,0,c[0]).ball(.13,-.15,.86,0,WHITE).cyl(.06,.05,.09,.2,.75,.05,'#ef9ab3')});
F=L('Decor');
F('pot','Potted plant',1,1,['#e0805f','#58a350'],(b,c)=>{b.cyl(.24,.17,.34,0,0,0,c[0]);b.ball(.3,0,.62,0,c[1]).ball(.2,.14,.86,.03,c[1])});
F('bigleaf','Big-leaf plant',1,1,['#ffffff','#4d9a5e'],(b,c)=>{b.cyl(.24,.2,.36,0,0,0,c[0]);for(let i=0;i<7;i++){const a=i*.9;b.ball(.26,Math.cos(a)*.24,.65+.12*(i%4),Math.sin(a)*.24,c[1],{lo:1,sy:.18,sz:.6,ry:-a,rz:.6})}});
F('vase','Vase',1,1,['#7fb3d9','#f59ec0'],(b,c)=>{b.ball(.17,0,.18,0,c[0],{sy:1.05}).cyl(.09,.08,.14,0,.32,0,c[0]);[[-.12,.72],[.12,.68],[0,.82]].forEach(([x,y])=>b.cyl(.012,.012,y-.4,x/2,.4,0,LEAF,{seg:4}).ball(.1,x,y,0,c[1],{lo:1}))});
F('globe','Planet globe',1,1,['#5aa9ee','#6fc07a'],(b,c)=>b.cyl(.2,.25,.08,0,0,0,WOOD).cyl(.03,.04,.3,0,.05,0,WOOD).ball(.3,0,.65,0,c[0]).ball(.16,.14,.75,.16,c[1],{lo:1}).ball(.13,-.17,.58,.17,c[1],{lo:1}).ring(.4,.025,0,.65,0,'#f2b84b',{rx:1.2}));
F('fishtank','Fish tank',2,1,['#8fd4ea','#c9925f'],(b,c)=>b.box(1.4,.5,.55,0,0,0,c[1]).box(1.3,.65,.5,0,.5,0,c[0],{glow:1,r:.03}).box(1.34,.05,.54,0,1.13,0,'#4b4a6e').ball(.09,-.25,.85,.25,'#ff8a3d',{lo:1,sz:.5}).ball(.07,.25,.72,.25,'#ffd34d',{lo:1,sz:.5}));
F('balloons','Balloons',1,1,['#ef6f8f','#5b9be0','#f2b84b'],(b,c)=>[[-.2,1.5,0],[.2,1.65,.05],[0,1.9,-.1]].forEach(([x,y,z],i)=>b.cyl(.008,.008,y-.2,x/2,0,z/2,'#999',{seg:4}).ball(.21,x,y,z,c[i],{sy:1.2})));
F('gift','Gift box',1,1,['#6cb089','#ffffff'],(b,c)=>b.box(.56,.46,.56,0,0,0,c[0],{r:.03}).box(.6,.1,.6,0,.42,0,c[0],{r:.03}).box(.1,.54,.62,0,0,0,c[1],{r:.01}).box(.62,.54,.1,0,0,0,c[1],{r:.01}).ball(.1,-.09,.57,0,c[1],{lo:1}).ball(.1,.09,.57,0,c[1],{lo:1}));
F('xmas','Holiday tree',1,1,['#3f8f62','#e4504e'],(b,c)=>{TREES.pine(b,c);for(let i=0;i<14;i++){const y=.55+i*.12,r=.72-y*.24;b.ball(.07,Math.cos(i*2.4)*r,y,Math.sin(i*2.4)*r,i%3?c[1]:'#ffe27a',{lo:1,glow:i%3===0})}b.ball(.13,0,2.4,0,'#ffe27a',{glow:1,lo:1}).light(0,0,1.8)});
