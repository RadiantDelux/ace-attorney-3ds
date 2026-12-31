'use strict';
// Comentarios y reportes sobre Firebase Realtime Database, sin bibliotecas. Quien escribe entra de forma anónima, sin cuenta.
window.abreDatos=(cfg,local)=>{
  const id=()=>Date.now().toString(36).padStart(9,'0')+Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>(b%36).toString(36)).join('');
  const lee=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},pon=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  if(!cfg||!cfg.clave||!cfg.datos){
    if(!local)return{modo:'cerrado',yo:()=>null,escucha(){},comenta(){},borra(){},reporta(){}};
    let avisa=()=>{};const K='aa-prueba';addEventListener('storage',e=>{if(e.key===K)avisa(null,lee(K))});
    return{modo:'prueba',yo:()=>'yo',escucha(f){avisa=f;f(null,lee(K))},
      async comenta(n,t,p){const c=lee(K)||{},i=id();c[i]={n,t,p,h:Date.now(),u:'yo'};pon(K,c);avisa(i,c[i])},
      async borra(i){const c=lee(K)||{};delete c[i];pon(K,c);avisa(i,null)},
      async reporta(o){const c=lee('aa-prueba-reportes')||[];c.push(o);pon('aa-prueba-reportes',c)}};
  }
  const base=cfg.datos.replace(/\/+$/,''),ident=cfg.ident||'https://identitytoolkit.googleapis.com/v1',segur=cfg.segur||'https://securetoken.googleapis.com/v1';
  let s=lee('aa-sesion'),pide=null;
  const sesion=()=>pide||(pide=(async()=>{
    if(s&&s.hasta>Date.now()+60000)return s;
    if(s&&s.renueva){
      const r=await fetch(`${segur}/token?key=${cfg.clave}`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(s.renueva)});
      if(r.ok){const j=await r.json();s={id:j.user_id,pase:j.id_token,renueva:j.refresh_token,hasta:Date.now()+j.expires_in*1000};pon('aa-sesion',s);return s}
      if(r.status>=500)throw new Error('El servidor no responde. Prueba en un rato.');
    }
    const r=await fetch(`${ident}/accounts:signUp?key=${cfg.clave}`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{"returnSecureToken":true}'});
    if(!r.ok)throw new Error('No se ha podido conectar. Prueba en un rato.');
    const j=await r.json();s={id:j.localId,pase:j.idToken,renueva:j.refreshToken,hasta:Date.now()+j.expiresIn*1000};pon('aa-sesion',s);return s
  })().finally(()=>{pide=null}));
  const escribe=async(cambios,espera)=>{
    let z;try{z=await sesion();const r=await fetch(`${base}/.json?print=silent&auth=${encodeURIComponent(z.pase)}`,{method:'PATCH',body:JSON.stringify(cambios(z.id))});if(r.ok)return;
      if(r.status===401||r.status===403)throw new Error(espera);throw new Error('No se ha podido enviar. Prueba en un rato.')
    }catch(e){if(e instanceof TypeError)throw new Error('Parece que no hay conexión. Prueba otra vez.');throw e}
  };
  const T={'.sv':'timestamp'};
  return{modo:'vivo',yo:()=>s&&s.id,
    escucha(f,mal){
      let es=null,n=0;const abre=()=>{
        es=new EventSource(`${base}/comentarios.json?orderBy=${encodeURIComponent('"h"')}&limitToLast=300`);
        const llega=junta=>e=>{let j;try{j=JSON.parse(e.data)}catch(x){return}if(!j)return;n=0;mal(false);const p=j.path.split('/').filter(Boolean);
          if(!p.length){if(junta)for(const k in j.data)f(k,j.data[k]);else f(null,j.data)}else if(p.length===1)f(p[0],j.data)};
        es.addEventListener('put',llega(false));es.addEventListener('patch',llega(true));
        es.addEventListener('cancel',()=>{es.close();mal(true)});
        es.onerror=()=>{mal(true);if(es.readyState===2)setTimeout(abre,Math.min(60000,2000*2**n++))};
      };abre()},
    comenta:(n,t,p)=>{const i=id();return escribe(u=>({[`comentarios/${i}`]:{n,t,p,u,h:T},[`turnos/${u}/c`]:T}),'No se ha publicado. Espera unos segundos entre un comentario y otro.')},
    borra:i=>escribe(()=>({[`comentarios/${i}`]:null}),'No se ha podido borrar.'),
    reporta:o=>{const i=id();return escribe(u=>({[`reportes/${i}`]:{...o,u,h:T},[`turnos/${u}/r`]:T}),'No se ha enviado. Espera un minuto entre un reporte y otro.')}};
};
