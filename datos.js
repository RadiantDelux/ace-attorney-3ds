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
  const T={'.sv':'timestamp'};let refresca=()=>null;
  return{modo:'vivo',yo:()=>s&&s.id,
    // En vivo mientras haya hueco. Si Firebase no da conexión (el plan gratuito admite unas 100 a la vez), pregunta cada 30 segundos y sigue intentando entrar en vivo
    escucha(f,mal){
      const cada=cfg.cada||30000,url=`${base}/comentarios.json?orderBy=${encodeURIComponent('"h"')}&limitToLast=300`;
      let es=null,n=0,reloj=0,espera=0,v=0,ultimo=0,vivo=false;
      const anota=o=>{for(const k in o||{})if(o[k]&&o[k].h>ultimo)ultimo=o[k].h};
      const mira=async todo=>{   // casi siempre solo lo nuevo; cada 10 veces, todo, para quitar los borrados
        if(vivo||(document.hidden&&!todo))return;
        todo=todo||!ultimo||v%10===0;v++;
        try{const r=await fetch(todo?url:`${url}&startAt=${ultimo+1}`);if(!r.ok)throw 0;const j=await r.json();if(vivo)return;anota(j);mal(false);if(todo)f(null,j);else for(const k in j||{})f(k,j[k])}catch(e){if(!vivo)mal(true)}
      };
      const respaldo=()=>{if(!reloj){reloj=setInterval(mira,cada);mira(true)}};
      const entra=()=>{vivo=true;n=0;clearTimeout(espera);clearInterval(reloj);reloj=0;mal(false)};
      const falla=()=>{vivo=false;clearTimeout(espera);respaldo();if(!es||es.readyState===2){es=null;setTimeout(abre,Math.min(300000,cada*2**n++)*(.7+Math.random()*.6))}};
      const abre=()=>{
        es=new EventSource(url);clearTimeout(espera);espera=setTimeout(respaldo,8000);
        const llega=junta=>e=>{let j;try{j=JSON.parse(e.data)}catch(x){return}if(!j)return;entra();const p=j.path.split('/').filter(Boolean);
          if(!p.length){anota(j.data);if(junta)for(const k in j.data)f(k,j.data[k]);else f(null,j.data)}else if(p.length===1){anota({x:j.data});f(p[0],j.data)}};
        es.addEventListener('put',llega(false));es.addEventListener('patch',llega(true));
        es.addEventListener('cancel',()=>{es.close();falla()});es.onerror=falla;
      };
      document.addEventListener('visibilitychange',()=>{if(!document.hidden&&reloj)mira()});
      refresca=()=>vivo?null:mira(true);abre()},
    comenta:(n,t,p)=>{const i=id();return escribe(u=>({[`comentarios/${i}`]:{n,t,p,u,h:T},[`turnos/${u}/c`]:T}),'No se ha publicado. Espera unos segundos entre un comentario y otro.').then(()=>refresca())},
    borra:i=>escribe(()=>({[`comentarios/${i}`]:null}),'No se ha podido borrar.').then(()=>refresca()),
    reporta:o=>{const i=id();return escribe(u=>({[`reportes/${i}`]:{...o,u,h:T},[`turnos/${u}/r`]:T}),'No se ha enviado. Espera un minuto entre un reporte y otro.')}};
};
