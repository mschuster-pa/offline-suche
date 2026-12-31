'use strict';
// Startseite, Gebiete mit Schnellkarten (Normal/Notfall), Favoriten, Notizen, Verlauf, Inhaltsverzeichnis, Quiz, Nachtmodus, gleichbedeutende Suchbegriffe.
// Karten und Verzeichnisse liegen verschlüsselt im Netz und danach in der IndexedDB. Favoriten, Notizen und Verlauf bleiben nur auf diesem Gerät (localStorage).
const KV='2026-12-31c';let KA=null,TOC=null,nurGenau=false;const schirm=[];
const ls=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v));return true}catch{return v===undefined?null:false}};
const el=(t,c,...k)=>{const e=document.createElement(t);if(c)e.className=c;e.append(...k);return e};
const trenn=s=>s.replaceAll('/','/\u200B').replace('Mindestausrüstung','Mindest\u00ADausrüstung').replace('Triebwerksausfall','Triebwerks\u00ADausfall').replace('Systembeschreibung','System\u00ADbeschreibung').replace('Routenänderung','Routen\u00ADänderung');
const knopf=(t,c,go)=>{const b=el('button',c,t);b.type='button';b.onclick=go;return b};
const fett=s=>{const f=document.createDocumentFragment();s.split('**').forEach((t,i)=>{if(t)f.append(i%2?el('b','',t):t)});return f};
const doc=k=>C.b.find(c=>c.k===k),lies=(k,n)=>{suchwort='';seite(k,n)};
async function kartenHolen(){try{if(await hol('kartenv')===KV)return;const g=async u=>JSON.parse(await new Response(new Blob([await stueck(u+'?'+KV)]).stream().pipeThrough(new DecompressionStream('gzip'))).text()),k=await g('q/karten.bin'),t=await g('q/toc.bin');if(k.v!==KV||t.v!==KV)throw Error('noch alter Stand');
 await leg([['karten',k],['toc',t.t],['kartenv',KV]]);KA=k;TOC=t.t;if(!cur&&!schirm.length&&!$('q').value.trim())heim()}catch(e){console.warn(e)}}

// Ansichten: Startseite/Suche (li) < Schirm-Stapel (ku) < Handbuchseite (v). Zurück geht immer genau einen Schritt.
function sichten(){const v=!!cur,s=schirm.length>0,x=v||s;$('v').hidden=!v;$('ku').hidden=v||!s;$('kopf').hidden=$('st').hidden=$('li').hidden=x;$('pz').hidden=x||!$('pt').textContent;marke()}
function male(){const s=schirm.at(-1);$('ki').replaceChildren();$('ku').className='';$('ks').hidden=$('kn').hidden=true;s.f()}
function oeffne(f){if(schirm.length)schirm.at(-1).y=scrollY;else y=scrollY;schirm.push({f,y:0});male();sichten();scrollTo(0,0)}
function zurueck(){schirm.pop();const s=schirm.at(-1);if(s)male();else if(!$('q').value.trim())heim();sichten();scrollTo(0,s?s.y||0:y)}
$('kz').onclick=zurueck;$('kh').onclick=()=>{schirm.length=0;tab='';offen='';if($('q').value){$('q').value='';$('fo').requestSubmit()}else heim();sichten();scrollTo(0,0)};
const titel=t=>{$('kt').textContent=t};

// Startseite: Sofort, Strecke, Werkzeuge, Handbücher. Alles in festen Spalten.
const kachel=(t,s,c,go)=>{const b=knopf('',c,go);b.append(el('b','',t),...s?[el('span','',s)]:[]);return b};
// Startseite nach dem Muster des QRH: vier farbige Reiter, darunter eine Liste. iPhone: antippen klappt die Kernschritte auf.
// Breiter Bildschirm: Suche, Reiter und Liste bleiben links stehen, die Karte ist rechts offen.
const breit=matchMedia('(min-width:900px)'),L1=el('div','t-not'),REITER=[['not','Notfall'],['flug','Flug'],['weg','Strecke'],['buch','Bücher']];let tab='',offen='',phase=-1;
function frei(){if(cur){cur=null;zeichnet?.cancel()}schirm.length=0}
const nimm=(i,go)=>()=>{if(breit.matches)frei();const n=schirm.length;go();if(schirm.length>n)schirm.at(-1).id=i;marke()};
function marke(){const i=schirm.at(-1)?.id||'';for(const b of L1.querySelectorAll('.zl'))b.toggleAttribute('aria-current',breit.matches&&!!i&&b.dataset.i===i);const s=!!C&&!tab&&!schirm.length&&!cur&&!$('q').value.trim(),k=document.body.classList;L1.hidden=breit.matches&&s;k.toggle('ruhig',s);leiste(s);k.toggle('alle',/ allen /.test($('wt').textContent))}
const reihe=(i,t,s,go)=>{const b=knopf('','zl',nimm(i,go));b.dataset.i=i;b.append(el('b','',trenn(t).replace('L, R','L,\u00a0R')),el('span','',s));return b};
const kreihe=(i,w)=>i==='cpdlc'?reihe(i,'CPDLC-Zeiten',w||'Uplink Delay',zeigCpdlc):i==='brief'?reihe(i,'Briefing',w,briefStart):reihe(i,KA.k[i].t,w||KA.k[i].s,()=>karteAuf(i));
// Aufklappen: Die angetippte Zeile bleibt, wo der Finger war. Passt der Inhalt darunter nicht ganz ins Bild, rückt ihr Anfang nach oben.
function halte(kopf,block,vor){const sb=kopf.closest('#sb'),roll=d=>{if(Math.abs(d)>1)sb?sb.scrollTop+=d:scrollBy({top:d,behavior:'instant'})};roll(kopf.getBoundingClientRect().top-vor);if(!block)return;
 const n=kopf.closest('#ku')?.querySelector('.nav'),l=$('lb'),o=(n?n.getBoundingClientRect().bottom:0)+8,u=(!sb&&l.offsetHeight?l.getBoundingClientRect().top:innerHeight)-8,r=block.getBoundingClientRect();
 if(r.height>u-o||r.top<o)roll(r.top-o);else if(r.bottom>u)roll(r.bottom-u)}
function falt([i,w]){const x=KA.k[i];if(breit.matches||!x.kern)return kreihe(i,w);
 const an=offen===i,b=reihe(i,x.t,w,()=>{const vor=b.getBoundingClientRect().top;offen=an?'':i;liste();const f=L1.querySelector('.fa'),k=[...L1.querySelectorAll('.zl')].find(x=>x.dataset.i===i);if(k)halte(k,an?null:f,vor)});b.setAttribute('aria-expanded',an);if(!an)return b;
 return el('div','fa',b,kern(x),knopf('Ganze Karte','',()=>karteAuf(i,true)))}
// Neutraler Start: vier ruhige Felder und das zuletzt Benutzte, nichts ist vorgeöffnet
const FELD={not:['Was ist passiert?','M12 3l10 18H2zM12 10v5M12 18v.1'],flug:['Vom Briefing bis zur Landung','M10 5h10M10 12h10M10 19h10M4 5h1M4 12h1M4 19h1'],weg:['Pazifik, Atlantik, L888, P500','M4 19C4 9 20 15 20 5M4 19v.1M16 5h4v4'],buch:['Nachlesen und lernen','M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14']};
function neutral(){const nur=breit.matches&&tab,zl=(ls('zuletzt')||[]).filter(x=>doc(x[0])).slice(0,4);return[...nur?[el('p','wl','Links ein Thema antippen.')]:[el('div','nt',...REITER.map(([id,t])=>{const b=knopf('','n-'+id,()=>{tab=id;offen='';phase=-1;heim();scrollTo(0,0)}),s=el('i','');s.innerHTML='<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+FELD[id][1]+'"/></svg>';b.append(s,el('div','lab',el('b','',t),el('span','',FELD[id][0])));return b}))],...zl.length?[ueber('Zuletzt gelesen'),el('div','zz',...zl.map(([k,n])=>reihe('',dn(doc(k)).replace(/ \(.*\)$/,''),'Seite '+n,()=>lies(k,n))))]:[]]}
function liste(){L1.className='t-'+(tab||'leer');const K=!breit.matches?[el('h2','tabt',REITER.find(r=>r[0]===tab)?.[1]||'')]:[el('div','rt4',...REITER.map(([id,t])=>{const b=knopf(t,'x-'+id,()=>{tab=tab===id&&!breit.matches?'':id;offen='';phase=-1;if(!cur&&!schirm.length&&!$('q').value.trim()){heim();if(!tab)scrollTo(0,0);return}if(!breit.matches&&L1.getBoundingClientRect().top<0)L1.scrollIntoView();liste();$('ah').hidden=true});b.setAttribute('aria-pressed',tab===id);return b}))];
 const G=(t,...R)=>K.push(ueber(t),el('div','zz',...R));
 if(!tab){}
 else if(tab!=='buch'&&!KA)K.push(el('p','leise','Die Karten laden mit Internet automatisch.'));
 else if(tab==='not'){if(KA.ei?.ua)G('QRH-Checklisten',...qrhGruppe());for(const[t,I]of KA.nf)G(t,...I.map(falt))}
 else if(tab==='flug')K.push(el('div','fp',...KA.ph.map(([t,s,L],i)=>{const an=phase===i,b=knopf('','fk',()=>{const vor=b.getBoundingClientRect().top;phase=an?-1:i;liste();const e=L1.querySelectorAll('.fk')[i];halte(e,an?null:e.parentElement,vor);e.focus({preventScroll:true})});b.append(el('i','',String(i+1)),el('b','',t),el('span','',s));b.setAttribute('aria-expanded',an);return el('section',an?'an':'',b,...an?[el('div','fi1',...L.flatMap(([u,I])=>[...u?[el('h4','',u)]:[],...I.map(([j,w])=>kreihe(j,w))]))]:[])})));
 else if(tab==='weg'){K.push(el('div','st',...KA.g.map(g=>el('div','sz1',el('div','sn',el('b','',g.t),el('span','',g.s)),knopf('Ablauf','ok',nimm(g.id,()=>gebiet(g.id,false))),knopf('Notfall','not',nimm(g.id,()=>gebiet(g.id,true)))))));G('Funk auf der Strecke',kreihe('sp-tiba','Afghanistan: Call zum Ablesen, 125,2'),kreihe('cpdlc','Welcher Uplink Delay in welcher FIR?'))}
 else{G('Handbücher',...KERN.map(k=>reihe('b:'+k,doc(k).t.replace(' Manual',''),{oma:'Verfahren, Regeln',fcom1:'Normal, Limits',fcom2:'Systeme',fctm:'Training',qrh:'Checklisten',afm:'Flight Manual',sep:'Safety'}[k]||doc(k).s,()=>buch(k))),reihe('weitere','Weitere',C.b.length-KERN.length+' Unterlagen',()=>oeffne(weitere)));
  const z=n=>n?n+' gespeichert':'noch leer';G('Lernen',reihe('memory','Memory Items','Alle auf einen Blick',memory),kreihe('mi-limits','Die #-Limits aus dem QRH'),...KA?[reihe('quiz','Quiz',KA.quiz.length+' Fragen',()=>oeffne(quiz))]:[],...C.a?.length?[reihe('ton','Anhören',C.a.length+' Aufnahmen',()=>{frei();if($('q').value){$('q').value='';$('fo').requestSubmit()}sichten();$('ah').hidden=false;$('ah').open=true;$('ah').scrollIntoView()})]:[]);G('Eigenes',reihe('fav','Favoriten',z((ls('fav')||[]).length),()=>oeffne(favoriten)),reihe('notiz','Notizen',z(Object.keys(ls('notiz')||{}).length),()=>oeffne(notizen)));
  const su=ls('such')||[],se=(ls('zuletzt')||[]).filter(x=>doc(x[0]));
  if(su.length||se.length)K.push(ueber('Zuletzt'),el('div','ch',...su.map(t=>knopf('„'+t+'“','',()=>{$('q').value=t;$('fo').requestSubmit()})),...se.map(([k,n])=>knopf(dn(doc(k)).replace(/ \(.*\)$/,'')+', S. '+n,'',nimm('',()=>lies(k,n))))))}
 L1.replaceChildren(...K);marke()}
// Leiste unten (Handy): Start und die vier Bereiche, von überall ein Tipp
const LEI=[['','Start','M3 11l9-8 9 8M6 9.5V20h4.5v-6h3v6H18V9.5'],...REITER.map(([i,t])=>[i,t,FELD[i][1]])];
function leiste(s){const n=$('lb');n.hidden=!C||!!cur||breit.matches;if(!n.firstChild)n.append(...LEI.map(([i,t,p])=>{const b=knopf('',i?'x-'+i:'x-start',()=>{if($('q').value){$('q').value='';lauf++;suchwort='';$('tr').replaceChildren();$('st').textContent='';$('bu').hidden=false}frei();tab=i;offen='';phase=-1;heim();sichten();scrollTo(0,0)});b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+p+'"/></svg>';b.append(t);return b}));
 n.childNodes.forEach((b,j)=>b.setAttribute('aria-pressed',LEI[j][0]===tab&&(!!tab||s)));
 const d=document.documentElement.classList.contains('nacht');document.querySelector('meta[name=theme-color]').content=s?(d?'#0d1015':'#0a5fa8'):d?'#0b0f15':'#e6edf5'}
function heim(){if(!C)return;document.body.classList.remove('sucht');liste();$('ah').hidden=true;
 $('bu').replaceChildren(...breit.matches||!tab?neutral():[L1])}
// Kopf und Liste wandern beim Drehen zwischen Seitenleiste und Startseite
function platz(){if(breit.matches)$('sb').append($('kopf'),L1);else document.querySelector('main').before($('kopf'));if(C){if(!cur&&!schirm.length&&!$('q').value.trim())heim();else liste()}}
new MutationObserver(marke).observe($('wt'),{childList:true,characterData:true,subtree:true});$('q').addEventListener('focus',()=>document.body.classList.add('sucht'));breit.addEventListener('change',platz);document.querySelector('.kz h1').onclick=()=>{frei();tab='';offen='';if($('q').value){$('q').value='';$('fo').requestSubmit()}else heim();sichten();scrollTo(0,0)};document.addEventListener('submit',e=>{if(e.target.id==='fo'&&(cur||schirm.length)){frei();sichten()}},true);
function weitere(){titel('Weitere Unterlagen');for(const g of['Weitere Unterlagen','Line Training','Lernblätter'])$('ki').append(el('h3','',g==='Weitere Unterlagen'?'Nachschlagen':g),...C.b.filter(c=>grp(c)===g).map(c=>row(c.t,(c.s&&c.s!==g&&c.s!=='Lernblatt'?c.s+', ':'')+c.n+(c.n>1?' Seiten':' Seite'),()=>buch(c.k))))}
const zeigCpdlc=()=>$('cb').click();
// Liste: links der Name, rechts der kurze Hinweis, immer eine Spalte
const zeileK=(i,not)=>{const cp=i==='cpdlc',x=cp?{t:'CPDLC-Zeiten',s:'Max Uplink Delay je FIR'}:KA.k[i],b=knopf('','lz',cp?zeigCpdlc:()=>karteAuf(i,not));b.append(el('b','',trenn(x.t)),el('span','',x.s));return b};
// Kernschritte einer Notfallkarte, nummeriert und groß
const kern=x=>el('ol','kern',...x.kern.map(z=>el('li','',el('span','',fett(z)))));
// Übersicht: jedes Thema mit Auslöser und Kernschritten, Antippen öffnet die ganze Karte
function memory(){oeffne(()=>{titel('Memory Items und Manöver');$('ku').className='rot breit';$('ki').append(...KA.m.flatMap(([t,L])=>[el('h3','',t),L.every(i=>KA.k[i].kern)?el('div','mk',...L.map(i=>{const x=KA.k[i],b=knopf('','',()=>karteAuf(i,true));b.append(el('b','',x.t),el('span','',x.s),kern(x));return b})):el('div','li1',...L.map(i=>zeileK(i,true)))]))})}

// Gebiet: Normal ist ein Ablauf vom Boden bis zum Exit Point, eine Phase ist offen. Notfall ist eine Liste nach Dringlichkeit.
function gebiet(id,not){const zst={not};oeffne(()=>{const g=KA.g.find(x=>x.id===id);titel(g.t);$('ku').className=zst.not?'rot':'gruen';
 const um=(t,n,c)=>{const b=knopf(t,c,()=>{zst.not=n;male();scrollTo(0,0)});b.setAttribute('aria-pressed',zst.not===n);return b};
 $('ki').append(el('div','um',um('Ablauf',false,'ok'),um('Notfall',true,'not')));
 if(zst.not){$('ki').append(...g.e.flatMap(([t,L])=>[el('h3','',t),el('div','li1',...L.map(i=>zeileK(i,true)))]));return}
 // offene Phase merken, nach 12 Stunden beginnt der nächste Flug wieder am Boden
 const P=(ls('phase')||{})[id],n=g.p.length,auf1=P&&Date.now()-P[1]<432e5?Math.min(P[0],n-1):0,setz=i=>{const Q=ls('phase')||{};Q[id]=[i,Date.now()];ls('phase',Q)};
 $('ki').append(el('div','ab1',...g.p.map((p,i)=>{const s=el('section','ph'+(i===auf1?' an':'')),kopf=knopf('','pk',()=>{const zu=s.classList.contains('an');zeig(zu?-1:i,false,i)}),in1=el('div','pi',zeilen(p.i));kopf.append(el('i','',String(i+1)),el('b','',p.z));
  if(p.d.length)in1.append(el('p','leise mehr','Einzelheiten'),el('div','li1',...p.d.map(d=>zeileK(d,false))));if(i<n-1)in1.append(knopf('Weiter: '+g.p[i+1].z,'wt',()=>zeig(i+1,true)));s.append(kopf,in1);kopf.setAttribute('aria-expanded',i===auf1);return s})));
 function zeig(i,rolle,t=i){const k=document.querySelectorAll('.pk')[t],vor=k.getBoundingClientRect().top;[...document.querySelectorAll('.ph')].forEach((s,j)=>{s.classList.toggle('an',j===i);s.firstChild.setAttribute('aria-expanded',j===i)});if(i>=0)setz(i);const s=k.parentElement;halte(k,i>=0?s:null,vor);if(rolle){const o=document.querySelector('#ku .nav').getBoundingClientRect().bottom+8;scrollBy({top:s.getBoundingClientRect().top-o,behavior:'instant'})}}})}
// Zeilen im Checklistenstil "Punkt|Aktion", sonst als Satz
// =… ist eine Antwort auf eine Frage. Die Farbe folgt der Bedeutung: grün geht, gelb anders machen, rot Stopp, blau neutral. > ist eine kleine Zeile
// Verweis ins Handbuch direkt am Punkt: öffnet die Originalseite und markiert dort die Stelle
const beleg=Z=>el('div','bq',...Z.map(([k,n,h])=>{const t=(dn(doc(k)).replace(/ \(.*\)$/,'').replace(/^Line Training, (Teil [^:]*):.*/,'Line Training, $1'))+', S. '+n,b=knopf(t+' ›','',()=>{suchwort=h||'';seite(k,n)});b.setAttribute('aria-label','Im Handbuch zeigen: '+t);return b}));
const zeilen=L=>el('div','ckz',...L.map(z=>{const[a,b,w,q]=z.split('|'),g=[...w?[el('em','gr',fett('('+w+')'))]:[],...q?[beleg(q.split(';').map(s=>{const[k,n,h]=s.split(':');return[k,+n,h]}))]:[]];if(a[0]==='='){const w=a.at(-1),[c,z]={'+':['ja','✓'],'~':['gelb','!'],'!':['ne','✕']}[w]||['wa','›'],i=el('i','',z);i.setAttribute('aria-hidden','true');return el('div','an2 '+c+(a.length>7?' lg':''),i,el('b','',a.slice(1,/[+~!=]$/.test(a)?-1:undefined)),el('span','',fett(b)))}if(a[0]==='>')return el('div','kl',el('span','',a.slice(1)),el('b','',b));return b?el('div','',el('span','',fett(a)),el('b','',fett(b)),...g):el('p',w?'mg':'',el('span','',fett(a)),...g)}));
const gname=i=>KA.g.find(g=>i.startsWith(g.id+'-'))?.t||'',SCHRITT=/^(Sofort|Sinken|Drift Down einleiten|Checkliste|So geht es|1\. Zur|2\. Höhe kann nicht)/;
// Inhalt einer Karte: Funkspruch zum Ablesen, Hinweise, Blöcke. Wird auch oben in den Suchtreffern gezeigt.
function inhalt(x){const vor=x.w.filter(w=>w.startsWith('QRH')),nach=x.w.filter(w=>!vor.includes(w));
 return[...x.kern&&x.b.length>1?[el('section','kb',el('h3','',x.s),kern(x))]:[],...vor.map(w=>el('p','ach',w)),...x.r?[funk(x)]:[],...x.b.map(([t,L],i)=>el('section','ab'+(t==='Nicht vergessen'?' nv':'')+(t[0]==='?'?' fr':'')+(x.a&&i&&/^\??\d|^\?/.test(t)?' pf':''),el('h3','',t.replace(/^\?/,'')),x.a&&t!=='Nicht vergessen'||L.some(z=>z.includes('|'))?zeilen(L):el(SCHRITT.test(t)&&L.length>1?'ol':'ul','',...L.map(z=>el('li','',fett(z)))),...x.z?.[i]?[beleg(x.z[i])]:[])),...nach.map(w=>el('p','ach',fett(w)))]}
function karteAuf(i,not){if(!KA?.k[i])return;not??=i.startsWith('mi-')&&i!=='mi-limits'||(!i.startsWith('sp-')&&KA.g.some(g=>g.e.some(x=>x[1].includes(i))&&!g.n.includes(i)));if(i.startsWith('sp-'))not=false;oeffne(()=>{schirm.at(-1).id=i;const x=KA.k[i],n=gname(i);titel((n?n+': ':'')+x.t);$('ku').className=not?'rot':'gruen';knopfe('karte:'+i,x.t+(n?' '+n:''));
 $('ki').append(el('div','z2',...inhalt(x)),...x.v?[el('h3','qu','Passt dazu'),el('div','li1',...x.v.map(j=>zeileK(j)))]:[],
  el('h3','qu','Im Handbuch nachlesen'),el('div','ql',...x.q.map(([k,s,t])=>{const b=knopf('','',()=>lies(k,s));b.append(el('b','',t),el('span','',dn(doc(k)).replace(/ \(.*\)$/,'')+', Seite '+s));return b})),el('p','leise','Kurzfassung, Stand '+KA.stand+'. Verbindlich sind die gültigen Handbücher und Karten.'));const m=(ls('notiz')||{})['karte:'+i];if(m)$('ki').prepend(el('p','nz',m))})}
// Funkspruch zum Ablesen: Felder ausfüllen, der Text darunter ändert sich mit. Ziffern stehen einzeln. Eingaben gelten 24 Stunden.
function funk(x){const F=Object.values(x.f)[0],d=ls('funk'),W=d&&Date.now()-d.t<864e5?d.w:{},I={},sp=el('div','fs'),merk=()=>{ls('funk',{w:W,t:Date.now()});zeig()};
 const wert=(k)=>{const v=(W[k]||'').trim().toUpperCase();if(!v)return el('mark','lu2',KA.fl[k][0]);return el('b','',v.replace(/([A-ZÄÖÜ])(?=\d)|(\d)(?=[\dA-ZÄÖÜ])/g,c=>c+'\u00A0'))};
 const zeig=()=>sp.replaceChildren(...x.r.map(([t,s])=>{const p=el('p','fu');s.split(/(\{\w+\})/).forEach(z=>{const m=/^\{(\w+)\}$/.exec(z);p.append(m?wert(m[1]):z)});return el('section','ab',el('h3','',t),p)}));
 const feld=k=>{const[t,b,a]=KA.fl[k];let i;if(Array.isArray(a)){i=el('select','');i.append(el('option','','–'),...a.map(o=>el('option','',o)));i.firstChild.value='';i.value=W[k]||''}else{i=el('input','');i.type='text';i.placeholder='z. B. '+b;if(a==='n')i.inputMode='numeric';i.autocomplete='off';i.autocapitalize='characters';i.spellcheck=false;i.value=W[k]||''}I[k]=i;i.oninput=()=>{W[k]=a==='n'?i.value.replace(/[^0-9]/g,''):i.value;merk()};return el('label','',el('span','',t),i)};
 const setz=(k,v)=>{W[k]=v;I[k].value=v},kn=[];if(I&&F.includes('t1'))kn.push(knopf('Uhrzeit jetzt (UTC)','',()=>{setz('t1',new Date().toISOString().slice(11,16).replace(':',''));merk()}),knopf('Nächster Punkt erreicht','',()=>{setz('pos',W.nxt||'');setz('t1',W.t2||'');setz('nxt','');setz('t2','');merk();I.nxt.focus()}));
 kn.push(knopf('Alles leeren','',()=>{for(const k of F)setz(k,'');merk()}));const g=el('div','ff',...F.map(feld));zeig();return el('div','fw',g,el('div','wz',...kn),sp)}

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

// Vorschläge beim Tippen: Schnellkarten, gleichbedeutende Begriffe, Wörter aus den Handbüchern, Kapitel
let vt=0;const vzu=()=>{$('vl').hidden=true;$('q').setAttribute('aria-expanded','false')};
async function vorschlag(){const g=++vt,q=$('q').value.trim().replace(/\s+/g,' ').toLowerCase();if(q.length<2||!KA){vzu();return}TOC??=await hol('toc');if(g!==vt)return;
 const A=[],da=new Set,am=(t,x)=>{const i=t.indexOf(x);return i===0||(i>0&&/[^a-zäöüß0-9]/.test(t[i-1]))},put=(t,s,go,c)=>{const k=c+t.toLowerCase().replace(/[\s-]/g,'');if(A.length>=8||da.has(k))return;da.add(k);A.push([t,s,go])},such=t=>()=>{$('q').value=t;$('fo').requestSubmit()};
 const W=q.split(' '),K=Object.values(KA.k).map(x=>{const n=gname(x.id),t=((n?n+' ':'')+x.t+' '+x.s).toLowerCase();return[x,n,W.every(w=>am(t,w))?(/^(sp|mi)-/.test(x.id)?0:am(x.t.toLowerCase(),q)?1:2):W.every(w=>am(x.kw,w))?(x.id.startsWith('sp-')?.5:3):9]}).filter(x=>x[2]<9).sort((a,b)=>a[2]-b[2]);
 for(const m of meldVor(q))put(m.t,(m.e?'EICAS-Meldung':'Checkliste')+(m.l?', QRH '+m.l:''),such(m.t),'e');
 for(const[x,n]of K.slice(0,3))put((n?n+': ':'')+x.t,'Schnellkarte',()=>{vzu();$('q').blur();karteAuf(x.id)},'k');
 const l=W.at(-1),vor=q.slice(0,q.length-l.length);let z=0;if(vor)for(const G of KA.syn)for(const t of G)if(t.startsWith(q)&&z<2){z++;put(t,'Suchen',such(t),'s')}
 if(!vor){for(const G of KA.syn)for(const t of G)if(t.startsWith(q)&&z<2){z++;put(t[0].toUpperCase()+t.slice(1),'Suchen',such(t),'s')}z=0;for(const w of KA.woerter)if(w.toLowerCase().startsWith(q)&&z<3){z++;put(w,'Suchen',such(w),'s')}}
 z=0;for(const k of[...KERN,...Object.keys(TOC||{}).filter(k=>!KERN.includes(k))]){let j=0;for(const[,t,n]of TOC?.[k]||[]){if(z>=4||j>=2)break;if(t.length<70&&am(t.toLowerCase(),q)){z++;j++;put(t.replace(/^[A-Z]*\.?[\d.]+\s+/,''),dn(doc(k)).replace(/ \(.*\)$/,'')+', S. '+n,()=>{vzu();$('q').blur();lies(k,n)},k+n)}}}
 if(!A.length){vzu();return}
 $('vl').replaceChildren(...A.map(([t,s,go])=>{const b=knopf('','',()=>{vzu();go()});b.append(el('span','',t),el('small','',s));return b}));$('vl').hidden=false;$('q').setAttribute('aria-expanded','true')}
$('q').addEventListener('input',vorschlag);$('q').addEventListener('focus',vorschlag);$('q').addEventListener('keydown',e=>{if(e.key==='Escape')vzu()});$('fo').addEventListener('submit',()=>{vt++;vzu()});document.addEventListener('pointerdown',e=>{if(!$('fo').contains(e.target))vzu()});

// Suche: gleichbedeutende Begriffe, passende Schnellkarten, Vorschläge bei Tippfehlern
function auchSuchen(q){const G=(KA?.syn||[]).filter(g=>g.includes(q)),A=[...new Set(G.flat())].filter(t=>t!==q&&!t.includes(q)&&!q.includes(t));return A.filter(t=>!A.some(u=>u!==t&&t.includes(u)))}
function auchZeile(A){return el('p','auch','Auch gesucht: '+A.slice(1).map(a=>a.q).join(', ')+'. ',knopf('Nur „'+A[0].q+'“','kl',()=>{nurGenau=true;$('fo').requestSubmit()}))}
// Beste Karte steht ganz oben und offen in den Treffern, weitere als Zeilen darunter
function kartenZu(Q){if(!KA)return[];const wort=(t,q)=>new RegExp('(^|[^a-z0-9äöüß])'+q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^a-z0-9äöüß])').test(t),K=[];
 for(const x of Object.values(KA.k)){const t=x.t.toLowerCase(),a=(x.t+' '+x.s+' '+x.kw+' '+gname(x.id)).toLowerCase();let p=99;Q.forEach((q,i)=>{if(q.length<3)return;const n=(x.kw.includes('|'+q+'|')?0:wort(t,q)?1:wort(x.kw,q)?3:q.split(' ').every(w=>a.includes(w))?6:99)+(i?2:0);p=Math.min(p,n)});if(p<99)K.push([p+(x.id.startsWith('sp-')?0:x.id.startsWith('mi-')?.3:.6),x])}
 K.sort((a,b)=>a[0]-b[0]);if(!K.length)return[];const[p,b]=K[0],A=[];let R=K.map(x=>x[1]);
 if(p<4&&!gname(b.id)){R=R.slice(1);A.push(el('div','tk',el('h3','tt',b.t),...inhalt(b),knopf('Karte mit Quellen öffnen','big',()=>karteAuf(b.id))))}
 const Z=[...A,...R.slice(0,7).map(x=>row((gname(x.id)?gname(x.id)+': ':'')+x.t,x.s,()=>karteAuf(x.id)))];Z.vorn=p<2&&A.length>0?b.t:'';return Z}
function abstand(a,b,max){if(Math.abs(a.length-b.length)>max)return 9;let v=Array.from({length:b.length+1},(_,i)=>i),vv;for(let i=1;i<=a.length;i++){const n=[i];let k=i;for(let j=1;j<=b.length;j++){n[j]=Math.min(v[j]+1,n[j-1]+1,v[j-1]+(a[i-1]!==b[j-1]));if(vv&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])n[j]=Math.min(n[j],vv[j-2]+1);k=Math.min(k,n[j])}if(k>max)return 9;vv=v;v=n}return v[b.length]}
let WS=null;function meintest(q){if(!WS||WS.n!==Object.keys(T).length){const M=new Map;for(const P of Object.values(T))for(const p of P)for(const w of p.toLowerCase().match(/[a-zäöüß][a-zäöüß0-9-]{3,}/g)||[])M.set(w,(M.get(w)||0)+1);for(const g of KA?.syn||[])for(const t of g)if(!t.includes(' '))M.set(t,(M.get(t)||0)+50);WS={n:Object.keys(T).length,M}}
 const W=q.split(' ').map(w=>{if(w.length<4||WS.M.has(w))return[w];const max=w.length<7?1:2;return[...WS.M].filter(x=>x[1]>2).map(([t,n])=>[t,abstand(w,t,max),n]).filter(x=>x[1]<=max).sort((a,b)=>a[1]-b[1]||b[2]-a[2]).slice(0,3).map(x=>x[0])});if(W.some(x=>!x.length))return[];
 const V=W.length===1?W[0]:[W.map(x=>x[0]).join(' ')];if(V.every(v=>v===q))return[];return[el('p','','Meintest du:'),el('div','ch',...V.map(t=>knopf(t,'',()=>{$('q').value=t;$('fo').requestSubmit()})))]}

// Quiz: 10 zufällige Fragen, nach jeder Antwort Erklärung und Handbuchseite
const misch=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function quiz(){titel('Quiz');$('ki').append(el('p','leise','10 Fragen, nach jeder Antwort siehst du die Erklärung und die Handbuchseite.'),el('div','th',...[['','Gemischt'],['pac','Pazifik'],['nat','Atlantik'],['l888','L888 und P500'],['sfo','SFO und Notfall'],['mem','Memory Items'],['spk','Spickzettel']].map(([id,t])=>{const Q=KA.quiz.filter(q=>!id||q[0]===id),b=knopf('','',()=>runde(misch(Q).slice(0,10),t)),r=(ls('quiz')||{})[t];b.append(el('b','',t),el('span','',Q.length+' Fragen'+(r?', zuletzt '+r:'')));return b})))}
function runde(Q,t){const s={i:0,r:0,f:[],w:null,m:Q.map(q=>misch(q[2]))};oeffne(()=>{titel('Quiz: '+t);const K=$('ki');
 if(s.i>=Q.length){const e=s.r+' von '+Q.length;if(!s.fertig){s.fertig=true;const R=ls('quiz')||{};R[t]=e;ls('quiz',R)}K.append(el('p','gross',e+' richtig'),el('div','wz',...s.f.length?[knopf('Falsche wiederholen','',()=>{schirm.pop();runde(misch(s.f),t)})]:[],knopf('Neue Runde','',()=>{const id={Pazifik:'pac',Atlantik:'nat','L888 und P500':'l888','SFO und Notfall':'sfo','Memory Items':'mem','Spickzettel':'spk'}[t];schirm.pop();runde(misch(KA.quiz.filter(q=>!id||q[0]===id)).slice(0,10),t)}),knopf('Fertig','',zurueck)));return}
 const q=Q[s.i],R=q[2][0];K.append(el('p','leise','Frage '+(s.i+1)+' von '+Q.length),el('p','frage',q[1]),el('div','aw',...s.m[s.i].map(a=>{const b=knopf(a,s.w===null?'':a===R?'ri':a===s.w?'fa':'',()=>{if(s.w!==null)return;s.w=a;if(a===R)s.r++;else s.f.push(q);male();$('qw')?.scrollIntoView({block:'nearest'})});b.disabled=s.w!==null&&a!==R&&a!==s.w;return b})));
 if(s.w!==null){const w=knopf(s.i+1<Q.length?'Nächste Frage':'Ergebnis','big',()=>{s.i++;s.w=null;male();scrollTo(0,0)});w.id='qw';K.append(el('p','erk',el('b','',s.w===R?'Richtig. ':'Leider falsch. '),(s.w===R?'':'Richtig ist: '+R+'. ')+q[3]),el('div','wz',knopf(dn(doc(q[4]))+', Seite '+q[5],'',()=>lies(q[4],q[5]))),w)}})}

// Nachtmodus: dunkle Oberfläche und umgekehrte Handbuchseiten
// Hell oder dunkel: ohne Wahl wie das Gerät, nach dem Antippen immer das Gegenteil von dem, was man gerade sieht
const sysDunkel=matchMedia('(prefers-color-scheme:dark)'),SONNE='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>',MOND=$('nb').innerHTML;
function nacht(){const m=ls('modus'),an=m?m==='dunkel':sysDunkel.matches,c=document.documentElement.classList;c.toggle('nacht',an);c.toggle('tag',!an);for(const i of['nb','kb','vb']){$(i).innerHTML=an?SONNE:MOND;$(i).setAttribute('aria-label',an?'Hell schalten':'Dunkel schalten');$(i).removeAttribute('aria-pressed')}}
for(const i of['nb','kb','vb'])$(i).onclick=()=>{ls('modus',document.documentElement.classList.contains('nacht')?'hell':'dunkel');nacht()};if(ls('nacht')&&!ls('modus'))ls('modus','dunkel');ls('nacht',false);sysDunkel.addEventListener('change',nacht);nacht();

// Nach unten ziehen aktualisiert: prüft die Version, holt Fehlendes und startet bei neuer Version neu. Das Rädchen dreht sich, bis alles fertig ist.
let zi=null,ziehLauf=false,ziehUhr=0;const ZW=80;
function radStand(d){const r=$('rad');r.hidden=false;r.className=d>=ZW?'da':'';r.style.transform='translate(-50%,'+Math.min(d,ZW+24)*.7+'px)';$('rr').style.transform='rotate('+d*3+'deg)';$('rt').textContent=d>=ZW?'Loslassen':'Zum Aktualisieren ziehen'}
function radText(t,c){const r=$('rad');r.hidden=false;r.className=c;r.style.transform='translate(-50%,64px)';$('rr').style.transform='';$('rt').textContent=t}
const radWeg=()=>{$('rad').hidden=true};
async function aktualisiere(){if(ziehLauf)return;ziehLauf=true;clearTimeout(ziehUhr);radText('Wird aktualisiert …','dreht');const p=ms=>new Promise(o=>setTimeout(o,ms)),an=Date.now();let t='',c='gut';
 try{while(prueft)await p(100);const v=await fetch('version.json?'+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(8000)}).then(r=>r.ok?r.json():null).catch(()=>null);
  if(v&&v.app>APP){radText('Neue Version wird geladen …','dreht');const g=await navigator.serviceWorker?.getRegistration();for(let i=0;i<90;i++){if(i%10===0)g?.update().catch(()=>{});const k=await caches.keys();if(k.includes('handbuch-'+v.app)&&!k.includes('handbuch-'+APP)){await p(300);neustart();return}await p(1000)}t='Neue Version ist noch nicht bereit. Bitte später noch einmal.';c='warn'}
  else{await pruefe();if(laeuft){t='Handbücher laden noch, siehe Startseite';c='warn'}else if(!v){t='Kein Internet. Version '+APP+' läuft offline.';c='warn'}else if($('pz').className==='gut')t='Aktuell, Version '+APP;else{t=$('pt').textContent;c='warn'}}
 }catch{t='Aktualisieren ging nicht. Bitte noch einmal.';c='warn'}
 await p(Math.max(0,700-(Date.now()-an)));ziehLauf=false;radText(t,c);ziehUhr=setTimeout(radWeg,c==='gut'?1800:3500)}
addEventListener('touchstart',e=>{zi=null;if(ziehLauf||!C||e.touches.length!==1||scrollY>0||document.querySelector('dialog[open]')||e.target.closest?.('#wp,#vl,input,textarea,audio')||(e.target.closest?.('#sb')&&$('sb').scrollTop>0)||(cur&&(zoom!==1||lupe())))return;const t=e.touches[0];zi={x:t.clientX,y:t.clientY,q:null,d:0}},{passive:true});
addEventListener('touchmove',e=>{if(!zi)return;const t=e.touches[0],dx=t.clientX-zi.x,dy=t.clientY-zi.y;if(e.touches.length>1||(zi.q===null&&(dy<-4||Math.abs(dx)>Math.max(8,dy)))){if(zi.q)radWeg();zi=null;return}if(dy>0&&dy>Math.abs(dx)&&e.cancelable)e.preventDefault();if(zi.q===null){if(dy<12)return;zi.q=true;clearTimeout(ziehUhr)}zi.d=Math.max(0,(dy-12)*.6);radStand(zi.d)},{passive:false});
addEventListener('touchend',()=>{const z=zi;zi=null;if(!z?.q)return;if(z.d>=ZW)aktualisiere();else radWeg()});addEventListener('touchcancel',()=>{if(zi?.q)radWeg();zi=null});

// Neue Version starten: sofort, wenn nur Startseite, Liste oder Suche offen ist, sonst beim nächsten Zurückkommen in die App oder per Knopf.
// Suche, Karte und Handbuchseite sind nach dem Neustart wieder da.
let bereit=false;
const wiederher=()=>{const i=schirm.at(-1)?.id;return!schirm.length||(!!KA?.k[i]&&!KA.k[i].f)||!!KA?.g.some(g=>g.id===i)||/^(ua|qa|az|memory)$/.test(i||'')};
function neustart(){try{sessionStorage.setItem('weiter',JSON.stringify({q:$('q').value,s:!$('st').hidden&&!!$('tr').childElementCount||!!cur||!!schirm.length,tab,cur,w:suchwort,id:schirm.at(-1)?.id||'',y:scrollY,z:Date.now()}))}catch{}location.reload()}
const tippt=()=>/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'')||!!document.querySelector('dialog[open]');
function neuBereit(zurueck){bereit=true;$('nv').hidden=false;haken('lauf','Neue Version ist geladen',['Tippe auf „Jetzt starten“. Du landest wieder an derselben Stelle.']);
 let vor=0;try{vor=+sessionStorage.getItem('neustart')||0}catch{}if(Date.now()-vor<60000)return;// nie im Kreis neu starten
 if(!tippt()&&!laeuft&&wiederher()&&(zurueck||(!cur&&!schirm.length))){try{sessionStorage.setItem('neustart',Date.now())}catch{}neustart()}}
$('nv').onclick=()=>{$('nv').textContent='Startet …';neustart()};
document.addEventListener('visibilitychange',()=>{if(bereit&&document.visibilityState==='visible')neuBereit(true)});
function weiterDa(){let m=null;try{m=JSON.parse(sessionStorage.getItem('weiter'));sessionStorage.removeItem('weiter')}catch{}if(!m||!C||Date.now()-m.z>60000)return;
 tab=m.tab||'';heim();if(m.q){$('q').value=m.q;if(m.s)$('fo').requestSubmit()}
 if(m.id&&KA){tab=m.tab;if(KA.k[m.id])karteAuf(m.id);else if(KA.g.some(g=>g.id===m.id))gebiet(m.id,false);else({ua:()=>unann(),qa:()=>quickAction(),az:()=>eicasAZ(),memory:()=>memory()})[m.id]?.();if(schirm.length)schirm.at(-1).id=m.id;marke()}
 if(m.cur){suchwort=m.w||'';seite(m.cur[0],m.cur[1])}else if(m.y)setTimeout(()=>scrollTo(0,m.y),m.q?900:60)}
platz();(async()=>{try{db=await auf();await start();weiterDa()}catch(e){$('st').textContent='Der Speicher dieses Geräts ist nicht verfügbar. Bitte nicht im privaten Modus öffnen.'}
 if('serviceWorker'in navigator){let alt=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!alt&&!ziehLauf){alt=true;pruefe();return}if(ziehLauf)neustart();else neuBereit(false)});navigator.serviceWorker.register('sw.js').catch(()=>{})}})();
