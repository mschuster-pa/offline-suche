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
let laeuft=false,wecker=null;
const warte=ms=>new Promise(o=>{const t=setTimeout(o,ms);wecker=()=>{clearTimeout(t);o()}}),mb=b=>(b/1e6).toFixed(b<1e7?1:0).replace('.',',');
const lz=t=>{$('lz').textContent=t;$('lz').hidden=!t};
// Kleine Pakete, Fortschritt je Byte. Reißt die Verbindung ab oder kommt 15 s nichts, wird dasselbe Paket neu geholt.
async function paket(u,melde){for(let v=0;;v++){const ac=new AbortController;let t;const uhr=()=>{clearTimeout(t);t=setTimeout(()=>ac.abort(),15000)};
 try{uhr();const r=await fetch(u,{cache:'no-store',signal:ac.signal});if(r.status===404)throw Error('weg');if(!r.ok)throw Error('netz');const L=[];let n=0;
  if(r.body?.getReader){const l=r.body.getReader();for(;;){const{done,value}=await l.read();if(done)break;uhr();L.push(value);n+=value.length;melde(n)}}else{const x=new Uint8Array(await r.arrayBuffer());L.push(x);n=x.length}
  const z=new Uint8Array(n);let o=0;for(const x of L){z.set(x,o);o+=x.length}clearTimeout(t);return z
 }catch(e){clearTimeout(t);if(e?.message==='weg')throw Error('Die Daten sind nicht mehr online. Bitte bei Claude melden.');melde(0);const s=Math.min(30,2*2**Math.min(v,4));lz((navigator.onLine===false?'Keine Internetverbindung.':'Verbindung abgerissen.')+' Neuer Versuch in '+s+' Sekunden, es geht an derselben Stelle weiter.');await warte(s*1000)}}}
async function laden(){if(laeuft)return;laeuft=true;const pr=$('pr');$('lad').hidden=true;let wach,k;
 try{let s=/#([\w-]{43})$/.exec($('lk').value.trim())?.[1]||await hol('schluessel')||/#([\w-]{43})$/.exec(location.hash)?.[1];if(!s){$('ein').hidden=false;throw Error('Der persönliche Link fehlt noch.')}
  const key=await crypto.subtle.importKey('raw',b64(s),'AES-GCM',false,['decrypt']);$('ein').hidden=true;pr.hidden=false;if(!C)$('st').textContent='';lz('Verbindung wird aufgebaut …');
  try{navigator.storage?.persist?.().catch?.(()=>{})}catch{}try{navigator.wakeLock?.request('screen').then(w=>{wach=w;if(!laeuft)w.release()}).catch(()=>{})}catch{}
  const I=JSON.parse(new TextDecoder().decode(await paket('p/index.json?'+Date.now(),()=>{}))),ges=I.g.reduce((a,x)=>a+x,0);let st=await hol('stand');if(st?.v!==I.v){await loesch();for(const x in T){delete T[x];delete KS[x]}C=null;st={v:I.v,i:0}}
  let fertig=I.g.slice(0,st.i).reduce((a,x)=>a+x,0);const t0=Date.now(),ab=fertig,zeig=n=>{const da=fertig+n,sek=(Date.now()-t0)/1000,v=(da-ab)/sek,rest=v>0?(ges-da)/v/60:0;pr.value=da/ges;lz((C?'Du kannst schon suchen. Originalseiten und Audio laden noch: ':'Handbücher werden geladen: ')+mb(da)+' von '+mb(ges)+' MB'+(sek>8&&rest?', noch etwa '+(rest<1.5?'1 Minute':Math.round(rest)+' Minuten'):'')+'. App bitte offen lassen.')};
  for(let i=st.i;i<I.g.length;i++){zeig(0);const r=await paket('p/'+i+'.bin?'+I.v,zeig);try{k=await crypto.subtle.decrypt({name:'AES-GCM',iv:r.subarray(0,12)},key,r.subarray(12))}catch{if(r.length!==I.g[i]){i--;continue}await leg([['schluessel',undefined]]);$('lk').value='';$('ein').hidden=false;throw Error('Der Link passt nicht zu den Daten.')}
   const l=new DataView(k).getUint32(0),H=JSON.parse(new TextDecoder().decode(new Uint8Array(k,4,l)));let q=4+l;const P=H.map(([n,z])=>{const v=k.slice(q,q+z);q+=z;return[n,n==='katalog'?JSON.parse(new TextDecoder().decode(v)):v]});
   await leg([...P,['schluessel',s],['stand',{v:I.v,i:i+1,n:I.g.length}]]);fertig+=I.g[i];if(!C&&P.some(x=>x[0]==='katalog'))await zeigen()}
  lz('');await zeigen(true)
 }catch(e){lz('');const m=e?.name==='QuotaExceededError'?'Zu wenig freier Speicher auf dem Gerät.':e?.message||String(e);if(C)lz('Laden unterbrochen: '+m+' Beim nächsten Öffnen geht es weiter.');else{$('st').textContent=m;$('lad').hidden=false}}
 finally{pr.hidden=true;laeuft=false;wach?.release?.().catch(()=>{})}}
addEventListener('online',()=>wecker?.());document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')wecker?.()});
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
  $('ios').hidden=app||!ios;$('lad').hidden=!app&&ios;$('st').textContent='';if(app||!ios)laden();return}
 await zeigen();if(st&&st.i<st.n)laden()}
// Baut die Oberfläche auf. nurStatus: nach dem Laden nur die Statuszeile, damit eine offene Suche stehen bleibt.
async function zeigen(nurStatus){const st=await hol('stand'),voll=st&&st.i>=st.n;if(nurStatus){if(!$('tr').childElementCount&&!cur)$('st').textContent=C.b.length+' Unterlagen, offline verfügbar.';return}
 C=await hol('katalog');$('leer').hidden=true;$('fo').hidden=$('li').hidden=false;
 $('wo').replaceChildren(new Option('In allen Unterlagen','alle'),new Option('Nur OM-A, FCOM, FCTM, QRH, AFM, SEP','kern'),...C.b.map(c=>new Option('Nur '+c.t,c.k)));
 const h=document.createElement('h2');h.textContent='Alle Unterlagen';$('tr').replaceChildren();$('bu').hidden=false;$('bu').replaceChildren(h,...C.b.map(c=>row(c.t,(c.s?c.s+', ':'')+c.n+(c.n>1?' Seiten':' Seite'),()=>seite(c.k,1))));
 au.forEach(u=>URL.revokeObjectURL(u));au=[];$('au').replaceChildren();
 for(const a of C.a){const d=document.createElement('div'),b=document.createElement('button');b.type='button';b.className='r';b.textContent='▶ '+a.t;b.onclick=async()=>{const m=[];for(let i=0;i<a.p;i++)m.push(await hol('a/'+a.f+'.'+i));if(m.some(x=>!x)){b.textContent=a.t+' (lädt noch)';setTimeout(()=>b.textContent='▶ '+a.t,2500);return}const u=URL.createObjectURL(new Blob(m,{type:'audio/mpeg'}));au.push(u);const p=document.createElement('audio');p.controls=true;p.src=u;p.setAttribute('aria-label',a.t);const t=document.createElement('div');t.textContent=a.t;d.replaceChildren(t,p);p.play().catch(()=>{})};d.append(b);$('au').append(d)}
 $('fuss').textContent='Stand der Kopie: '+C.stand+'. Verbindlich sind die aktuell gültigen Handbücher. Seitenzahlen sind PDF-Seiten.';$('st').textContent=C.b.length+(voll?' Unterlagen, offline verfügbar.':' Unterlagen durchsuchbar.')}
(async()=>{try{db=await auf();await start()}catch(e){$('st').textContent='Der Speicher dieses Geräts ist nicht verfügbar. Bitte nicht im privaten Modus öffnen.'}
 if('serviceWorker'in navigator){const alt=navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(alt&&!C&&!laeuft)location.reload()});navigator.serviceWorker.register('sw.js').catch(()=>{})}})();
