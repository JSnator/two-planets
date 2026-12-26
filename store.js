/* Local-first store. Every value is {v,t}; the newest t wins on every device. */
(function(){
const K='twoplanets', load=(k,d)=>{try{return JSON.parse(localStorage.getItem(K+k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(K+k,JSON.stringify(v));return true}catch{return false}};
let S=load(':data',{}), dirty=new Set(load(':dirty',[])), cfg=load(':sync',null), subs=[], statusSubs=[];
let es=null, ready=false, status=cfg?'connecting':'off', timer=0, retry=0, pushing=false, gen=0, saveT=0;
const emit=(ks,local)=>subs.forEach(f=>f(ks,local)), set=s=>{status=s;statusSubs.forEach(f=>f())};
function persist(){clearTimeout(saveT);saveT=0;save(':data',S)&&save(':dirty',[...dirty])||set('full')}
const newer=(a,b)=>!b||a.t>b.t||(a.t===b.t&&JSON.stringify(a.v)>JSON.stringify(b.v));
const ok=e=>e&&typeof e.t==='number'&&['string','number','boolean'].includes(typeof e.v);
const goodKey=k=>/^[^.$#\[\]\/]{1,200}$/.test(k)&&k!=='__proto__';
function put(obj){const ks=Object.keys(obj);for(const k of ks){S[k]={v:obj[k],t:Math.max(Date.now(),(S[k]?.t||0)+1)};if(cfg)dirty.add(k)}persist();emit(ks,true);if(cfg){set(status);clearTimeout(timer);timer=setTimeout(push,300)}}
function merge(remote){const ch=[];for(const k in remote){const r=remote[k];if(!ok(r)||!goodKey(k))continue;const l=S[k];
  if(newer(r,l)){S[k]={v:r.v,t:r.t};dirty.delete(k);ch.push(k)}else if(newer(l,r))dirty.add(k);else dirty.delete(k)}
  if(ch.length)emit(ch);clearTimeout(saveT);saveT=setTimeout(persist,200)}
const base=c=>c.url+'/rooms/'+c.room+'/s';
async function push(){if(!cfg||!ready||pushing||!dirty.size)return;pushing=true;const g=gen,ks=[...dirty].slice(0,400),body={};ks.forEach(k=>body[k]=S[k]);
  try{const r=await fetch(base(cfg)+'.json?print=silent',{method:'PATCH',body:JSON.stringify(body)});if(!r.ok)throw 0;if(g!==gen)return;ks.forEach(k=>{if(S[k].t===body[k].t)dirty.delete(k)});persist();retry=0;set('on')}
  catch{if(g===gen)set('offline')}
  finally{pushing=false;if(g===gen&&dirty.size){clearTimeout(timer);timer=setTimeout(push,status==='offline'?Math.min(60000,2000*2**retry++):50)}}}
function open(){if(!cfg)return;gen++;const g=gen;es?.close();ready=false;set('connecting');es=new EventSource(base(cfg)+'.json');
  const on=e=>{if(g!==gen)return;let m;try{m=JSON.parse(e.data)}catch{return}if(!m)return;const p=m.path.split('/').filter(Boolean);
    let d=m.data;if(p.length===1)d={[p[0]]:d};else if(p.length>1)return;
    const first=!ready&&e.type==='put'&&!p.length;merge(d||{});
    if(first){const have=d||{};for(const k in S)if(!have[k])dirty.add(k);ready=true;retry=0;set('on');push()}};
  es.addEventListener('put',on);es.addEventListener('patch',on);
  es.addEventListener('cancel',()=>{if(g===gen){es.close();ready=false;set('denied')}});
  es.onerror=()=>{if(g!==gen)return;ready=false;if(status!=='denied')set('offline');if(es.readyState===2)setTimeout(()=>g===gen&&open(),Math.min(60000,3000*2**retry++))}}
function cleanUrl(u){u=String(u).trim().replace(/\/+$/,'');if(!/^https?:/.test(u))u='https://'+u;let x;try{x=new URL(u)}catch{return null}
  if(x.hostname==='localhost')return x.origin;return x.protocol==='https:'&&/\.(firebaseio\.com|firebasedatabase\.app)$/.test(x.hostname)?x.origin:null}
async function connect(url,room){url=cleanUrl(url);if(!url)throw Error('That is not a Firebase database address. It ends in firebasedatabase.app or firebaseio.com.');
  room=room||[...crypto.getRandomValues(new Uint8Array(20))].map(b=>b.toString(16).padStart(2,'0')).join('');
  if(!/^[a-zA-Z0-9]{24,80}$/.test(room))throw Error('The pairing code is incomplete. Copy it again.');
  let r;try{r=await fetch(url+'/rooms/'+room+'/s.json?shallow=true')}catch{throw Error('Could not reach the database. Check the address and your internet connection.')}
  if(r.status===401||r.status===403)throw Error('The database refused access. Paste the rules from the setup guide and press Publish in Firebase.');
  if(!r.ok)throw Error('The database answered with error '+r.status+'. Check the address.');
  cfg={url,room};save(':sync',cfg);open()}
function disconnect(){gen++;es?.close();es=null;cfg=null;ready=false;dirty.clear();try{localStorage.removeItem(K+':sync')}catch{}persist();set('off')}
const code=()=>cfg?btoa(cfg.url+'|'+cfg.room).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''):'';
function parse(t){t=String(t).trim();const m=t.match(/#join=([\w-]+)/);try{const [u,r]=atob((m?m[1]:t).replace(/-/g,'+').replace(/_/g,'/')).split('|');if(cleanUrl(u)&&r)return{url:u,room:r}}catch{}return null}
addEventListener('storage',e=>{if(e.key===K+':data'&&e.newValue){let n;try{n=JSON.parse(e.newValue)}catch{return}const ch=[];for(const k in n)if(ok(n[k])&&newer(n[k],S[k])){S[k]=n[k];ch.push(k)}if(ch.length)emit(ch)}});
addEventListener('online',()=>{retry=0;open()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(saveT)persist()}else if(cfg&&(!es||es.readyState!==1||!ready)){retry=0;open()}else push()});
addEventListener('pagehide',()=>saveT&&persist());
window.Store={get:(k,d)=>S[k]?S[k].v:d,put,keys:p=>Object.keys(S).filter(k=>k.startsWith(p)),on:f=>subs.push(f),onStatus:f=>statusSubs.push(f),
  status:()=>({s:status,pending:dirty.size}),connect,disconnect,start:open,code,parse,connected:()=>!!cfg,
  local:load,saveLocal:save,all:()=>S,ok,goodKey};
})();
