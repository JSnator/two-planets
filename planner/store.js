/* Keeps plans, own items and blueprints. Works offline in this browser and rides on the tracker's sync (../store.js).
   Tracker keys: g|plans|<id> and g|lib|<id> hold {tm,c,h}; the record itself is split over g|<kind>|<id>|<n>.
   The newer tm wins. Deleted records stay as {id,del:1,tm}. */
const TP=window.Store,uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const Store={
  recs:{},wait:{},leaving:false,onchange(){},onstate(){},PART:4000,
  key:(k,id)=>'pp:'+k+':'+id,
  load(){try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^pp:(plans|lib):/.test(k))try{this.recs[k]=JSON.parse(localStorage.getItem(k))}catch(e){}}}catch(e){}
    this.pull(this.heads())},
  list(kind){return Object.entries(this.recs).filter(([k,v])=>k.startsWith('pp:'+kind+':')&&v&&!v.del).map(e=>e[1])},
  get(kind,id){const r=this.recs[this.key(kind,id)];return r&&!r.del?r:null},
  put(kind,rec){rec.tm=Math.max(Date.now(),(this.recs[this.key(kind,rec.id)]?.tm||0)+1);this.keep(kind,rec);this.push(kind,rec.id)},
  del(kind,id){this.put(kind,{id,del:1})},
  keep(kind,rec){const k=this.key(kind,rec.id);this.recs[k]=rec;try{localStorage.setItem(k,JSON.stringify(rec))}catch(e){this.onstate('This browser is not saving. Copy the plan code to keep it.')}},
  hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0},
  heads:()=>TP.keys('g|').filter(k=>/^g\|(plans|lib)\|[\w-]{1,40}$/.test(k)),
  read(head){let h;try{h=JSON.parse(TP.get(head))}catch(e){return null}if(!h||!(h.c>0&&h.c<500))return null;let s='';for(let i=0;i<h.c;i++)s+=TP.get(head+'|'+i,'');
    if(this.hash(s)!==h.h)return null;try{const r=JSON.parse(s);return r&&r.id===head.split('|')[2]?r:null}catch(e){return null}},
  // take newer records from the tracker, returns the changed ids per kind
  pull(heads){const ch={};for(const head of heads){const[,kind,id]=head.split('|'),r=this.read(head);if(!r)continue;const l=this.recs[this.key(kind,id)];
      if(!l||r.tm>(l.tm||0)){this.keep(kind,r);(ch[kind]||(ch[kind]=[])).push(id)}else if((l.tm||0)>r.tm)this.push(kind,id)}return ch},
  push(kind,id){const k=this.key(kind,id);clearTimeout(this.wait[k]);if(this.leaving)this.send(k);else this.wait[k]=setTimeout(()=>this.send(k),1500)},
  send(k){clearTimeout(this.wait[k]);delete this.wait[k];const[,kind,id]=k.split(':'),head='g|'+kind+'|'+id,s=JSON.stringify(this.recs[k]),o={},c=Math.ceil(s.length/this.PART);
    for(let i=0;i<c;i++){const p=s.slice(i*this.PART,(i+1)*this.PART);if(TP.get(head+'|'+i)!==p)o[head+'|'+i]=p}
    for(let i=c;TP.get(head+'|'+i,'');i++)o[head+'|'+i]='';
    const h=JSON.stringify({tm:this.recs[k].tm,c,h:this.hash(s)});if(TP.get(head)!==h)o[head]=h;if(Object.keys(o).length)TP.put(o)},
  flush(){for(const k in this.wait)this.send(k)},
  connect(){let q=new Set(),t=0;
    TP.on(ks=>{ks.forEach(k=>{const p=k.split('|');if(p[0]==='g')q.add(p.slice(0,3).join('|'))});if(!q.size||t)return;t=setTimeout(()=>{t=0;const h=this.heads().filter(x=>q.has(x));q.clear();const ch=this.pull(h);for(const kind of['lib','plans'])if(ch[kind])this.onchange(kind,ch[kind])},60)});
    for(const k in this.recs){const[,kind,id]=k.split(':');if(this.recs[k]&&this.recs[k].tm&&!this.read('g|'+kind+'|'+id))this.push(kind,id)}
    TP.start()},
  note(){const{s}=TP.status();return{off:'Saved on this device. Turn on sync in the tracker’s Settings to see your plans everywhere.',connecting:'Connecting to your other devices.',on:'Shared with your partner and your other devices.',offline:'Offline. Your changes sync when you are back.',denied:'The database refused access.',full:'Storage is full. Changes are not being saved.'}[s]||''},
  // puts everything a plan needs on a new shopping list in the tracker
  toList(n,items){const l=uid(),by=TP.local(':local',{}).me||'p1',o={['l|'+l]:JSON.stringify({n:n.slice(0,40),by})};items.forEach(([name,q],i)=>o['e|'+l+'|'+uid()+i]=JSON.stringify({n:name.slice(0,80),q,p:0,o:'',by}));TP.put(o)}
};
addEventListener('pagehide',()=>{Store.leaving=true;Store.flush()});
addEventListener('pageshow',()=>{Store.leaving=false});
document.addEventListener('visibilitychange',()=>{Store.leaving=document.hidden;if(document.hidden)Store.flush()});
Store.load();
