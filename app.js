'use strict';
// Handbuch-Suche: Daten liegen nach dem ersten Laden in der IndexedDB dieses Geräts, die App sendet nichts.
// Schlüssel dort: katalog, t/<k>.txt.gz, d/<k>.<i> (PDF in 1-MB-Stücken), dok/<k> ({n:Bytes}, erst wenn das PDF vollständig ist), a/<name>.mp3.<i>
// b/<k>-<seite>.webp stammt aus einer älteren Fassung und wird je Handbuch gelöscht, sobald dessen PDF da ist.
const APP=30,CV='2026-12-28a',TV='rcf-1',TP=[[431,"c42ce8af88094348"],[432,"1447f5bf94cbf28b"],[433,"ac17cd0f7ff3e6d6"],[434,"51e7d4c410a5bc2a"],[435,"6e8b8cbbd8f4c6bd"],[436,"f5c14e31120e865b"],[437,"8527d6f666101889"],[438,"74fb63554811be4e"],[439,"d0ea1fc46c5599bb"],[440,"294b66a3eaae362f"],[441,"14db2baa5dfd67bf"],[442,"81a011df2099626f"],[443,"97f9648ce5d4ebc7"],[444,"a969ad475016e476"],[445,"2cd94c8638a5d9cc"]],DV='2026-12-28c',STK=1e6;let suchwort='',zoom=1;
const $=i=>document.getElementById(i),T={};let C=null,cur=null,y=0,db,lauf=0,urls=[],au=[];
const KERN=['oma','fcom1','fcom2','fctm','qrh','afm','sep'];
const auf=()=>new Promise((o,x)=>{const r=indexedDB.open('handbuch',1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onsuccess=()=>o(r.result);r.onerror=()=>x(r.error)});
const hol=k=>new Promise((o,x)=>{const r=db.transaction('d').objectStore('d').get(k);r.onsuccess=()=>o(r.result);r.onerror=()=>x(r.error)});
const leg=paare=>new Promise((o,x)=>{const t=db.transaction('d','readwrite'),s=t.objectStore('d');for(const[k,v]of paare)s.put(v,k);t.oncomplete=()=>o();t.onerror=t.onabort=()=>x(t.error||Error('Speicher voll'))});
const weg=(a,b)=>new Promise(o=>{const t=db.transaction('d','readwrite');t.objectStore('d').delete(IDBKeyRange.bound(a,b));t.oncomplete=t.onerror=()=>o()});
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
 }catch(e){clearTimeout(t);if(e?.message==='weg')throw Error('Die Daten sind nicht mehr online. Bitte bei Claude melden.');melde(0);if(C&&(navigator.onLine===false||v>=6))throw Error('offline');const s=Math.min(30,2*2**Math.min(v,4));lz((navigator.onLine===false?'Keine Internetverbindung.':'Verbindung abgerissen.')+' Neuer Versuch in '+s+' Sekunden, es geht an derselben Stelle weiter.');await warte(s*1000)}}}
async function laden(){if(laeuft)return;laeuft=true;const pr=$('pr');$('lad').hidden=true;let wach,k;
 try{let s=/#([\w-]{43})$/.exec($('lk').value.trim())?.[1]||await hol('schluessel')||/#([\w-]{43})$/.exec(location.hash)?.[1];if(!s){$('ein').hidden=false;throw Error('Der persönliche Link fehlt noch.')}
  const key=await crypto.subtle.importKey('raw',b64(s),'AES-GCM',false,['decrypt']);$('ein').hidden=true;pr.hidden=false;if(!C)$('st').textContent='';lz('Verbindung wird aufgebaut …');
  try{navigator.storage?.persist?.().catch?.(()=>{})}catch{}try{navigator.wakeLock?.request('screen').then(w=>{wach=w;if(!laeuft)w.release()}).catch(()=>{})}catch{}
  const I=JSON.parse(new TextDecoder().decode(await paket('q/index.json?'+Date.now(),()=>{})));let st=await hol('stand');
  // Neue Datenfassung: Texte (und fertig geladenes Audio) bleiben, nur Neues wird geholt. Alte Seitenbilder bleiben, bis das scharfe PDF da ist.
  if(st?.v!==I.v){if(C){st={v:I.v,i:0,n:I.p.length,aus:'t'+(st?.i>=st?.n?'a':'')};await leg([['stand',st]])}else{await loesch();if(I.ton===TV)await leg([['ton',TV]]);for(const x in T){delete T[x];delete KS[x]}st={v:I.v,i:0,aus:''}}}
  const aus=x=>(st.aus||'').includes(x[1]),ges=I.p.reduce((a,x)=>a+(aus(x)?0:x[0]),0);
  let fertig=I.p.slice(0,st.i).reduce((a,x)=>a+(aus(x)?0:x[0]),0);const t0=Date.now(),ab=fertig,zeig=n=>{const da=fertig+n,sek=(Date.now()-t0)/1000,v=(da-ab)/sek,rest=v>0?(ges-da)/v/60:0;pr.value=da/ges;lz((C?'Du kannst schon suchen. Scharfe Originalseiten laden noch: ':'Handbücher werden geladen: ')+mb(da)+' von '+mb(ges)+' MB'+(sek>8&&rest?', noch etwa '+(rest<1.5?'1 Minute':Math.round(rest)+' Minuten'):'')+'. App bitte offen lassen.')};
  for(let i=st.i;i<I.p.length;i++){if(aus(I.p[i]))continue;zeig(0);const r=await paket('q/'+i+'.bin?'+I.v,zeig);try{k=await crypto.subtle.decrypt({name:'AES-GCM',iv:r.subarray(0,12)},key,r.subarray(12))}catch{if(r.length!==I.p[i][0]){i--;continue}if(C)throw Error('Der gespeicherte Link passt nicht mehr.');await leg([['schluessel',undefined]]);$('lk').value='';$('ein').hidden=false;throw Error('Der Link passt nicht zu den Daten.')}
   const l=new DataView(k).getUint32(0),H=JSON.parse(new TextDecoder().decode(new Uint8Array(k,4,l)));let q=4+l;const P=H.map(([n,z])=>{const v=k.slice(q,q+z);q+=z;return[n,n==='katalog'||n.startsWith('dok/')?JSON.parse(new TextDecoder().decode(v)):v]});
   await leg([...P,['schluessel',s],['stand',{v:I.v,i:i+1,n:I.p.length,aus:st.aus}]]);fertig+=I.p[i][0];for(const[n]of P)if(n.startsWith('dok/')){delete D[n.slice(4)];await weg('b/'+n.slice(4)+'-','b/'+n.slice(4)+'-~');pruefe()}if(!C&&P.some(x=>x[0]==='katalog'))await zeigen()}
  await leg([['stand',{v:I.v,i:I.p.length,n:I.p.length}]]);lz('');await zeigen(true)
 }catch(e){lz('');const m=e?.name==='QuotaExceededError'?'Zu wenig freier Speicher auf dem Gerät.':e?.message||String(e);if(C)lz(m==='offline'?'':'Laden unterbrochen: '+m+' Beim nächsten Öffnen geht es weiter.');else{$('st').textContent=m;$('lad').hidden=false}}
 finally{pr.hidden=true;laeuft=false;pruefe();wach?.release?.().catch(()=>{})}}
addEventListener('online',()=>{wecker?.();if(C&&!laeuft)weiter()});
const weiter=async()=>{const st=await hol('stand');if(st&&(st.v!==DV||st.i<st.n))laden();else pruefe()};document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){wecker?.();if(C&&!laeuft)weiter()}});
// Prüfzeichen: grün nur, wenn jede Unterlage vollständig gespeichert ist, die App ohne Internet startet und die Version stimmt.
const OHNE=['perfinit','rcfskript','aenderungen'];// nur Text, kein PDF
const zeit=t=>new Date(t).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
function haken(art,titel,zeilen){$('pz').hidden=!!cur||schirm.length>0;$('pz').className=art;$('pi').textContent=art==='gut'?'✓':art==='warn'?'!':'…';$('pt').textContent=titel;$('pd').replaceChildren(...zeilen.map(z=>{const l=document.createElement('li');l.textContent=z;return l}))}
let prueft=false,nochmal=0,fehl=0;
// Nachträge ohne Neuladen der Handbücher: CPDLC-Liste und korrigierter RCF-Ton. Alles erst vollständig holen, dann in einem Schritt speichern.
async function stueck(u,n){const s=await hol('schluessel');if(!s)throw Error('Schlüssel fehlt');const r=await fetch(u,{cache:'no-store',signal:AbortSignal.timeout(90000)});if(!r.ok)throw Error('netz');const b=new Uint8Array(await r.arrayBuffer());if(n&&[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16)!==n)throw Error('noch alter Stand');
 return crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},await crypto.subtle.importKey('raw',b64(s),'AES-GCM',false,['decrypt']),b.subarray(12))}
async function nachtrag(st){try{if(await hol('cpdlcv')!==CV){const v=JSON.parse(new TextDecoder().decode(await stueck('q/cpdlc.bin?'+CV)));await leg([['cpdlc',v],['cpdlcv',CV]])}}catch(e){console.warn(e)}
 await kartenHolen();
 if(!laeuft&&st?.v===DV&&st.i>=st.n&&await hol('ton')!==TV)try{const W=[];let j=0;for(const[i,n]of TP){haken('lauf','Korrigierter RCF-Ton wird geladen',[++j+' von '+TP.length+' Teilen. Suchen geht weiter.']);const k=await stueck('q/'+i+'.bin?'+TV,n),l=new DataView(k).getUint32(0);let q=4+l;for(const[x,z]of JSON.parse(new TextDecoder().decode(new Uint8Array(k,4,l)))){W.push([x,k.slice(q,q+z)]);q+=z}}await leg([...W,['ton',TV]])}catch(e){console.warn(e)}}
async function pruefe(){if(C)$('tb').hidden=false;if(!C||prueft)return;prueft=true;try{
 const st=await hol('stand'),K=new Set(await new Promise((o,x)=>{const q=db.transaction('d').objectStore('d').getAllKeys();q.onsuccess=()=>o(q.result);q.onerror=()=>x(q.error)}));let fehlt=[];
 for(const c of C.b){if(!K.has('t/'+c.k+'.txt.gz')){fehlt.push(c.t);continue}if(OHNE.includes(c.k))continue;const m=await hol('dok/'+c.k);let ok=!!m;for(let i=0;ok&&i<Math.ceil(m.n/STK);i++)ok=K.has('d/'+c.k+'.'+i);if(!ok)fehlt.push(c.t)}
 for(const a of C.a)for(let i=0;i<a.p;i++)if(!K.has('a/'+a.f+'.'+i)){fehlt.push('Audio: '+a.t);break}
 let start=false;try{start=!!navigator.serviceWorker?.controller&&!!(await(await caches.open('handbuch-'+APP)).match('pdf/pdf.worker.min.mjs'))}catch{}
 let neu=null;try{const q=await fetch('version.json?'+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(8000)});if(q.ok)neu=await q.json()}catch{}
 if(neu)fehl=0;else if(navigator.onLine!==false&&fehl++<5){clearTimeout(nochmal);nochmal=setTimeout(pruefe,8000*fehl)}
 if(neu&&neu.app<=APP&&neu.daten===DV)await leg([['geprueft',Date.now()]]);const zul=await hol('geprueft');
 if(bereit){neuBereit(false);return}
 if(neu&&neu.app>APP){const k=await caches.keys().catch(()=>[]);if(k.includes('handbuch-'+neu.app)&&!k.includes('handbuch-'+APP)){neuBereit(false);return}navigator.serviceWorker?.getRegistration().then(x=>x?.update()).catch(()=>{});haken('lauf','Neue Version wird geholt',['Die App startet dafür gleich einmal neu.']);clearTimeout(nochmal);nochmal=setTimeout(pruefe,12000);return}
 if(fehlt.length&&!laeuft&&st?.i>=st?.n&&neu){await leg([['stand',{v:'neu',i:0,n:1}]]);laden();return}
 if(neu)await nachtrag(st);$('cb').hidden=!await hol('cpdlc');const ton=await hol('ton')===TV;
 const da=C.b.length-fehlt.filter(x=>!x.startsWith('Audio')).length;
 if(laeuft||fehlt.length||st?.v!==DV||st.i<st.n){haken('lauf','Noch nicht vollständig',[da+' von '+C.b.length+' Unterlagen sind fertig.',laeuft?'Der Rest lädt gerade.':'Mit Internet lädt der Rest weiter.']);return}
 if(!ton){haken('lauf','Korrigierter RCF-Ton fehlt noch',['Die Handbücher sind vollständig. Mit Internet lädt der Ton beim nächsten Öffnen.']);return}
 if(await hol('kartenv')!==KV){haken('lauf','Neue Schnellkarten fehlen noch',['Die Handbücher sind vollständig. Mit Internet laden die Karten beim nächsten Öffnen.']);return}
 if(!start){haken('lauf','Offline-Start wird eingerichtet',['Bitte die App einmal schließen und wieder öffnen.']);return}
 haken('gut',neu?'Alles geprüft und aktuell':'Vollständig und offline bereit',['Alle '+C.b.length+' Unterlagen sind vollständig gespeichert.','Die App startet und sucht ohne Internet.','App-Version '+APP+(neu?', das ist die neueste.':zul?', zuletzt online geprüft am '+zeit(zul)+'.':', noch nicht online geprüft.'),'Stand der Handbücher: '+C.stand+'. Neue Revisionen erkennt die App nicht.'])
 }catch(e){haken('warn','Prüfung nicht möglich',[e?.message||String(e)])}finally{prueft=false}}
// Link zur App: Fenster mit Kopieren und Teilen. Der Schlüssel kommt aus dem Gerätespeicher, nie aus dem Quelltext.
$('tb').onclick=async()=>{const s=await hol('schluessel').catch(()=>null);if(!s)return;$('lu').value=location.origin+location.pathname.replace(/index\.html$/,'')+'#'+s;$('lm').textContent='';$('ls').hidden=!navigator.share;$('ld').showModal();$('lc').focus()};
$('lc').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText($('lu').value);ok=true}catch{$('lu').focus();$('lu').setSelectionRange(0,999);try{ok=document.execCommand('copy')}catch{}}$('lm').textContent=ok?'✓ Link kopiert':'Kopieren ging nicht. Der Link ist markiert, bitte lange darauf tippen und kopieren.'};
$('ls').onclick=async()=>{try{await navigator.share({title:'Handbücher BOX',url:$('lu').value})}catch(e){if(e?.name!=='AbortError')$('lm').textContent='Teilen ging nicht. Bitte „Kopieren“ benutzen.'}};
$('lz2').onclick=()=>$('ld').close();$('ld').onclick=e=>{if(e.target===$('ld')){const b=$('ld').getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)$('ld').close()}};
// CPDLC Max Uplink Delay je FIR: sortieren nach ICAO-Code oder Name, filtern, Zeile antippen für Hinweis und Quelle.
let cs='icao';try{cs=localStorage.getItem('cs')==='name'?'name':'icao'}catch{}
async function cpdlc(){const D=await hol('cpdlc');if(!D)return;const i=cs==='icao'?0:1,w=$('cf').value.trim().toLowerCase(),nur=$('cn').checked,fest=x=>/^\d/.test(x[2])||x[2]==='leer lassen';
 const Z=D.z.filter(x=>(!nur||fest(x))&&(!w||(x[0]+' '+x[1]).toLowerCase().includes(w))).sort((a,b)=>a[i].localeCompare(b[i],'de')||a[1-i].localeCompare(b[1-i],'de'));
 for(const[b,n]of[['c1','icao'],['c2','name']])$(b).setAttribute('aria-pressed',cs===n);$('cz').textContent=Z.length+' von '+D.z.length+' Gebieten, Stand '+D.stand;
 $('cl').replaceChildren(...Z.map(x=>{const d=document.createElement('details'),s=document.createElement('summary'),e=(t,c)=>{const n=document.createElement('span');n.className=c;n.textContent=t;return n};s.append(e(x[0],'ci'),e(x[1],'cg'),e(x[2]+(/^\d/.test(x[2])&&x[4].includes('*')?' *':''),fest(x)?'cw':'cw co'));const p=document.createElement('p');p.textContent=x[3]+'. ';const q=document.createElement('small');q.textContent='Quelle: '+x[4];d.append(s,p,q);return d}));
 if(!Z.length)$('cl').textContent='Kein Gebiet gefunden.';$('ch').replaceChildren(...D.h.map(t=>{const l=document.createElement('li');l.textContent=t;return l}))}
$('cb').onclick=async()=>{await cpdlc();$('cd').showModal();$('cd').scrollTop=0;$('cx').focus()};$('cx').onclick=()=>$('cd').close();$('cf').oninput=$('cn').onchange=cpdlc;
for(const[b,n]of[['c1','icao'],['c2','name']])$(b).onclick=()=>{cs=n;try{localStorage.setItem('cs',n)}catch{}cpdlc()};
$('pn').onclick=()=>{haken('lauf','Wird geprüft',[]);pruefe()};
$('lad').onclick=laden;
$('lk').addEventListener('input',()=>{if(/#[\w-]{43}$/.test($('lk').value.trim())){$('ein').hidden=true;laden()}});
$('kop').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('kop').textContent='Kopiert'}catch{$('kop').textContent='Bitte die Adresse oben kopieren'}};

function row(t,s,go){const b=document.createElement('button');b.type='button';b.className='r';const h=document.createElement('b');h.textContent=t;const p=document.createElement('span');p.textContent=s;b.append(h,p);b.onclick=go;return b}
// Originalseite scharf zeichnen: pdf.js liest nur die nötigen Stücke aus der IndexedDB und rechnet die Schrift in Bildschirmauflösung.
const D={};let pj=null,zeichnet=null,lfd=0;
async function dok(k){const m=await hol('dok/'+k);if(!m)return null;return D[k]??=(async()=>{pj??=await import('./pdf/pdf.min.mjs');pj.GlobalWorkerOptions.workerSrc=new URL('pdf/pdf.worker.min.mjs',location.href).href;
  class Q extends pj.PDFDataRangeTransport{async requestDataRange(a,e){const z=new Uint8Array(e-a);for(let i=Math.floor(a/STK);i*STK<e;i++){const v=new Uint8Array(await hol('d/'+k+'.'+i)),o=i*STK,x=Math.max(a,o),y=Math.min(e,o+v.length);z.set(v.subarray(x-o,y-o),x-a)}this.onDataRange(a,z)}}
  for(const x of Object.keys(D))if(x!==k){D[x]?.then?.(d=>d.destroy()).catch(()=>{});delete D[x]}
  return pj.getDocument({range:new Q(m.n,null),disableAutoFetch:true,disableStream:true,rangeChunkSize:262144,standardFontDataUrl:new URL('pdf/fonts/',location.href).href,isEvalSupported:false}).promise})().catch(e=>{delete D[k];throw e})}
async function zeichne(k,n,da,bleib){const d=await dok(k);if(!d||!da())return false;const p=await d.getPage(n);if(!da())return false;const g=p.getViewport({scale:1}),b=($('bi').clientWidth||innerWidth-32)*zoom;
 // 1,4-fache Reserve, damit es auch beim Aufziehen mit zwei Fingern scharf bleibt; iPad und iPhone erlauben höchstens rund 16 Mio. Bildpunkte.
 let s=b/g.width*Math.min(3,devicePixelRatio||1)*(zoom>1?1:1.4);s=Math.min(s,Math.sqrt(15.5e6/(g.width*g.height)));const v=p.getViewport({scale:s}),c=document.createElement('canvas');c.width=Math.floor(v.width);c.height=Math.floor(v.height);c.style.width=b+'px';c.setAttribute('role','img');c.setAttribute('aria-label','Originalseite '+n);
 zeichnet?.cancel();const x=c.getContext('2d',{alpha:false});zeichnet=p.render({canvasContext:x,viewport:v});try{await zeichnet.promise}catch(e){if(e?.name==='RenderingCancelledException')return true;throw e}
 let hit=null;if(suchwort){const t=await p.getTextContent();x.save();x.globalCompositeOperation='multiply';x.fillStyle='#ffe05c';const mt=(i,z)=>{const o=t.styles[i.fontName]?.fontFamily||'sans-serif';x.font='100px '+(o==='serif'?'Times New Roman, serif':o==='monospace'?'Courier New, monospace':'Arial, Helvetica, sans-serif');return x.measureText(z).width};for(const i of t.items){const l=(i.str||'').toLowerCase();for(let j=l.indexOf(suchwort);j>=0;j=l.indexOf(suchwort,j+suchwort.length)){const g0=mt(i,i.str)||1,vo=mt(i,i.str.slice(0,j))/g0*i.width,br=mt(i,i.str.slice(j,j+suchwort.length))/g0*i.width,m=pj.Util.transform(v.transform,i.transform),w=Math.atan2(m[1],m[0]),h=Math.hypot(m[2],m[3]);x.save();x.translate(m[4],m[5]);x.rotate(w);x.fillRect(vo*s-h*.06,-h*.92,br*s+h*.12,h*1.2);x.restore();hit??=[(m[4]+vo*s)/c.width,m[5]/c.height]}}x.restore()}
 if(!da())return true;$('bi').querySelectorAll('canvas').forEach(o=>{o.width=o.height=0});const bl=document.createElement('div');bl.className='bl';bl.style.width=b+'px';bl.append(c);$('bi').replaceChildren(bl);verweise(d,p,k,n,g,bl);if(hit&&(zoom>1||!bleib)){$('bi').scrollLeft=hit[0]*b-$('bi').clientWidth/2;const oben=c.getBoundingClientRect().top+scrollY+hit[1]*c.clientHeight;if(zoom>1||oben>innerHeight*.85)scrollTo(0,Math.max(0,c.getBoundingClientRect().top+scrollY+hit[1]*c.clientHeight-innerHeight/2))}return true}
async function seite(k,n,bleib){const c=C.b.find(x=>x.k===k);n=Math.max(1,Math.min(c.n,n||1));if(!cur){her.length=0;if(schirm.length)schirm.at(-1).y=scrollY;else y=scrollY}cur=[k,n];const nr=++lfd;sichten();zeichen();merke(k,n);
 $('zu').textContent=her.length?'‹ Seite '+her.at(-1)[1]:'‹ Zurück';$('vt').textContent=dn(c)+', Seite '+n+' von '+c.n;$('sn').value=n;urls.forEach(u=>URL.revokeObjectURL(u));urls=[];if(!bleib){$('tx').textContent='';$('bi').replaceChildren();scrollTo(0,0)}
 const da=()=>nr===lfd&&!!cur;let ok=false;
 try{ok=await zeichne(k,n,da,bleib)}catch(e){console.warn(e)}
 if(!da())return;
 try{if(!ok){const b=await hol('b/'+k+'-'+n+'.webp');if(!da())return;if(b){ok=true;const u=URL.createObjectURL(new Blob([b],{type:'image/webp'}));urls.push(u);const m=new Image;m.alt='Originalseite '+n;m.style.width=zoom*100+'%';m.src=u;$('bi').replaceChildren(m)}}
  if(!bleib)$('td').open=!ok;const P=await text(k);if(da())$('tx').textContent=P[n-1]?.trim()||'Kein Text auf dieser Seite.'}catch{if(da())$('tx').textContent='Seite konnte nicht geladen werden.'}}
$('zu').onclick=async()=>{if(her.length){const[a,b,w,o]=her.pop();suchwort=w;await seite(a,b);scrollTo(0,o);return}cur=null;zeichnet?.cancel();if(!schirm.length&&!$('q').value.trim())heim();sichten();scrollTo(0,schirm.length?schirm.at(-1).y||0:y)};
$('vor').onclick=()=>seite(cur[0],cur[1]-1);$('nach').onclick=()=>seite(cur[0],cur[1]+1);$('sn').onchange=e=>seite(cur[0],+e.target.value);
// Wischen blättert. Vergrößerte Seiten verschiebt der Finger, der Bildschirmrand bleibt für die Zurück-Geste frei, zwei Finger zoomen.
let wi=null;const bi=$('bi'),lupe=()=>(window.visualViewport?.scale||1)>1.02,zug=(x,t)=>{const e=bi.firstElementChild;if(e){e.style.transition=t?'transform .18s':'none';e.style.transform=x?'translateX('+x+'px)':''}};
bi.addEventListener('touchstart',e=>{if(wi)zug(0,true);const t=e.touches[0];wi=e.touches.length===1&&zoom===1&&!lupe()&&t.clientX>22&&t.clientX<innerWidth-22?{x:t.clientX,y:t.clientY,z:Date.now(),q:null,d:0}:null},{passive:true});
bi.addEventListener('touchmove',e=>{if(!wi)return;if(e.touches.length>1){zug(0,true);wi=null;return}const t=e.touches[0],dx=t.clientX-wi.x,dy=t.clientY-wi.y;if(wi.q===null&&Math.hypot(dx,dy)>10)wi.q=Math.abs(dx)>Math.abs(dy)*1.4;if(!wi.q)return;if(e.cancelable)e.preventDefault();wi.d=dx;const c=C.b.find(x=>x.k===cur[0]),ende=dx>0?cur[1]<=1:cur[1]>=c.n;zug(ende?dx*.25:dx,false)},{passive:false});
bi.addEventListener('touchend',()=>{const w=wi;wi=null;if(!w?.q||!cur)return;const c=C.b.find(x=>x.k===cur[0]),n=cur[1]+(w.d<0?1:-1),weit=Math.abs(w.d)>Math.min(110,innerWidth*.22)||(Math.abs(w.d)>40&&Date.now()-w.z<300);if(!weit||n<1||n>c.n){zug(0,true);return}seite(cur[0],n)});
bi.addEventListener('touchcancel',()=>{if(wi)zug(0,true);wi=null});
const stufe=z=>{zoom=z;$('kl').disabled=zoom<=1;$('gr').disabled=zoom>=3;if(cur)seite(cur[0],cur[1],true)};
$('gr').onclick=()=>stufe(Math.min(3,zoom+.5));$('kl').onclick=()=>stufe(Math.max(1,zoom-.5));
let dreh;addEventListener('resize',()=>{clearTimeout(dreh);const b=innerWidth;dreh=setTimeout(()=>{if(cur&&b!==breite){breite=b;seite(cur[0],cur[1],true)}breite=b},250)});let breite=innerWidth;

// Abschnitt einer Fundstelle: letzte Kapitelüberschrift davor, auch von vorigen Seiten.
const KAP=/^((?:[A-Z]{1,3}\.)?\d{1,2}(?:\.\d{1,3}){1,5})\s+([A-ZÄÖÜ][^\n]{2,90})$/,INH=/(\s{2,}|\.{3,}|\s)[A-Z]{0,4}-?\d{1,3}(-\d{1,4})?$/,KS={};
function kapitel(k,P){if(KS[k])return KS[k];let z='';return KS[k]=P.map(p=>{const L=[],zl=p.split('\n').map(x=>x.trim());if(zl.filter(x=>KAP.test(x)&&INH.test(x)).length>4)return{v:'',L,toc:true};const v=z;let o=0;for(const x of p.split('\n')){const m=KAP.exec(x.trim());if(m){z=m[1]+' '+m[2].replace(/\s+/g,' ');L.push([o,z])}o+=x.length+1}return{v,L}})}
const teil=(t,q)=>{const f=document.createDocumentFragment(),l=t.toLowerCase();let i=0;for(let j=l.indexOf(q);j>=0;j=l.indexOf(q,j+q.length)){const m=document.createElement('mark');m.textContent=t.slice(j,j+q.length);f.append(t.slice(i,j),m);i=j+q.length}f.append(t.slice(i));return f};
// Jeder Treffer nennt zuerst Dokument und Seite, dann das Kapitel.
const dn=c=>(c.s==='Line Training'?'Line Training, ':'')+c.t;
function karte(c,h,q,lang){const b=row(h.kap||'','',()=>{suchwort=h.q;seite(c.k,h.n)}),u=document.createElement('div'),nm=document.createElement('em');u.className='dk';nm.textContent=dn(c).replace(/ \(.*\)$/,'');u.append(nm,' Seite '+h.n);if(!h.kap)b.firstChild.remove();b.prepend(u)
 const v=Math.max(0,h.i-(lang?60:90)),e=h.i+(lang?520:200);b.lastChild.append(v?'… ':'',teil(h.s.slice(v,e),h.q),e<h.s.length?' …':'');return b}
function gruppe(c,H,q,offen){const d=document.createElement('details');d.id='g-'+c.k;d.open=offen;const m=document.createElement('summary');m.textContent=dn(c)+' ('+H.length+(H.length===1?' Stelle)':' Stellen)');d.append(m);let z=0;
 const mehr=document.createElement('button');mehr.type='button';const zeig=()=>{for(const h of H.slice(z,z+60))mehr.before(karte(c,h,q));z+=60;if(z>=H.length)mehr.remove();else mehr.textContent='Weitere '+(H.length-z)+' Stellen zeigen'};
 d.append(mehr);mehr.onclick=zeig;let da=false;const los=()=>{if(d.open&&!da){da=true;zeig()}};d.addEventListener('toggle',los);los();return d}
const ueber=t=>{const h=document.createElement('h2');h.textContent=t;return h};
$('fo').onsubmit=async e=>{e.preventDefault();const q=$('q').value.trim().replace(/\s+/g,' ').toLowerCase(),g=++lauf;suchwort=q;marke();$('tr').replaceChildren();if(!q){$('st').textContent='';heim();$('bu').hidden=false;return}const genau=nurGenau;nurGenau=false;
 if(!wahl.size){$('bu').hidden=true;$('st').textContent='Kein Dokument ausgewählt. Bitte mindestens eines anhaken.';wauf(true);return}
 $('q').blur();wauf(false);$('bu').hidden=true;const ks=C.b.map(c=>c.k).filter(k=>k!=='ear').concat('ear').filter(k=>wahl.has(k)),E=[],A=[q,...genau?[]:auchSuchen(q)].map((t,i)=>({q:t,syn:i>0,re:new RegExp('(^|[^a-z0-9äöüß])'+t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+(i?'s?':'')+'(?![a-z0-9äöüß])')}));let z=0,x=0;
 for(const k of ks){const c=C.b.find(v=>v.k===k);if(!c)continue;$('st').textContent=(z?z+' Stellen bisher. ':'')+'Suche in '+c.t+' …';let P;try{P=await text(k)}catch{x++;continue}if(g!==lauf)return;const K=kapitel(k,P),H=[];
  P.forEach((p,n)=>{const l=p.toLowerCase();let s,sl;for(const{q,re,syn}of A){const roh=q.includes(' ')?null:q;if(roh&&!l.includes(roh))continue;s??=p.replace(/\s+/g,' ').trim();sl??=s.toLowerCase();let r=-1;const rx=roh?null:new RegExp(q.split(' ').map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s+'),'g');for(let i=sl.indexOf(q);i>=0;i=sl.indexOf(q,i+q.length)){r=roh?l.indexOf(roh,r+1):(rx.exec(l)?.index??-1);if(syn&&!re.test(sl.slice(Math.max(0,i-1),i+q.length+2)))continue;let kap=K[n].v;if(r>=0)for(const[o,t]of K[n].L)if(o<=r)kap=t;if(r<0&&K[n].L[0])kap=K[n].L[0][1];
    const kt=kap.toLowerCase();let w=K[n].toc?-50:0;if(re.test(kt)){w+=30;if(kt.length<q.length+45)w+=15}if(re.test(sl.slice(Math.max(0,i-1),i+q.length+1)))w+=5;else w-=60;if(/ (is|are|ist|sind|means|bedeutet|heißt|heisst|gilt|definition)\b/.test(sl.slice(i,i+q.length+60)))w+=12;H.push({n:n+1,s,i,kap,w,q})}}});
  if(H.length){z+=H.length;E.push([c,H])}}
 const f=document.createDocumentFragment(),SK=kartenZu(A.map(a=>a.q)),EI=meldungen(q),vorn=SK.vorn&&(!EI.genau||EI.genau.endsWith(' '+SK.vorn)),lern=C.b.filter(c=>/Lernblatt|Line Training/.test(c.s)).map(c=>c.k),top=[];
 for(const[c,H]of E){const bon=KERN.includes(c.k)?14:lern.includes(c.k)?10:c.k==='ear'?-6:0,ge=new Set;for(const h of [...H].sort((a,b)=>b.w-a.w||a.n-b.n)){if(h.w<0||ge.size>=3)break;const id=h.kap||h.n;if(ge.has(id))continue;ge.add(id);top.push([h.w+bon-ge.size*6,c,h])}}
 top.sort((a,b)=>b[0]-a[0]);if(z||SK.length||EI.t.length)suchMerken($('q').value.trim());
 if(A.length>1)$('tr').append(auchZeile(A));if(!vorn)$('tr').append(...EI.t);if(SK.length)$('tr').append(ueber('Schnellkarten'),...SK);if(vorn)$('tr').append(...EI.t);if(!z&&!EI.t.length)$('tr').append(...meintest(q));
 if(z){if(z>4||E.length>1){f.append(ueber('Das Wichtigste'),...top.slice(0,8).map(t=>karte(t[1],t[2],q,true)))}
  f.append(ueber('Alle Textstellen'),...E.map(([c,H],i)=>gruppe(c,H,q,z<=60||(E.length===1))));
  const ol=document.createElement('ol');ol.className='qv';for(const[c,H]of E){const li=document.createElement('li'),b=document.createElement('b');b.textContent=dn(c)+(c.r?', '+c.r:'');li.append(b);const M=new Map;for(const h of H){if(!M.has(h.n))M.set(h.n,h)}
   const kp=[...new Set([...M.values()].map(h=>h.kap).filter(Boolean).map(t=>t.split(' ')[0]))];if(kp.length){const p=document.createElement('div');p.textContent='Abschnitte: '+kp.slice(0,30).join(', ')+(kp.length>30?' und '+(kp.length-30)+' weitere':'');li.append(p)}
   const p=document.createElement('div');p.className='sz';p.append('Seiten in '+dn(c)+': ');[...M.keys()].slice(0,80).forEach(n=>{const a=document.createElement('button');a.type='button';a.textContent='S. '+n;a.setAttribute('aria-label',dn(c)+' Seite '+n);a.onclick=()=>{suchwort=M.get(n).q;seite(c.k,n)};p.append(a)});if(M.size>80)p.append(' und '+(M.size-80)+' weitere');li.append(p);ol.append(li)}
  f.append(ueber('Quellenverzeichnis'),ol);if(EI.genau){const w=document.createElement('details'),u=document.createElement('summary');w.id='rest';u.textContent='Alle anderen Textstellen ('+z+')';w.append(u,f);$('tr').append(w)}else $('tr').append(f)}
 $('st').textContent=EI.genau?EI.genau+' gefunden':!z&&EI.t.length?'Passende Meldungen im QRH und FCOM':(z?z+' Textstellen in '+E.length+(E.length===1?' Unterlage':' Unterlagen'):'Nichts gefunden'+(wahl.size<C.b.length?' in den ausgewählten Dokumenten':''))+(x?'. '+x+' Unterlagen konnten nicht gelesen werden.':'.');EI.zeig()};
// Auswahl der Dokumente: Haken je Unterlage oder Gruppe, bleibt gespeichert. Ohne gespeicherte Auswahl gilt alles.
let wahl=new Set(),wneu=false;
const grp=c=>KERN.includes(c.k)?'Haupthandbücher':c.s==='Line Training'?'Line Training':c.s==='Lernblatt'?'Lernblätter':'Weitere Unterlagen';
function wauf(an){const war=!$('wp').hidden;$('wp').hidden=!an;$('wo').setAttribute('aria-expanded',an);if(war&&!an&&wneu){wneu=false;return true}return false}
function wzeig(){const a=C.b.filter(c=>wahl.has(c.k)),n=a.length;$('wt').textContent=n===C.b.length?'Suche in allen '+n+' Unterlagen':!n?'Kein Dokument ausgewählt':n===KERN.length&&a.every(c=>KERN.includes(c.k))?'Suche in den Haupthandbüchern':n<4?'Suche in '+a.map(dn).join(', '):'Suche in '+n+' von '+C.b.length+' Unterlagen';
 for(const i of $('wl').querySelectorAll('input')){if(i.dataset.k)i.checked=wahl.has(i.dataset.k);else{const g=C.b.filter(c=>grp(c)===i.dataset.g),m=g.filter(c=>wahl.has(c.k)).length;i.checked=m===g.length;i.indeterminate=m>0&&m<g.length}}}
function wsetz(s){wahl=s;wneu=true;try{if(s.size===C.b.length)localStorage.removeItem('wahl');else localStorage.setItem('wahl',JSON.stringify([...s]))}catch{}wzeig()}
function wbau(){let a=null;try{a=JSON.parse(localStorage.getItem('wahl'))}catch{}const alle=C.b.map(c=>c.k);wahl=new Set(Array.isArray(a)?a.filter(k=>alle.includes(k)):alle);if(!wahl.size)wahl=new Set(alle);
 const z=(t,k,g)=>{const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';if(k)i.dataset.k=k;else{i.dataset.g=g;l.className='wg'}l.append(i,t);i.onchange=()=>{const s=new Set(wahl);for(const x of k?[k]:C.b.filter(c=>grp(c)===g).map(c=>c.k))i.checked?s.add(x):s.delete(x);wsetz(s)};return l};
 $('wl').replaceChildren(...['Haupthandbücher','Weitere Unterlagen','Line Training','Lernblätter'].flatMap(g=>[z(g,'',g),...C.b.filter(c=>grp(c)===g).map(c=>z(c.t,c.k))]));wzeig()}
const wzu=()=>{if(wauf(false)&&$('q').value.trim())$('fo').requestSubmit()};
$('wo').onclick=()=>$('wp').hidden?wauf(true):wzu();$('wf').onclick=wzu;$('wa').onclick=()=>wsetz(new Set(C.b.map(c=>c.k)));$('wk').onclick=()=>wsetz(new Set(KERN));$('wn').onclick=()=>wsetz(new Set());
$('xq').onclick=()=>{$('q').value='';$('fo').requestSubmit();$('q').focus()};
$('q').addEventListener('input',()=>{if(!$('q').value)$('fo').requestSubmit()});

async function start(){C=await hol('katalog');const st=await hol('stand'),da=!!C;$('leer').hidden=da;$('fo').hidden=$('li').hidden=!da;
 if(!da){const app=navigator.standalone||matchMedia('(display-mode:standalone)').matches,ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  $('ios').hidden=app||!ios;$('lad').hidden=!app&&ios;$('st').textContent='';if(app||!ios)laden();return}
 await zeigen();weiter()}
// Baut die Oberfläche auf. nurStatus: nach dem Laden nur die Statuszeile, damit eine offene Suche stehen bleibt.
async function zeigen(nurStatus){const st=await hol('stand'),voll=st&&st.i>=st.n;if(nurStatus){return}
 C=await hol('katalog');$('leer').hidden=true;$('fo').hidden=$('li').hidden=false;
 wbau();
 KA=await hol('karten')||null;$('tr').replaceChildren();$('bu').hidden=false;heim();
 au.forEach(u=>URL.revokeObjectURL(u));au=[];$('au').replaceChildren();
 for(const a of C.a){const d=document.createElement('div'),b=document.createElement('button');b.type='button';b.className='r';b.textContent='▶ '+a.t;b.onclick=async()=>{const m=[];for(let i=0;i<a.p;i++)m.push(await hol('a/'+a.f+'.'+i));if(m.some(x=>!x)){b.textContent=a.t+' (lädt noch)';setTimeout(()=>b.textContent='▶ '+a.t,2500);return}const u=URL.createObjectURL(new Blob(m,{type:'audio/mpeg'}));au.push(u);const p=document.createElement('audio');p.controls=true;p.src=u;p.setAttribute('aria-label',a.t);const t=document.createElement('div');t.textContent=a.t;d.replaceChildren(t,p);p.play().catch(()=>{})};d.append(b);$('au').append(d)}
 $('fuss').textContent='Stand der Kopie: '+C.stand+'. Verbindlich sind die aktuell gültigen Handbücher. Seitenzahlen sind PDF-Seiten.';$('st').textContent=''}
