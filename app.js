{
// ---------- Estado guardado en el móvil ----------
const KEY='entreno-david-v1';
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}};
let S=load(); S.logs=S.logs||{}; S.walks=S.walks||{}; S.set=Object.assign({small:false,sound:true,rest:90},S.set||{});
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};

// ---------- Fechas y semanas ----------
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const dOf=s=>new Date(s+'T12:00');
const START=new Date(2026,11,21,12);
const wkOf=s=>Math.max(0,Math.floor((dOf(s)-START)/864e5/7));
const DN=['D','L','M','X','J','V','S'];
const $=id=>document.getElementById(id);
let now=new Date(),today=ymd(now);
function weekDays(){const wd=now.getDay(),mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()-((wd+6)%7));return [...Array(7)].map((_,i)=>ymd(new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+i)))}
let WEEK=weekDays(), sel=WEEK.includes(today)?today:WEEK[0];

// Bloques: semana 1 de vuelta; luego ciclos de 7: 3 semanas, 3 semanas, descarga
function phase(w){
  if(w===0) return {back:true,blockWeek:0,block:0,deload:false};
  const c=(w-1)%7, deload=c===6;
  return {back:false,deload,blockWeek:deload?0:c%3,block:Math.floor((w-1)/7)*2+(c<3?0:1)+1};
}
const unit=k=>k==='seg'?'seg':k==='min'?'min':'reps';
const hasKg=k=>!['pc','seg','min'].includes(k);
const inc=k=>k==='barraL'?(S.set.small?5:10):(k==='barraU'||k==='z')?(S.set.small?2.5:10):0;
const fmt=n=>String(n).replace('.',',');

function exercises(p,date){
  const w=wkOf(date),ph=phase(w);
  return PLANS[p].ex.map(e=>{const x=Array.isArray(e[0])?e[w%2]:e;let sets=x[3];
    if(x[2]==='min'); else if(ph.back) sets=Math.max(2,sets-1); else if(ph.deload) sets=Math.ceil(sets/2); else sets=Math.min(5,sets+ph.blockWeek);
    return {id:x[0],n:x[1],k:x[2],sets,lo:x[4],hi:x[5],ph,w}});
}
// Historial de un ejercicio antes de una fecha: [{date,w,sets:[...]}]
function past(id,date){return Object.values(S.logs).filter(l=>l.date<date&&l.sets?.[id]?.some(s=>s.done)).sort((a,b)=>a.date<b.date?1:-1).map(l=>({date:l.date,w:wkOf(l.date),sets:l.sets[id].filter(s=>s.done)}))}

function suggest(e,date){
  const h=past(e.id,date), fixed=W.find(x=>x[0]===e.k), base=fixed?fixed[1]:null, ph=e.ph;
  if(!h.length) return {kg:base,reps:e.lo,txt:hasKg(e.k)&&!fixed?'Primera vez: un 60-70 % de lo que movías antes, dejando 3-4 repeticiones en recámara.':'Primera vez: busca '+e.lo+' '+unit(e.k)+' con buena técnica.'};
  const last=h[0].sets, kg=last[0].kg??base, maxR=Math.max(...last.map(s=>+s.reps||0));
  const allTop=last.every(s=>(+s.reps||0)>=e.hi);
  const weak=h.length>1&&[h[0].sets,h[1].sets].every(ss=>ss.reduce((a,s)=>a+(+s.reps||0),0)/ss.length<e.lo);
  if(weak&&hasKg(e.k)&&!fixed){const k2=Math.max(0,Math.round(kg*0.9/2.5)*2.5);return {kg:k2,reps:e.lo,txt:'Dos sesiones por debajo del rango: baja a <b>'+fmt(k2)+' kg</b> y reconstruye.'}}
  if(ph.back&&hasKg(e.k)&&!fixed&&kg) {const k2=kg+(e.k==='barraL'?10:inc(e.k));return {kg:k2,reps:e.lo,up:true,txt:'Semana de vuelta: sube a <b>'+fmt(k2)+' kg</b> si la técnica sale limpia.'}}
  if(ph.deload) return {kg,reps:e.lo,txt:'Descarga: mismos '+(kg?fmt(kg)+' kg':'pesos')+', la mitad de series y sin apurar.'};
  const newBlock=ph.blockWeek===0&&h[0].w<e.w;
  if(ph.blockWeek>0){const r=Math.min(e.hi,Math.max(e.lo,maxR));return {kg,reps:r,up:true,txt:'Semana '+(ph.blockWeek+1)+' del bloque: mismo peso'+(kg?' ('+fmt(kg)+' kg)':'')+', <b>una serie más</b> ('+e.sets+' en total).'}}
  if(newBlock&&allTop){
    if(hasKg(e.k)&&!fixed){const k2=kg+inc(e.k);return {kg:k2,reps:e.lo,up:true,txt:'Bloque nuevo: <b>sube a '+fmt(k2)+' kg</b> y vuelve a '+e.lo+' '+unit(e.k)+'.'}}
    if(e.k==='m10'&&maxR>=e.hi+3) return {kg:22.5,reps:Math.max(5,e.lo-3),up:true,txt:'Las de 10 kg se te quedan cortas: <b>pasa a las de 22,5 kg</b> con menos repeticiones.'};
    const r=Math.min(maxR+2,e.hi+5);return {kg,reps:r,up:true,txt:r>=e.hi+5?'Tope de repeticiones: baja en 3 segundos cada una para hacerlo más duro.':'Bloque nuevo: <b>sube a '+r+' '+unit(e.k)+'</b> por serie.'};
  }
  const r=Math.min(e.hi,maxR+1);
  return {kg,reps:r,txt:'Mismo peso'+(kg?' ('+fmt(kg)+' kg)':'')+': busca <b>'+r+' '+unit(e.k)+'</b> en cada serie.'};
}

// ---------- Sesión del día ----------
let plan=null,cur=null,EX=[];
const planDe=d=>CAMBIOS[d]||DAYMAP[dOf(d).getDay()]||null;
function setSel(d){sel=d;plan=planDe(d);cur=S.logs[d]&&S.logs[d].plan===plan?S.logs[d]:null;}
function ensureCur(){
  EX=exercises(plan,sel);
  if(!cur){cur={date:sel,plan,sets:{},bw:'',fin:''};}
  EX.forEach(e=>{e.s=suggest(e,sel);const arr=cur.sets[e.id]||(cur.sets[e.id]=[]);
    while(arr.length<e.sets)arr.push({kg:e.s.kg??'',reps:e.s.reps,done:false});
    while(arr.length>e.sets&&!arr[arr.length-1].done)arr.pop();});
}
function save(){cur.ts=Date.now();S.logs[cur.date]=cur;persist();}

function renderWeek(){
  const ph=phase(wkOf(WEEK[0]));
  $('weekLbl').textContent='Semana '+(wkOf(WEEK[0])+1)+' · '+(ph.back?'vuelta':ph.deload?'descarga':'bloque '+ph.block+', semana '+(ph.blockWeek+1)+' de 3');
  $('week').innerHTML=WEEK.map(d=>{const dt=dOf(d),p=planDe(d),l=S.logs[d],done=l&&Object.values(l.sets||{}).flat().some(s=>s.done);
    const lab=PLANS[p].s;
    return `<button type="button" data-d="${d}" aria-pressed="${d===sel}" class="${d===today?'today':''} ${done?'done':''}" aria-label="${dt.toLocaleDateString('es-ES',{weekday:'long',day:'numeric'})}"><small>${DN[dt.getDay()]}</small><b>${dt.getDate()}</b><em>${done?'✓':lab}</em></button>`}).join('');
}

// ---------- Persona en 3D: un solo motor dibuja las figuras que se ven en pantalla ----------
const figs={};let motor=null;
const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mira=new IntersectionObserver(es=>es.forEach(e=>{const f=e.target._f;f.ve=e.isIntersecting;f.sucio=true}),{rootMargin:'40px'});
function figure(id){
  const k=FIGURA[id]||id;if(figs[k])return figs[k].el;
  const el=document.createElement('div');el.className='fig3d';el.innerHTML='<canvas role="img" aria-label="Persona en 3D haciendo el ejercicio"></canvas><small>Arrastra para girar</small>';
  const c=el.firstChild,f=figs[k]={id:k,el,c,az:0,ve:false,sucio:true};el._f=f;mira.observe(el);
  let x0=null;c.onpointerdown=e=>{x0=e.clientX;try{c.setPointerCapture(e.pointerId)}catch(_){}};
  c.onpointermove=e=>{if(x0==null)return;f.az-=(e.clientX-x0)*.6;x0=e.clientX;f.sucio=true;el.classList.add('girada')};
  c.onpointerup=c.onpointercancel=()=>{x0=null};
  return el}
let ultimo=0;
function dibuja(ms){
  requestAnimationFrame(dibuja);if(!motor||document.hidden||ms-ultimo<30)return;ultimo=ms;
  for(const f of Object.values(figs)){if(!f.ve||!f.el.isConnected||(quieto&&!f.sucio))continue;
    const d=Math.min(2,devicePixelRatio||1),w=Math.round(f.c.clientWidth*d),h=Math.round(f.c.clientHeight*d);if(!w||!h)continue;
    if(f.c.width!==w||f.c.height!==h){f.c.width=w;f.c.height=h}
    const p=quieto?{t:1,m:0}:motor.fase(f.id,ms);motor.render(f.c,f.id,p.t,p.m,f.az);f.sucio=false;f.el.classList.add('lista')}
}
const carga=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
(async()=>{try{await Promise.all([carga('modelo.js'),carga('figura3d.js')]);const m=Figura3D(HUMANO);await m.listo;motor=m;requestAnimationFrame(dibuja)}catch(e){document.body.classList.add('sin3d')}})();
function render(){
  renderWeek();renderWalk();renderPeso();
  const dt=dOf(sel);
  if(!plan){$('ttl').textContent='Descanso';$('sub').textContent=dt.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})+' · sin pesas';$('session').hidden=true;$('restDay').hidden=false;$('weekNote').hidden=true;return}
  $('session').hidden=false;$('restDay').hidden=true;
  ensureCur();
  const ph=EX[0].ph;
  $('ttl').textContent=PLANS[plan].n;
  $('sub').textContent=dt.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})+' · '+EX.length+' ejercicios'+(PLANS[plan].cardio?'':' · variante '+(EX[0].w%2?'B':'A'));
  const note=PLANS[plan].note||(ph.back?'Semana de vuelta tras el parón: una serie menos y pesos de aproximación. La app te sube un poco cada sesión.':ph.deload?'Semana de descarga: la mitad de series con los mismos pesos.':ph.blockWeek>0?'Semana '+(ph.blockWeek+1)+' del bloque: mismos pesos, una serie más que la semana pasada.':'');
  $('finBox').hidden=!!PLANS[plan].cardio;
  $('weekNote').hidden=!note;$('weekNote').textContent=note;
  const L=$('list');L.textContent='';
  EX.forEach(e=>{
    const c=document.createElement('section');c.className='card ex';
    const hd=document.createElement('div');hd.className='exh';
    const tx=document.createElement('div');const h=document.createElement('h3');h.textContent=e.n;const m=document.createElement('p');m.className='meta';m.textContent=e.sets+(e.sets===1?' serie × ':' series × ')+e.lo+'-'+e.hi+' '+unit(e.k);tx.append(h,m);hd.append(tx);c.append(figure(e.id),hd);
    const sg=document.createElement('div');sg.className='sug'+(e.s.up?' up':'');sg.innerHTML=e.s.txt;c.append(sg);
    cur.sets[e.id].forEach((s,i)=>{
      const r=document.createElement('div');r.className='set'+(s.done?' ok':'');
      r.innerHTML=`<span>${i+1}</span>`+(hasKg(e.k)?`<label class="f"><input inputmode="decimal" aria-label="kilos serie ${i+1}" data-k="kg"><small>kg</small></label>`:'<span></span>')+`<label class="f"><input inputmode="numeric" aria-label="${unit(e.k)} serie ${i+1}" data-k="reps"><small>${unit(e.k)}</small></label><button class="tick" type="button" aria-pressed="${!!s.done}">${s.done?'Hecha':'Marcar'}</button>`;
      const ki=r.querySelector('[data-k=kg]');if(ki){ki.value=s.kg===''||s.kg==null?'':fmt(s.kg);ki.oninput=()=>{s.kg=parseFloat(ki.value.replace(',','.'))||'';save()}}
      const ri=r.querySelector('[data-k=reps]');ri.value=s.reps;ri.oninput=()=>{s.reps=parseInt(ri.value)||0;save()};
      r.querySelector('.tick').onclick=()=>{s.done=!s.done;if(s.done){if(!cur.start&&!cur.dur)startSession();startRest()}save();render()};
      c.append(r);
    });
    const hw=HOW[e.id];if(hw){const dtl=document.createElement('details');dtl.className='how';dtl.innerHTML='<summary>Cómo se hace</summary>';const ol=document.createElement('ol');hw.forEach(p=>{const li=document.createElement('li');li.textContent=p;ol.append(li)});const a=document.createElement('a');a.href='https://www.youtube.com/results?search_query='+encodeURIComponent('cómo hacer '+e.n.replace(/ \(.*\)/,'')+' técnica');a.target='_blank';a.rel='noopener';a.textContent='Ver vídeo de la técnica';dtl.append(ol,a);c.append(dtl)}
    L.append(c);
  });
  $('finTxt').textContent=FIN[(EX[0].w*7+dt.getDay())%FIN.length];
  $('finMin').value=cur.fin||'';
  const tot=EX.reduce((a,e)=>a+e.sets,0),dn=EX.reduce((a,e)=>a+cur.sets[e.id].filter(s=>s.done).length,0);
  $('goalBig').textContent=dn+' / '+tot+' series';$('goalBar').style.width=(tot?dn/tot*100:0)+'%';
  const running=!!cur.start&&!cur.dur;
  $('startBtn').hidden=!!cur.dur||running;
  $('startBtn').textContent='Empezar entrenamiento';
  $('endBtn').hidden=!running;
  if(cur.dur){$('clock').hidden=false;$('clockTxt').textContent=mmss(cur.dur);$('clock').querySelector('small').textContent='terminado'}
  else if(!running) $('clock').hidden=true;
}
$('finMin').oninput=e=>{if(cur){cur.fin=e.target.value;save()}};
// ---------- Peso corporal: se pide cada mes; a partir del mes y medio, con aviso ----------
const PESO_CADA=30,PESO_TOPE=45,num=v=>parseFloat(String(v??'').replace(',','.'))||0;
S.pesos=S.pesos||{};
function pesos(){const o={};Object.values(S.logs).forEach(l=>{if(num(l.bw))o[l.date]=num(l.bw)});Object.entries(S.pesos||{}).forEach(([d,v])=>{if(num(v))o[d]=num(v)});return Object.entries(o).sort((x,y)=>x[0]<y[0]?-1:1)}
function renderPeso(){
  const p=pesos().filter(x=>x[0]<today),u=p[p.length-1],dias=u?Math.round((dOf(today)-dOf(u[0]))/864e5):null;
  $('pesoCard').hidden=u!=null&&dias<PESO_CADA;
  $('pesoTxt').textContent=!u?'Apunta tu peso de partida. Te lo volveré a pedir dentro de un mes.':(dias>=PESO_TOPE?'Ya ha pasado más de mes y medio':'Ha pasado un mes')+' desde la última vez: '+fmt(u[1])+' kg. Mejor por la mañana y en ayunas.';
  if(document.activeElement!==$('bw')){const h=(S.pesos||{})[today];$('bw').value=h?fmt(h):''}
}
$('bw').oninput=e=>{S.pesos=S.pesos||{};const v=num(e.target.value);if(v)S.pesos[today]=v;else delete S.pesos[today];persist()};
$('week').onclick=e=>{const b=e.target.closest('button');if(!b)return;setSel(b.dataset.d);render();window.scrollTo({top:0})};

// ---------- Cronómetro y descansos ----------
const mmss=ms=>{const t=Math.floor(ms/1000),h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;return (h?h+':'+pad(m):m)+':'+pad(s)};
function startSession(){if(!cur)ensureCur();cur.start=Date.now();cur.dur=0;save();render();tick()}
$('startBtn').onclick=()=>{if(sel!==today&&!confirmLine())return;startSession()};
function confirmLine(){$('sub').textContent='Ojo: estás empezando la sesión de otro día. Vuelve a tocar para confirmar.';if(window._cf){window._cf=0;return true}window._cf=1;setTimeout(()=>window._cf=0,4000);return false}
$('endBtn').onclick=()=>{cur.dur=Date.now()-cur.start;save();stopRest();render()};
let restEnd=0;
function startRest(){restEnd=Date.now()+(PLANS[plan]?.cardio?Math.min(30,S.set.rest):S.set.rest)*1000;$('rest').hidden=false;tick()}
function stopRest(){restEnd=0;$('rest').hidden=true}
$('restSkip').onclick=stopRest;
let ac=null;function beep(){if(!S.set.sound)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();[0,.25,.5].forEach(t=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g);g.connect(ac.destination);o.start(ac.currentTime+t);o.stop(ac.currentTime+t+.15)})}catch(e){}}
document.addEventListener('click',()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}},{once:true});
let ticking=false;
function tick(){
  if(ticking)return;ticking=true;
  (function loop(){
    const live=Object.values(S.logs).find(l=>l.start&&!l.dur);
    if(live){$('clock').hidden=false;$('clockTxt').textContent=mmss(Date.now()-live.start);$('clock').querySelector('small').textContent='sesión'}
    if(restEnd){const left=restEnd-Date.now();if(left<=0){stopRest();beep()}else $('restTxt').textContent=mmss(left+999)}
    if(live||restEnd)setTimeout(loop,250);else ticking=false;
  })();
}

// ---------- Caminar ----------
function renderWalk(){const w=S.walks[today]||{};$('walkMin').value=w.min??'';const b=$('walkBtn');b.setAttribute('aria-pressed',!!w.done);b.textContent=w.done?'Hecha':'Marcar';
  const days=WEEK.filter(d=>d<=today),dn=WEEK.filter(d=>S.walks[d]?.done).length;$('walkWeek').textContent=dn+'/'+Math.max(days.length,1)+' días';}
$('walkBtn').onclick=()=>{const w=S.walks[today]||(S.walks[today]={});w.done=!w.done;if(w.done&&!w.min)w.min=60;persist();renderWalk();renderProgIfOpen()};
$('walkMin').oninput=e=>{const w=S.walks[today]||(S.walks[today]={});w.min=e.target.value;persist()};

// ---------- Progreso ----------
const SVGNS='http://www.w3.org/2000/svg';
function chart(el,pts,{type='bar',fmtY=v=>v,labels=[]}={}){
  el.textContent='';if(!pts.length||pts.every(v=>v==null)){el.innerHTML='<div class="empty">Aún sin datos. Aparecerá cuando apuntes sesiones.</div>';return}
  const W2=el.clientWidth||320,H=el.clientHeight||170,L=34,B=22,T=10,R=8,vals=pts.filter(v=>v!=null),max=Math.max(...vals),min=type==='bar'?0:Math.min(...vals);
  const span=max-min||1,lo=type==='bar'?0:min-span*.15,hi=max+span*.15,y=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo)),step=(W2-L-R)/pts.length;
  let s=`<svg viewBox="0 0 ${W2} ${H}" role="img"><line class="ax" x1="${L}" y1="${H-B}" x2="${W2-R}" y2="${H-B}"/>`;
  [lo,(lo+hi)/2,hi].forEach(v=>{s+=`<text x="${L-6}" y="${y(v)+4}" text-anchor="end">${fmtY(Math.round(v*10)/10)}</text>`});
  if(type==='bar')pts.forEach((v,i)=>{if(v)s+=`<rect class="bar1" x="${L+i*step+step*.18}" y="${y(v)}" width="${step*.64}" height="${H-B-y(v)}" rx="3"/>`});
  else{const P=pts.map((v,i)=>v==null?null:[L+i*step+step/2,y(v)]).filter(Boolean);s+=`<polyline class="ln" points="${P.map(p=>p.join(',')).join(' ')}"/>`+P.map(p=>`<circle class="dt" cx="${p[0]}" cy="${p[1]}" r="3.5"/>`).join('')}
  const every=Math.ceil(labels.length/6);labels.forEach((t,i)=>{if(i%every===0)s+=`<text x="${L+i*step+step/2}" y="${H-6}" text-anchor="middle">${t}</text>`});
  el.innerHTML=s+'</svg>';
}
function renderProg(){
  const logs=Object.values(S.logs).filter(l=>l.plan&&Object.values(l.sets||{}).flat().some(s=>s.done)).sort((a,b)=>a.date<b.date?-1:1);
  const nW=Math.max(1,wkOf(today)+1),from=Math.max(0,nW-12),wks=[...Array(nW-from)].map((_,i)=>from+i);
  const setsW=wks.map(w=>logs.filter(l=>wkOf(l.date)===w).reduce((a,l)=>a+Object.values(l.sets).flat().filter(s=>s.done).length,0));
  const totalMin=logs.reduce((a,l)=>a+(l.dur||0),0)/60000, walks=Object.values(S.walks).filter(w=>w.done).length;
  $('stats').innerHTML=`<div class="stat"><b>${logs.length}</b><span>sesiones</span></div><div class="stat"><b>${Math.round(totalMin/60*10)/10}</b><span>horas de pesas</span></div><div class="stat"><b>${walks}</b><span>días caminando</span></div>`;
  chart($('chSets'),setsW,{labels:wks.map(w=>'S'+(w+1))});
  const ids={};logs.forEach(l=>Object.keys(l.sets).forEach(id=>{if(l.sets[id].some(s=>s.done&&+s.kg))ids[id]=1}));
  const names={};Object.values(PLANS).forEach(p=>p.ex.forEach(e=>(Array.isArray(e[0])?e:[e]).forEach(x=>names[x[0]]=x[1])));
  const sel2=$('exSel'),keep=sel2.value;sel2.innerHTML=Object.keys(ids).map(id=>`<option value="${id}">${names[id]||id}</option>`).join('')||'<option>—</option>';if(ids[keep])sel2.value=keep;
  const id=sel2.value,pts=logs.filter(l=>l.sets[id]?.some(s=>s.done&&+s.kg));
  chart($('chEx'),pts.map(l=>Math.max(...l.sets[id].filter(s=>s.done).map(s=>+s.kg||0))),{type:'line',fmtY:v=>v+'',labels:pts.map(l=>dOf(l.date).getDate()+'/'+(dOf(l.date).getMonth()+1))});
  const bws=pesos(),dm=d=>dOf(d).getDate()+'/'+(dOf(d).getMonth()+1);
  chart($('chBw'),bws.map(x=>x[1]),{type:'line',labels:bws.map(x=>dm(x[0]))});
  if(bws.length){const n=dOf(bws[bws.length-1][0]);n.setDate(n.getDate()+PESO_CADA);$('pesoProx').textContent='Próximo pesaje: a partir del '+n.toLocaleDateString('es-ES',{day:'numeric',month:'long'})+'.'}else $('pesoProx').textContent='';
  $('histEmpty').hidden=logs.length>0;
  $('hist').innerHTML=logs.slice().reverse().slice(0,30).map(l=>{let n=0,v=0;Object.values(l.sets).forEach(a=>a.forEach(s=>{if(s.done){n++;v+=(+s.kg||0)*(+s.reps||0)}}));
    return `<tr><td>${dOf(l.date).toLocaleDateString('es-ES',{day:'numeric',month:'short'})}</td><td>${PLANS[l.plan]?.n||'—'}</td><td>${n}</td><td>${l.dur?mmss(l.dur):'—'}</td><td>${Math.round(v).toLocaleString('es-ES')}</td></tr>`}).join('');
}
$('exSel').onchange=renderProg;
function renderProgIfOpen(){if(!$('viewProg').hidden)renderProg()}

// ---------- Pestañas y ajustes ----------
document.querySelector('.tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  document.querySelectorAll('.tabs button').forEach(x=>x.setAttribute('aria-pressed',x===b));
  ['Hoy','Prog','Ajustes'].forEach(v=>$('view'+v).hidden=v!==b.dataset.v);
  if(b.dataset.v==='Prog')renderProg();window.scrollTo({top:0})};
$('small').checked=S.set.small;$('sound').checked=S.set.sound;$('restSec').value=S.set.rest;
$('small').onchange=e=>{S.set.small=e.target.checked;persist();render()};
$('sound').onchange=e=>{S.set.sound=e.target.checked;persist()};
$('restSec').oninput=e=>{const v=parseInt(e.target.value);if(v>=10&&v<=600){S.set.rest=v;persist()}};
$('exportBtn').onclick=async()=>{
  const name='entreno-copia-'+today+'.json',blob=new Blob([JSON.stringify(S,null,1)],{type:'application/json'}),file=new File([blob],name,{type:'application/json'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Copia de Entreno'});$('backupMsg').textContent='Copia lista.';return}}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();$('backupMsg').textContent='Copia descargada.'};
$('importFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(!d.logs)throw 0;S=Object.assign({logs:{},walks:{},set:S.set},d);persist();setSel(sel);render();$('backupMsg').textContent='Copia recuperada: '+Object.keys(S.logs).length+' días.'}catch(x){$('backupMsg').textContent='Ese archivo no es una copia válida.'}};

// ---------- Arranque ----------
setSel(sel);render();tick();
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;const n=new Date();if(ymd(n)!==today){now=n;today=ymd(n);WEEK=weekDays();if(!WEEK.includes(sel))sel=WEEK.includes(today)?today:WEEK[0];setSel(sel);render()}tick()});
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
