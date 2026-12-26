/* Finds recipe cards in a screenshot or a photo of the screen and compares the picture on each card with small numeric fingerprints (dishes.fp.js). No game pictures are stored in this app. */
(function(){
const med=a=>{const b=[...a].sort((x,y)=>x-y);return b[b.length>>1]};
/* robust line v = a*u + b */
function line(p){if(p.length<6)return null;let best=null,bn=-1;const n=p.length,tol=Math.max(1.5,.012*Math.abs(p[n-1][0]-p[0][0]));for(let i=0;i<60;i++){const s=p[(i*7919)%n],t=p[(i*104729+(n>>1))%n];if(Math.abs(s[0]-t[0])<n*.2)continue;const a=(t[1]-s[1])/(t[0]-s[0]),b=s[1]-a*s[0];if(Math.abs(a)>.3)continue;let c=0;for(const q of p)if(Math.abs(q[1]-a*q[0]-b)<tol)c++;if(c>bn){bn=c;best=[a,b]}}return best&&{a:best[0],b:best[1],q:bn/n}}
/* L,R: x=a*y+b   T,B: y=a*x+b */
const cross=(v,h)=>{const y=(h.a*v.b+h.b)/(1-h.a*v.a);return[v.a*y+v.b,y]};
function cards(im){const{data:d,width:W,height:H}=im,N=W*H,m=new Uint8Array(N),s=new Uint8Array(N);
  for(let i=0,j=0;i<N;i++,j+=4)m[i]=Math.min(d[j],d[j+1],d[j+2]);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;s[i]=(m[i-W-1]+m[i-W]+m[i-W+1]+m[i-1]+m[i]+m[i+1]+m[i+W-1]+m[i+W]+m[i+W+1])/9}
  const out=[],seen=new Int32Array(N),st=new Int32Array(N);let id=0;
  for(const T of[140,155,170,185,200,215]){id++;const base=id;for(let p=0;p<N;p++){if(s[p]>=T||seen[p]>=base)continue;id++;let sp=0,x0=W,x1=0,y0=H,y1=0,c=0;st[sp++]=p;seen[p]=id;
      while(sp){const i=st[--sp],x=i%W,y=(i-x)/W;c++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(x>0&&seen[i-1]<base&&s[i-1]<T){seen[i-1]=id;st[sp++]=i-1}if(x<W-1&&seen[i+1]<base&&s[i+1]<T){seen[i+1]=id;st[sp++]=i+1}if(y>0&&seen[i-W]<base&&s[i-W]<T){seen[i-W]=id;st[sp++]=i-W}if(y<H-1&&seen[i+W]<base&&s[i+W]<T){seen[i+W]=id;st[sp++]=i+W}}
      const w=x1-x0+1,h=y1-y0+1,min=Math.min(W,H);if(w<min*.055||w>min*.5||w/h<.62||w/h>1.05||c<w*h*.38||x0<2||y0<2||x1>W-3||y1>H-3)continue;
      const Lp=[],Rp=[],Tp=[],Bp=[];for(let y=Math.round(y0+h*.2);y<y0+h*.8;y++){let a=x0;while(a<x1&&seen[y*W+a]!==id)a++;let b=x1;while(b>x0&&seen[y*W+b]!==id)b--;Lp.push([y,a]);Rp.push([y,b])}
      for(let x=Math.round(x0+w*.2);x<x0+w*.8;x++){let a=y0;while(a<y1&&seen[a*W+x]!==id)a++;let b=y1;while(b>y0&&seen[b*W+x]!==id)b--;Tp.push([x,a]);Bp.push([x,b])}
      const L=line(Lp),R=line(Rp),U=line(Tp),D=line(Bp);if(!L||!R||!U||!D)continue;const q=Math.min(L.q,R.q,U.q,D.q);if(q<.55)continue;out.push({q,p:[cross(L,U),cross(R,U),cross(R,D),cross(L,D)]})}}
  const info=c=>{const[a,b,e,f]=c.p;c.x=(a[0]+b[0]+e[0]+f[0])/4;c.y=(a[1]+b[1]+e[1]+f[1])/4;c.w=(Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(e[0]-f[0],e[1]-f[1]))/2;c.h=(Math.hypot(f[0]-a[0],f[1]-a[1])+Math.hypot(e[0]-b[0],e[1]-b[1]))/2;return c};
  out.forEach(info);out.sort((a,b)=>b.q-a.q);let keep=[];for(const c of out)if(!keep.some(k=>Math.hypot(k.x-c.x,k.y-c.y)<k.w*.4))keep.push(c);
  if(keep.length<2)return[];
  /* the size most cards agree on */
  let best=[];for(const c of keep){const g=keep.filter(k=>Math.abs(k.w/c.w-1)<.22&&Math.abs(k.h/c.h-1)<.22);if(g.length>best.length)best=g}keep=best;if(keep.length<2)return[];
  /* gaps in the grid: cards whose frame is broken by a label or by the edge of the list */
  const w=med(keep.map(k=>k.w)),h=med(keep.map(k=>k.h)),right=[],down=[];for(const a of keep)for(const b of keep){const x=(b.x-a.x)/w,y=(b.y-a.y)/h;if(x>.95&&x<1.35&&Math.abs(y)<.3)right.push([a,b]);if(y>.95&&y<1.35&&Math.abs(x)<.3)down.push([a,b])}
  const add=(c,pairs,sg)=>{if(!pairs.length)return null;let u=null,bd=1e9;for(const[a,b]of pairs){const o=sg>0?a:b,e=Math.hypot(o.x-c.x,o.y-c.y);if(e<bd){bd=e;u=[a,b]}}return info({q:0,guess:(c.guess||0)+1,p:c.p.map((v,i)=>[v[0]+sg*(u[1].p[i][0]-u[0].p[i][0]),v[1]+sg*(u[1].p[i][1]-u[0].p[i][1])])})};
  for(let r=0;r<2;r++)for(const c of[...keep])for(const n of[add(c,right,1),add(c,right,-1),add(c,down,1),add(c,down,-1)]){if(!n||keep.some(k=>Math.hypot(k.x-n.x,k.y-n.y)<w*.5)||n.x-n.w*.42<0||n.x+n.w*.42>W||n.y-n.h*.42<0||n.y+n.h*.2>H)continue;keep.push(n)}
  return keep.sort((a,b)=>a.y-b.y||a.x-b.x)}
/* unit square -> quad */
function homo(p){const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=p,dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2,sx=x0-x1+x2-x3,sy=y0-y1+y2-y3,D=dx1*dy2-dx2*dy1,g=(sx*dy2-dx2*sy)/D,h=(dx1*sy-sx*dy1)/D;return(u,v)=>{const z=g*u+h*v+1;return[((x1-x0+g*x1)*u+(x3-x0+h*x3)*v+x0)/z,((y1-y0+g*y1)*u+(y3-y0+h*y3)*v+y0)/z]}}
const CW=120,CH=145;
function warp(im,p){const f=homo(p),o=new Float32Array(CW*CH*3),{data:d,width:W,height:H}=im;for(let y=0;y<CH;y++)for(let x=0;x<CW;x++){let r=0,g=0,b=0,n=0;for(const a of[.17,.5,.83])for(const c of[.17,.5,.83]){const[X,Y]=f((x+a)/CW,(y+c)/CH),i=Math.floor(X),j=Math.floor(Y);if(i<0||j<0||i>=W||j>=H)continue;const k=(j*W+i)*4;r+=d[k];g+=d[k+1];b+=d[k+2];n++}const k=(y*CW+x)*3;o[k]=r/n||0;o[k+1]=g/n||0;o[k+2]=b/n||0}return o}
/* features of a square patch: colour difference to the plate per cell, and edge directions per cell */
const S=42,G=7,HG=8,WH=.5,GA=.6,STEP=.025;
function feat(get){const P=new Float32Array(S*S*3);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const c=get((x+.5)/S,(y+.5)/S),k=(y*S+x)*3;P[k]=c[0];P[k+1]=c[1];P[k+2]=c[2]}
  const ring=[[],[],[]];for(let y=0;y<S;y++)for(let x=0;x<S;x++){const r=Math.hypot((x+.5)/S-.5,(y+.5)/S-.5);if(r>.43&&r<.47)for(let c=0;c<3;c++)ring[c].push(P[(y*S+x)*3+c])}
  const bg=ring.map(a=>{a.sort((x,y)=>x-y);return Math.max(30,a[Math.floor(a.length*.6)])}),col=new Float32Array(G*G*3),lum=new Float32Array(S*S),hog=new Float32Array(HG*HG*4),cell=S/G,hc=S/HG;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const k=(y*S+x)*3,ins=Math.hypot((x+.5)/S-.5,(y+.5)/S-.5)<.47,q=(Math.floor(y/cell)*G+Math.floor(x/cell))*3;let l=0;for(let c=0;c<3;c++){const v=ins?(P[k+c]-bg[c])/bg[c]:0;col[q+c]+=v/(cell*cell);l+=v/3}lum[y*S+x]=l}
  for(let y=1;y<S-1;y++)for(let x=1;x<S-1;x++){if(Math.hypot((x+.5)/S-.5,(y+.5)/S-.5)>.44)continue;const gx=lum[y*S+x+1]-lum[y*S+x-1],gy=lum[(y+1)*S+x]-lum[(y-1)*S+x],mg=Math.hypot(gx,gy),o=((Math.atan2(gy,gx)/Math.PI+1)*4+.5|0)%4;hog[(Math.floor(y/hc)*HG+Math.floor(x/hc))*4+o]+=mg}
  for(let i=0;i<hog.length;i++)hog[i]=Math.pow(hog[i],GA);
  return{col,hog,bg}}
const dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s},unit=a=>{const n=Math.sqrt(dot(a,a))||1;return a.map(v=>v/n)};
const sim=(a,b)=>(1-WH)*dot(a.c,b.c)+WH*dot(a.h,b.h);
/* what all dishes have in common would make them look alike, so the mean is taken off */
const pack=(f,mean)=>{const h=unit(f.hog);const c=unit(f.col);return{c:unit(mean?c.map((v,i)=>v-mean.c[i]):c),h:unit(mean?h.map((v,i)=>v-mean.h[i]):h),n:Math.sqrt(dot(f.col,f.col)),bg:f.bg}};
const CX=.5,CY=.452,SZ=.70;
function look(card,ref,mean){const at=(sx,sy,k)=>feat((u,v)=>{const x=(CX+sx+(u-.5)*SZ*k)*CW,y=(CY+sy)*CH+(v-.5)*SZ*k*CW,i=Math.max(0,Math.min(CW-1,x|0)),j=Math.max(0,Math.min(CH-1,y|0)),q=(j*CW+i)*3;return[card[q],card[q+1],card[q+2]]});
  const score=new Map;let bg=null;const go=(sx,sy,k)=>{const p=pack(at(sx,sy,k),mean);bg||=p.bg;for(const r of ref){const s=sim(p,r);const o=score.get(r);if(!o||s>o.s)score.set(r,{s,g:p.n/r.n,sx,sy,k})}};
  for(const k of[.92,1,1.08])for(const sx of[-STEP,0,STEP])for(const sy of[-STEP,0,STEP])go(sx,sy,k);
  const l=[...score].map(([r,o])=>({r,...o})).sort((a,b)=>b.s-a.s);return{l,bg}}
/* colour of the card itself, below and beside the plate */
function tone(card){const px=(u,v)=>{const q=((v*CH|0)*CW+(u*CW|0))*3;return[card[q],card[q+1],card[q+2]]},a=[[],[],[]];for(const[u,v]of[[.08,.5],[.92,.5],[.07,.62],[.93,.62],[.08,.35],[.92,.35],[.14,.8],[.86,.8]])px(u,v).forEach((x,i)=>a[i].push(x));const[r,g,b]=a.map(med);return r>b*1.08?'Stellar':r>g*1.08?'Rare':'Uncommon'}
/* turquoise "Not Learned" ribbon */
function ribbon(card){let n=0,t=0;for(let y=CH*.8|0;y<CH*.97;y++)for(let x=CW*.25|0;x<CW*.9;x++){const q=(y*CW+x)*3,r=card[q],g=card[q+1],b=card[q+2];t++;if(g>r*1.7&&g>70&&b>r*1.6&&b<g*1.25)n++}return n/t}
/* fingerprints: signed bytes, colour cells first, then edge cells, then the strength */
let REF=null;function refs(){if(REF)return REF;const F=window.PP_DISHPRINTS,nc=G*G*3,nh=HG*HG*4,un=b=>Int8Array.from(atob(b),c=>c.charCodeAt(0)),m=un(F.m),fl=(a,o,n)=>Float32Array.from({length:n},(_,i)=>a[o+i]/127),mean={c:fl(m,0,nc).map(v=>v*F.mk[0]),h:fl(m,nc,nh).map(v=>v*F.mk[1])};
  return REF={mean,list:F.d.map(([name,cat,q,n,b])=>{const a=un(b);return{name,cat,q,n,c:unit(fl(a,0,nc)),h:unit(fl(a,nc,nh))}})}}
/* canvas -> null when it is no recipe page, else the dishes on it */
function dishes(cv){const im=cv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,cv.width,cv.height),cs=cards(im);if(cs.filter(c=>!c.guess).length<3)return null;const{list,mean}=refs(),out=[];
  for(const c of cs){const w=warp(im,c.p),t=tone(w),{l}=look(w,list,mean);out.push({c,t,rb:ribbon(w),l:l.map(o=>({...o,s:o.r.q===t?o.s:o.s-.1}))})}
  /* all cards of one page sit under the same tab, so they vote for it */
  const vote={};for(const o of out){if(o.c.guess)continue;const b={};for(const x of o.l)b[x.r.cat]=Math.max(b[x.r.cat]??-1,x.s);for(const k in b)vote[k]=(vote[k]||0)+Math.max(0,b[k])}
  const tab=Object.entries(vote).sort((a,b)=>b[1]-a[1])[0]?.[0],hit=[];let locked=0;
  for(const o of out){const l=o.l.filter(x=>x.r.cat===tab).sort((a,b)=>b.s-a.s),a=l[0],m=a.s-(l[1]?.s??0),faded=a.g<.5;if(faded||o.rb>.3&&a.g<.6){if(a.s>.3||o.rb>.3)locked++;continue}
    if(a.g>1.75||a.s<(o.c.guess?.6:.45)||m<.03)continue;hit.push({name:a.r.name,s:a.s,m,sure:a.s>.6&&m>.07,guess:o.c.guess||0,x:o.c.x,y:o.c.y,p:o.c.p})}
  return{tab,hit,locked,cards:cs}}
window.TPVision={dishes,cards,warp,feat,pack,look,tone,ribbon,CW,CH,unit};
})();
