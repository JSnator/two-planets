{
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const LV=.75,yOf=l=>(l-1)*LV,MAXL=9; // level 0 = sea, 1 = ground, 2 to 9 = eight highland levels
const LAND=[['Grass','#86c96b'],['Meadow','#a9d977'],['Sand','#f3dfa9'],['Earth','#c99a72'],['Red sand','#e6a070'],['Snow','#f4f8ff'],['Moss','#5fa878'],['Violet grass','#b79be0'],['Pink grass','#f3b3c8'],['Water','#5fc3e8'],['Farm soil','#96684c'],
 ['Stone','#cfcbdc','stone'],['Brick','#d98c74','brick'],['Planks','#cf9d68','plank'],['Stepping stones','#86c96b','step'],['Gravel','#dcd3c2'],['White tile','#f7f3ee','tile'],['Blue tile','#8fc3e6','tile'],['Wood floor','#d8a873','plank'],['Carpet','#e6a4b4']];
const WATER=9,SOILS=10,CC=30,SW=['#ffffff','#fff0cf','#f3c98b','#c18a5a','#6e4a3c','#2f2b45','#8d93ad','#c9c6da','#e8615c','#ff9a55','#ffd34d','#a4d65e','#4f9e58','#3f9c94','#79c7ee','#4f86c6','#7b63c9','#ef8fb5'];
let P,view='3d',tool='select',cat='Homes',item='cottage',itemC=null,rot=0,surf=11,level='up',brush=1,sel=new Set(),free=false,grid=true,time=0,q='',area=false,stamp=null;
const undo=[],redo=[];

/* ---------- plan data ---------- */
const enc=a=>Array.from(a,v=>String.fromCharCode(48+v)).join(''),dec=(s,n,d)=>{const a=new Uint8Array(n).fill(d);for(let i=0;i<Math.min(n,(s||'').length);i++)a[i]=clamp(s.charCodeAt(i)-48,0,78);return a};
const pack=p=>({id:p.id,n:p.n,k:p.k,w:p.w,d:p.d,H:enc(p.H),S:enc(p.S),cc:p.cc,wall:p.wall,o:JSON.stringify(p.o),tm:p.tm||0});
const hex=(c,f)=>/^#[0-9a-f]{6}$/i.test(c)?c:f;
function clean(o,w,d){const t=find(o.t);if(!t)return null;const c=Array.isArray(o.c)?t.c.map((f,i)=>hex(o.c[i],f)):null;
  const r={i:String(o.i||uid()).slice(0,20),t:o.t,x:clamp(o.x|0,0,w-1),y:clamp(o.y|0,0,d-1),r:(o.r|0)&3};if(c)r.c=c;if(+o.s&&+o.s!==1)r.s=clamp(+o.s,.5,2);if(+o.z)r.z=clamp(+o.z,0,8);if(o.l)r.l=String(o.l).slice(0,40);return r}
function unpack(r){const w=clamp(r.w|0,4,96),d=clamp(r.d|0,4,96),n=w*d;let o=[];try{o=JSON.parse(r.o)}catch(e){}
  return{id:r.id,n:String(r.n||'Plan').slice(0,60),k:r.k==='room'?'room':'planet',w,d,H:dec(r.H,n,1).map(v=>Math.min(v,MAXL)),S:dec(r.S,n,0),cc:(Array.isArray(r.cc)?r.cc:[]).slice(0,40).map(c=>hex(c,'#ffffff')),wall:hex(r.wall,'#fbeedb'),o:(Array.isArray(o)?o:[]).slice(0,5000).map(x=>clean(x||{},w,d)).filter(Boolean),tm:r.tm||0}}
const tcache={};
function find(id){if(T[id])return T[id];const r=Store.get('lib',id);if(!r||r.bp)return null;const k=id+r.tm;if(tcache[k])return tcache[k];
  const w=clamp(r.w|0,1,8),d=clamp(r.d|0,1,8),h=clamp(+r.h||1,.1,8),c=(r.c||[]).map(x=>hex(x,'#cccccc'));while(c.length<(r.house?4:2))c.push('#c18a5a');
  return tcache[k]={id,n:String(r.n||'Custom'),cat:'Mine',w,d,c,solid:r.flat?0:1,flat:r.flat?1:0,mine:1,tm:r.tm,f:r.house?(b,c)=>house(b,c,{w:Math.max(2,w),d:Math.max(2,d),floors:clamp(r.floors|0,1,4),roof:r.roof,chimney:r.chimney}):(b,c)=>shape(b,c,{w,d,h,shape:r.shape})}}
const idx=(x,z)=>z*P.w+x,inb=(x,z)=>x>=0&&z>=0&&x<P.w&&z<P.d;
const wet=(x,z)=>!inb(x,z)||P.H[idx(x,z)]===0||P.S[idx(x,z)]===WATER;
const topY=(x,z)=>{if(!inb(x,z))return -.28;const h=P.H[idx(x,z)];return h===0?-.28:yOf(h)-(P.S[idx(x,z)]===WATER?.18:0)};
const dims=o=>{const t=find(o.t);return o.r&1?[t.d,t.w]:[t.w,t.d]};
function cells(o){const[w,d]=dims(o),a=[];for(let z=0;z<d;z++)for(let x=0;x<w;x++)a.push([o.x+x,o.y+z]);return a}
// footprint rows from front to back, after rotation
function rows(o){const t=find(o.t),[w,d]=dims(o),cx=o.x+w/2,cz=o.y+d/2,a=o.r*Math.PI/2,c=Math.round(Math.cos(a)),s=Math.round(Math.sin(a)),R=[];
  for(let j=0;j<t.d;j++){const row=[];for(let i=0;i<t.w;i++){const lx=i+.5-t.w/2,lz=t.d/2-.5-j;row.push([Math.floor(cx+lx*c+lz*s),Math.floor(cz-lx*s+lz*c)])}R.push(row)}return R}
function baseY(o){const t=find(o.t);let y=-9;if(t.ramp){rows(o)[0].forEach(([x,z])=>y=Math.max(y,topY(x,z)))}else if(t.bridge){const R=rows(o);[...R[0],...R[R.length-1]].forEach(([x,z])=>y=Math.max(y,topY(x,z)))}else cells(o).forEach(([x,z])=>y=Math.max(y,topY(x,z)));return y+(o.z||0)}
let occ={};
const layer=t=>t.flat?'f':'s';
function reocc(){occ={};for(const o of P.o){const l=layer(find(o.t));for(const[x,z]of cells(o))(occ[x+','+z+l]||(occ[x+','+z+l]=[])).push(o.i)}}
function why(o,skip){const t=find(o.t),C=cells(o);if(C.some(([x,z])=>!inb(x,z)))return'That goes over the edge';
  if(free)return'';
  if(!o.z&&C.some(([x,z])=>(occ[x+','+z+layer(t)]||[]).some(i=>!skip||!skip.has(i))))return'Something is already there';
  const h=(x,z)=>P.H[idx(x,z)];
  if(t.bridge){const R=rows(o),E=[...R[0],...R[R.length-1]];if(E.some(([x,z])=>wet(x,z))||new Set(E.map(([x,z])=>h(x,z))).size>1)return'Both ends of a bridge need a bank at the same height';if(R.slice(1,-1).flat().some(([x,z])=>h(x,z)>h(...E[0])))return'The ground under the bridge is too high';return''}
  if(t.ramp){const R=rows(o),b=h(...R[0][0]);if(R.flat().some(([x,z])=>wet(x,z))||R.slice(0,-1).flat().some(([x,z])=>h(x,z)!==b)||R[R.length-1].some(([x,z])=>h(x,z)!==b+1))return'The high end of a ramp goes into a cliff one level up';return''}
  if(t.water)return C.every(([x,z])=>wet(x,z))?'':'This one needs water';
  if(C.some(([x,z])=>wet(x,z)))return'This one needs dry ground';
  if(new Set(C.map(([x,z])=>h(x,z))).size>1)return'The ground is not level here';return''}

/* ---------- 3D scene ---------- */
const cv=$('#cv');let ren;
try{ren=new THREE.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:false})}catch(e){$('#info').textContent='This browser cannot show 3D. Please switch on hardware acceleration.';throw e}
ren.setPixelRatio(Math.min(devicePixelRatio||1,2));ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;
const sc=new THREE.Scene(),pc=new THREE.PerspectiveCamera(40,1,.3,400),oc=new THREE.OrthographicCamera(-1,1,1,-1,.1,300);
const hemi=new THREE.HemisphereLight('#ffffff','#b9b0d8',.72),sun=new THREE.DirectionalLight('#fff3dc',.5);sc.add(hemi,sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;
const uB={value:0},uC={value:new THREE.Vector2()}; // planet curve, used while walking
function mat(o,basic){const m=basic?new THREE.MeshBasicMaterial(o):new THREE.MeshLambertMaterial(o);m.onBeforeCompile=s=>{s.uniforms.uB=uB;s.uniforms.uC=uC;s.vertexShader='uniform float uB;uniform vec2 uC;\n'+s.vertexShader.replace('#include <project_vertex>',`vec4 mvPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
mvPosition=instanceMatrix*mvPosition;
#endif
vec4 wq=modelMatrix*mvPosition;vec2 dq=wq.xz-uC;wq.y-=dot(dq,dq)*uB;mvPosition=viewMatrix*wq;gl_Position=projectionMatrix*mvPosition;`)};return m}
const mSolid=mat({vertexColors:true,side:THREE.DoubleSide}),mGlow=mat({vertexColors:true},1),mSea=mat({color:'#58bfe6',transparent:true,opacity:.82}),mFloor=mat({color:'#e8d9a8'}),mGrid=new THREE.LineBasicMaterial({color:'#2b2354',transparent:true,opacity:.16,depthWrite:false}),mWater=mat({vertexColors:true});
const mHalo=mat({color:'#ffc766',transparent:true,opacity:.0,depthWrite:false,blending:THREE.AdditiveBlending},1);
{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.5,'#555');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,64,64);mHalo.map=new THREE.CanvasTexture(c)}
const ground=new THREE.Group(),things=new THREE.Group(),over=new THREE.Group();sc.add(ground,things,over);
let sea,floor,chunks={},dirtyC=new Set(),dirtyO=true,need=true;const CH=16;
const sCol=v=>v>=CC?(P.cc[v-CC]||'#ffffff'):(LAND[v]||LAND[0])[1],pat=v=>v>=CC?'':(LAND[v]||LAND[0])[2];
const K=new THREE.Color();
function buildChunk(cx,cz){
  const key=cx+','+cz;(chunks[key]||[]).forEach(m=>{ground.remove(m);m.geometry.dispose()});
  const p=[],n=[],c=[],wp=[],wn=[],wc=[],gl=[];
  const eff=(x,z)=>{if(!inb(x,z))return 0;const h=P.H[idx(x,z)];return h&&P.S[idx(x,z)]===WATER?h-1:h};
  const tri=(A,B,C,N,col,k=1,water)=>{K.set(col);const a=water?wp:p,b=water?wn:n,d=water?wc:c;for(const v of[A,B,C]){a.push(...v);b.push(...N);d.push(Math.min(1,K.r*k),Math.min(1,K.g*k),Math.min(1,K.b*k))}};
  const quad=(A,B,C,D,N,col,k,w)=>{tri(A,B,C,N,col,k,w);tri(A,C,D,N,col,k,w)},up=[0,1,0];
  const flat=(x0,z0,x1,z1,y,col,k,w)=>quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],up,col,k,w);
  const R=.42;
  for(let z=cz*CH;z<Math.min(P.d,(cz+1)*CH);z++)for(let x=cx*CH;x<Math.min(P.w,(cx+1)*CH);x++){
    const i=idx(x,z),h=P.H[i],s=P.S[i],e=eff(x,z),col=sCol(s===WATER?2:s),k=(x+z)&1?1:.975;let rTop=false;
    for(let l=1;l<=e;l++){
      const so=(a,b)=>eff(x+a,z+b)>=l,y=yOf(l),yb=y-LV,pts=[];let rounded=false;
      // corners in order, each sharp or rounded
      for(const[sx,sz]of[[-1,-1],[-1,1],[1,1],[1,-1]]){const X=x+.5+sx*.5,Z=z+.5+sz*.5;
        if(P.k!=='room'&&!so(sx,0)&&!so(0,sz)&&!so(sx,sz)){rounded=true;const ox=X-sx*R,oz=Z-sz*R,A=[];for(let q=0;q<=4;q++){const t=q/4*Math.PI/2;A.push([ox+sx*Math.cos(t)*R,oz+sz*Math.sin(t)*R,q>0])}if(sx*sz<0)pts.push(...A.map((v,q)=>[v[0],v[1],q<4]));else pts.push(...A.reverse().map((v,q)=>[v[0],v[1],q<4]))}
        else pts.push([X,Z,false])}
      const top=l===e;if(top)rTop=rounded;
      const above=e>l; // the ledge that shows beside a rounded corner one level up
      if(top||above){for(let q=1;q<pts.length-1;q++)tri([pts[0][0],y,pts[0][1]],[pts[q][0],y,pts[q][1]],[pts[q+1][0],y,pts[q+1][1]],up,col,k)}
      for(let q=0;q<pts.length;q++){const A=pts[q],B=pts[(q+1)%pts.length];let show=A[2];
        if(!show){if(Math.abs(A[0]-B[0])<1e-6)show=!so(A[0]<x+.5?-1:1,0);else show=!so(0,A[1]<z+.5?-1:1)}
        if(!show)continue;const dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz)||1,N=[-dz/L,0,dx/L],ym=y-.17,rock=l===1?'#dcbd8c':'#c49a80';
        quad([A[0],y,A[1]],[A[0],ym,A[1]],[B[0],ym,B[1]],[B[0],y,B[1]],N,col,.88);quad([A[0],ym,A[1]],[A[0],yb,A[1]],[B[0],yb,B[1]],[B[0],ym,B[1]],N,rock,l&1?1:.95)}
    }
    if(s===WATER&&h){const y=yOf(h)-.18;flat(x,z,x+1,z+1,y,'#5fc3e8',(x*7+z*3)%5?1:1.05,1);
      for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Z=z+b,ht=inb(X,Z)?P.H[idx(X,Z)]:0;if(ht>=h)continue;const y2=topY(X,Z),mx=x+.5+a*.56,mz=z+.5+b*.56,W=(X1)=>[mx+b*X1,mz-a*X1],u=W(-.5),v=W(.5);
        quad([u[0],y,u[1]],[u[0],y2,u[1]],[v[0],y2,v[1]],[v[0],y,v[1]],[a,.3,b],'#9adcf3',1,1);for(const t of[-.3,.05,.33]){const u2=[mx+a*.02+b*(t-.05),mz+b*.02-a*(t-.05)],v2=[mx+a*.02+b*(t+.05),mz+b*.02-a*(t+.05)];quad([u2[0],y,u2[1]],[u2[0],y2,u2[1]],[v2[0],y2,v2[1]],[v2[0],y,v2[1]],[a,.3,b],'#ffffff',1,1)}
        flat(x+.5+a*.8-.35,z+.5+b*.8-.35,x+.5+a*.8+.35,z+.5+b*.8+.35,y2+.03,'#e9f9ff',1,1)}}
    else if(h){ // water shows under rounded banks
      if(rTop)for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(inb(x+a,z+b)&&P.H[idx(x+a,z+b)]===h&&P.S[idx(x+a,z+b)]===WATER){flat(x,z,x+1,z+1,yOf(h)-.18,'#5fc3e8',1,1);break}
      const y=yOf(h)+.012,q=pat(s);if(q&&!(rTop&&q!=='step')){const T=(a,b,c2,d,k2)=>flat(x+a,z+b,x+c2,z+d,y,col,k2);
        if(q==='stone'){T(.05,.05,.55,.47,1.06);T(.61,.05,.95,.47,.93);T(.05,.53,.37,.95,.95);T(.43,.53,.95,.95,1.04)}
        else if(q==='brick')for(let r=0;r<4;r++){const o=r&1?.25:0;for(let j=0;j<2;j++){const a=j*.5+o;T(a+.02,r*.25+.02,Math.min(1,a+.48),r*.25+.23,.93+.05*((r*3+j+x+z)%4))}}
        else if(q==='plank')for(let r=0;r<4;r++)T(.0,r*.25+.015,1,r*.25+.235,.95+.045*((r*2+x+z*3)%3));
        else if(q==='tile')T(.04,.04,.96,.96,(x+z)&1?1.05:.9);
        else for(let j=0;j<8;j++){const a=j/8*6.283,b=(j+1)/8*6.283,X=x+.5,Z=z+.5;tri([X,y,Z],[X+Math.cos(b)*.36,y,Z+Math.sin(b)*.33],[X+Math.cos(a)*.36,y,Z+Math.sin(a)*.33],up,'#d6d2e2',1)}}
      if(s===SOILS)for(let r=0;r<3;r++)flat(x+.06,z+.1+r*.3,x+.94,z+.26+r*.3,y+.02,col,1.13)}
    const gy=topY(x,z)+.035;gl.push(x,gy,z,x+1,gy,z,x,gy,z,x,gy,z+1);
  }
  const mk=(a,b,d,m)=>{if(!a.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));if(b){g.setAttribute('normal',new THREE.Float32BufferAttribute(b,3));g.setAttribute('color',new THREE.Float32BufferAttribute(d,3))}const o=b?new THREE.Mesh(g,m):new THREE.LineSegments(g,m);if(b){o.receiveShadow=true;o.castShadow=m===mSolid}else{o.isGrid=true;o.renderOrder=2}ground.add(o);return o};
  chunks[key]=[mk(p,n,c,mSolid),mk(wp,wn,wc,mWater),mk(gl,null,null,mGrid)].filter(Boolean);
}
function allDirty(){for(const k in chunks)chunks[k].forEach(m=>{ground.remove(m);m.geometry.dispose()});chunks={};for(let z=0;z*CH<P.d;z++)for(let x=0;x*CH<P.w;x++)dirtyC.add(x+','+z);dirtyO=true;need=true}
function touch(x,z){for(const a of[-1,0,1])for(const b of[-1,0,1])if(inb(x+a,z+b))dirtyC.add(((x+a)/CH|0)+','+((z+b)/CH|0));need=true}
const gcache={},plane=new THREE.PlaneGeometry(1,1);plane.rotateX(-Math.PI/2);
function model(t,c){const k=t.id+(t.tm||'')+(c||t.c).join();if(gcache[k])return gcache[k];const b=Builder();t.f(b,c||t.c);const m=b.done();m.k=k;return gcache[k]=m}
function place(o,m){const[w,d]=dims(o),s=o.s||1;return m.compose(new THREE.Vector3(o.x+w/2,baseY(o),o.y+d/2),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),o.r*Math.PI/2),new THREE.Vector3(s,s,s))}
let walls=null;
function buildThings(){
  while(things.children.length){const m=things.children[0];things.remove(m);m.dispose&&m.dispose();if(m.own)m.geometry.dispose()}
  const by={},halos=[],M=new THREE.Matrix4();
  for(const o of P.o){const t=find(o.t),g=model(t,o.c);(by[g.k]||(by[g.k]={g,l:[]})).l.push(place(o,new THREE.Matrix4()));
    const a=o.r*Math.PI/2,[w,d]=dims(o);for(const[x,z,r]of g.lights)halos.push([o.x+w/2+x*Math.cos(a)+z*Math.sin(a),baseY(o)-(o.z||0)+.05,o.y+d/2-x*Math.sin(a)+z*Math.cos(a),r*2])}
  const inst=(g,m,l,sh)=>{const q=new THREE.InstancedMesh(g,m,l.length);l.forEach((x,i)=>q.setMatrixAt(i,x));q.frustumCulled=false;q.castShadow=sh;q.receiveShadow=sh;things.add(q);return q};
  for(const k in by){if(by[k].g.g)inst(by[k].g.g,mSolid,by[k].l,true);if(by[k].g.l)inst(by[k].g.l,mGlow,by[k].l,false)}
  if(halos.length&&time)inst(plane,mHalo,halos.map(([x,y,z,r])=>new THREE.Matrix4().makeScale(r,1,r).setPosition(x,y,z)),false).renderOrder=3;
  if(P.k==='room'){const b=Builder();b.box(P.w+.4,2.7,.2,P.w/2,0,-.1,P.wall,{r:0}).box(.2,2.7,P.d,-.1,0,P.d/2,P.wall,{r:0}).box(P.w,.16,.05,P.w/2,0,.02,WHITE,{r:0}).box(.05,.16,P.d,.02,0,P.d/2,WHITE,{r:0});
    b.box(1.6,1.2,.06,P.w*.68,.95,.01,WHITE).box(1.4,1,.08,P.w*.68,1.05,.01,'#bfe6fa',{glow:1,r:.02}).box(.06,1,.1,P.w*.68,1.05,.01,WHITE,{r:0});const m=b.done();for(const[g,mt]of[[m.g,mSolid],[m.l,mGlow]]){const w=new THREE.Mesh(g,mt);w.own=1;w.receiveShadow=mt===mSolid;things.add(w)}}
}
// ghost and selection
const mGhost=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.72}),mOk=new THREE.MeshBasicMaterial({color:'#38c172',transparent:true,opacity:.42,depthWrite:false}),mBad=new THREE.MeshBasicMaterial({color:'#ff4466',transparent:true,opacity:.5,depthWrite:false}),mSel=new THREE.LineBasicMaterial({color:'#ff2f7d',depthTest:false}),boxG=new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1));
let ghost=null,hover=null,rect=null;
function buildOver(){
  while(over.children.length){const m=over.children[0];over.remove(m);if(m.own)m.geometry.dispose()}
  const tile=(x,z,m)=>{const q=new THREE.Mesh(plane,m);q.position.set(x+.5,topY(x,z)+.07,z+.5);q.renderOrder=5;over.add(q)};
  if(ghost)for(const o of ghost.list){const m=why(o,ghost.skip)?mBad:mOk;cells(o).forEach(([x,z])=>inb(x,z)&&tile(x,z,m));const g=model(find(o.t),o.c);for(const q of[g.g,g.l])if(q){const s=new THREE.Mesh(q,mGhost);s.matrixAutoUpdate=false;place(o,s.matrix);over.add(s)}}
  else if(hover&&(tool==='ground'||tool==='terrain'||tool==='erase'))brushCells(hover).forEach(([x,z])=>tile(x,z,tool==='erase'?mBad:mOk));
  for(const o of P.o)if(sel.has(o.i)&&!(ghost&&ghost.skip)){const[w,d]=dims(o),h=model(find(o.t),o.c).h*(o.s||1),l=new THREE.LineSegments(boxG,mSel);l.scale.set(w,h+.1,d);l.position.set(o.x+w/2,baseY(o)+h/2+.03,o.y+d/2);l.renderOrder=9;over.add(l)}
  if(rect){const[a,b,c,d]=box(rect);const l=new THREE.LineSegments(boxG,mSel);l.scale.set(c-a+1,.3,d-b+1);l.position.set((a+c+1)/2,topY(a,b)+.2,(b+d+1)/2);l.renderOrder=9;over.add(l)}
  need=true}
const box=r=>[Math.min(r[0],r[2]),Math.min(r[1],r[3]),Math.max(r[0],r[2]),Math.max(r[1],r[3])];

/* ---------- camera ---------- */
const cam={x:0,z:0,y:0,dist:40,yaw:.6,pitch:.85},me={x:0,z:0,y:0,a:0,yaw:0,pitch:.32,run:false};
function resetCam(){cam.x=P.w/2;cam.z=P.d/2;const r=$('#view').getBoundingClientRect(),f=Math.max(1,.95*r.height/Math.max(1,r.width));cam.dist=Math.max(P.w,P.d)*(P.k==='room'?1.75:1.42)*Math.min(f,P.k==='room'?1.35:1.2);if(P.k==='room'){cam.yaw=.72;cam.pitch=.7}need=true}
function setCam(){const r=$('#view').getBoundingClientRect(),a=r.width/Math.max(1,r.height);
  if(view==='plan'){const s=cam.dist*.44;oc.left=-s*a;oc.right=s*a;oc.top=s;oc.bottom=-s;oc.position.set(cam.x,60,cam.z);oc.up.set(0,0,-1);oc.lookAt(cam.x,0,cam.z);oc.updateProjectionMatrix();oc.updateMatrixWorld();uB.value=0;return oc}
  pc.aspect=a;pc.fov=view==='walk'?52:36;
  if(view==='walk'){const D=5.2,h=Math.sin(me.pitch)*D,f=Math.cos(me.pitch)*D;let y=me.y+1.1+h;const X=me.x+Math.sin(me.yaw)*f,Z=me.z+Math.cos(me.yaw)*f;y=Math.max(y,topY(Math.floor(X),Math.floor(Z))+.5);pc.position.set(X,y,Z);pc.lookAt(me.x,me.y+1.1,me.z);uB.value=P.k==='room'?0:.011;uC.value.set(me.x,me.z)}
  else{const f=Math.cos(cam.pitch)*cam.dist;pc.position.set(cam.x+Math.sin(cam.yaw)*f,Math.sin(cam.pitch)*cam.dist,cam.z+Math.cos(cam.yaw)*f);pc.lookAt(cam.x,0,cam.z);uB.value=0}
  pc.updateProjectionMatrix();pc.updateMatrixWorld();return pc}
const ray=new THREE.Raycaster();
function pick(px,py){const r=cv.getBoundingClientRect(),c=setCam();ray.setFromCamera({x:(px-r.left)/r.width*2-1,y:1-(py-r.top)/r.height*2},c);const O=ray.ray.origin,D=ray.ray.direction,out={cell:null,obj:null};
  let t=(MAXL*LV+.5-O.y)/D.y,T=1e9;t=Math.max(0,t);for(let i=0;i<4000;i++,t+=.05){const x=O.x+D.x*t,y=O.y+D.y*t,z=O.z+D.z*t;if(y<-.9)break;const X=Math.floor(x),Z=Math.floor(z);if(inb(X,Z)&&y<=topY(X,Z)+.001){out.cell=[X,Z];T=t;break}}
  let best=1e9,area=1e9;for(const o of P.o){const[w,d]=dims(o),t=find(o.t),h=model(t,o.c).h*(o.s||1),y=baseY(o),e=view==='plan'?0:.08,lo=[o.x+e,y-.05,o.y+e],hi=[o.x+w-e,y+h,o.y+d-e],s=[O.x,O.y,O.z],v=[D.x,D.y,D.z];let a=0,b=1e9;for(let k=0;k<3;k++){const p=(lo[k]-s[k])/v[k],q=(hi[k]-s[k])/v[k];a=Math.max(a,Math.min(p,q));b=Math.min(b,Math.max(p,q))}
    if(a<=b&&a<T+.3){const sc=a+(t.flat?.5:0);if(view==='plan'?w*d<area||(w*d===area&&sc<best):sc<best){best=sc;area=w*d;out.obj=o}}}
  return out}
function light(){const N=[['#a9e0f5','#fffdf8','#c7bfe0',.74,'#fff1d8',.5,0],['#ffc9a8','#ffe3d0','#b394c4',.66,'#ffb27a',.55,.35],['#262556','#8f98e0','#4a3f86',.52,'#aab6ff',.2,.8]][time],room=P.k==='room';
  sc.background=new THREE.Color(room?['#e8e4f7','#f6dccd','#2f2a5c'][time]:N[0]);hemi.color.set(N[1]);hemi.groundColor.set(N[2]);hemi.intensity=N[3];sun.color.set(N[4]);sun.intensity=N[5];mHalo.opacity=N[6];mGlow.color.set(time?'#ffffff':'#e6f0f2');mSea.color.set(['#58bfe6','#6fb0d8','#2f4f9c'][time]);
  const R=Math.max(P.w,P.d)*.78,s=sun.shadow.camera;sun.target.position.set(P.w/2,0,P.d/2);sun.position.set(P.w/2-R*.7,R*1.5,P.d/2+R*.55);if(room)sun.position.set(P.w*1.4,R*2,P.d*1.5);s.left=s.bottom=-R;s.right=s.top=R;s.near=1;s.far=R*4;s.updateProjectionMatrix();dirtyO=true;need=true}
function base(){if(sea){sc.remove(sea,floor);sea.geometry.dispose();floor.geometry.dispose();sea=null}if(P.k==='room')return;const g=()=>{const q=new THREE.PlaneGeometry(P.w*5,P.d*5,50,50);q.rotateX(-Math.PI/2);return q};sea=new THREE.Mesh(g(),mSea);sea.position.set(P.w/2,-.28,P.d/2);floor=new THREE.Mesh(g(),mFloor);floor.position.set(P.w/2,-LV,P.d/2);sea.receiveShadow=true;sc.add(sea,floor)}
const hero=new THREE.Group();{const b=Builder();b.cyl(.13,.24,.5,0,.14,0,'#ff7fa6').ball(.25,0,.85,0,'#ffe0c7').dome(.275,0,.86,-.02,'#6a4a8a').ball(.03,.09,.85,.235,'#2b2354',{lo:1}).ball(.03,-.09,.85,.235,'#2b2354',{lo:1});for(const s of[-1,1])b.ball(.08,s*.1,.09,.03,'#6a4a8a',{lo:1}).ball(.065,s*.23,.45,.02,'#ffe0c7',{lo:1});const m=new THREE.Mesh(b.done().g,mSolid);hero.add(m)}hero.visible=false;sc.add(hero);
const keys={},stick=[0,0];let last=0;
function floorAt(x,z){const X=Math.floor(x),Z=Math.floor(z);if(!inb(X,Z))return null;let y=wet(X,Z)?null:topY(X,Z),block=false;
  for(const l of['f','s'])for(const id of occ[X+','+Z+l]||[]){const o=P.o.find(q=>q.i===id);if(!o)continue;const t=find(o.t),b=baseY(o);if(t.bridge)y=b+.12;else if(t.ramp){const[w,d]=dims(o),a=o.r*Math.PI/2,lz=(x-o.x-w/2)*Math.sin(a)+(z-o.y-d/2)*Math.cos(a);y=b+clamp((1.5-lz)/2,0,1)*LV+.05}else if(t.deck)y=b+t.deck;else if(t.solid&&!o.z){if(t.solid===1)block=true;else{const[w,d]=dims(o);if(Math.hypot(x-o.x-w/2,z-o.y-d/2)<t.solid)block=true}}}
  return block?null:y}
function walk(dt){let f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-stick[1],s=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+stick[0];const m=Math.hypot(f,s);if(m>.12){const v=3.6*Math.min(1,m)*dt,a=me.yaw+Math.atan2(-s,-f)+Math.PI,b=a+Math.PI;
    const dx=-Math.sin(me.yaw)*f+Math.cos(me.yaw)*s,dz=-Math.cos(me.yaw)*f-Math.sin(me.yaw)*s,L=Math.hypot(dx,dz)||1,go=(x,z)=>{const y=floorAt(x,z);if(y===null||y-me.y>LV+.1)return false;me.x=x;me.z=z;return true};
    const X=me.x+dx/L*v,Z=me.z+dz/L*v;go(X,Z)||go(X,me.z)||go(me.x,Z);const want=Math.atan2(dx,dz);let da=want-me.a;da=Math.atan2(Math.sin(da),Math.cos(da));me.a+=da*Math.min(1,dt*12);me.t=(me.t||0)+dt*11;need=true}else me.t=0;
  const y=floorAt(me.x,me.z);if(y!==null&&Math.abs(y-me.y)>.002){me.y+=(y-me.y)*Math.min(1,dt*10);need=true}
  hero.position.set(me.x,me.y+Math.abs(Math.sin(me.t||0))*.07,me.z);hero.rotation.y=me.a}
function startWalk(){const c=P.o.find(o=>o.t==='arbor'||o.t==='myhouse'),X=c?c.x+2:P.w/2|0,Z=c?c.y+7:P.d/2|0;let best=null,bd=1e9;for(let z=0;z<P.d;z++)for(let x=0;x<P.w;x++){const d=(x-X)**2+(z-Z)**2;if(d<bd&&floorAt(x+.5,z+.5)!==null){bd=d;best=[x+.5,z+.5]}}if(!best){toast('There is no dry ground to walk on yet');return false}[me.x,me.z]=best;me.y=floorAt(...best);me.a=Math.PI;me.yaw=P.k==='room'?.7:0;return true}
function draw(now){requestAnimationFrame(draw);const dt=Math.min(.05,(now-last)/1000);last=now;if(view==='walk')walk(dt);
  if(dirtyC.size){dirtyC.forEach(k=>buildChunk(...k.split(',').map(Number)));dirtyC.clear();dirtyO=true}
  if(dirtyO){dirtyO=false;reocc();buildThings();buildOver();ren.shadowMap.needsUpdate=true;need=true}
  if(!need)return;need=false;hero.visible=view==='walk';const G=grid&&view!=='walk';ground.children.forEach(m=>{if(m.isGrid)m.visible=G});mGrid.opacity=view==='plan'?.22:.1;over.visible=view!=='walk';ren.render(sc,setCam())}
function size(){const r=$('#view').getBoundingClientRect();ren.setSize(r.width,r.height,false);need=true}
new ResizeObserver(size).observe($('#view'));

/* ---------- editing ---------- */
const snap=()=>({H:P.H.slice(),S:P.S.slice(),cc:[...P.cc],wall:P.wall,o:JSON.stringify(P.o)});let before=null,saveT;
function begin(){before=snap()}
function commit(){if(!before)return;undo.push(before);if(undo.length>80)undo.shift();redo.length=0;before=null;save();bar()}
function restore(s){P.H=s.H.slice();P.S=s.S.slice();P.cc=[...s.cc];P.wall=s.wall;P.o=JSON.parse(s.o);sel=new Set([...sel].filter(i=>P.o.some(o=>o.i===i)));allDirty()}
function step(a,b){const s=a.pop();if(!s)return;b.push(snap());restore(s);save();bar();panel()}
function save(){P.tm=P.tm||1;clearTimeout(saveT);saveT=setTimeout(flush,700)}
function flush(){clearTimeout(saveT);saveT=0;const r=pack(P);Store.put('plans',r);P.tm=r.tm;try{localStorage.setItem('pp:cur',P.id)}catch(e){}}
addEventListener('pagehide',()=>saveT&&flush());document.addEventListener('visibilitychange',()=>document.hidden&&saveT&&flush());
let toastT;function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2200)}
function brushCells([x,z]){const n=tool==='erase'&&brush>3?3:brush,a=[],o=(n-1)>>1;for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(inb(x-o+i,z-o+j)&&!(n>3&&(i%(n-1)===0&&j%(n-1)===0)))a.push([x-o+i,z-o+j]);return a}
function line(a,b){if(!a)return[b];const n=Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1])),r=[];for(let i=1;i<=n;i++)r.push([Math.round(a[0]+(b[0]-a[0])*i/n),Math.round(a[1]+(b[1]-a[1])*i/n)]);return n?r:[b]}
function ghostList(c){if(stamp){const bp=stamp;return bp.o.map(o=>({...o,x:c[0]-(bp.w>>1)+o.x,y:c[1]-(bp.d>>1)+o.y}))}const t=find(item);if(!t)return[];const o={i:'new',t:item,x:0,y:0,r:rot};if(itemC)o.c=itemC;const[w,d]=dims(o);o.x=c[0]-((w-1)>>1);o.y=c[1]-((d-1)>>1);return[o]}
function put(c,quiet){const l=ghostList(c);let ok=0,msg='';for(const o of l){const m=why(o);if(m){msg=m;continue}const n={...o,i:uid()};P.o.push(n);reocc();ok++}if(ok)dirtyO=need=true;if(msg&&!quiet)toast(ok?(l.length-ok)+' items did not fit':msg);return ok}
let touched=new Set(),warned=false;
function stroke(cs){let ch=false;for(const c of cs)for(const[x,z]of brushCells(c)){const i=idx(x,z);
    if(tool==='erase'){const ids=new Set([...(occ[x+','+z+'s']||[])]);if(!ids.size)(occ[x+','+z+'f']||[]).forEach(q=>ids.add(q));if(ids.size){P.o=P.o.filter(o=>!ids.has(o.i));reocc();dirtyO=ch=true}continue}
    if(touched.has(i))continue;touched.add(i);const busy=['s','f'].some(l=>(occ[x+','+z+l]||[]).length);
    if(tool==='ground'){if(surf===-1){if(P.S[i]){if(P.S[i]===WATER&&busy)continue;P.S[i]=P.k==='room'?18:0;ch=true}}else if(P.H[i]===0){if(!warned){warned=true;toast('Raise land out of the sea first')}continue}else if(P.S[i]!==surf){if((surf===WATER||P.S[i]===WATER)&&busy&&!free){if(!warned){warned=true;toast('Move the items here first')}continue}P.S[i]=surf;ch=true}}
    else{let h=P.H[i];h=level==='up'?h+1:level==='down'?h-1:level;h=clamp(h,0,MAXL);if(h===P.H[i])continue;if(busy&&!free){if(!warned){warned=true;toast('Move the items here first')}continue}if(P.H[i]===0&&h===1)P.S[i]=P.S[i]||2;P.H[i]=h;ch=true}
    touch(x,z)}
  return ch}
const picked=()=>P.o.filter(o=>sel.has(o.i));
function edit(f){begin();f();dirtyO=need=true;commit();panel()}
function turn(){const l=picked();if(!l.length){rot=(rot+1)&3;if(hover)aim(hover);toast('Items now face '+['down','right','up','left'][rot]);return}
  const b=JSON.stringify(P.o);begin();if(l.length===1){const o=l[0],[w,d]=dims(o);o.r=(o.r+1)&3;o.x+=(w-d)>>1;o.y+=(d-w)>>1}
  else{let x0=99,y0=99,x1=0,y1=0;l.forEach(o=>{const[w,d]=dims(o);x0=Math.min(x0,o.x);y0=Math.min(y0,o.y);x1=Math.max(x1,o.x+w);y1=Math.max(y1,o.y+d)});l.forEach(o=>{const[w]=dims(o),rx=o.x-x0,ry=o.y-y0;o.x=x0+ry;o.y=y0+(x1-x0)-rx-w;o.r=(o.r+1)&3})}
  reocc();const m=l.map(o=>why(o,sel)).find(Boolean);if(m){P.o=JSON.parse(b);before=null;reocc();toast(m)}else commit();dirtyO=need=true;panel()}
function remove(){edit(()=>{P.o=P.o.filter(o=>!sel.has(o.i));sel.clear()})}
function asPrint(l){let x0=99,y0=99,x1=0,y1=0;l.forEach(o=>{const[w,d]=dims(o);x0=Math.min(x0,o.x);y0=Math.min(y0,o.y);x1=Math.max(x1,o.x+w);y1=Math.max(y1,o.y+d)});return{w:x1-x0,d:y1-y0,o:l.map(({i,...o})=>({...o,x:o.x-x0,y:o.y-y0}))}}
function copy(){stamp=asPrint(picked());stamp.n='Copy';sel.clear();setTool('items');toast('Tap where the copy should go')}

/* ---------- pointer ---------- */
const ptr=new Map();let act=null,pinch=null;
function aim(c){hover=c;ghost=tool==='items'&&c?{list:ghostList(c)}:null;if(c&&P){const h=P.H[idx(...c)];$('#info').textContent=`${c[0]+1}, ${c[1]+1} · ${h===0?'Sea':h===1?'Ground':'Highland '+(h-1)}`}buildOver()}
function pan(dx,dy){const r=cv.getBoundingClientRect(),k=cam.dist*(view==='plan'?.88:.66)/r.height,a=view==='plan'?0:cam.yaw,v=view==='plan'?1:1/Math.max(.45,Math.sin(cam.pitch));cam.x-=(dx*Math.cos(a)+dy*v*Math.sin(a))*k;cam.z-=(-dx*Math.sin(a)+dy*v*Math.cos(a))*k;cam.x=clamp(cam.x,-4,P.w+4);cam.z=clamp(cam.z,-4,P.d+4);need=true}
function orbit(dx,dy){if(view==='walk'){me.yaw-=dx*.006;me.pitch=clamp(me.pitch+dy*.004,.06,1.2)}else{cam.yaw-=dx*.007;cam.pitch=clamp(cam.pitch+dy*.006,.18,1.5)}need=true}
function zoom(f){cam.dist=clamp(cam.dist*f,5,Math.max(P.w,P.d)*3.4);need=true}
function cancel(){if(act&&act.edit&&before){restore(before);before=null}act=null;ghost=null;rect=null;buildOver()}
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{cv.focus({preventScroll:true});try{cv.setPointerCapture(e.pointerId)}catch(_){}ptr.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptr.size===2){cancel();const[a,b]=[...ptr.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,a:Math.atan2(b[1]-a[1],b[0]-a[0])};return}if(ptr.size>2)return;
  act={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,mv:false,touch:e.pointerType==='touch',cam:view==='walk'?'orbit':null};
  if(view==='walk')return;if(e.button===2){act.cam=view==='plan'?'pan':'orbit';return}if(e.button===1||e.shiftKey&&tool!=='select'){act.cam='pan';return}
  const p=pick(e.clientX,e.clientY);touched=new Set();warned=false;
  if(tool==='select'){if(area){if(p.cell){rect=[...p.cell,...p.cell];act.rect=1;buildOver()}else act.cam='pan';return}
    act.obj=p.obj;if(p.obj&&p.cell&&(sel.has(p.obj.i)||!act.touch)){act.drag=p.cell}else act.cam=view==='plan'?'pan':'orbit';return}
  if(!p.cell){act.cam=view==='plan'?'pan':'orbit';return}aim(p.cell);
  if(tool==='items'){const t=find(item);act.paint=!stamp&&t&&t.w*t.d===1;if(act.paint){begin();act.edit=1;act.n=put(p.cell);act.last=p.cell}else act.place=p.cell;return}
  begin();act.edit=1;act.n=stroke([p.cell])?1:0;act.last=p.cell});
cv.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId)){if(view!=='walk'&&e.pointerType!=='touch'&&tool!=='select')aim(pick(e.clientX,e.clientY).cell);return}
  ptr.set(e.pointerId,[e.clientX,e.clientY]);
  if(pinch&&ptr.size>=2){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,an=Math.atan2(b[1]-a[1],b[0]-a[0]);if(view!=='walk'){zoom(pinch.d/Math.max(10,d));pan(x-pinch.x,y-pinch.y);if(view==='3d'){let q=an-pinch.a;q=Math.atan2(Math.sin(q),Math.cos(q));cam.yaw+=q}}pinch={d,x,y,a:an};return}
  if(!act)return;const dx=e.clientX-act.lx,dy=e.clientY-act.ly;if(!act.mv&&Math.hypot(e.clientX-act.x,e.clientY-act.y)<(act.touch?9:4))return;act.mv=true;act.lx=e.clientX;act.ly=e.clientY;
  if(act.cam){act.cam==='pan'?pan(dx,dy):orbit(dx,dy);return}
  const p=pick(e.clientX,e.clientY);if(!p.cell)return;const c=p.cell;
  if(act.rect){rect[2]=c[0];rect[3]=c[1];buildOver();return}
  if(act.drag){if(!sel.has(act.obj.i)){sel=new Set([act.obj.i]);panel()}const X=c[0]-act.drag[0],Y=c[1]-act.drag[1];ghost={skip:sel,list:picked().map(o=>({...o,x:o.x+X,y:o.y+Y}))};act.to=[X,Y];buildOver();return}
  if(act.place){act.place=c;aim(c);return}
  if(act.edit){const l=line(act.last,c);act.last=c;if(tool==='items')l.forEach(q=>act.n+=put(q,1));else act.n+=stroke(l)?1:0;aim(c)}});
function up(e){if(!ptr.delete(e.pointerId))return;if(pinch){if(!ptr.size)pinch=null;act=null;return}const a=act;act=null;if(!a)return;if(e.type==='pointercancel'){act=a;cancel();return}
  if(a.rect){const[x0,y0,x1,y1]=box(rect);rect=null;sel=new Set(P.o.filter(o=>{const[w,d]=dims(o);return o.x<=x1&&o.x+w>x0&&o.y<=y1&&o.y+d>y0}).map(o=>o.i));area=false;toast(sel.size?sel.size+' selected. Drag them to move.':'Nothing in that area');panel();buildOver();return}
  if(a.drag&&a.mv&&ghost){const g=ghost,m=g.list.map(o=>why(o,g.skip)).find(Boolean);ghost=null;if(m){toast(m);buildOver()}else if(a.to[0]||a.to[1])edit(()=>picked().forEach(o=>{o.x+=a.to[0];o.y+=a.to[1]}));else buildOver();return}
  if(tool==='select'&&!a.mv&&view!=='walk'){if(e.button===0){if(a.obj&&(e.ctrlKey||e.metaKey)){sel.has(a.obj.i)?sel.delete(a.obj.i):sel.add(a.obj.i)}else sel=new Set(a.obj?[a.obj.i]:[]);panel();buildOver()}return}
  if(a.place){begin();if(put(a.place))commit();else before=null}
  else if(a.edit){if(a.n)commit();else before=null}
  if(a.touch){ghost=null;hover=null;buildOver()}else if(hover&&tool==='items')aim(hover)}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',()=>{if(!act){hover=ghost=null;buildOver()}});
cv.addEventListener('wheel',e=>{e.preventDefault();if(view!=='walk')zoom(Math.exp(clamp(e.deltaY,-120,120)*.0014))},{passive:false});
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||$('#dlg').open)return;const k=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();e.shiftKey?step(redo,undo):step(undo,redo);return}if((e.ctrlKey||e.metaKey)&&k==='y'){e.preventDefault();step(redo,undo);return}if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(view==='walk'){if(e.target===cv||e.target===document.body){keys[k]=true;if(k.startsWith('arrow'))e.preventDefault()}return}
  if(k==='r')turn();else if((k==='delete'||k==='backspace')&&sel.size)remove();else if(k==='c'&&sel.size)copy();else if(k==='g'){grid=!grid;need=true}else if(k==='escape'){stamp=null;sel.clear();ghost=null;setTool('select')}else if('12345'.includes(k))setTool(TOOLS[k-1][0]);
  else if(e.target===cv&&k.startsWith('arrow')){e.preventDefault();pan(k==='arrowleft'?40:k==='arrowright'?-40:0,k==='arrowup'?40:k==='arrowdown'?-40:0)}});
addEventListener('keyup',e=>delete keys[e.key.toLowerCase()]);addEventListener('blur',()=>{for(const k in keys)delete keys[k]});
{const st=$('#stick'),kn=st.firstElementChild;let id=null;const mv=e=>{const r=st.getBoundingClientRect();let x=(e.clientX-r.left-58)/45,y=(e.clientY-r.top-58)/45;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}stick[0]=x;stick[1]=y;kn.style.transform=`translate(${x*34}px,${y*34}px)`};
st.addEventListener('pointerdown',e=>{id=e.pointerId;st.setPointerCapture(id);mv(e)});st.addEventListener('pointermove',e=>e.pointerId===id&&mv(e));for(const n of['pointerup','pointercancel'])st.addEventListener(n,()=>{id=null;stick[0]=stick[1]=0;kn.style.transform=''})}

/* ---------- panels ---------- */
const TOOLS=[['select','Select','M5 3l13 8-6 1.5L9 19z'],['items','Items','M4 11 12 4l8 7v9H4zM10 20v-5h4v5'],['ground','Ground','M4 20h7l9-9-5-5-9 9zM12 9l5 5'],['terrain','Terrain','M2 19 9 7l4 6 3-4 6 10z'],['erase','Erase','m8 20-5-5L13 5l7 7-8 8zM8 10l7 7M7 20h13']];
$('#tools').innerHTML=TOOLS.map(([k,n,d])=>`<button data-t="${k}"><svg class="i" viewBox="0 0 24 24"><path d="${d}"/></svg>${n}</button>`).join('');
$('#tools').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(view==='walk')setView('3d');if(tool===b.dataset.t&&innerWidth<860){$('#panel').hidden=!$('#panel').hidden;return}stamp=null;setTool(b.dataset.t)};
function setTool(t){tool=t;area=false;$('#panel').hidden=false;if(t!=='select')sel.clear();ghost=hover=null;panel();buildOver()}
function setView(v){if(v==='walk'){reocc();if(!startWalk())return;sel.clear()}view=v;$('#stick').hidden=v!=='walk';$('#panel').hidden=v==='walk'&&innerWidth<860;$('#info').textContent=v==='walk'?(matchMedia('(pointer:coarse)').matches?'Move with the stick, drag to look':'Move with WASD or arrows, drag to look'):P.n;for(const b of['#zin','#zout'])$(b).hidden=v==='walk';$('#spin').hidden=v==='plan';ghost=hover=null;dirtyO=need=true;bar();panel()}
function bar(){$('#pname').textContent=P.n;$('#undo').disabled=!undo.length;$('#redo').disabled=!redo.length;document.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===view));document.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===tool&&view!=='walk'))}
// item pictures come from a second small renderer
let tr,ts,tc;const pics={};
function shot(t){const k=t.id+(t.tm||'');if(pics[k])return pics[k];if(!tr){tr=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});tr.setSize(116,116,false);ts=new THREE.Scene();const s=new THREE.DirectionalLight('#fff3dc',.45);s.position.set(-2,4,3);ts.add(new THREE.HemisphereLight('#fff','#b9b0d8',.78),s);tc=new THREE.PerspectiveCamera(26,1,.1,100)}
  const m=model(t),g=[];const gm=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),lm=new THREE.MeshBasicMaterial({vertexColors:true});const bb=new THREE.Box3();for(const[q,mt]of[[m.g,gm],[m.l,lm]])if(q){const o=new THREE.Mesh(q,mt);ts.add(o);g.push(o);bb.union(q.boundingBox)}
  const c=bb.getCenter(new THREE.Vector3()),r=bb.getSize(new THREE.Vector3()).length()/2;tc.position.set(c.x+r*2.3,c.y+r*2,c.z+r*3.2);tc.lookAt(c);tr.render(ts,tc);const o=document.createElement('canvas');o.width=o.height=116;o.getContext('2d').drawImage(tr.domElement,0,0);g.forEach(x=>ts.remove(x));gm.dispose();lm.dispose();return pics[k]=o}
const sws=(cur,attr)=>`<div class="sws">${SW.map(c=>`<button data-c="${c}" ${attr} style="background:${c}" aria-label="Colour ${c}" aria-pressed="${c===cur}"></button>`).join('')}<input type="color" ${attr} value="${hex(cur,'#ffffff')}" aria-label="Any colour"></div>`;
const PART={house:['Walls','Roof','Door','Trim']};const partName=(t,i)=>t.cat==='Homes'&&t.c.length===4?PART.house[i]:t.c.length===1?'Colour':'Colour '+(i+1);
let picQ=[];function fillPics(){picQ=[...document.querySelectorAll('#panel [data-pic]')];const go=()=>{const e=performance.now()+9;while(picQ.length&&performance.now()<e){const h=picQ.shift();if(!h.isConnected)continue;const t=find(h.dataset.pic);if(t){const c=shot(t),n=document.createElement('canvas');n.width=n.height=116;n.getContext('2d').drawImage(c,0,0);h.replaceWith(n)}}if(picQ.length)requestAnimationFrame(go)};go()}
function panel(){bar();const el=$('#panel'),y=el.querySelector('.list,.scr')?.scrollTop||0,was=el.dataset.k,key=tool+cat+sel.size;let h='';
  if(tool==='select'){const l=picked();if(!l.length)h=`<div class="row"><button class="fill" id="area" aria-pressed="${area}">Select an area</button><p style="flex:1 1 180px;font-size:15px">Tap an item to edit it. Drag empty ground to ${view==='plan'?'move':'turn'} the view, two fingers to zoom and move.</p></div>`;
    else{const o=l[0],t=find(o.t);h=`<div class="row"><h3 style="flex:1 1 100%">${l.length>1?l.length+' items':esc(o.l||t.n)}</h3><button class="fill" id="turn">Rotate</button><button class="fill" id="copy">Copy</button>${l.length>1?'<button class="fill" id="print">Save as blueprint</button>':''}<button class="fill" id="rem">Remove</button></div>`;
      if(l.length===1){const c=o.c||t.c;h+=`<div class="scr">${t.vars?`<div class="chips">${t.vars.map(([n,x])=>`<button data-var="${x}" aria-pressed="${c[0]===x}">${n}</button>`).join('')}</div>`:''}${c.map((x,i)=>`<div><p style="font-size:14px;color:var(--soft)">${partName(t,i)}</p>${sws(x,`data-p="${i}"`)}</div>`).join('')}
      <div class="two"><label class="f">Size<input type="range" id="scale" min="0.5" max="2" step="0.1" value="${o.s||1}"></label><label class="f">Lift off the ground<input type="range" id="lift" min="0" max="6" step="0.1" value="${o.z||0}"></label></div><label class="f">Name or note<input id="note" maxlength="40" value="${esc(o.l||'')}" placeholder="${esc(t.n)}"></label></div>`}}}
  else if(tool==='items'){const mine=Store.list('lib'),all=q?Object.values(T).filter(t=>(t.n+' '+t.cat).toLowerCase().includes(q.toLowerCase())):cat==='Mine'?[]:Object.values(T).filter(t=>t.cat===cat),my=(q||cat==='Mine')?mine.filter(r=>!q||String(r.n).toLowerCase().includes(q.toLowerCase())):[],t=!stamp&&find(item);
    const btn=t=>`<button data-i="${t.id}" aria-pressed="${!stamp&&item===t.id}"><span data-pic="${t.id}" style="width:58px;height:58px"></span>${esc(t.n)}<small>${t.w} × ${t.d}</small></button>`;
    h=`<div class="row" style="flex-wrap:nowrap"><input id="q" type="search" placeholder="Search items" aria-label="Search items" value="${esc(q)}" style="flex:1"><button class="fill ic" id="turn" aria-label="Rotate"><svg class="i" viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-3-6.2M20 3v5h-5"/></svg></button><button class="main" id="new" style="white-space:nowrap">Build own</button></div>
    <div class="chips">${[...CATS,'Mine'].map(c=>`<button data-cat="${c}" aria-pressed="${!q&&c===cat}">${c}</button>`).join('')}</div>
    ${t&&t.vars&&(q||t.cat===cat)?`<div class="chips">${t.vars.map(([n,x])=>`<button data-nv="${x}" aria-pressed="${(itemC||t.c)[0]===x}"><span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${x};border:1px solid var(--line);vertical-align:-2px"></span> ${n}</button>`).join('')}</div>`:''}
    <div class="list">${all.map(btn).join('')}${my.map(r=>r.bp?`<button data-bp="${r.id}" aria-pressed="${!!stamp&&stamp.id===r.id}"><svg class="i" viewBox="0 0 24 24" style="width:44px;height:58px"><path d="M4 4h16v16H4zM4 10h7V4M11 20v-6h9"/></svg>${esc(r.n)}<small>Blueprint</small></button>`:btn(find(r.id))).join('')}</div>${!all.length&&!my.length?`<p>${q?'No item with that name. You can build it yourself.':'Your own houses, items and blueprints appear here.'}</p>`:''}${(stamp&&stamp.id)||(t&&t.mine)?'<div class="row"><button class="fill" id="edl">'+(stamp?'Delete blueprint':'Edit item')+'</button></div>':''}`}
  else{const br=`<div class="row"><span style="font-size:14px;color:var(--soft)">Brush</span>${[1,2,3,5].map(n=>`<button class="fill" data-b="${n}" aria-pressed="${brush===n}">${n}</button>`).join('')}</div>`;
    if(tool==='erase')h=br+'<p style="font-size:15px">Drag over items to remove them. The ground stays as it is.</p>';
    else if(tool==='ground')h=br+`<div class="list"><button data-s="-1" aria-pressed="${surf===-1}"><span class="sw" style="background:repeating-linear-gradient(45deg,var(--line) 0 4px,transparent 4px 9px)"></span>Clear</button>${LAND.map(([n,c],i)=>`<button data-s="${i}" aria-pressed="${surf===i}"><span class="sw" style="background:${c}"></span>${n}</button>`).join('')}${P.cc.map((c,i)=>`<button data-s="${CC+i}" aria-pressed="${surf===CC+i}"><span class="sw" style="background:${c}"></span>Own colour</button>`).join('')}<button id="ownc"><label style="display:grid;justify-items:center;cursor:pointer"><input type="color" id="cc" value="#ffb3c7" style="width:48px;height:48px;padding:3px;margin:2px">Add colour</label></button></div>`;
    else h=br+(P.k==='room'?'<p>Rooms have one flat floor. Lay floors with Ground.</p>':`<div class="row">${[['up','Raise'],['down','Lower'],[0,'Sea'],[1,'Ground']].map(([k,n])=>`<button class="fill" data-l="${k}" aria-pressed="${level===k}">${n}</button>`).join('')}</div><div class="row"><span style="font-size:14px;color:var(--soft);width:100%">Set to highland level</span>${[1,2,3,4,5,6,7,8].map(n=>`<button class="fill" style="padding-inline:13px" data-l="${n+1}" aria-pressed="${level===n+1}">${n}</button>`).join('')}</div>`)}
  el.innerHTML=h;el.dataset.k=key;const s=el.querySelector('.list,.scr');if(s&&was===key)s.scrollTop=y;const ch=el.querySelector('.chips'),on=ch&&ch.querySelector('[aria-pressed=true]');if(on)ch.scrollLeft=on.offsetLeft-ch.offsetLeft-60;fillPics()}
$('#panel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(b.id==='area'){area=!area;panel();if(area)toast('Drag a box over the items')}else if(b.id==='turn')turn();else if(b.id==='copy')copy();else if(b.id==='rem')remove();
  else if(b.id==='print')ask('Save as blueprint','Name','My blueprint',n=>{const r={id:uid(),bp:1,n,...asPrint(picked())};r.o=JSON.stringify(r.o);Store.put('lib',r);cat='Mine';toast('Saved under Items, Mine')});
  else if(b.id==='new')maker();else if(b.id==='edl'){if(stamp){Store.del('lib',stamp.id);stamp=null;panel();toast('Blueprint deleted')}else maker(Store.get('lib',item))}
  else if(d.var)edit(()=>{const o=picked()[0];o.c=[d.var,...find(o.t).c.slice(1)]});else if(d.c&&d.p!==undefined)paint(+d.p,d.c);
  else if(d.cat){cat=d.cat;q='';panel()}else if(d.nv){itemC=[d.nv];panel()}else if(d.i){item=d.i;itemC=null;stamp=null;panel()}else if(d.bp){const r=Store.get('lib',d.bp);let o=[];try{o=JSON.parse(r.o)}catch(_){}stamp={id:r.id,w:r.w|0,d:r.d|0,o:o.map(x=>clean(x,96,96)).filter(Boolean)};panel()}
  else if(d.b){brush=+d.b;panel()}else if(d.s){surf=+d.s;panel()}else if(d.l){level=isNaN(d.l)?d.l:+d.l;panel()}});
function paint(i,c){edit(()=>{const o=picked()[0];if(!o)return;o.c=[...(o.c||find(o.t).c)];o.c[i]=c})}
$('#panel').addEventListener('input',e=>{const t=e.target;if(t.id==='q'){q=t.value;clearTimeout(t.w);const v=t.selectionStart;panel();const n=$('#q');n.focus();try{n.setSelectionRange(v,v)}catch(_){}}else if(t.id==='scale'||t.id==='lift'){const o=picked()[0];if(!o)return;if(!before)begin();if(t.id==='scale'){o.s=+t.value;if(o.s===1)delete o.s}else{o.z=+t.value;if(!o.z)delete o.z}dirtyO=need=true}});
$('#panel').addEventListener('change',e=>{const t=e.target;if(t.id==='scale'||t.id==='lift')commit();else if(t.id==='note')edit(()=>{const o=picked()[0];if(t.value.trim())o.l=t.value.trim();else delete o.l});else if(t.id==='cc'){let i=P.cc.indexOf(t.value);if(i<0){if(P.cc.length>=40){toast('40 own colours is the limit');return}begin();P.cc.push(t.value);i=P.cc.length-1;commit()}surf=CC+i;panel()}else if(t.dataset.p!==undefined)paint(+t.dataset.p,t.value)});

/* ---------- dialogs ---------- */
const dlg=$('#dlg');function open(title,html){dlg.innerHTML=`<div class="top"><h2>${title}</h2><button class="fill" data-x>Close</button></div>${html}`;if(!dlg.open)dlg.showModal()}
dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('[data-x]'))dlg.close()});
function ask(title,label,val,f){open(title,`<form><section><label class="f">${label}<input id="askv" maxlength="60" value="${esc(val)}" required></label><button class="main">Save</button></section></form>`);dlg.querySelector('form').onsubmit=e=>{e.preventDefault();const v=$('#askv').value.trim();if(v){dlg.close();f(v);panel()}};$('#askv').select()}
function openPlan(r){if(saveT)flush();P=unpack(r);undo.length=redo.length=0;sel.clear();stamp=null;ghost=hover=null;if(view==='walk')view='3d';if(P.k==='room'&&CATS.indexOf(cat)<6)cat='Living';base();allDirty();reocc();light();resetCam();setView(view);try{localStorage.setItem('pp:cur',P.id)}catch(e){}}
function plans(){const l=Store.list('plans').sort((a,b)=>b.tm-a.tm);
  open('Plans',`<section><p style="font-size:15px;color:var(--soft)">${Store.note()}</p>${P.tm?'':`<p>You are looking at the sample planet. It is saved as soon as you change it.</p>`}${l.map(r=>`<div class="item"><button data-o="${esc(r.id)}"><b>${esc(r.n)}</b><small>${r.k==='room'?'Room':'Planet'}, ${r.w|0} × ${r.d|0}${r.id===P.id?', open now':''}</small></button><button data-dup="${esc(r.id)}">Copy</button><button data-del="${esc(r.id)}">Delete</button></div>`).join('')}<button class="fill" id="ren">Rename “${esc(P.n)}”</button></section>
  <form id="np"><section><h3>New plan</h3><label class="f">Name<input id="nn" maxlength="60" value="My planet" required></label><div class="two"><label class="f">Type<select id="nk"><option value="planet">Planet</option><option value="room">Room, for furniture</option></select></label><label class="f">Start with<select id="ns"><option value="isle">Round island</option><option value="flat">Flat land</option><option value="sea">Only sea</option><option value="demo">Sample planet</option></select></label></div><div class="two"><label class="f">Width in tiles<input id="nw" type="number" min="4" max="96" value="48" required></label><label class="f">Depth in tiles<input id="nd" type="number" min="4" max="96" value="48" required></label></div><button class="main">Create</button></section></form>`);
  $('#nk').onchange=e=>{const r=e.target.value==='room';$('#ns').disabled=r;$('#nw').value=r?12:48;$('#nd').value=r?10:48;$('#nn').value=r?'My room':'My planet'};
  $('#ren').onclick=()=>ask('Rename plan','Name',P.n,v=>{P.n=v;save();bar()});
  $('#np').onsubmit=e=>{e.preventDefault();const n=$('#nn').value.trim()||'My planet',k=$('#nk').value,s=$('#ns').value,w=clamp(+$('#nw').value|0,4,96),d=clamp(+$('#nd').value|0,4,96);if(saveT)flush();dlg.close();
    if(k==='planet'&&s==='demo'){const p=demo();p.n=n;openPlan(pack(p))}else openPlan(pack(blank(n,k,w,d,s)));save();setTool('items')}}
dlg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.o){const r=Store.get('plans',d.o);dlg.close();if(r&&d.o!==P.id)openPlan(r)}
  if(d.dup){if(saveT)flush();const r={...Store.get('plans',d.dup),id:uid()};r.n=(r.n+' copy').slice(0,60);Store.put('plans',r);plans()}
  if(d.del){if(!b.sure){b.sure=1;b.textContent='Really?';b.classList.add('main');return}if(d.del===P.id){clearTimeout(saveT);saveT=0}Store.del('plans',d.del);if(d.del===P.id){const n=Store.list('plans')[0];openPlan(n||pack(demo()))}plans()}});
$('#plan').onclick=()=>{if(saveT)flush();plans()};
let dls=null;
$('#more').onclick=()=>{const cnt={};let farm=0;for(const o of P.o){const t=find(o.t);let n=t.n;if(t.vars){const v=t.vars.find(x=>x[1]===(o.c||t.c)[0]);n+=v?', '+v[0]:''}cnt[n]=(cnt[n]||0)+1;if(t.crop)farm++}const L=Object.entries(cnt).sort((a,b)=>a[0].localeCompare(b[0]));
  open('Plan options',`<section><label class="row"><input type="checkbox" id="free" ${free?'checked':''} style="min-height:22px;width:22px"> Free building: ignore the placement rules</label><label class="row"><input type="checkbox" id="grid" ${grid?'checked':''} style="min-height:22px;width:22px"> Show the grid</label>${P.k==='room'?`<div><p style="font-size:14px;color:var(--soft)">Wall colour</p>${sws(P.wall,'data-w')}</div>`:''}<div class="row"><button class="fill" id="pic" ${dls?'':'hidden'}>Save picture</button><button class="fill" id="code">Copy plan code</button></div></section>
  <section><h3>Load a plan code</h3><textarea id="imp" aria-label="Plan code" placeholder="Paste a plan code here"></textarea><button class="fill" id="doimp">Load as new plan</button></section>
  <section><h3>What this plan needs: ${P.o.length} items${farm?`, ${farm} farm plots`:''}</h3>${farm>90?'<p>The game allows 90 farm plots in all.</p>':''}${L.length?`<ul class="cnt">${L.map(([n,c])=>`<li><span>${esc(n)}</span><b>${c}</b></li>`).join('')}</ul><div class="row"><button class="fill" id="tolist">Add to shopping lists</button><button class="fill" id="clist">Copy list</button></div>`:'<p>Nothing placed yet.</p>'}</section>
  <section><h3>Keys on PC</h3><p>1 to 5 tools, R rotate, C copy, Del remove, G grid, Ctrl+Z undo. Right mouse button turns or moves the view, Shift and drag moves it.</p></section>`);
  const cp=async(s,m)=>{try{await navigator.clipboard.writeText(s);toast(m)}catch(e){$('#imp').value=s;$('#imp').select();return}dlg.close()};
  $('#free').onchange=e=>free=e.target.checked;$('#grid').onchange=e=>{grid=e.target.checked;need=true};
  $('#code').onclick=()=>{const own={};P.o.forEach(o=>{if(find(o.t).mine)own[o.t]=Store.get('lib',o.t)});cp(JSON.stringify({pp:1,plan:pack(P),own:Object.values(own)}),'Plan code copied')};
  $('#doimp').onclick=()=>{try{const j=JSON.parse($('#imp').value);if(!j.pp||!j.plan)throw 0;(j.own||[]).forEach(r=>{if(r&&/^[\w-]{1,40}$/.test(r.id)&&!Store.get('lib',r.id))Store.put('lib',r)});const p=unpack(j.plan);p.id=uid();dlg.close();openPlan(pack(p));save()}catch(e){toast('That is not a plan code');dlg.close()}};
  if($('#clist'))$('#clist').onclick=()=>cp(L.map(([n,c])=>c+' × '+n).join('\n'),'List copied');
  if($('#tolist'))$('#tolist').onclick=()=>{Store.toList(P.n,L);dlg.close();toast('Added to Lists in the tracker')};
  $('#pic').onclick=()=>{const g=grid;grid=false;need=true;ghost=null;hover=null;sel.clear();buildOver();ground.children.forEach(m=>{if(m.isGrid)m.visible=false});ren.render(sc,setCam());cv.toBlob(async b=>{grid=g;need=true;try{await dls.save({filename:P.n.replace(/[^\w -]+/g,'')+'.png',data:b});dlg.close()}catch(e){toast('The picture was not saved')}},'image/png')};
  dlg.querySelectorAll('[data-w]').forEach(b=>b.tagName==='INPUT'?b.onchange=()=>edit(()=>P.wall=b.value):b.onclick=()=>{edit(()=>P.wall=b.dataset.c);dlg.close()})};
function maker(r){r=r||{house:1,n:'My house',w:4,d:4,h:2,floors:1,roof:'gable',chimney:1,shape:'box',c:['#f6dfe4','#8c6bb8','#5b8c5a','#ffffff']};const m={...r,c:[...r.c]};
  const sel=(id,l,v,o)=>`<label class="f">${l}<select id="${id}">${o.map(([k,n])=>`<option value="${k}" ${k==v?'selected':''}>${n}</option>`).join('')}</select></label>`,num=(id,l,v,a,b,s=1)=>`<label class="f">${l}<input id="${id}" type="number" min="${a}" max="${b}" step="${s}" value="${esc(v)}" required></label>`;
  const show=()=>{open(r.id?'Edit item':'Build your own',`<form><section><div class="row" style="justify-content:center;background:var(--fill);border-radius:14px"><span id="prev" style="width:150px;height:150px"></span></div><label class="f">Name<input id="mn" maxlength="40" value="${esc(m.n)}" required></label>
   <div class="two">${sel('mk','What is it',m.house?'house':m.shape,[['house','House'],['box','Block or furniture'],['table','Table'],['cylinder','Column'],['dome','Dome'],['ball','Ball'],['cone','Cone'],['roof','Roof'],['tree','Tree'],['lamp','Lamp']])}${num('mw','Width',m.w,m.house?3:1,8)}${num('md','Depth',m.d,m.house?3:1,8)}${m.house?num('mf','Floors',m.floors,1,4)+sel('mr','Roof',m.roof,[['gable','Gable'],['hip','Hip'],['flat','Flat'],['cone','Pointed'],['mushroom','Mushroom cap'],['dome','Dome']]):num('mh','Height',m.h,.1,8,.1)}</div>
   ${m.house?`<label class="row"><input type="checkbox" id="mc" ${m.chimney?'checked':''} style="min-height:22px;width:22px"> Chimney</label>`:`<label class="row"><input type="checkbox" id="mfl" ${m.flat?'checked':''} style="min-height:22px;width:22px"> Other items can stand on the same tiles</label>`}
   ${m.c.slice(0,m.house?4:/table|tree|lamp/.test(m.shape)?2:1).map((c,i)=>`<div><p style="font-size:14px;color:var(--soft)">${m.house?PART.house[i]:i?'Second colour':'Colour'}</p>${sws(c,`data-mc="${i}"`)}</div>`).join('')}
   <div class="row"><button class="main">Save and place</button>${r.id?'<button type="button" class="fill" id="mdel">Delete</button>':''}</div></section></form>`);
   const f=dlg.querySelector('form'),prev=()=>{const w=clamp(m.w|0,1,8),d=clamp(m.d|0,1,8),t={id:'prev',tm:JSON.stringify(m),c:m.c,w,d,f:m.house?(b,c)=>house(b,c,{...m,w:Math.max(3,w),d:Math.max(3,d),floors:clamp(m.floors|0,1,4)}):(b,c)=>shape(b,c,{...m,w,d,h:clamp(+m.h||1,.1,8)})},c=shot(t);delete pics['prev'+t.tm];for(const k in gcache)if(k.startsWith('prev'))delete gcache[k];c.style.cssText='width:150px;height:150px';c.id='prev';$('#prev').replaceWith(c)};prev();
   const read=()=>{m.n=$('#mn').value;m.w=+$('#mw').value;m.d=+$('#md').value;if(m.house){m.floors=+$('#mf').value;m.roof=$('#mr').value;m.chimney=$('#mc').checked?1:0}else{m.h=+$('#mh').value;m.flat=$('#mfl').checked?1:0}};
   f.oninput=e=>{if(e.target.id==='mk'){read();const v=e.target.value,h=v==='house';if(h&&!m.house){m.w=Math.max(3,m.w);m.d=Math.max(3,m.d);m.floors=m.floors||1;m.roof=m.roof||'gable'}if(!h&&m.house&&m.w>3){m.w=2;m.d=2;m.h=1}m.house=h?1:0;if(!h)m.shape=v;while(m.c.length<4)m.c.push('#c18a5a');show();$('#mk').focus();return}if(e.target.dataset.mc!==undefined)m.c[e.target.dataset.mc]=e.target.value;read();prev()};
   f.onclick=e=>{const b=e.target.closest('[data-mc][data-c]');if(b){e.preventDefault();read();m.c[b.dataset.mc]=b.dataset.c;const s=dlg.scrollTop;show();dlg.scrollTop=s}};
   f.querySelectorAll('.sws button').forEach(b=>b.type='button');
   f.onsubmit=e=>{e.preventDefault();read();m.id=r.id||uid();m.w|=0;m.d|=0;Store.put('lib',m);item=m.id;itemC=null;stamp=null;cat='Mine';q='';dlg.close();allDirty();setTool('items');toast('Saved. Tap the ground to place it.')};
   if($('#mdel'))$('#mdel').onclick=()=>{if(Object.values(P.o).some(o=>o.t===r.id)){toast('Remove it from this plan first');dlg.close();return}const u=Store.list('plans').find(p=>p.id!==P.id&&String(p.o).includes('"'+r.id+'"'));if(u){toast('Still used in '+u.n);dlg.close();return}Store.del('lib',r.id);item='cottage';dlg.close();panel()}};show()}

/* ---------- starting plans ---------- */
function blank(n,k,w,d,s){const N=w*d,p={id:uid(),n,k,w,d,H:new Uint8Array(N).fill(1),S:new Uint8Array(N).fill(k==='room'?18:0),cc:[],wall:'#fbeedb',o:[],tm:0};
  if(k==='planet'&&s==='sea')p.H.fill(0);if(k==='planet'&&s==='isle')for(let z=0;z<d;z++)for(let x=0;x<w;x++){const a=Math.atan2(z+.5-d/2,x+.5-w/2),r=Math.hypot((x+.5-w/2)/(w/2),(z+.5-d/2)/(d/2))+.035*Math.sin(a*3+1)+.025*Math.sin(a*5);p.H[z*w+x]=r<.88?1:0;p.S[z*w+x]=r>.76?2:0}return p}
function demo(){const keep=P,f=free;free=false;P=blank('Sample planet','planet',48,48,'isle');let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const S=(x,z,s)=>{if(inb(x,z)&&P.H[idx(x,z)])P.S[idx(x,z)]=s},R=(x0,z0,x1,z1,s)=>{for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)if(P.S[idx(x,z)]!==WATER)S(x,z,s)};
  for(let z=0;z<48;z++)for(let x=0;x<48;x++){const a=Math.atan2(z-13,x-14),r=Math.hypot(x-14,(z-13)*1.1)+.7*Math.sin(a*3);if(P.H[idx(x,z)]&&P.S[idx(x,z)]===0){if(r<8.2)P.H[idx(x,z)]=2;if(r<5.6)P.H[idx(x,z)]=3;if(r<3)P.H[idx(x,z)]=4}}
  const rx=z=>Math.round(14+(z<20?0:2.2*Math.sin((clamp(z,20,99)-20)/6)-(z>30?(z-30)*.12:0)));for(let z=13;z<48;z++){S(rx(z),z,WATER);S(rx(z)+1,z,WATER)}for(let z=31;z<35;z++)for(let x=-2;x<4;x++)if(!((x===-2||x===3)&&(z===31||z===34)))S(rx(32)+x,z,WATER);
  const add=(t,x,y,r=0,c,l)=>{const o={i:uid(),t,x,y,r};if(c)o.c=c;if(l)o.l=l;if(why(o))return false;P.o.push(o);reocc();return true};
  const seek=(t,X,Y,rs)=>{const l=[];for(let z=0;z<48;z++)for(let x=0;x<48;x++)for(const r of rs)l.push([Math.hypot(x-X,z-Y),x,z,r]);l.sort((a,b)=>a[0]-b[0]);return l.find(q=>add(t,q[1],q[2],q[3]))};reocc();
  R(22,19,30,27,11);add('arbor',24,20);
  R(18,23,21,24,11);R(31,22,40,23,11);R(26,28,27,41,14);R(31,30,33,30,14);R(28,30,38,31,12);
  const b=seek('bridge2',15,22,[1]);if(b)R(8,b[2],b[1],b[2]+1,14);
  seek('ramp2',19,17,[0,1]);seek('ramp',10,10,[0,1,2,3]);
  add('myhouse',33,17,0);add('neighbor',26,12,0,['#dff0ea','#3f9c94','#e39a3b','#ffffff'],'Neighbor 1');add('mushroom',7,25,1)||add('mushroom',7,27,1);add('cottage',30,33,2);add('dome',36,33,2);add('windmill',13,9);
  R(35,25,40,28,SOILS);['c-strawberry','c-corn','c-tomato','c-wheat'].forEach((t,i)=>{for(let x=35;x<=40;x++)add(t,x,25+i)});for(let x=34;x<=41;x++)add('fence',x,29);
  R(20,33,24,38,8);add('fountain',21,34);[[20,32],[25,33],[20,38]].forEach(([x,y])=>add('cherry',x,y));add('bench',21,38,2);
  add('campfire',30,42);add('log',29,44);add('parasol',34,41);add('lounger',37,40);add('tent',22,42,2);add('stall',29,28,0);add('picnic',18,28);
  for(const[x,y]of[[22,19],[30,19],[22,27],[30,27],[25,31],[28,36],[34,24],[19,22]])add('lamp',x,y);for(let x=23;x<30;x+=1)if(x<25||x>28)add('f-lily',x,19,0,[['#ffc4d8','#c08bc9','#fffdf8'][x%3]]);
  for(let x=31;x<39;x++){add(x%2?'f-sunflower':'f-daisy',x,21);add('f-mooncycle-rose',x,24,0,[['#f683ae','#4f83e6','#fff0cf'][x%3]])}for(let y=29;y<41;y++){add('f-stock',25,y,0,[['#f683ae','#9259c9','#fbe88a'][y%3]]);if(y>31)add('f-bellflower',28,y,0,[y%2?'#79bdf2':'#cdb8f5'])}
  add('dock',44,22,1);for(let x=43;x<48&&!add('dock',x,24,1);x++);seek('boat',42,33,[0]);for(let i=0;i<5;i++)seek('lilypad',16+i,33,[0]);for(let i=0;i<4;i++)seek('reeds',12,33+i,[0]);
  for(let i=0;i<900&&P.o.length<330;i++){const x=rnd()*48|0,z=rnd()*48|0;if(!inb(x,z)||!P.H[idx(x,z)])continue;const s=P.S[idx(x,z)],h=P.H[idx(x,z)];if(s===2){if(rnd()<.2)add(rnd()<.6?'palm':'rock',x,z,i&3)}else if(s===0){const near=[[0,1],[1,0],[0,-1],[-1,0]].some(([a,b])=>(occ[(x+a)+','+(z+b)+'s']||[]).length);const v=rnd();if(near&&v<.6)continue;add(h>2?(v<.75?'pine':'rock'):v<.4?'oak':v<.52?'birch':v<.6?'apple':v<.68?'pine':v<.8?'bush':v<.93?'tuft':'mushrooms',x,z,i&3,v<.12?['#6db454']:null)}}
  const p=P;P=keep;free=f;return p}

/* ---------- start ---------- */
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{setView(b.dataset.v);cv.focus({preventScroll:true})});$('#undo').onclick=()=>step(undo,redo);$('#redo').onclick=()=>step(redo,undo);$('#zin').onclick=()=>zoom(.8);$('#zout').onclick=()=>zoom(1.25);$('#spin').onclick=()=>{if(view==='walk')me.yaw+=Math.PI/4;else cam.yaw+=Math.PI/4;need=true};$('#time').onclick=()=>{time=(time+1)%3;light();toast(['Day','Sunset','Night'][time])};
let cur=null;try{cur=localStorage.getItem('pp:cur')}catch(e){}const first=(cur&&Store.get('plans',cur))||Store.list('plans').sort((a,b)=>b.tm-a.tm)[0];
if(innerWidth<860)view='3d';P=first?unpack(first):demo();openPlan(pack(P));setTool('items');$('#info').textContent=P.n;requestAnimationFrame(draw);
Store.onstate=s=>{if(s)toast(s)};
Store.onchange=(kind,ids)=>{if(kind==='lib'){const r=Store.get('plans',P.id);if(!saveT&&r&&!undo.length)P=unpack(r);else P.o=P.o.filter(o=>find(o.t));allDirty();panel();return}
  if(!P.tm&&!undo.length&&!saveT){const n=Store.list('plans').sort((a,b)=>b.tm-a.tm)[0];if(n)openPlan(n);return}
  if(ids.includes(P.id)&&!saveT&&!act&&!before){const r=Store.get('plans',P.id);if(r){P=unpack(r);undo.length=redo.length=0;sel.clear();allDirty();bar();if(view!=='walk')panel();toast('Updated from another device')}}};
Store.connect();
dls={async save({filename,data}){const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}};
$('#home').onclick=e=>{if(location.hash==='#app'&&history.length>1){e.preventDefault();history.back()}};
}
