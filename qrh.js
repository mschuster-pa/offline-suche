'use strict';
// EICAS-Meldungen und QRH-Checklisten in der Suche erkennen, Verweise auf den Originalseiten antippbar machen.
// Das Verzeichnis selbst (KA.ei) kommt verschlüsselt mit den Schnellkarten.
const her=[];// Weg zurück nach einem Sprung: [Unterlage, Seite, Markierung, Rollhöhe]
const springe=(k,n,w)=>{if(cur)her.push([cur[0],cur[1],suchwort,scrollY]);suchwort=w;zoom=1;$('kl').disabled=true;$('gr').disabled=false;seite(k,n)};
const VERW=/^(?:(?:NNC|PI|MAN|OI|CI|IAG|TOC|UA|NC|EVAC|FEOG|LEP)[ -]*)?[\d.]*\d*-?\d+$/;
async function verweise(d,p,k,n,g,bl){try{
 const[A,t]=await Promise.all([p.getAnnotations(),p.getTextContent()]);if(!bl.isConnected)return;
 // Textstücke in Seitenkoordinaten, damit die Seitenzahl rechts in der Zeile mit zum Verweis gehört
 const I=t.items.filter(i=>i.str?.trim()).map(i=>{const m=pj.Util.transform(g.transform,i.transform),h=Math.hypot(m[2],m[3]);return{x:m[4],w:i.width,o:m[5]-h*.8,u:m[5]+h*.2,s:i.str.trim()}}),L=[];
 for(const a of A){if(a.subtype!=='Link'||!a.dest)continue;const r=g.convertToViewportRectangle(a.rect),x0=Math.min(r[0],r[2]),x1=Math.max(r[0],r[2]),o=Math.min(r[1],r[3]),u=Math.max(r[1],r[3]),z=JSON.stringify(a.dest);
  const v=L.find(l=>l.z===z&&Math.min(l.u,u)-Math.max(l.o,o)>Math.min(l.u-l.o,u-o)*.5&&x0-l.x1<g.width*.6);if(v){v.x0=Math.min(v.x0,x0);v.x1=Math.max(v.x1,x1);v.o=Math.min(v.o,o);v.u=Math.max(v.u,u)}else L.push({x0,x1,o,u,z,d:a.dest})}
 for(const l of L){const M=I.filter(i=>{const m=(i.o+i.u)/2;return m>l.o&&m<l.u});l.s=M.filter(i=>i.x+i.w>l.x0+1&&i.x<l.x1-1).map(i=>i.s).join(' ');
  // nur wenn es in dieser Zeile keinen zweiten Verweis gibt
  if(!L.some(q=>q!==l&&Math.min(q.u,l.u)-Math.max(q.o,l.o)>(l.u-l.o)*.5))for(const i of M)if(VERW.test(i.s)&&i.x>=l.x1-2)l.x1=Math.max(l.x1,i.x+i.w)}
 const mach=(x0,o,x1,u,s,ziel)=>{const b=document.createElement('button');b.type='button';b.className='ve';b.setAttribute('aria-label','Springe zu: '+(s||'Verweis'));b.style.cssText='left:'+x0*100+'%;top:'+o*100+'%;width:'+(x1-x0)*100+'%;height:'+(u-o)*100+'%';b.onclick=async()=>{const w=wort(s),q=k==='qrh'&&w&&KA?.ei?.m.filter(m=>m.p&&m.t.toLowerCase()===w.toLowerCase())||[],z=q.length===1&&q[0].t===w?q[0].p:await ziel();if(z&&cur&&cur[0]===k&&cur[1]===n)springe(k,z,w.toLowerCase())};return b};
 // Titel ohne Kästchen, Punkte und Seitenzahl: wird auf der Zielseite gelb markiert
 const wort=s=>{const w=s.replace(/^\[\]\s*/,'').replace(/[.…\s]{2,}.*$/,'').replace(/\s*(NNC ?)?\d+[-.]\d+$/,'').trim();return/[a-z]{3}/i.test(w)?w:''};
 const ziel=e=>async()=>{const z=typeof e==='string'?await d.getDestination(e):e;return z?.[0]===undefined?0:Number.isInteger(z[0])?z[0]+1:await d.getPageIndex(z[0])+1};
 const W=g.width,H=g.height,B=[];
 for(const l of L){if(l.x1-l.x0<6&&!l.s)continue;B.push(mach(Math.max(0,l.x0-2)/W,Math.max(0,l.o-1.5)/H,Math.min(W,l.x1+2)/W,Math.min(H,l.u+1.5)/H,l.s,ziel(l.d)))}
 if(k==='qrh')for(const v of KA?.ei?.v||[])if(v[0]===n)B.push(mach(v[1]-.005,v[2]-.002,v[3]+.005,v[4]+.002,v[6],async()=>v[5]));
 if(bl.isConnected)bl.append(...B)}catch(e){console.warn(e)}}

// Eingabe und Meldung auf dieselben Wörter bringen: Motor, engine und ENG sind dasselbe
const EW={engine:'eng',engines:'eng',motor:'eng',triebwerk:'eng',left:'l',links:'l',right:'r',rechts:'r',center:'c',centre:'c',mitte:'c',hydraulic:'hyd',hydraulics:'hyd',hydraulik:'hyd',pressure:'press',druck:'press',quantity:'qty',temperature:'temp',temperatur:'temp',system:'sys',valve:'vlv',generator:'gen',electrical:'elec',electric:'elec',alternate:'altn',xpdr:'transponder',equipment:'equip',flight:'flt',protection:'prot',forward:'fwd',limited:'limit',severe:'svr',separation:'sep',failure:'fail',isolation:'isln',supernumerary:'suprnmry',detector:'det',detection:'det',position:'pos',override:'ovrd',disconnect:'disc',disengaged:'disc',steering:'strg',single:'sgl',warnung:'warning',emergency:'emer',jettison:'jett',primary:'pri',demand:'dem',checklist:'chkl',evakuierung:'evacuation',evakuieren:'evacuation',evakuiert:'evacuation',evac:'evacuation',evacuate:'evacuation',räumung:'evacuation',notwasserung:'ditching',bombe:'bomb',rauch:'smoke',feuer:'fire'},
 EO=/^(l|r|c|[lcr1-4]([+][lcr])+|c?[12]|[12][lr]|aft|fwd|captain|f|o)$/,
 ewort=s=>s.toLowerCase().replace(/[–—]/g,'-').split(/[^a-z0-9+äöü]+/).filter(Boolean).map(w=>EW[w]||w);
let EM=null;
function meldSuche(q){const M=KA?.ei?.m;if(!M)return[];if(EM?.v!==KA.v)EM={v:KA.v,L:M.map(m=>{const w=ewort(m.t);return{m,w,b:w.filter(x=>!EO.test(x)),j:w.filter(x=>!EO.test(x)).join('')}})};
 const eicas=/\b(eicas|meldung|message|checkliste?)\b/i.test(q),Q=ewort(q.replace(/\b(eicas|meldung(en)?|(?<!fmc )(?<!satcom )message|msg|checklisten?|checklist|qrh|nnc)\b/gi,' ')),erst=/checklist/i.test(q)?-1:1;if(!Q.length||Q.join('').length<2)return[];
 const O=Q.filter(x=>EO.test(x)),B=Q.filter(x=>!EO.test(x)),J=B.join(''),R=[];if(!B.length)return[];
 for(const e of EM.L){let r=9;const op=O.every(x=>e.w.includes(x));
  if(op&&e.j===J)r=e.w.length===Q.length?0:O.length?.2:.4;
  else if(B.length>1&&op&&B.every(x=>e.b.includes(x))&&e.b.length===B.length)r=.5;
  else if(Q.every(x=>e.w.some(y=>y.startsWith(x)))&&(B.length>1||B[0].length>2))r=e.w[0].startsWith(Q[0])?1:2;
  else if(J.length>5&&e.j.length>5&&e.j.startsWith(J)&&op)r=1;
  else if(J.length>6&&op){const x=abstand(J,e.j,J.length>10?2:1);if(x<3)r=3+x}
  if(r<9)R.push([r,e.m])}
 R.sort((a,b)=>a[0]-b[0]||erst*((b[1].e||0)-(a[1].e||0)));R.wort=Q.length;R.eicas=eicas;return R}
const meldVor=q=>{if(/^un-?an/i.test(q)&&KA?.ei)return[{t:'Unannunciated Checklists',l:'UA-1'}];const R=meldSuche(q);return R.filter(x=>x[0]<3||!R.some(y=>y[0]<3)).slice(0,q.includes(' ')?5:3).map(x=>x[1])};
const stf=m=>'st-'+({Warning:'w',Caution:'c',Advisory:'a'}[m.v?.[0]?.[0]]||'n');
const zurCheckliste=m=>{suchwort=m.t.toLowerCase();seite('qrh',m.p)};
// Alles zu einer Meldung in einem Kasten: Stufe, Bedeutung, die Checkliste als Originalausschnitt, Knopf zur Seite
function kasten(m){const v=m.v||[],S=[...new Set(v.map(x=>x[0]).filter(Boolean))],bx=el('section','ei '+stf(m)),z=el('p','ea',...S.map(x=>el('b','',x)),el('span','',(m.e?S[0]==='Memo'?'EICAS-Memo':'EICAS-Meldung':'Checkliste ohne EICAS-Meldung')+(v.some(x=>x[1])?', mit Ton: '+[...new Set(v.map(x=>x[1]).filter(Boolean))].join(', '):'')));
 bx.append(z,el('h3','',m.t));for(const x of v)bx.append(el('p','',...S.length>1&&x[0]?[el('b','',x[0]+': ')]:[],x[2]));
 if(m.a)bx.append(el('p','',el('b','','Handlung: '),m.a));
 if(m.p){if(m.o)bx.append(el('p','',el('b','','Keine Schritte im QRH. '),'Die Checkliste nennt nur die Bedeutung.'));
  const a=knopf('','eq',()=>zurCheckliste(m));a.setAttribute('aria-label','Checkliste '+m.t+' im QRH öffnen');a.hidden=true;const mehr=m.b?' Weiter bis Seite '+m.b+'.':'';bx.append(a);if(mehr)bx.append(el('p','leise','Die Checkliste geht im QRH weiter bis Seite '+m.b+'.'));
  bx.append(knopf('Im QRH öffnen, Seite '+m.p+' ('+m.l+')','big',()=>zurCheckliste(m)));bx.zeig=()=>ausschnitt(m,a)}
 else bx.append(el('p','leise','Dazu gibt es keine Checkliste im QRH.'));
 if(m.f)bx.append(knopf('Meldung im FCOM 2, Seite '+m.f,'kl',()=>{suchwort=m.t.toLowerCase().split(' ')[0];seite('fcom2',m.f)}));return bx}
async function ausschnitt(m,a){try{const d=await dok('qrh');if(!d||!a.isConnected)return;const p=await d.getPage(m.p),g=p.getViewport({scale:1});a.hidden=false;const l=.02,r=.98,b=a.clientWidth||320,s=Math.min(3,Math.max(2,devicePixelRatio||1))*b/(g.width*(r-l)),c=document.createElement('canvas');
 c.width=Math.round(g.width*(r-l)*s);c.height=Math.round(g.height*(m.y[1]-m.y[0])*s);await p.render({canvasContext:c.getContext('2d',{alpha:false}),viewport:p.getViewport({scale:s,offsetX:-g.width*l*s,offsetY:-g.height*m.y[0]*s})}).promise;if(a.isConnected)a.replaceChildren(c)}catch(e){a.hidden=true;console.warn(e)}}
const mzeile=m=>{const b=row(m.t,(m.v?.[0]?.[0]?m.v[0][0]+'. ':'')+(m.v?.[0]?.[2]||(m.e?'EICAS-Meldung':'Checkliste ohne EICAS-Meldung')),()=>{wunsch=m;$('q').value=(m.e?'EICAS ':'Checkliste ')+m.t;$('fo').requestSubmit()});b.classList.add(stf(m));return b};
// Genau eine Meldung getroffen: Kasten offen, übrige Textstellen eingeklappt. Sonst Liste der passenden Meldungen.
let wunsch=null;// aus der Liste angetippte Meldung
const zumZiel=m=>m.p?zurCheckliste(m):oeffne(()=>{titel(m.t);$('ki').append(kasten(m))});
// Verzeichnisse wie vorn im QRH, jede Zeile springt direkt zur Checkliste
const qzeile=m=>reihe('q:'+m.t+m.p,m.t,m.l?'QRH '+m.l+', Seite '+m.p:(m.v?.[0]?.[0]||'')+', nur FCOM 2',()=>zumZiel(m));
function verzeichnis(t,I,h){const M=I.map(i=>KA.ei.m[i]);oeffne(()=>{titel(t);$('ku').className='rot';$('ki').append(el('p','leise',h),el('div','zz',...M.map(qzeile)))})}
const unann=()=>verzeichnis('Unannunciated Checklists',KA.ei.ua,'Alle '+KA.ei.ua.length+' Checklisten ohne EICAS-Meldung, in der Reihenfolge des QRH. Antippen öffnet die Checkliste.');
const quickAction=()=>verzeichnis('Quick Action Index',KA.ei.qa,'Wie auf der ersten Seite des QRH. Antippen öffnet die Checkliste.');
function eicasAZ(){oeffne(()=>{titel('EICAS-Meldungen A bis Z');$('ku').className='rot';const f=el('input','fi'),L=el('div','zz'),M=KA.ei.m.filter(m=>m.e).sort((a,b)=>a.t.localeCompare(b.t));f.type='search';f.placeholder='Meldung suchen';f.setAttribute('aria-label','Meldung suchen');f.autocomplete='off';
 const z=()=>{const w=f.value.trim().toUpperCase();L.replaceChildren(...M.filter(m=>!w||m.t.includes(w)).map(m=>{const b=qzeile(m);b.classList.add(stf(m));return b}))};f.oninput=z;$('ki').append(f,L);z()})}
const qrhGruppe=()=>{const m=t=>KA.ei.m.find(m=>m.t===t&&m.p);return[qzeile(m('Evacuation')),qzeile(m('Fire Eng on Ground L, R')),reihe('ua','Unannunciated Checklists','Alle '+KA.ei.ua.length+' ohne EICAS-Meldung',unann),reihe('qa','Quick Action Index','Die '+KA.ei.qa.length+' dringendsten Checklisten',quickAction),reihe('az','EICAS-Meldungen A bis Z',KA.ei.m.filter(m=>m.e).length+' Meldungen',eicasAZ)]};
function meldungen(q){const W=wunsch;wunsch=null;if(/^(un-?ann|ohne eicas)/i.test(q)&&KA?.ei)return{t:[ueber('Unannunciated Checklists ('+KA.ei.ua.length+')'),el('div','zz',...KA.ei.ua.map(i=>qzeile(KA.ei.m[i])))],genau:'Unannunciated Checklists',zeig(){}};const R=meldSuche(q),nix={t:[],genau:'',zeig(){}};if(!R.length)return nix;const G=R.filter(x=>x[0]<1),t=[];let K=null;
 if(G.length&&(R.wort>1||R.eicas||!G[0][1].e)&&(G.length===1||G[0][0]<G[1][0]||G[0][0]===0))K=G[0][1];
 if(W)K=W;const F=!K&&!R.some(x=>x[0]<3);if(F&&R.length===1)K=R[0][1];
 let rest=R.filter(x=>x[1]!==K&&(x[0]<3||F));if(K&&!F&&R.wort>1)rest=rest.filter(x=>x[0]<=1);rest=rest.map(x=>x[1]);
 if(K)t.push(ueber(F?'Meinst du diese Meldung?':K.e?'EICAS-Meldung':'QRH-Checkliste'),K.kasten=kasten(K));
 if(rest.length){const Z=rest.map(mzeile),kopf=(K?'Ähnliche Meldungen':'EICAS-Meldungen und Checklisten')+' ('+rest.length+')';if(rest.length>6||K){const d=el('details','el',el('summary','',kopf),...Z);d.open=!K&&rest.length<=6;t.push(d)}else t.push(ueber(kopf),el('div','el',...Z))}
 const kn=K?.kasten;if(K)delete K.kasten;return{t,genau:K&&!F?(K.e?'EICAS-Meldung ':'Checkliste ')+K.t:'',zeig(){kn?.zeig?.()}}}
