'use strict';
// Handbuch-Suche: Daten liegen nach dem ersten Laden in der IndexedDB dieses Geräts, die App sendet nichts.
// Schlüssel dort: katalog, t/<k>.txt.gz, b/<k>-<seite>.webp, a/<name>.mp3
const $=i=>document.getElementById(i),T={};let C=null,cur=null,y=0,db,lauf=0,urls=[],au=[];
const KERN=['oma','fcom1','fcom2','fctm','qrh','afm','sep'];
const auf=()=>new Promise((o,x)=>{const r=indexedDB.open('handbuch',1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onsuccess=()=>o(r.result);r.onerror=()=>x(r.error)});
const hol=k=>new Promise((o,x)=>{const r=db.transaction('d').objectStore('d').get(k);r.onsuccess=()=>o(r.result);r.onerror=()=>x(r.error)});
const leg=paare=>new Promise((o,x)=>{const t=db.transaction('d','readwrite'),s=t.objectStore('d');for(const[k,v]of paare)s.put(v,k);t.oncomplete=()=>o();t.onerror=t.onabort=()=>x(t.error||Error('Speicher voll'))});
const loesch=()=>new Promise((o,x)=>{const t=db.transaction('d','readwrite');t.objectStore('d').clear();t.oncomplete=()=>o();t.onerror=()=>x(t.error)});
async function text(k){if(T[k])return T[k];const b=await hol('t/'+k+'.txt.gz');if(!b)throw Error(k);
 const s=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text();return T[k]=s.split(/^=== .* · PDF-Seite \d+ ===\n/m).slice(1)}

// Laden: daten/index.json + daten/<i>.bin (AES-GCM). Schlüssel kommt aus dem Link (#...), verlässt das Gerät nie.
const b64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
let laeuft=false;
async function laden(){if(laeuft)return;laeuft=true;const pr=$('pr');$('lad').hidden=true;pr.hidden=false;let wach;
 try{let s=/#([\w-]{43})$/.exec($('lk').value.trim())?.[1]||await hol('schluessel')||/#([\w-]{43})$/.exec(location.hash)?.[1];if(!s){$('ein').hidden=false;throw Error('Der persönliche Link fehlt noch.')}
  const key=await crypto.subtle.importKey('raw',b64(s),'AES-GCM',false,['decrypt']);
  try{await navigator.storage?.persist?.()}catch{}try{wach=await navigator.wakeLock?.request('screen')}catch{}
  const I=await(await netz('daten/index.json')).json();let st=await hol('stand');if(st?.v!==I.v){await loesch();for(const k in T){delete T[k];delete KS[k]}C=null;st={v:I.v,i:0}}
  for(let i=st.i;i<I.n;i++){pr.value=i/I.n;$('st').textContent='Handbücher werden geladen: '+Math.round(i/I.n*100)+' % von '+Math.round(I.mb)+' MB. Lass die App bitte offen.';
   const r=new Uint8Array(await(await netz('daten/'+i+'.bin?'+I.v)).arrayBuffer());let k;try{k=await crypto.subtle.decrypt({name:'AES-GCM',iv:r.subarray(0,12)},key,r.subarray(12))}catch{await leg([['schluessel',undefined]]);$('lk').value='';$('ein').hidden=false;throw Error('Der Link passt nicht zu den Daten.')}
   const l=new DataView(k).getUint32(0),H=JSON.parse(new TextDecoder().decode(new Uint8Array(k,4,l)));let q=4+l;const P=H.map(([n,z])=>{const v=k.slice(q,q+z);q+=z;return[n,n==='katalog'?JSON.parse(new TextDecoder().decode(v)):v]});
   await leg([...P,['schluessel',s],['stand',{v:I.v,i:i+1}]])}
  await start()
 }catch(e){$('st').textContent=e?.name==='QuotaExceededError'?'Zu wenig freier Speicher auf dem Gerät.':e?.message||String(e);$('lad').hidden=false}
 finally{pr.hidden=true;laeuft=false;wach?.release?.().catch(()=>{})}}
async function netz(u){for(let v=0;;v++){try{const r=await fetch(u,{cache:'no-store'});if(r.ok)return r;throw 0}catch{if(v>3)throw Error('Verbindung unterbrochen. Beim nächsten Versuch geht es an dieser Stelle weiter.');await new Promise(o=>setTimeout(o,800*2**v))}}}
$('lad').onclick=laden;
$('lk').addEventListener('input',()=>{if(/#[\w-]{43}$/.test($('lk').value.trim())){$('ein').hidden=true;laden()}});
$('kop').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('kop').textContent='Kopiert'}catch{$('kop').textContent='Bitte die Adresse oben kopieren'}};

function row(t,s,go){const b=document.createElement('button');b.type='button';b.className='r';const h=document.createElement('b');h.textContent=t;const p=document.createElement('span');p.textContent=s;b.append(h,p);b.onclick=go;return b}
async function seite(k,n){const c=C.b.find(x=>x.k===k);n=Math.max(1,Math.min(c.n,n||1));if(!cur)y=scrollY;cur=[k,n];$('li').hidden=true;$('kopf').hidden=true;$('st').hidden=true;$('v').hidden=false;
 $('vt').textContent=c.t+', Seite '+n+' von '+c.n;$('sn').value=n;$('tx').textContent='';urls.forEach(u=>URL.revokeObjectURL(u));urls=[];$('bi').replaceChildren();scrollTo(0,0);
 const da=()=>cur&&cur[0]===k&&cur[1]===n;
 try{const b=await hol('b/'+k+'-'+n+'.webp');if(!da())return;if(b){const u=URL.createObjectURL(new Blob([b],{type:'image/webp'}));urls.push(u);const m=new Image;m.alt='Originalseite '+n;m.src=u;$('bi').append(m)}$('td').open=!b;
  const P=await text(k);if(da())$('tx').textContent=P[n-1]?.trim()||'Kein Text auf dieser Seite.'}catch{if(da())$('tx').textContent='Seite konnte nicht geladen werden.'}}
$('zu').onclick=()=>{cur=null;$('v').hidden=true;$('kopf').hidden=$('st').hidden=$('li').hidden=false;scrollTo(0,y)};
$('vor').onclick=()=>seite(cur[0],cur[1]-1);$('nach').onclick=()=>seite(cur[0],cur[1]+1);$('sn').onchange=e=>seite(cur[0],+e.target.value);
$('gr').onclick=()=>{$('gr').textContent=$('bi').classList.toggle('gross')?'Klein':'Groß'};

// Abschnitt einer Fundstelle: letzte Kapitelüberschrift davor, auch von vorigen Seiten.
const KAP=/^((?:[A-Z]{1,3}\.)?\d{1,2}(?:\.\d{1,3}){1,5})\s+([A-ZÄÖÜ][^\n]{2,90})$/,INH=/(\s{2,}|\.{3,}|\s)[A-Z]{0,4}-?\d{1,3}(-\d{1,4})?$/,KS={};
function kapitel(k,P){if(KS[k])return KS[k];let z='';return KS[k]=P.map(p=>{const L=[],zl=p.split('\n').map(x=>x.trim());if(zl.filter(x=>KAP.test(x)&&INH.test(x)).length>4)return{v:'',L,toc:true};const v=z;let o=0;for(const x of p.split('\n')){const m=KAP.exec(x.trim());if(m){z=m[1]+' '+m[2].replace(/\s+/g,' ');L.push([o,z])}o+=x.length+1}return{v,L}})}
const teil=(t,q)=>{const f=document.createDocumentFragment(),l=t.toLowerCase();let i=0;for(let j=l.indexOf(q);j>=0;j=l.indexOf(q,j+q.length)){const m=document.createElement('mark');m.textContent=t.slice(j,j+q.length);f.append(t.slice(i,j),m);i=j+q.length}f.append(t.slice(i));return f};
function karte(c,h,q,lang){const b=row((h.kap||'Seite '+h.n)+(lang?' · '+c.t:''),'',()=>seite(c.k,h.n));if(h.kap||lang){const u=document.createElement('small');u.textContent=(lang?c.t+', ':'')+'Seite '+h.n;b.firstChild.textContent=h.kap||c.t;b.insertBefore(u,b.lastChild)}
 const v=Math.max(0,h.i-(lang?60:90)),e=h.i+(lang?520:200);b.lastChild.append(v?'… ':'',teil(h.s.slice(v,e),q),e<h.s.length?' …':'');return b}
function gruppe(c,H,q,offen){const d=document.createElement('details');d.id='g-'+c.k;d.open=offen;const m=document.createElement('summary');m.textContent=c.t+' ('+H.length+(H.length===1?' Stelle)':' Stellen)');d.append(m);let z=0;
 const mehr=document.createElement('button');mehr.type='button';const zeig=()=>{for(const h of H.slice(z,z+60))mehr.before(karte(c,h,q));z+=60;if(z>=H.length)mehr.remove();else mehr.textContent='Weitere '+(H.length-z)+' Stellen zeigen'};
 d.append(mehr);mehr.onclick=zeig;let da=false;const los=()=>{if(d.open&&!da){da=true;zeig()}};d.addEventListener('toggle',los);los();return d}
const ueber=t=>{const h=document.createElement('h2');h.textContent=t;return h};
$('fo').onsubmit=async e=>{e.preventDefault();const q=$('q').value.trim().replace(/\s+/g,' ').toLowerCase(),w=$('wo').value,g=++lauf;$('tr').replaceChildren();if(!q){$('st').textContent=C.b.length+' Unterlagen, offline verfügbar.';$('bu').hidden=false;return}
 $('q').blur();$('bu').hidden=true;const ks=w==='kern'?KERN:w==='alle'?C.b.map(c=>c.k).filter(k=>k!=='ear').concat('ear'):[w],E=[],re=new RegExp('(^|[^a-z0-9äöüß])'+q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![a-z0-9äöüß])');let z=0,x=0;
 for(const k of ks){const c=C.b.find(v=>v.k===k);if(!c)continue;$('st').textContent=(z?z+' Stellen bisher. ':'')+'Suche in '+c.t+' …';let P;try{P=await text(k)}catch{x++;continue}if(g!==lauf)return;const K=kapitel(k,P),H=[];
  P.forEach((p,n)=>{const l=p.toLowerCase();let s,sl,vor=-1,j=0;const roh=q.includes(' ')?null:q;if(roh&&!l.includes(roh))return;s=p.replace(/\s+/g,' ').trim();sl=s.toLowerCase();let r=-1;const rx=roh?null:new RegExp(q.split(' ').map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s+'),'g');for(let i=sl.indexOf(q);i>=0;i=sl.indexOf(q,i+q.length)){r=roh?l.indexOf(roh,r+1):(rx.exec(l)?.index??-1);let kap=K[n].v;if(r>=0)for(const[o,t]of K[n].L)if(o<=r)kap=t;if(r<0&&K[n].L[0])kap=K[n].L[0][1];
    const kt=kap.toLowerCase();let w=K[n].toc?-50:0;if(re.test(kt)){w+=30;if(kt.length<q.length+45)w+=15}if(re.test(sl.slice(Math.max(0,i-1),i+q.length+1)))w+=5;else w-=60;if(/ (is|are|ist|sind|means|bedeutet|heißt|heisst|gilt|definition)\b/.test(sl.slice(i,i+q.length+60)))w+=12;H.push({n:n+1,s,i,kap,w})}});
  if(H.length){z+=H.length;E.push([c,H])}}
 const f=document.createDocumentFragment(),lern=C.b.filter(c=>/Lernblatt|Line Training/.test(c.s)).map(c=>c.k),top=[];
 for(const[c,H]of E){const bon=KERN.includes(c.k)?14:lern.includes(c.k)?10:c.k==='ear'?-6:0,ge=new Set;for(const h of [...H].sort((a,b)=>b.w-a.w||a.n-b.n)){if(h.w<0||ge.size>=3)break;const id=h.kap||h.n;if(ge.has(id))continue;ge.add(id);top.push([h.w+bon-ge.size*6,c,h])}}
 top.sort((a,b)=>b[0]-a[0]);
 if(z){if(z>4&&w!=='kern'||E.length>1){f.append(ueber('Das Wichtigste'),...top.slice(0,8).map(t=>karte(t[1],t[2],q,true)))}
  f.append(ueber('Alle Textstellen'),...E.map(([c,H],i)=>gruppe(c,H,q,z<=60||(E.length===1))));
  const ol=document.createElement('ol');ol.className='qv';for(const[c,H]of E){const li=document.createElement('li'),b=document.createElement('b');b.textContent=c.t+(c.r?', '+c.r:'');li.append(b);const M=new Map;for(const h of H){if(!M.has(h.n))M.set(h.n,h.kap)}
   const kp=[...new Set([...M.values()].filter(Boolean).map(t=>t.split(' ')[0]))];if(kp.length){const p=document.createElement('div');p.textContent='Abschnitte: '+kp.slice(0,30).join(', ')+(kp.length>30?' und '+(kp.length-30)+' weitere':'');li.append(p)}
   const p=document.createElement('div');p.className='sz';p.append('Seiten: ');[...M.keys()].slice(0,80).forEach(n=>{const a=document.createElement('button');a.type='button';a.textContent=n;a.setAttribute('aria-label',c.t+' Seite '+n);a.onclick=()=>seite(c.k,n);p.append(a)});if(M.size>80)p.append(' und '+(M.size-80)+' weitere');li.append(p);ol.append(li)}
  f.append(ueber('Quellenverzeichnis'),ol);$('tr').append(f)}
 $('st').textContent=(z?z+' Textstellen in '+E.length+(E.length===1?' Unterlage':' Unterlagen'):'Nichts gefunden')+(x?'. '+x+' Unterlagen konnten nicht gelesen werden.':'.')};
$('q').addEventListener('input',()=>{if(!$('q').value)$('fo').requestSubmit()});

async function start(){C=await hol('katalog');const st=await hol('stand'),da=!!C;$('leer').hidden=da;$('fo').hidden=$('li').hidden=!da;
 if(!da){const app=navigator.standalone||matchMedia('(display-mode:standalone)').matches,ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  $('ios').hidden=$('lad').hidden=app||!ios;if(!app&&ios)$('lad').hidden=true;$('st').textContent='';if(app||!ios)laden();return}
 $('wo').replaceChildren(new Option('In allen Unterlagen','alle'),new Option('Nur OM-A, FCOM, FCTM, QRH, AFM, SEP','kern'),...C.b.map(c=>new Option('Nur '+c.t,c.k)));
 const h=document.createElement('h2');h.textContent='Alle Unterlagen';$('tr').replaceChildren();$('bu').hidden=false;$('bu').replaceChildren(h,...C.b.map(c=>row(c.t,(c.s?c.s+', ':'')+c.n+(c.n>1?' Seiten':' Seite'),()=>seite(c.k,1))));
 au.forEach(u=>URL.revokeObjectURL(u));au=[];$('au').replaceChildren();
 for(const a of C.a){const d=document.createElement('div'),b=document.createElement('button');b.type='button';b.className='r';b.textContent='▶ '+a.t;b.onclick=async()=>{const m=await hol('a/'+a.f);if(!m)return;const u=URL.createObjectURL(new Blob([m],{type:'audio/mpeg'}));au.push(u);const p=document.createElement('audio');p.controls=true;p.src=u;p.setAttribute('aria-label',a.t);const t=document.createElement('div');t.textContent=a.t;d.replaceChildren(t,p);p.play().catch(()=>{})};d.append(b);$('au').append(d)}
 $('fuss').textContent='Stand der Kopie: '+C.stand+'. Verbindlich sind die aktuell gültigen Handbücher. Seitenzahlen sind PDF-Seiten.';$('st').textContent=C.b.length+' Unterlagen, offline verfügbar.'}
(async()=>{try{db=await auf();await start()}catch(e){$('st').textContent='Der Speicher dieses Geräts ist nicht verfügbar. Bitte nicht im privaten Modus öffnen.'}
 if('serviceWorker'in navigator){const alt=navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(alt&&!C&&!laeuft)location.reload()});navigator.serviceWorker.register('sw.js').catch(()=>{})}})();
