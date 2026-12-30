'use strict';
// Startseite, Gebiete mit Schnellkarten (Normal/Notfall), Favoriten, Notizen, Verlauf, Inhaltsverzeichnis, Quiz, Nachtmodus, gleichbedeutende Suchbegriffe.
// Karten und Verzeichnisse liegen verschlüsselt im Netz und danach in der IndexedDB. Favoriten, Notizen und Verlauf bleiben nur auf diesem Gerät (localStorage).
const KV='2026-12-30a';let KA=null,TOC=null,nurGenau=false;const schirm=[];
const ls=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v));return true}catch{return v===undefined?null:false}};
const el=(t,c,...k)=>{const e=document.createElement(t);if(c)e.className=c;e.append(...k);return e};
const trenn=s=>s.replace('Mindestausrüstung','Mindest\u00ADausrüstung').replace('Triebwerksausfall','Triebwerks\u00ADausfall').replace('Systembeschreibung','System\u00ADbeschreibung').replace('Routenänderung','Routen\u00ADänderung');
const knopf=(t,c,go)=>{const b=el('button',c,t);b.type='button';b.onclick=go;return b};
const fett=s=>{const f=document.createDocumentFragment();s.split('**').forEach((t,i)=>{if(t)f.append(i%2?el('b','',t):t)});return f};
const doc=k=>C.b.find(c=>c.k===k),lies=(k,n)=>{suchwort='';seite(k,n)};
async function kartenHolen(){try{if(await hol('kartenv')===KV)return;const g=async u=>JSON.parse(await new Response(new Blob([await stueck(u+'?'+KV)]).stream().pipeThrough(new DecompressionStream('gzip'))).text()),k=await g('q/karten.bin'),t=await g('q/toc.bin');if(k.v!==KV||t.v!==KV)throw Error('noch alter Stand');
 await leg([['karten',k],['toc',t.t],['kartenv',KV]]);KA=k;TOC=t.t;if(!cur&&!schirm.length&&!$('q').value.trim())heim()}catch(e){console.warn(e)}}

// Ansichten: Startseite/Suche (li) < Schirm-Stapel (ku) < Handbuchseite (v). Zurück geht immer genau einen Schritt.
function sichten(){const v=!!cur,s=schirm.length>0,x=v||s;$('v').hidden=!v;$('ku').hidden=v||!s;$('kopf').hidden=$('st').hidden=$('li').hidden=x;$('pz').hidden=x||!$('pt').textContent}
function male(){const s=schirm.at(-1);$('ki').replaceChildren();$('ku').className='';$('ks').hidden=$('kn').hidden=true;s.f()}
function oeffne(f){if(schirm.length)schirm.at(-1).y=scrollY;else y=scrollY;schirm.push({f,y:0});male();sichten();scrollTo(0,0)}
function zurueck(){schirm.pop();const s=schirm.at(-1);if(s)male();else if(!$('q').value.trim())heim();sichten();scrollTo(0,s?s.y||0:y)}
$('kz').onclick=zurueck;$('kh').onclick=()=>{schirm.length=0;if($('q').value){$('q').value='';$('fo').requestSubmit()}else heim();sichten();scrollTo(0,0)};
const titel=t=>{$('kt').textContent=t};

// Startseite
function heim(){if(!C)return;const K=[];
 if(KA){K.push(ueber('Im Flug'),el('div','gb',...KA.g.map(g=>el('div','geb',el('div','gt',el('b','',g.t),el('span','',g.s)),el('div','gk',knopf('Normal','ok',()=>gebiet(g.id,false)),knopf('Notfall','not',()=>gebiet(g.id,true)))))))}
 else K.push(el('p','leise','Die Schnellkarten für Pazifik, Atlantik und L888 laden mit Internet automatisch.'));
 const fav=ls('fav')||[],no=Object.keys(ls('notiz')||{});
 K.push(el('div','wz',knopf('★ Favoriten'+(fav.length?' ('+fav.length+')':''),'',()=>oeffne(favoriten)),knopf('✎ Notizen'+(no.length?' ('+no.length+')':''),'',()=>oeffne(notizen)),...KA?[knopf('Quiz','',()=>oeffne(quiz))]:[],knopf('CPDLC-Zeiten','',zeigCpdlc)));
 const su=ls('such')||[],se=(ls('zuletzt')||[]).filter(x=>doc(x[0]));
 if(su.length||se.length){K.push(ueber('Zuletzt'),el('div','ch',...su.map(t=>knopf('🔍 '+t,'',()=>{$('q').value=t;$('fo').requestSubmit()})),...se.map(([k,n])=>knopf(dn(doc(k)).replace(/ \(.*\)$/,'')+', S. '+n,'',()=>lies(k,n)))))}
 K.push(ueber('Haupthandbücher'),el('div','hb',...KERN.map(k=>{const c=doc(k),b=knopf('','',()=>buch(k));b.append(el('b','',c.t),el('span','',trenn(c.s)));return b})));
 for(const g of['Weitere Unterlagen','Line Training','Lernblätter']){const d=el('details','',el('summary','',g));d.append(...C.b.filter(c=>grp(c)===g).map(c=>row(c.t,(c.s&&c.s!==g?c.s+', ':'')+c.n+(c.n>1?' Seiten':' Seite'),()=>buch(c.k))));K.push(d)}
 $('bu').replaceChildren(...K)}
const zeigCpdlc=()=>$('cb').click();

// Gebiet: oben groß umschalten zwischen Normal und Notfall, darunter die Themen
function gebiet(id,not){const zst={not};oeffne(function f(){const g=KA.g.find(x=>x.id===id);titel(g.t);$('ku').className=zst.not?'rot':'gruen';
 const um=(t,n,c)=>{const b=knopf(t,c,()=>{zst.not=n;male();scrollTo(0,0)});b.setAttribute('aria-pressed',zst.not===n);return b};
 $('ki').append(el('div','um',um('Normal',false,'ok'),um('Notfall',true,'not')),el('div','th',...g[zst.not?'e':'n'].map(i=>{const x=KA.k[i],b=knopf('','',()=>karteAuf(i,zst.not));b.append(el('b','',trenn(x.t)),el('span','',x.s));return b}),...zst.not?[]:[(()=>{const b=knopf('','',zeigCpdlc);b.append(el('b','',"CPDLC-Zeiten"),el('span','','Max Uplink Delay je FIR'));return b})()]))})}
const gname=i=>KA.g.find(g=>i.startsWith(g.id+'-'))?.t||'',SCHRITT=/^(Sofort|Sinken|Drift Down einleiten|Checkliste|So geht es|1\. |2\. Höhe kann nicht)/;
function karteAuf(i,not){if(!KA?.k[i])return;not??=KA.g.some(g=>g.e.includes(i)&&!g.n.includes(i));oeffne(()=>{const x=KA.k[i],n=gname(i);titel((n?n+': ':'')+x.t);$('ku').className=not?'rot':'gruen';knopfe('karte:'+i,x.t+(n?' '+n:''));
 const vor=x.w.filter(w=>w.startsWith('QRH')),nach=x.w.filter(w=>!vor.includes(w));
 $('ki').append(...vor.map(w=>el('p','ach',w)),...x.b.map(([t,L])=>el('section','ab',el('h3','',t),el(SCHRITT.test(t)&&L.length>1?'ol':'ul','',...L.map(z=>el('li','',fett(z)))))),...nach.map(w=>el('p','ach',fett(w))),
  el('h3','qu','Im Handbuch nachlesen'),el('div','ql',...x.q.map(([k,s,t])=>{const b=knopf('','',()=>lies(k,s));b.append(el('b','',t),el('span','',dn(doc(k))+', Seite '+s));return b})),el('p','leise','Kurzfassung, Stand '+KA.stand+'. Verbindlich sind die gültigen Handbücher und Karten.'));const m=(ls('notiz')||{})['karte:'+i];if(m)$('ki').prepend(el('p','nz',m))})}

// Stern und Notiz für Seiten und Karten. Schlüssel: "<handbuch>:<seite>" oder "karte:<id>"
let ziel=null;
function zeich(s,n,key){const f=(ls('fav')||[]).some(x=>x.z===key),m=!!(ls('notiz')||{})[key];s.textContent=f?'★':'☆';s.setAttribute('aria-pressed',f);s.setAttribute('aria-label',f?'Aus Favoriten entfernen':'Als Favorit merken');n.classList.toggle('an',m);n.setAttribute('aria-label',m?'Notiz lesen und ändern':'Notiz schreiben')}
function knopfe(key,name){$('ks').hidden=$('kn').hidden=false;zeich($('ks'),$('kn'),key);$('ks').onclick=()=>stern(key,name);$('kn').onclick=()=>notiz(key)}
const zeichen=()=>{if(!cur)return;const k=cur[0]+':'+cur[1];zeich($('vs'),$('vn'),k);const m=(ls('notiz')||{})[k];$('vz').hidden=!m;$('vz').textContent=m||''};
const neuZ=()=>{if(cur)zeichen();else if(schirm.length)male()};
function stern(key,name){const F=ls('fav')||[],i=F.findIndex(x=>x.z===key);if(i>=0){F.splice(i,1);ls('fav',F);neuZ();return}ziel={key};$('fn').value=name;$('fd').showModal();$('fn').select()}
$('vs').onclick=async()=>{const[k,n]=cur;let t='';try{const K=kapitel(k,await text(k))[n-1];t=K.L[0]?.[1]||K.v}catch{}stern(k+':'+n,dn(doc(k)).replace(/ \(.*\)$/,'')+' S. '+n+(t?', '+t.replace(/^\S+ /,''):''))};
$('ff').onsubmit=()=>{const t=$('fn').value.trim();if(t){const F=ls('fav')||[],i=F.findIndex(x=>x.z===ziel.key);if(i>=0)F[i].t=t;else F.push({z:ziel.key,t});if(!ls('fav',F))alert('Der Speicher des Geräts ist voll.')}neuZ()};$('fa').onclick=()=>$('fd').close();
function notiz(key){ziel={key};$('nt').value=(ls('notiz')||{})[key]||'';$('nd').showModal();$('nt').focus()}
$('vn').onclick=()=>notiz(cur[0]+':'+cur[1]);
$('nf').onsubmit=()=>{const N=ls('notiz')||{},t=$('nt').value.trim();if(t)N[ziel.key]=t;else delete N[ziel.key];if(!ls('notiz',N))alert('Der Speicher des Geräts ist voll.');neuZ()};$('na').onclick=()=>$('nd').close();
const gehe=key=>{const[a,b]=key.split(':');a==='karte'?karteAuf(b):lies(a,+b)},wo=key=>{const[a,b]=key.split(':');return a==='karte'?'Schnellkarte '+(gname(b)||''):doc(a)?dn(doc(a))+', Seite '+b:'Nicht mehr vorhanden'};
function favoriten(){titel('Favoriten');const F=ls('fav')||[];if(!F.length){$('ki').append(el('p','leise','Noch keine Favoriten. Öffne eine Handbuchseite oder Schnellkarte und tippe oben auf ☆.'));return}
 $('ki').append(...F.map(x=>el('div','fz',row(x.t,wo(x.z),()=>gehe(x.z)),knopf('Umbenennen','kl',()=>{ziel={key:x.z};$('fn').value=x.t;$('fd').showModal();$('fn').select()}),knopf('Entfernen','kl',()=>stern(x.z)))))}
function notizen(){titel('Notizen');const N=Object.entries(ls('notiz')||{});if(!N.length){$('ki').append(el('p','leise','Noch keine Notizen. Öffne eine Handbuchseite oder Schnellkarte und tippe oben auf ✎.'));return}
 $('ki').append(el('p','leise','Notizen und Favoriten liegen nur auf diesem Gerät.'),...N.map(([k,t])=>row(t.length>160?t.slice(0,160)+' …':t,wo(k),()=>gehe(k))))}

// Verlauf
let mt;function merke(k,n){clearTimeout(mt);const L=ls('lese')||{};L[k]=n;ls('lese',L);mt=setTimeout(()=>{ls('zuletzt',[[k,n],...(ls('zuletzt')||[]).filter(x=>x[0]!==k)].slice(0,5))},1500)}
const suchMerken=t=>{if(t)ls('such',[t,...(ls('such')||[]).filter(x=>x.toLowerCase()!==t.toLowerCase())].slice(0,5))};

// Inhaltsverzeichnis: aus dem PDF, sonst aus den erkannten Überschriften
function buch(k){const c=doc(k);oeffne(()=>{titel(dn(c));const l=(ls('lese')||{})[k],kasten=el('div','');$('ki').append(el('div','wz',knopf('Von Anfang an','',()=>lies(k,1)),...l>1?[knopf('Weiter auf Seite '+l,'',()=>lies(k,l))]:[]),kasten);
 (async()=>{TOC??=await hol('toc');let V=TOC?.[k];if(!V){V=[];let z='';try{const P=await text(k);kapitel(k,P).forEach((s,i)=>{for(const[,t]of s.L)if(t!==z){z=t;V.push([1,t,i+1])}})}catch{}}
  if(!V.length){kasten.append(el('p','leise','Für diese Unterlage gibt es kein Inhaltsverzeichnis.'));return}
  const f=el('input','fi');f.type='search';f.placeholder='Kapitel suchen';f.setAttribute('aria-label','Kapitel suchen');f.autocomplete='off';const L=el('div','');kasten.append(f,L);
  const z=x=>{const b=knopf('','iv',()=>lies(k,x[2]));b.append(el('span','',x[1]),el('small','','S. '+x[2]));return b};
  // Baum erst beim Aufklappen bauen, die EASA-Regeln haben fast 4000 Einträge
  const baum=(a,e,ziel)=>{for(let i=a;i<e;){let j=i+1;while(j<e&&V[j][0]>V[i][0])j++;if(j===i+1)ziel.append(z(V[i]));else{const d=el('details','iw',el('summary','',V[i][1])),x=i,y=j;let da=false;d.ontoggle=()=>{if(d.open&&!da){da=true;d.append(z([0,'Kapitelanfang',V[x][2]]));baum(x+1,y,d)}};ziel.append(d)}i=j}};
  const zeig=()=>{const w=f.value.trim().toLowerCase();L.replaceChildren();if(!w){baum(0,V.length,L);return}const T=V.filter(x=>x[1].toLowerCase().includes(w));L.append(...T.slice(0,150).map(z));if(!T.length)L.append(el('p','leise','Kein Kapitel gefunden.'));if(T.length>150)L.append(el('p','leise','Noch '+(T.length-150)+' weitere. Bitte genauer eingeben.'))};f.oninput=zeig;zeig()})()})}

// Suche: gleichbedeutende Begriffe, passende Schnellkarten, Vorschläge bei Tippfehlern
function auchSuchen(q){const G=(KA?.syn||[]).filter(g=>g.includes(q)),A=[...new Set(G.flat())].filter(t=>t!==q&&!t.includes(q)&&!q.includes(t));return A.filter(t=>!A.some(u=>u!==t&&t.includes(u)))}
function auchZeile(A){return el('p','auch','Auch gesucht: '+A.slice(1).map(a=>a.q).join(', ')+'. ',knopf('Nur „'+A[0].q+'“','kl',()=>{nurGenau=true;$('fo').requestSubmit()}))}
function kartenZu(Q){if(!KA)return[];const t=x=>(x.t+' '+x.s+' '+x.kw+' '+gname(x.id)).toLowerCase();return Object.values(KA.k).filter(x=>Q.some(q=>q.length>2&&q.split(' ').every(w=>t(x).includes(w)))).slice(0,8).map(x=>row((gname(x.id)?gname(x.id)+': ':'')+x.t,x.s,()=>karteAuf(x.id)))}
function abstand(a,b,max){if(Math.abs(a.length-b.length)>max)return 9;let v=Array.from({length:b.length+1},(_,i)=>i),vv;for(let i=1;i<=a.length;i++){const n=[i];let k=i;for(let j=1;j<=b.length;j++){n[j]=Math.min(v[j]+1,n[j-1]+1,v[j-1]+(a[i-1]!==b[j-1]));if(vv&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])n[j]=Math.min(n[j],vv[j-2]+1);k=Math.min(k,n[j])}if(k>max)return 9;vv=v;v=n}return v[b.length]}
let WS=null;function meintest(q){if(!WS||WS.n!==Object.keys(T).length){const M=new Map;for(const P of Object.values(T))for(const p of P)for(const w of p.toLowerCase().match(/[a-zäöüß][a-zäöüß0-9-]{3,}/g)||[])M.set(w,(M.get(w)||0)+1);for(const g of KA?.syn||[])for(const t of g)if(!t.includes(' '))M.set(t,(M.get(t)||0)+50);WS={n:Object.keys(T).length,M}}
 const W=q.split(' ').map(w=>{if(w.length<4||WS.M.has(w))return[w];const max=w.length<7?1:2;return[...WS.M].filter(x=>x[1]>2).map(([t,n])=>[t,abstand(w,t,max),n]).filter(x=>x[1]<=max).sort((a,b)=>a[1]-b[1]||b[2]-a[2]).slice(0,3).map(x=>x[0])});if(W.some(x=>!x.length))return[];
 const V=W.length===1?W[0]:[W.map(x=>x[0]).join(' ')];if(V.every(v=>v===q))return[];return[el('p','','Meintest du:'),el('div','ch',...V.map(t=>knopf(t,'',()=>{$('q').value=t;$('fo').requestSubmit()})))]}

// Quiz: 10 zufällige Fragen, nach jeder Antwort Erklärung und Handbuchseite
const misch=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function quiz(){titel('Quiz');$('ki').append(el('p','leise','10 Fragen, nach jeder Antwort siehst du die Erklärung und die Handbuchseite.'),el('div','th',...[['','Gemischt'],['pac','Pazifik'],['nat','Atlantik'],['l888','L888 und P500'],['sfo','SFO und Notfall']].map(([id,t])=>{const Q=KA.quiz.filter(q=>!id||q[0]===id),b=knopf('','',()=>runde(misch(Q).slice(0,10),t)),r=(ls('quiz')||{})[t];b.append(el('b','',t),el('span','',Q.length+' Fragen'+(r?', zuletzt '+r:'')));return b})))}
function runde(Q,t){const s={i:0,r:0,f:[],w:null,m:Q.map(q=>misch(q[2]))};oeffne(()=>{titel('Quiz: '+t);const K=$('ki');
 if(s.i>=Q.length){const e=s.r+' von '+Q.length;if(!s.fertig){s.fertig=true;const R=ls('quiz')||{};R[t]=e;ls('quiz',R)}K.append(el('p','gross',e+' richtig'),el('div','wz',...s.f.length?[knopf('Falsche wiederholen','',()=>{schirm.pop();runde(misch(s.f),t)})]:[],knopf('Neue Runde','',()=>{const id={Pazifik:'pac',Atlantik:'nat','L888 und P500':'l888','SFO und Notfall':'sfo'}[t];schirm.pop();runde(misch(KA.quiz.filter(q=>!id||q[0]===id)).slice(0,10),t)}),knopf('Fertig','',zurueck)));return}
 const q=Q[s.i],R=q[2][0];K.append(el('p','leise','Frage '+(s.i+1)+' von '+Q.length),el('p','frage',q[1]),el('div','aw',...s.m[s.i].map(a=>{const b=knopf(a,s.w===null?'':a===R?'ri':a===s.w?'fa':'',()=>{if(s.w!==null)return;s.w=a;if(a===R)s.r++;else s.f.push(q);male();$('qw')?.scrollIntoView({block:'nearest'})});b.disabled=s.w!==null&&a!==R&&a!==s.w;return b})));
 if(s.w!==null){const w=knopf(s.i+1<Q.length?'Nächste Frage':'Ergebnis','big',()=>{s.i++;s.w=null;male();scrollTo(0,0)});w.id='qw';K.append(el('p','erk',el('b','',s.w===R?'Richtig. ':'Leider falsch. '),(s.w===R?'':'Richtig ist: '+R+'. ')+q[3]),el('div','wz',knopf(dn(doc(q[4]))+', Seite '+q[5],'',()=>lies(q[4],q[5]))),w)}})}

// Nachtmodus: dunkle Oberfläche und umgekehrte Handbuchseiten
function nacht(an){document.documentElement.classList.toggle('nacht',an);for(const i of['nb','kb','vb'])$(i).setAttribute('aria-pressed',an)}
for(const i of['nb','kb','vb'])$(i).onclick=()=>{const an=!document.documentElement.classList.contains('nacht');ls('nacht',an);nacht(an)};nacht(!!ls('nacht'));

(async()=>{try{db=await auf();await start()}catch(e){$('st').textContent='Der Speicher dieses Geräts ist nicht verfügbar. Bitte nicht im privaten Modus öffnen.'}
 if('serviceWorker'in navigator){const alt=navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!alt){pruefe();return}if(!cur&&!schirm.length&&!$('q').value&&!$('lk').value)location.reload();else haken('lauf','Neue Version ist bereit',['Sie startet, wenn du die App das nächste Mal öffnest.'])});navigator.serviceWorker.register('sw.js').catch(()=>{})}})();
