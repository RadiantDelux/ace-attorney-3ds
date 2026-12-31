'use strict';
{
const C=window.CONFIG,$=i=>document.getElementById(i),local=/^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname);
const prueba=local&&new URLSearchParams(location.search).get('fecha'),desfase=prueba?new Date(prueba)-Date.now():0;   // ?fecha=2027-01-02 solo en tu equipo
const ahora=()=>Date.now()+desfase,sale=new Date(C.salida).getTime();
const fecha=new Intl.DateTimeFormat('es',{day:'numeric',month:'long',year:'numeric'}).format(sale),hora=new Intl.DateTimeFormat('es',{hour:'numeric',minute:'2-digit'}).format(sale);

// cuenta atrás y descargas
const nombres={paquete:'Descargar todo (.zip)',windows:'Parcheador para Windows',linux:'Parcheador para Linux',consola:'Actualizador para la consola (.CIA)'};
let abierto=null;
async function publicada(u){   // ¿está ya la versión en GitHub? Solo se da por buena sin saberlo si GitHub no contesta nada
  const m=/^https:\/\/github\.com\/([^/]+\/[^/]+)\/releases\/download\/([^/]+)\//.exec(u||'');
  if(!m||(prueba&&/[?&]listo/.test(location.search)))return true;
  const pide=async d=>{try{return(await fetch(d,{cache:'no-store'})).status}catch(e){return 0}};
  let r=await pide(`https://api.github.com/repos/${m[1]}/releases/tags/${m[2]}`);
  if(r!==200&&r!==404)r=await pide(`https://raw.githubusercontent.com/${m[1]}/main/README.md`);   // la API limita las consultas por conexión; esto no, y no existe hasta que el repositorio es público
  return r!==404;
}
async function abre(){
  const D=Object.entries(C.descargas).filter(([,u])=>/^https:\/\//.test(u)),L=C.descargas,espera='La descarga aparecerá aquí en cuanto esté subida.';
  $('cuenta').hidden=true;document.body.classList.add('fuera');
  if(!D.length||!await publicada(D[0][1])){$('cuando').textContent=$('estado').textContent=espera;if(D.length)setTimeout(abre,120000);return}
  $('cuando').textContent=`Versión ${C.version}, con español de España y español latino.`;$('estado').textContent=`Versión ${C.version}. Puede recibir actualizaciones.`;
  $('irdescarga').href=L.paquete||'#descarga';$('salida').hidden=$('botones').hidden=false;
  document.querySelectorAll('.qr').forEach(q=>{q.hidden=!L.consola});
  $('botones').replaceChildren(...D.map(([k,u])=>{const a=document.createElement('a');a.className='boton';a.href=u;a.textContent=nombres[k]||k;return a}));
}
const quieto=matchMedia('(prefers-reduced-motion:reduce)');
function pasa(c,n,rot){   // gira la paleta
  const k=c.firstElementChild,[a,z]=k.children,antes=a.textContent;if(antes===n)return;
  if(rot)c.lastElementChild.textContent=rot;
  k.querySelectorAll('.cae').forEach(e=>e.remove());a.textContent=n;
  if(antes==='–'||quieto.matches||document.hidden){z.textContent=n;return}
  z.textContent=antes;   // la mitad de abajo no cambia hasta que cae la nueva
  const s=a.cloneNode(true),i=z.cloneNode(true);s.textContent=antes;i.textContent=n;
  for(const e of[s,i]){e.classList.add('cae');e.setAttribute('aria-hidden','true')}
  i.onanimationend=()=>{z.textContent=n;s.remove();i.remove()};k.append(s,i);
}
function tic(){
  const f=sale-ahora();
  if(f<=0){if(!abierto){abierto=true;abre()}return}
  const s=Math.ceil(f/1000),v=[Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60];
  ['cd','ch','cm','cs'].forEach((i,k)=>pasa($(i),k?String(v[k]).padStart(2,'0'):String(v[k]),k?'':v[0]===1?'día':'días'));
  setTimeout(tic,1000-(ahora()%1000)+5);
}
$('cuando').textContent=`Sale el ${fecha} a las ${hora}, en tu hora local.`;
$('estado').textContent=`La descarga se abrirá aquí el ${fecha} a las ${hora}, en tu hora local.`;
tic();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!abierto&&sale<=ahora())tic()});
if(C.novedades.length){
  $('novedades').hidden=false;
  for(const n of C.novedades){const h=document.createElement('p'),b=document.createElement('strong'),u=document.createElement('ul');b.textContent=`Versión ${n.version} · ${n.fecha}`;h.append(b);for(const c of n.cambios){const l=document.createElement('li');l.textContent=c;u.append(l)}$('lista').append(h,u)}
}
$('ev').value=C.version;
// comentarios y reportes
const B=window.abreDatos(C.firebase,local),todos=new Map(),paso=matchMedia('(max-width:900px)').matches?5:30;let ver=paso;
const cierra=(f,t)=>{for(const e of f.elements)e.disabled=true;return t};
if(B.modo==='prueba'){$('modo').hidden=false;$('modo').textContent='Modo de prueba: los comentarios solo se guardan en este navegador.'}
if(B.modo==='cerrado'){$('modo').hidden=false;$('modo').textContent=cierra($('fcom'),'Los comentarios todavía no están abiertos.');$('vacio').hidden=true;$('rerr').textContent=cierra($('ferr'),'El formulario todavía no está abierto.')}
const guarda=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
$('nombre').value=guarda('aa-nombre')||'';
const caras=[...document.querySelectorAll('.caras input')].map(i=>i.value),cara=()=>$('fcom').elements.p;
{const v=guarda('aa-icono');if(caras.includes(v))cara().value=v}
const cuando=new Intl.DateTimeFormat('es',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
function pinta(){
  const L=[...todos.entries()].filter(([i,c])=>c&&typeof c.t==='string'&&!(C.ocultos||[]).includes(i)).sort((a,b)=>b[1].h-a[1].h),U=$('mensajes'),yo=B.yo();
  U.replaceChildren(...L.slice(0,ver).map(([id,c])=>{
    const l=document.createElement('li'),d=document.createElement('span'),p=document.createElement('p'),s=document.createElement('small'),t=document.createElement('time');
    const q=document.createElement('i'),f=document.createElement('img');q.textContent=c.n;d.className='de';d.append(q);f.className='cara';f.alt='';f.src=`img/c-${caras.includes(c.p)?c.p:'maya'}.webp`;p.textContent=c.t;t.dateTime=new Date(c.h).toISOString();t.textContent=cuando.format(c.h);s.append(t);
    if(yo&&c.u===yo){const b=document.createElement('button');b.className='plano';b.type='button';b.textContent='Borrar';b.onclick=async()=>{b.disabled=true;try{await B.borra(id)}catch(e){b.disabled=false;$('rcom').textContent=e.message}};s.append(b)}
    l.append(f,d,p,s);return l}));
  $('vacio').hidden=L.length>0||B.modo==='cerrado';$('mas').hidden=L.length<=ver;
}
let cola=0;const luego=()=>{if(!cola)cola=setTimeout(()=>{cola=0;pinta()},60)};
$('mas').onclick=()=>{ver+=paso;pinta()};
B.escucha((id,c)=>{if(id===null){todos.clear();for(const k in c||{})todos.set(k,c[k])}else if(c)todos.set(id,c);else todos.delete(id);luego()},e=>{if(B.modo!=='cerrado')$('vacio').textContent=e?'Sin conexión con los comentarios. Se reintenta solo.':'Todavía no hay comentarios.'});
$('texto').oninput=()=>{$('quedan').textContent=400-$('texto').value.length};
async function envia(f,r,hace,ok){
  const b=f.querySelector('button');if(b.disabled)return;b.disabled=true;r.textContent='Enviando…';
  try{await hace();r.textContent=ok;return true}catch(e){r.textContent=e.message||'No se ha podido enviar. Prueba otra vez.'}finally{b.disabled=false}
}
$('fcom').onsubmit=async e=>{e.preventDefault();const n=$('nombre').value.trim(),t=$('texto').value.trim();
  if(!n||!t){$('rcom').textContent='Faltan el nombre o el comentario.';return}
  if(/https?:|www\./i.test(n+t)){$('rcom').textContent='Los comentarios no admiten enlaces.';return}
  if(await envia($('fcom'),$('rcom'),()=>B.comenta(n,t,cara().value),'Comentario publicado.')){guarda('aa-nombre',n);guarda('aa-icono',cara().value);$('texto').value='';$('quedan').textContent='400';pinta();document.querySelector('.hilo').scrollTop=0}};
$('ferr').onsubmit=async e=>{e.preventDefault();const o={};for(const c of $('ferr').elements)if(c.name)o[c.name]=c.value.trim();
  if(!o.detalle){$('rerr').textContent='Falta contar qué pasa.';return}
  if(await envia($('ferr'),$('rerr'),()=>B.reporta(o),'Reporte enviado. Gracias.')){$('edes').value=''}};
}
// marca en la barra del móvil la sección que se está viendo
{const L=[...document.querySelectorAll('.pulgar a')],o=new IntersectionObserver(E=>{for(const e of E)L.find(a=>a.hash==='#'+e.target.id).classList.toggle('aqui',e.isIntersecting)},{rootMargin:'-45% 0px -54% 0px'});L.forEach(a=>o.observe(document.querySelector(a.hash)))}
