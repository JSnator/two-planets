/* Crates: a just-for-fun capsule game. Tickets come from playing the real game, never from money.
   Keys, per player p: p|u|<type>~<id>|n copies, |r Radiant copies, p|u|spent|v, p|u|bonus|v, p|u|dust|v, p|u|pity|v,
   p|u|day|v last daily gift, p|u|pet<i>|v last pat, p|u|goal~<set>|v, p|u|in~<uid>|v gifts waiting for p */
window.TPCrates=function(A,X){
const {D,BLOOM,BY,CROPS,WILD,ICON,esc,$,me,other,nm,has,day,toast,uid,render}=A;
const U=(p,a,f='v')=>[p,'u',a,f].join('|'),num=(p,a,f)=>+Store.get(U(p,a,f),0)||0;
/* ---------- cards ---------- */
const TIER=['Common','Rare','Stellar','Secret'],ODDS=[.68,.26,.055,.005],DUST=[1,2,5,10],SHINY=.02,PITY=25,STARS=['✦','✦✦','✦✦✦','♛'];
const deep=b=>b.a&&(BY[b.a]?.a||BY[b.b]?.a);
const PETS=[['cowboy','Cowboy Shrimp'],['straw','Summer Shrimp'],['beret','Artist Shrimp'],['pumpkin','Mushroom Hat Pumpkin']].map(([id,n])=>({id,n}));
const rate={c:c=>({Common:0,Rare:1,Stellar:2})[c.q],r:d=>({Uncommon:0,Rare:1,Stellar:2})[d.q],f:b=>!b.a?0:deep(b)?2:1,k:x=>({stunted:0,regular:0,plump:1,strange:1,dream:2,crown:2})[x.gg],t:x=>['welcoming-pine','heavenly-bamboo-shrub'].includes(x.id)?2:x.k==='Fruit tree'?1:0};
const mk=(t,l)=>l.map(x=>({key:t+'~'+x.id,t,x,n:x.n,q:rate[t](x)}));
const C=mk('c',D.creatures),R=mk('r',D.dishes),G=[...mk('f',BLOOM),...mk('k',CROPS),...mk('t',WILD)],M=PETS.map(x=>({key:'m~'+x.id,t:'m',x,n:x.n,q:3})),CARDS=[...C,...R,...G,...M],BYKEY=new Map(CARDS.map(c=>[c.key,c]));
const BOX=[{id:'fish',n:'Fishing crate',c:'#4FA8E0',e:['c','bluegill'],l:C.filter(c=>c.x.k==='fish')},{id:'bug',n:'Bug box',c:'#7CBF5A',e:['c','monarch-butterfly'],l:C.filter(c=>c.x.k==='bug')},{id:'shore',n:'Beach chest',c:'#F0A35E',e:['c','moon-crab'],l:C.filter(c=>c.x.k==='shore')},{id:'food',n:'Picnic basket',c:'#E8705F',e:['r','fruity-seafood-laksa'],l:R},{id:'garden',n:'Garden crate',c:'#C98BD9',e:['t','apple-tree'],l:G},{id:'snow',n:'Snowfall chest',c:'#8FB4F2',e:['c','crystal-crab'],l:C.filter(c=>c.x.ev)},{id:'all',n:'Wonder box',c:'#F5C23E',e:null,l:CARDS.filter(c=>c.t!=='m')}];
for(const b of BOX){b.by=[0,1,2].map(q=>b.l.filter(c=>c.q===q));b.art=b.e&&(CARDS.find(c=>c.t===b.e[0]&&c.x.id===b.e[1])||b.l[0])}
let petArt=null;const petSvg=id=>{if(!petArt){petArt={};const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.innerHTML=window.PPMascot.p1+window.PPMascot.p2;const l=[...s.querySelectorAll('.pet .in')];PETS.forEach((p,i)=>petArt[p.id]=`<svg viewBox="${i===3?'-85 -105 170 175':'-50 -38 88 88'}" aria-hidden="true">${l[i].innerHTML}</svg>`)}return petArt[id]};
const art=c=>c.t==='m'?petSvg(c.x.id):ICON(c.t,c.x);
const have=(p,c)=>num(p,c.key,'n'),owned=(p,l)=>l.filter(c=>have(p,c)>0).length;
/* ---------- tickets ---------- */
const START=10,DAILY=3,GOAL=5;
const real=p=>{let n=0,r=0;for(const[t,l]of[['c',D.creatures],['r',D.dishes],['f',BLOOM],['k',CROPS],['t',WILD]])for(const x of l){if(has(p,t,x.id,'got'))n++;if(t==='c'&&has(p,t,x.id,'rad'))r++}return Math.floor(n/2)+r*2};
const tickets=(p=me())=>Math.max(0,START+real(p)+num(p,'bonus')-num(p,'spent'));
const newGoals=()=>[...new Set(X.goalsDone())].filter(s=>!Store.get(U(me(),'goal~'+s),false));
const gifts=()=>Store.keys(me()+'|u|in~').filter(x=>Store.get(x));
const dailyOpen=()=>Store.get(U(me(),'day'),'')!==day(),waiting=()=>(dailyOpen()?1:0)+(newGoals().length?1:0)+gifts().length;
const canPat=i=>Store.get(U(me(),'pet'+i),'')!==day();
function patted(i){const key=U(me(),'pet'+i);if(!canPat(i))return false;Store.put({[key]:day(),[U(me(),'bonus')]:num(me(),'bonus')+1});return true}
/* ---------- drawing ---------- */
const roll=(o,min=0)=>{let x=Math.random()*(o[0]*(min<1)+o[1]*(min<2)+o[2]+o[3]);for(let q=3;q>=min;q--){x-=o[q];if(x<0)return q}return min};
const any=l=>l[Math.floor(Math.random()*l.length)];
function draw(box,n){const p=me();if(tickets()<n)return null;let pity=num(p,'pity'),good=false;const out=[],o={[U(p,'spent')]:num(p,'spent')+n},cnt={},rad={};let dust=num(p,'dust');
  for(let i=0;i<n;i++){let q=roll(ODDS,++pity>=PITY?2:n>=10&&i===n-1&&!good?1:0);const l=q===3?M:box.by[q].length?box.by[q]:box.l,c=any(l);if(q>=2)pity=0;if(q>=1)good=true;
    const shiny=Math.random()<SHINY,was=have(p,c)+(cnt[c.key]||0);cnt[c.key]=(cnt[c.key]||0)+1;if(shiny)rad[c.key]=(rad[c.key]||0)+1;if(was)dust+=DUST[c.q];out.push({c,shiny,fresh:!was,no:was+1})}
  const back=Math.floor(dust/10);o[U(p,'dust')]=dust%10;if(back)o[U(p,'bonus')]=num(p,'bonus')+back;o[U(p,'pity')]=pity;
  for(const x in cnt)o[U(p,x,'n')]=num(p,x,'n')+cnt[x];for(const x in rad)o[U(p,x,'r')]=num(p,x,'r')+rad[x];
  Store.put(o);out.back=back;return out}
/* ---------- pictures ---------- */
const shade=(c,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');
const boxArt=(b,cls='')=>`<span class="crate ${cls}"><svg viewBox="0 0 120 110" aria-hidden="true"><ellipse cx="60" cy="102" rx="50" ry="6" fill="#0002"/><g class="lid"><path d="M10 46Q10 16 34 16H86Q110 16 110 46Z" fill="${b.c}"/><path d="M10 46Q10 16 34 16H44Q24 18 24 46ZM76 16H86Q110 16 110 46H96Q96 18 76 16Z" fill="${shade(b.c,.8)}"/><path d="M34 24Q44 21 56 21" fill="none" stroke="#fff9" stroke-width="4" stroke-linecap="round"/><path d="M8 41H112V51H8Z" fill="#FFE1A0"/></g><path d="M12 51H108V93Q108 100 101 100H19Q12 100 12 93Z" fill="${shade(b.c,.92)}"/><path d="M12 51H26V100H19Q12 100 12 93ZM94 51H108V93Q108 100 101 100H94Z" fill="${shade(b.c,.74)}"/><circle cx="60" cy="72" r="23" fill="#FFF8E6"/><circle cx="60" cy="72" r="23" fill="none" stroke="#FFE1A0" stroke-width="4"/></svg><span class="emb">${b.art?art(b.art):'<b>?</b>'}</span></span>`;
const card=(r,i)=>`<li class="card t${r.c.q} ${r.shiny?'shiny':''}" style="--i:${i}"><div class="flip"><div class="back" aria-hidden="true">✦</div><div class="face"><span class="tier">${r.shiny?'✦ Radiant ':''}${TIER[r.c.q]}</span>${art(r.c)}<b>${esc(r.c.n)}</b><small>${r.fresh?'<em>New</em>':r.note||`You have ${r.no}`}</small></div></div></li>`;
/* ---------- opening scene ---------- */
let scene=null;function closeScene(){if(scene){const s=scene;scene=null;s.close();s.remove()}}
addEventListener('popstate',closeScene);
function reveal(b,res,text,again){closeScene();const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,best=Math.max(...res.map(r=>r.c.q)),d=scene=document.createElement('dialog');d.className=`opening best${best} ${calm?'calm':''}`;d.setAttribute('aria-label','Opening '+b.n);
  d.innerHTML=`<div class="stage"><div class="rays"></div>${boxArt(b,'big')}<p class="hint">Tap to open faster</p></div><div class="result" hidden><h2>${text}</h2><ul class="cards ${res.length===1?'one':''}">${res.map(card).join('')}</ul>${res.back?`<p>Your duplicates turned into ${res.back} new ticket${res.back===1?'':'s'}.</p>`:''}<div class="btns">${again?`<button class="main" data-again ${tickets()<res.length?'disabled':''}>Open ${res.length===1?'another':res.length+' more'}</button>`:''}<button class="quiet" data-done>Done</button></div></div>`;
  document.body.append(d);d.showModal();let step=0,t=0;
  const show=()=>{if(step)return;step=1;clearTimeout(t);d.querySelector('.stage').remove();const r=d.querySelector('.result');r.hidden=false;d.classList.add('open');t=setTimeout(all,calm?0:500+res.length*130);r.querySelector('[data-again]:not([disabled]),[data-done]').focus({preventScroll:true})};
  const all=()=>{if(step>1)return;step=2;clearTimeout(t);d.classList.add('all');if(scene===d&&(best>=2||res.some(r=>r.shiny)))X.confetti(d)};
  d.onclick=e=>{if(e.target.closest('[data-done]'))closeScene();else if(e.target.closest('[data-again]'))again();else if(!step)show();else all()};d.onclose=()=>{if(scene===d){scene=null}d.remove()};
  t=setTimeout(show,calm?0:1500);navigator.vibrate?.(calm?0:[20,90,20,90,30])}
function open(id,n){const b=BOX.find(x=>x.id===id),r=draw(b,n);if(!r){closeScene();toast('Not enough tickets. Collect something in the game or come back tomorrow');return}reveal(b,r,n===1?'You got':`Your ${n} finds`,()=>open(id,n))}
function openGifts(){const l=gifts(),o={},res=[];for(const key of l){const[ck,r]=String(Store.get(key)).split('~~'),c=BYKEY.get(ck);o[key]='';if(!c)continue;const n=o[U(me(),ck,'n')]??num(me(),ck,'n');o[U(me(),ck,'n')]=n+1;if(r==='1')o[U(me(),ck,'r')]=(o[U(me(),ck,'r')]??num(me(),ck,'r'))+1;res.push({c,shiny:r==='1',fresh:!n,no:n+1})}
  Store.put(o);if(res.length)reveal({...BOX[6],n:'a gift',c:'#EE6FA6'},res,`From ${esc(nm(other()))} with love`)}
/* ---------- page ---------- */
let album='fish';
const art1=c=>{const n=have(me(),c),r=num(me(),c.key,'r'),o=have(other(),c)>0;return `<li class="slot t${c.q} ${n?'on':''} ${r?'shiny':''}"><span class="pic">${n?art(c):'<b>?</b>'}${n>1?`<i>×${n}</i>`:''}${o?`<em class="av-${other()}" title="${esc(nm(other()))} has it">${esc([...nm(other())][0])}</em>`:''}</span><span class="n">${n||c.t!=='m'?esc(c.n):'Secret'}</span><small aria-label="${TIER[c.q]}">${STARS[c.q]}</small>${n>1?`<button data-give="${c.key}" aria-label="Send one ${esc(c.n)} to ${esc(nm(other()))}">Send one</button>`:''}</li>`};
function view(){const t=tickets(),g=newGoals().length,w=gifts().length,A2=[...BOX.slice(0,5),{id:'secret',n:'Secret',l:M}],b=A2.find(x=>x.id===album),all=CARDS.length;
  return `<div class="head"><h2>Crates</h2><p>${owned(me(),CARDS)} of ${all} found, ${esc(nm(other()))} has ${owned(other(),CARDS)}</p></div>
<div class="purse"><p><span class="tick2" aria-hidden="true">★</span><b>${t}</b> ticket${t===1?'':'s'}</p><div class="btns">${w?`<button class="main" data-gifts>Open ${w} gift${w===1?'':'s'} from ${esc(nm(other()))}</button>`:''}${dailyOpen()?`<button class="main" data-daily>Daily gift, +${DAILY}</button>`:''}${g?`<button class="main" data-goalpay>Goal reward, +${g*GOAL}</button>`:''}</div></div>
<details data-open="crates-how" ${A.OPEN.has('crates-how')?'open':''}><summary>How to get tickets, and your chances</summary><ul><li>1 ticket for every 2 things you tick off from the real game</li><li>2 tickets for every Radiant creature</li><li>${DAILY} tickets every day, after the game’s daily reset</li><li>1 ticket a day for patting each shrimp and the pumpkin on the home screen</li><li>${GOAL} tickets for each of you when you finish a shared goal</li><li>Duplicates give stardust: 10 make a new ticket. You have ${num(me(),'dust')}</li></ul><p>Common ${ODDS[0]*100}%, Rare ${ODDS[1]*100}%, Stellar ${ODDS[2]*100}%, Secret ${ODDS[3]*100}%. Any find can be Radiant (${SHINY*100}%). Ten at once always hold a Rare or better, and a Stellar comes after ${PITY} tries at the latest. Just for fun: there is nothing to buy, and your real collection stays as it is.</p></details>
<ul class="boxes">${BOX.map(x=>`<li>${boxArt(x)}<b>${x.n}</b><small>${owned(me(),x.l)} of ${x.l.length}</small><div class="btns"><button class="main" data-crate="${x.id}" data-x="1" aria-label="Open one ${x.n}" ${t<1?'disabled':''}>Open 1</button><button class="quiet" data-crate="${x.id}" data-x="10" aria-label="Open ten of ${x.n}" ${t<10?'disabled':''}>Open 10</button></div></li>`).join('')}</ul>
<h3 class="gap">Your album</h3><div class="grps" role="group" aria-label="Album page">${A2.map(x=>`<button data-album="${x.id}" aria-pressed="${x.id===album}">${{fish:'Fish',bug:'Bugs',shore:'Shore',food:'Dishes',garden:'Garden',secret:'Secret'}[x.id]} <small>${owned(me(),x.l)}/${x.l.length}</small></button>`).join('')}</div>
<ul class="album">${[...b.l].sort((p,q)=>(have(me(),q)>0)-(have(me(),p)>0)||q.q-p.q).map(art1).join('')}</ul>`}
$('#main').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const s=b.dataset;
  if(s.crate)open(s.crate,+s.x);else if(s.album){album=s.album;const x=$('.grps').scrollLeft;render();$('.grps').scrollLeft=x;$(`[data-album=${album}]`).focus({preventScroll:true})}
  else if('gifts'in s)openGifts();else if('daily'in s){if(dailyOpen())Store.put({[U(me(),'day')]:day(),[U(me(),'bonus')]:num(me(),'bonus')+DAILY});toast(`${DAILY} tickets for you. See you tomorrow!`)}
  else if('goalpay'in s){const l=newGoals(),o={[U(me(),'bonus')]:num(me(),'bonus')+l.length*GOAL};l.forEach(g=>o[U(me(),'goal~'+g)]=true);Store.put(o);toast(`${l.length*GOAL} tickets for your goal!`)}
  else if(s.give){const c=BYKEY.get(s.give),n=have(me(),c),r=num(me(),c.key,'r');if(n<2||!confirm(`Send one ${c.n} to ${nm(other())}? You keep ${n-1}.`))return;const shiny=r>=n;Store.put({[U(me(),c.key,'n')]:n-1,...(shiny?{[U(me(),c.key,'r')]:r-1}:{}),[U(other(),'in~'+uid())]:c.key+'~~'+(shiny?1:0)});toast(`${c.n} is on its way to ${nm(other())}`)}});
Store.on((ks,local)=>{if(!local&&ks.some(x=>x.startsWith(me()+'|u|in~')&&Store.get(x)))toast(`${nm(other())} sent you a gift. It waits in Crates`)});
return{view,tickets,waiting,patted,canPat,draw,BOX,CARDS}};
