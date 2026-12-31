(()=>{
const $=id=>document.getElementById(id), M=$('m'), N=$('n');
const repo=()=>window.Android&&Android.repo?Android.repo():'';
let nueva=null;
async function buscarVersion(manual){
 if(!repo()||nueva){if(manual===true)alert(nueva?'Hay una versión nueva: mirá el aviso de arriba.':'Esta versión se actualiza desde Play Store.');return}
 try{const r=await fetch(`https://api.github.com/repos/${repo()}/releases/latest`);if(!r.ok)throw new Error('GitHub respondió '+r.status);
  const d=await r.json(),n=+(/^v(\d+)/.exec(d.tag_name)||[])[1],apk=(d.assets||[]).find(a=>a.name.endsWith('.apk'));
  if(!apk||!(n>Android.version())){if(manual===true)alert('Instalada: '+Android.version()+'. Última publicada: '+n+'. Estás al día.');return}
  nueva=document.createElement('div');nueva.className='c nueva';nueva.innerHTML='<b>🎉 ¡Hay una versión nueva!</b><br>Tocá el botón, descargala e instalala encima. No perdés tus datos.<br>';
  const b=document.createElement('button');b.textContent='⬇ Actualizar ahora';b.onclick=()=>Android.abrirEnlace(apk.browser_download_url);
  nueva.append(b);M.before(nueva);
  Android.notificar?.('version-'+n,'Hay una versión nueva de 12Testers','Abrí la app y tocá Actualizar ahora.');
 }catch(e){if(manual===true)alert('No pude buscar: '+e.message)}
}
buscarVersion();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)buscarVersion()});
setInterval(buscarVersion,18e5);
const GUIA='<h3>¿Cómo funciona?</h3><div class="paso"><i>1</i><div><b>Elegí una app</b> en Explorar y anotate.</div></div><div class="paso"><i>2</i><div><b>Usala cada día durante 14 días</b> y contale al desarrollador qué mejorarías.</div></div><div class="paso"><i>3</i><div><b>Publicá la tuya</b> y recibí testers.</div></div><p class="g">No se piden ni se dan estrellas o reseñas en Play Store.</p>';
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const nativo=window.Android;
if(!CONFIG.apiKey){M.innerHTML='<div class="c"><h3>Falta configurar Firebase</h3>Agregá el archivo <b>firebase.txt</b> al repositorio y volvé a compilar. Los pasos están en LEEME.txt.</div>';return}
firebase.initializeApp(CONFIG);
const auth=firebase.auth(), db=firebase.firestore();
const ADMIN='codemarketmdz@gmail.com';
const DIAS=14, hoy=()=>String(Math.floor((Date.now()-108e5)/864e5));
let yo, perfil={}, tab='explorar', turno=0;
const error=e=>alert(({'auth/email-already-in-use':'Ese correo ya tiene cuenta.','auth/invalid-credential':'Correo o contraseña incorrectos.','auth/weak-password':'La contraseña necesita 6 caracteres o más.','auth/invalid-email':'El correo no es válido.','permission-denied':'No tenés permiso para hacer eso. Si tu cuenta está suspendida, esperá 24 horas.'})[e.code]||e.message);
const boton=(txt,fn,cls)=>{const b=document.createElement('button');b.textContent=txt;if(cls)b.className=cls;b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){error(e)}b.disabled=false};return b};
const tarjeta=html=>{const d=document.createElement('div');d.className='c';d.innerHTML=html;M.append(d);return d};
const enlace=u=>nativo?nativo.abrirEnlace(u):window.open(u.replace('market://details','https://play.google.com/store/apps/details'),'_blank');
const copiar=t=>nativo?nativo.copiar(t):navigator.clipboard.writeText(t);
const esGrupo=u=>u===''||u.startsWith('https://groups.google.com/');
// De https://groups.google.com/g/nombre sale nombre@googlegroups.com
const correoGrupo=u=>{const m=/^https:\/\/groups\.google\.com\/g\/([\w.+-]+)/.exec(u||'');return m?m[1]+'@googlegroups.com':null};
function copiarCorreo(enlaceGrupo){const c=enlaceGrupo?correoGrupo(enlaceGrupo):GRUPO.correo;
 if(!c)return alert('Pegá primero el enlace de tu grupo, con la forma https://groups.google.com/g/nombre');copiar(c)}
const icono=a=>String(a.icono||'').startsWith('data:image/')?`<img class="ic" alt="" src="${esc(a.icono)}">`:`<div class="ic">${esc(String(a.nombre||'?').trim().charAt(0).toUpperCase())}</div>`;
const cabeza=(a,extra='')=>`<div class="fila">${icono(a)}<div><h3>${esc(a.nombre)}</h3>${extra}</div></div>`;
// Achica la imagen elegida a 128×128 para guardarla junto con la app.
const achicar=archivo=>new Promise((ok,mal)=>{const url=URL.createObjectURL(archivo),i=new Image();
 i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),l=Math.min(i.width,i.height);x.fillStyle='#fff';x.fillRect(0,0,128,128);x.drawImage(i,(i.width-l)/2,(i.height-l)/2,l,l,0,0,128,128);URL.revokeObjectURL(url);ok(c.toDataURL('image/jpeg',.85))};
 i.onerror=()=>mal(new Error('No pude leer esa imagen.'));i.src=url});
function selectorIcono(alElegir){const l=document.createElement('label');l.className='f';l.textContent='Ícono de tu app (imagen)';const f=document.createElement('input');f.type='file';f.accept='image/*';
 f.onchange=async()=>{if(!f.files[0])return;try{await alElegir(await achicar(f.files[0]))}catch(e){error(e)}};l.append(f);return l}
const lista=s=>s.docs.map(d=>({id:d.id,...d.data()}));

function ingreso(){
 N.hidden=true;M.innerHTML='';
 tarjeta(GUIA);
 const d=tarjeta('<h3>Entrá o creá tu cuenta</h3><p class="g">Usá el <b>mismo Gmail</b> que tenés en Play Store.</p><input id="nom" placeholder="Tu nombre (solo para crear cuenta)"><input id="co" type="email" placeholder="Gmail"><input id="cl" type="password" placeholder="Contraseña"><label class="f"><input id="ac" type="checkbox" style="width:auto"> Soy mayor de 18 y acepto los <a href="terminos.html">Términos de uso</a> y la <a href="privacidad.html">Privacidad</a> (solo para crear cuenta)</label>');
 d.append(boton('Entrar',()=>auth.signInWithEmailAndPassword($('co').value.trim(),$('cl').value)),
  boton('Crear cuenta',async()=>{const n=$('nom').value.trim();if(!n)return alert('Escribí tu nombre.');
   if(!$('ac').checked)return alert('Para crear la cuenta tenés que aceptar los Términos de uso.');
   perfil={nombre:n.slice(0,40),acepto:Date.now()};
   const r=await auth.createUserWithEmailAndPassword($('co').value.trim(),$('cl').value);
   await db.doc('users/'+r.user.uid).set(perfil);pintar()},'s'),
  boton('¿Olvidaste tu contraseña?',async()=>{const c=$('co').value.trim();if(!c)return alert('Escribí tu correo arriba y volvé a tocar este botón.');await recuperar(c)},'s'));
}

async function recuperar(correo){await auth.sendPasswordResetEmail(correo);alert('Te mandamos un correo a '+correo+' para poner una contraseña nueva. Si no lo ves, revisá Spam.')}

// Quien ya tenía cuenta acepta los términos una vez antes de seguir.
function terminos(){
 N.hidden=true;M.innerHTML='';
 const d=tarjeta('<h3>Antes de seguir</h3><p>Para publicar y probar apps tenés que ser mayor de 18 y aceptar los <a href="terminos.html">Términos de uso</a> y la <a href="privacidad.html">Política de privacidad</a>.</p>');
 d.append(boton('Acepto',async()=>{perfil={...perfil,nombre:perfil.nombre||'Tester',acepto:Date.now()};await db.doc('users/'+yo.uid).set(perfil);pintar()}),boton('Salir',()=>auth.signOut(),'s'));
}
const bloqueados=()=>perfil.bloqueados||[];
async function bloquear(uid){const b=[...new Set([...bloqueados(),uid])];await db.doc('users/'+yo.uid).update({bloqueados:b});perfil.bloqueados=b}
async function denunciar(appId,contra,que){
 const m=(prompt('¿Qué está mal en '+que+'? Lo revisa CodeMarket.')||'').trim();if(!m)return;
 await db.collection('reportes').add({de:yo.uid,appId,contra,motivo:m.slice(0,500),creado:Date.now()});alert('Denuncia enviada. Gracias.')}
function moderar(d,a){
 d.append(boton('Denunciar',()=>denunciar(a.id,a.dueno,'esta app'),'s'),
  boton('Bloquear desarrollador',async()=>{if(!confirm('No vas a ver más sus apps. ¿Bloquear?'))return;await bloquear(a.dueno);pintar()},'s'));
}
const detalle=a=>`<p><b>Para qué sirve:</b> ${esc(a.descripcion||'El desarrollador todavía no la describió.')}</p>${a.probar?`<p><b>Qué probar:</b> ${esc(a.probar)}</p>`:''}`;

// Mis inscripciones como tester, con los días que ya cumplí en cada una.
async function misPruebas(){
 const ins=lista(await db.collection('inscripciones').where('uid','==',yo.uid).get());
 await Promise.all(ins.map(async i=>{
  const [a,d]=await Promise.all([db.doc('apps/'+i.appId).get(),db.collection('inscripciones/'+i.id+'/dias').get()]);
  i.app=a.exists?a.data():null;i.dias=d.size;i.hoy=d.docs.some(x=>x.id===hoy());
  if(!i.app||i.app.estado!=='abierta'||!nativo?.instalada)return;
  const esta=nativo.instalada(i.app.paquete);
  if(esta!==!!i.instalada){i.instalada=esta;try{await db.doc('inscripciones/'+i.id).update({instalada:esta})}catch(e){}}
  // Con el permiso de uso, el día se suma solo al pasar 1 minuto dentro de la app.
  i.segundos=nativo.permisoUso()?nativo.segundos(i.app.paquete):0;
  if(!i.hoy&&i.segundos>=60){try{await db.doc(`inscripciones/${i.id}/dias/${hoy()}`).set({v:'uso'});i.hoy=true;i.dias++}catch(e){}}
 }));
 const vivas=ins.filter(i=>i.app&&i.app.estado!=='cerrada');
 nativo?.vigilar(CONFIG.projectId,CONFIG.apiKey,JSON.stringify(vivas.filter(i=>i.app.estado==='revision').map(i=>i.appId)),vivas.filter(i=>i.app.estado==='abierta'&&i.dias<DIAS).length);
 nativo?.pruebas?.(JSON.stringify(vivas.filter(i=>i.app.estado==='abierta'&&i.dias<DIAS).map(i=>({id:i.id,paquete:i.app.paquete}))));
 return ins;
}
async function borrarApp(a){
 if(!confirm('¿Quitar "'+a.nombre+'" de 12Testers? No se puede deshacer. Play Store no cambia.'))return;
 for(const x of (await db.collection(`apps/${a.id}/cupos`).get()).docs)await x.ref.delete();
 await db.doc('apps/'+a.id).delete();cache={};pintar()}

async function explorar(vale){
 const [apps,ins]=await Promise.all([db.collection('apps').where('estado','in',['revision','abierta','produccion']).limit(100).get(),misPruebas()]);
 const filas=await Promise.all(lista(apps).map(async a=>({...a,anotados:(await db.collection('apps/'+a.id+'/cupos').get()).size})));
 if(!vale())return;M.innerHTML='<input id="bus" type="search" placeholder="🔍 Buscar una app"><h2>Apps que buscan testers</h2>';
 const g=document.createElement('div');g.className='c';g.innerHTML=ins.length?'<details><summary><b>¿Cómo funciona?</b></summary>'+GUIA+'</details>':GUIA;M.prepend(g);
 const plano=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const tarjetas=[];
 const libres=filas.filter(a=>a.estado!=='produccion'&&a.dueno!==yo.uid&&!bloqueados().includes(a.dueno)&&!ins.some(i=>i.appId===a.id)&&a.anotados<a.cupo).sort((a,b)=>b.anotados/b.cupo-a.anotados/a.cupo);
 const propias=filas.filter(a=>a.dueno===yo.uid&&a.estado!=='produccion');
 const publicadas=filas.filter(a=>a.estado==='produccion'&&!bloqueados().includes(a.dueno)).sort((a,b)=>(b.dueno===yo.uid)-(a.dueno===yo.uid));
 if(!libres.length&&!propias.length)tarjeta('Por ahora no hay apps nuevas para probar.');
 for(const a of propias){
  const d=tarjeta(`${cabeza(a,'<span class="ok">Tu app: así la ven los demás</span>')}${detalle(a)}<div class="bar"><i style="width:${a.anotados/a.cupo*100}%"></i></div>${a.anotados} de ${a.cupo} testers · ${a.estado==='abierta'?'<span class="ok">Prueba abierta</span>':'<span class="al">En revisión</span>'}`);
  tarjetas.push([d,plano(a.nombre+' '+a.descripcion)]);
 }
 const nada=tarjeta('No encontré ninguna app con ese nombre.');nada.hidden=true;
 $('bus').oninput=()=>{const q=plano($('bus').value.trim());let n=0;for(const[d,t]of tarjetas){d.hidden=!t.includes(q);if(!d.hidden)n++}nada.hidden=!q||n>0};
 for(const a of libres){
  const d=tarjeta(`${cabeza(a)}${detalle(a)}<div class="bar"><i style="width:${a.anotados/a.cupo*100}%"></i></div>${a.anotados} de ${a.cupo} testers · ${a.estado==='abierta'?'<span class="ok">Prueba abierta</span>':'<span class="al">En revisión: reservá tu lugar</span>'}`);
  tarjetas.push([d,plano(a.nombre+' '+a.descripcion)]);
  d.append(document.createElement('br'),boton(a.estado==='abierta'?'Quiero probarla':'Reservar lugar',async()=>{
   const ref=db.collection('inscripciones').doc();
   await ref.set({appId:a.id,uid:yo.uid,dueno:a.dueno,nombre:perfil.nombre||'Tester',comentario:'',creado:Date.now()});
   await db.doc(`apps/${a.id}/cupos/${yo.uid}`).set({ok:true});
   tab='hoy';pintar()}));
  moderar(d,a);
 }
 if(publicadas.length){const h=document.createElement('h2');h.textContent='Ya en Play Store';M.append(h)}
 for(const a of publicadas){
  const d=tarjeta(`${cabeza(a,`<span class="ok">${a.dueno===yo.uid?'Tu app · ':''}Publicada</span>`)}${detalle(a)}`);
  tarjetas.push([d,plano(a.nombre+' '+a.descripcion)]);
  d.append(boton('Ver en Play Store',()=>enlace('market://details?id='+a.paquete),'s'));
  if(a.dueno!==yo.uid){moderar(d,a);if(yo.email===ADMIN)d.append(boton('Borrar app (admin)',async()=>{if(!confirm('¿Borrar "'+a.nombre+'" de 12Testers?'))return;await db.doc('apps/'+a.id).delete();cache={};pintar()},'r'))}else d.append(boton('Borrar app',()=>borrarApp(a),'r'));
 }
}

async function misDeHoy(vale){
 const ins=await misPruebas();if(!vale())return;M.innerHTML='<h2>Mis pruebas</h2>';
 if(nativo?.permisoUso&&!nativo.permisoUso()){const p=tarjeta('<h3>Verificación automática</h3><p class="g">Con el permiso <b>Acceso a datos de uso</b>, 12Testers lee <b>cuánto tiempo usaste las apps que estás probando</b> y suma el día solo. Ese dato (el día cumplido) lo ve el desarrollador. No se miran otras apps.</p>');
  p.append(boton('Aceptar y activar',()=>nativo.pedirPermisoUso()))}
 const g=tarjeta(`<b>Paso 1 (una sola vez):</b> unite al <b>grupo CodeMarket</b> con tu Gmail y ya quedás habilitado para todas las apps que lo usan. Si una app usa su propio grupo, abajo te aparece su botón.<br>`);g.append(boton('Unirme al grupo',()=>enlace(GRUPO.enlace),'s'));
 if(!ins.length)tarjeta('Todavía no te anotaste en ninguna. Mirá en Explorar.');
 ins.sort((a,b)=>a.hoy-b.hoy);
 for(const i of ins.filter(i=>!(perfil.ocultas||[]).includes(i.id))){
  const a=i.app;if(!a)continue;
  const estado=a.estado==='revision'?'<span class="al">Esperando que salga de revisión. Te avisamos.</span>':a.estado==='cerrada'?'Prueba terminada':a.estado==='produccion'?'<span class="ok">Ya está publicada en Play Store</span>':i.hoy?'<span class="ok">✔ Hoy ya cumpliste</span>':'<span class="al">Falta abrirla hoy</span>';
  const d=tarjeta(`${cabeza(a)}${detalle(a)}<div class="bar"><i style="width:${Math.min(100,i.dias/DIAS*100)}%"></i></div>Día ${i.dias} de ${DIAS} · ${estado}`);
  if(a.estado==='produccion')d.append(boton('Ver en Play Store',()=>enlace('market://details?id='+a.paquete),'s'));
  if(a.grupo&&(a.estado==='abierta'||a.estado==='revision')){
   d.insertAdjacentHTML('beforeend','<p class="g">Esta app usa <b>su propio grupo</b>: unite a ese antes de aceptar la invitación.</p>');
   d.append(boton('Unirme al grupo de esta app',()=>enlace(a.grupo),'s'),document.createElement('br'));
  }
  if(a.estado==='abierta'){
   const auto=nativo?.permisoUso?.();
   if(nativo?.instalada)d.insertAdjacentHTML('beforeend',i.instalada?`<p class="ok">✔ Instalada${auto&&!i.hoy?` · hoy usaste ${i.segundos} de 60 segundos`:''}</p>`:'<p class="al">Todavía no está instalada</p>');
   d.append(boton('1. Aceptar invitación',()=>enlace(a.link),'s'),
    boton('2. Instalar',()=>enlace('market://details?id='+a.paquete),'s'),
    boton(nativo?'3. Abrir la app':'3. Probar: abrir desde Play Store',async()=>{
     if(!nativo){enlace('market://details?id='+a.paquete);return}if(!nativo.abrirApp?.(a.paquete))return alert('Primero instalala (paso 2).');
     if(!auto&&!i.hoy&&confirm('¿La usaste 1 minuto hoy? (Activá la verificación automática para no tener que confirmarlo.)')){await db.doc(`inscripciones/${i.id}/dias/${hoy()}`).set({v:'declarado'});pintar()}
    }));
  }
  if(a.estado==='abierta'&&!nativo&&!i.hoy)d.append(boton('✔ Ya la usé 1 minuto hoy',async()=>{await db.doc(`inscripciones/${i.id}/dias/${hoy()}`).set({v:'declarado'});cache={};pintar()}));
  d.append(boton('💬 Chatear con el desarrollador',()=>abrirChat(i.id,a.nombre,a.dueno,i.appId,a.nombre,false),'s'),
   boton(a.estado==='produccion'||a.estado==='cerrada'?'Quitar de mis pruebas':'Dejar de probar',async()=>{if(!confirm('Se borran tus días y el chat de esta app. ¿Quitarla?'))return;
    try{await avisar(i.id,i.dueno,a.nombre,'Dejé de probar tu app.')}catch(e){}
    await borrar(i.id,i.appId,yo.uid);cache={};pintar()},'s'));
  if(i.dias>=DIAS)d.append(boton('Borrar de mi lista',async()=>{if(!confirm('Ya cumpliste los 14 días. ¿Sacarla de tu lista?'))return;
   const o=[...(perfil.ocultas||[]),i.id];await db.doc('users/'+yo.uid).update({ocultas:o});perfil.ocultas=o;cache={};pintar()},'r'));
  moderar(d,{id:i.appId,dueno:i.dueno});
 }
}

async function mias(vale){
 const [s,ins]=await Promise.all([db.collection('apps').where('dueno','==',yo.uid).get(),misPruebas()]);
 const apps=lista(s);
 for(const a of apps){
  a.testers=lista(await db.collection('inscripciones').where('dueno','==',yo.uid).where('appId','==',a.id).get());
  await Promise.all(a.testers.map(async t=>{const d=await db.collection(`inscripciones/${t.id}/dias`).get();t.dias=d.size;t.ultimo=Math.max(0,...d.docs.map(x=>+x.id));t.decl=d.docs.some(x=>x.data().v==='declarado')}));
 }
 if(!vale())return;M.innerHTML='<h2>Mis apps</h2>';
 for(const a of apps){
  const d=tarjeta(`${cabeza(a,`<div class="g">${esc(a.paquete)}</div>`)}${a.testers.length} de ${a.cupo} testers · ${a.estado==='abierta'?'<span class="ok">Prueba abierta</span>':a.estado==='cerrada'?'Cerrada':a.estado==='produccion'?'<span class="ok">En producción</span>':'<span class="al">En revisión</span>'}`);
  for(const t of a.testers.filter(t=>!bloqueados().includes(t.uid))){
   const atraso=t.ultimo?+hoy()-t.ultimo:null;
   d.insertAdjacentHTML('beforeend',`<hr><b>${esc(t.nombre)}</b><div>${t.dias} de ${DIAS} días${t.decl?' (algunos declarados)':''} · ${t.dias===0?'<span class="al">sin abrir</span>':atraso>1?`<span class="al">${atraso} días sin abrir</span>`:'<span class="ok">al día</span>'}${t.instalada===true?' · instalada':t.instalada===false?' · <span class="al">sin instalar</span>':''}</div>`);
   d.append(boton('💬 Chat',()=>abrirChat(t.id,t.nombre,t.uid,a.id,a.nombre,true),'s'));
  }
  d.append(document.createElement('br'));
  if(a.estado==='abierta'||a.estado==='revision')d.append(boton('🚀 Ya está en producción: avisar',async()=>{if(!confirm('¿Ya está publicada en Play Store? Se avisa a tus testers y deja de buscar más.'))return;await db.doc('apps/'+a.id).update({estado:'produccion'});await aTodos(a,textoProduccion(a));pintar()}));
  if(a.estado==='produccion')d.append(boton('📣 Avisar a los testers que está en producción',async()=>{const n=await aTodos(a,textoProduccion(a));alert(n?`Aviso enviado a ${n} tester(s).`:'No tenés testers en esta app.')}));
  if(a.testers.length&&a.testers.every(t=>t.dias>=DIAS))d.insertAdjacentHTML('beforeend','<p class="ok">✔ Todos tus testers completaron los 14 días</p>');
  d.append(boton('Borrar app',()=>borrarApp(a),'r'));
  const ed=document.createElement('div');ed.hidden=!(a.estado!=='produccion'&&a.estado!=='cerrada'&&!a.link);
  const ver=boton('✏️ Editar datos',()=>{ed.hidden=!ed.hidden},'s');d.append(ver,ed);
  ed.append(selectorIcono(async v=>{await db.doc('apps/'+a.id).update({icono:v});pintar()}));
  ed.insertAdjacentHTML('beforeend','<label class="f">Para qué sirve</label>');
  const ds=document.createElement('textarea');ds.maxLength=600;ds.rows=4;ds.value=a.descripcion||'';
  const pr=document.createElement('textarea');pr.maxLength=300;pr.value=a.probar||'';pr.placeholder='Qué querés que prueben';
  ed.append(ds,pr,boton('Guardar descripción',async()=>{const v=ds.value.trim();if(v.length<20)return alert('Contá para qué sirve tu app (al menos 20 letras).');await db.doc('apps/'+a.id).update({descripcion:v,probar:pr.value.trim()});pintar()},'s'));
  const l=document.createElement('input');l.placeholder='Enlace de prueba: https://play.google.com/apps/testing/…';l.value=a.link||'';
  ed.append(document.createElement('br'),l);
  const gp=document.createElement('input');gp.placeholder='Tu grupo (vacío = grupo CodeMarket): https://groups.google.com/g/…';gp.value=a.grupo||'';
  ed.append(gp,boton('Guardar mi grupo',async()=>{const v=gp.value.trim();if(!esGrupo(v))return alert('Pegá el enlace de un grupo de Google, o dejalo vacío.');await db.doc('apps/'+a.id).update({grupo:v});pintar()},'s'));
  if(a.estado!=='produccion')ed.append(boton(a.estado==='abierta'?'Guardar enlace':'✔ Ya está aprobada: avisar',async()=>{
    const v=l.value.trim();if(!v.startsWith('https://play.google.com/'))return alert('Pegá el enlace de prueba de Play Console.');
    const era=a.estado;await db.doc('apps/'+a.id).update({link:v,estado:'abierta'});if(era==='revision')try{await aTodos(a,`✅ ${a.nombre} ya está lista para probar. Entrá en Mis pruebas.`)}catch(e){}cache={};pintar()}),
   boton(a.grupo?'Copiar correo de mi grupo':'Copiar correo del grupo CodeMarket',()=>copiarCorreo(a.grupo),'s'));
  if(a.estado!=='cerrada'&&a.estado!=='produccion')ed.append(boton('Cerrar prueba',async()=>{if(confirm('¿Cerrar la prueba?')){await db.doc('apps/'+a.id).update({estado:'cerrada'});pintar()}},'r'));
 }
 const f=tarjeta('<h3>Publicar una app</h3><p class="g">Antes, agregá el grupo elegido en Play Console → Prueba cerrada → Verificadores.</p><input id="an" placeholder="Nombre" maxlength="50"><input id="ap" placeholder="Paquete (ej: com.empresa.app)"><textarea id="ad" rows="4" placeholder="¿Para qué sirve tu app? Contá qué hace y para quién es" maxlength="600"></textarea><textarea id="at" placeholder="Qué querés que prueben (opcional)" maxlength="300"></textarea><p><b>¿Con qué grupo van a probar tu app?</b></p><select id="ae"><option value="general">Grupo CodeMarket (recomendado)</option><option value="propio">Mi propio grupo</option></select><p class="g" id="ax"></p><input id="ag" hidden placeholder="Enlace de tu grupo: https://groups.google.com/g/…"><select id="aq"><option value="14">14 testers</option><option value="18" selected>18 testers (recomendado)</option><option value="20">20 testers</option></select>');
 let nuevoIcono='';
 const vista=document.createElement('img');vista.className='ic';vista.alt='';vista.hidden=true;
 $('ap').after(selectorIcono(async v=>{nuevoIcono=v;vista.src=v;vista.hidden=false}),vista);
 const explicar=()=>{const p=$('ae').value==='propio';$('ag').hidden=!p;$('ax').textContent=p?'Cada tester tiene que unirse también a tu grupo, así que sumarlos suele tardar más. Agregá TU grupo como verificador en Play Console y permití que cualquiera se una.':'Sumás testers más rápido: ya están en este grupo y no tienen que dar un paso más. Agregá '+GRUPO.correo+' como verificador en Play Console.'};
 $('ae').onchange=explicar;explicar();
 const bc=boton('Copiar correo del grupo CodeMarket',()=>{const p=$('ae').value==='propio',v=$('ag').value.trim();if(p&&!v)return alert('Pegá primero el enlace de tu grupo.');copiarCorreo(p?v:'')},'s');
 $('ae').addEventListener('change',()=>{bc.textContent=$('ae').value==='propio'?'Copiar correo de mi grupo':'Copiar correo del grupo CodeMarket'});
 f.append(bc,boton('Publicar',async()=>{
  const nombre=$('an').value.trim(),paquete=$('ap').value.trim();
  if(!nombre||!/^[a-zA-Z]\w*(\.[a-zA-Z]\w*)+$/.test(paquete))return alert('Completá el nombre y un paquete válido.');
  if($('ad').value.trim().length<20)return alert('Contá para qué sirve tu app (al menos 20 letras).');
  const propio=$('ae').value==='propio', grupo=propio?$('ag').value.trim():'';if(!esGrupo(grupo)||(propio&&!grupo))return alert('El grupo tiene que ser un enlace de groups.google.com.');
  await db.collection('apps').add({icono:nuevoIcono,grupo,dueno:yo.uid,nombre,paquete,descripcion:$('ad').value.trim(),probar:$('at').value.trim(),cupo:+$('aq').value,sdk:false,estado:'revision',link:'',creado:Date.now()});pintar()}));
}

async function miPerfil(vale){
 const ins=await misPruebas();if(!vale())return;M.innerHTML='<h2>Perfil</h2>';
 const completas=ins.filter(i=>i.dias>=DIAS).length;
 const mias=(await db.collection('apps').where('dueno','==',yo.uid).get()).size;if(!vale())return;
 const probando=ins.filter(i=>i.app&&(i.app.estado==='revision'||i.app.estado==='abierta')).length;
 const dos=document.createElement('div');dos.className='dos';dos.innerHTML=`<div class="c"><b>${mias}</b>Mis apps publicadas</div><div class="c"><b>${probando}</b>Apps que estoy probando</div>`;
 [['mias',0],['hoy',1]].forEach(([k,n])=>dos.children[n].onclick=()=>{tab=k;pintar()});M.append(dos);
 const d=tarjeta(`<h3>${esc(perfil.nombre)}</h3><div class="g">${esc(yo.email)}</div><p>Pruebas completas: <b>${completas}</b> de ${ins.length}</p><p class="g">Los desarrolladores ven tu nombre, los días que usaste su app y lo que les escribas por chat.</p>`);
 tarjeta('<p class="g">Versión '+(nativo?.version?.()||'web')+'</p><h3>Desarrollador</h3><b>CodeMarket Sistemas</b><br>Instagram: @codemarket.mdz<br>WhatsApp: +54 9 261 511-7220');
 if(nativo)d.append(boton('Buscar actualizaciones',()=>buscarVersion(true)));
 d.append(boton('Cambiar contraseña',()=>recuperar(yo.email),'s'));
 d.append(boton('Términos de uso',()=>{location.href='terminos.html'},'s'));
 if(bloqueados().length)d.append(boton(`Desbloquear (${bloqueados().length})`,async()=>{await db.doc('users/'+yo.uid).update({bloqueados:[]});perfil.bloqueados=[];pintar()},'s'));
 if(yo.email===ADMIN){
  const rs=lista(await db.collection('reportes').limit(50).get());if(!vale())return;
  const m=tarjeta(`<h3>Denuncias (${rs.length})</h3>`);
  for(const r of rs){const a=await db.doc('apps/'+r.appId).get();
   m.insertAdjacentHTML('beforeend',`<hr><b>${esc(a.exists?a.data().nombre:'App borrada')}</b><div class="g">${esc(r.motivo)}<br>Denunciado: ${esc(r.contra)}</div>`);
   if(a.exists)m.append(boton('Quitar app',async()=>{if(confirm('¿Quitar esta app de la lista?')){await db.doc('apps/'+r.appId).delete();await db.doc('reportes/'+r.id).delete();pintar()}},'r'));
   m.append(boton('Suspender 24 h',async()=>{if(confirm('¿Suspender al denunciado por 24 horas?')){await db.doc('suspensiones/'+r.contra).set({hasta:firebase.firestore.Timestamp.fromMillis(Date.now()+864e5)});alert('Suspendido')}},'r'));
   m.append(boton('Descartar',async()=>{await db.doc('reportes/'+r.id).delete();pintar()},'s'));
  }
 }
 d.append(boton('Cerrar sesión',()=>auth.signOut(),'s'),boton('Política de privacidad',()=>{location.href='privacidad.html'},'s'),
  boton('Borrar mi cuenta',async()=>{
   const clave=prompt('Se borran tu cuenta, tus apps y tus pruebas. Escribí tu contraseña para confirmar:');if(!clave)return;
   await yo.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(yo.email,clave));
   for(const i of ins){await borrarMensajes(i.id);for(const x of (await db.collection(`inscripciones/${i.id}/dias`).get()).docs)await x.ref.delete();await db.doc(`apps/${i.appId}/cupos/${yo.uid}`).delete();await db.doc('inscripciones/'+i.id).delete()}
   for(const t of (await db.collection('inscripciones').where('dueno','==',yo.uid).get()).docs)await borrar(t.id,t.data().appId,t.data().uid);
   for(const a of (await db.collection('apps').where('dueno','==',yo.uid).get()).docs)await a.ref.delete();
   for(const x of (await db.collection('avisos').where('para','==',yo.uid).get()).docs)await x.ref.delete();
   await db.doc('users/'+yo.uid).delete();await yo.delete()},'r'));
}

const mensajes=id=>db.collection(`inscripciones/${id}/mensajes`);
// El aviso es lo que el teléfono del otro lee en segundo plano para mostrar la notificación.
const avisar=(ins,para,app,texto)=>db.collection('avisos').add({para,de:yo.uid,ins,quien:perfil.nombre||'Tester',app:String(app||'').slice(0,50),texto:texto.slice(0,1000),creado:Date.now()});
async function enviar(ins,para,app,texto){await mensajes(ins).add({de:yo.uid,texto,creado:Date.now()});
 try{await avisar(ins,para,app,texto)}catch(e){alert('El mensaje se guardó, pero no salió el aviso. Revisá que las reglas nuevas de Firebase estén publicadas.')}}
const textoProduccion=a=>`🚀 ${a.nombre} ya está en producción en Play Store. ¡Gracias por probarla!`;
// Avisos pendientes: cuentan como "sin leer" hasta que se abre ese chat.
let sinLeer={}, oir=null;
const vistosAv=()=>JSON.parse(localStorage.getItem('avisos_vistos')||'[]');
function descartar(x){localStorage.setItem('avisos_vistos',JSON.stringify([...new Set([...vistosAv(),x.id])].slice(-500)));x.ref.delete().catch(()=>{})}
const leido=id=>+localStorage.getItem('leido_'+id)||0;
const marcarLeido=(id,t)=>localStorage.setItem('leido_'+id,Math.max(leido(id),t||0));
function globos(){
 const total=Object.values(sinLeer).reduce((s,n)=>s+n,0);
 document.querySelectorAll('[data-globo]').forEach(e=>{const n=e.dataset.globo?sinLeer[e.dataset.globo]||0:total;e.textContent=n>99?'99+':n;e.hidden=!n})}
function escuchar(){
 if(oir){oir();oir=null}sinLeer={};
 if(!yo)return;
 oir=db.collection('avisos').where('para','==',yo.uid).onSnapshot(s=>{
  const n={};
  for(const x of s.docs){const m=x.data();
   if((chatAbierto&&tab==='chat'&&m.ins===chatAbierto.id)||vistosAv().includes(x.id)){descartar(x);continue}
   nativo?.notificar?.(x.id,m.quien+' · '+m.app,m.texto);if(!nativo)window.avisoWeb?.(x.id,m.quien+' · '+m.app,m.texto);
   if(m.de===yo.uid)x.ref.delete().catch(()=>{});else n[m.ins]=(n[m.ins]||0)+1}
  sinLeer=n;globos();
 },()=>{});
}
// Manda el mismo mensaje a todos los que prueban una app.
async function aTodos(a,texto){
 const t=lista(await db.collection('inscripciones').where('dueno','==',yo.uid).where('appId','==',a.id).get()).filter(x=>!bloqueados().includes(x.uid));
 for(const x of t)await enviar(x.id,x.uid,a.nombre,texto);
 return t.length}
async function recordar(a){
 const k='rec_'+a.id;
 if(Date.now()-(+localStorage.getItem(k)||0)<12*36e5)return alert('Ya mandaste un recordatorio hace poco. Probá más tarde.');
 const n=await aTodos(a,`📣 ¡Recuerden abrir la app ${a.nombre} aunque sea por 1 minuto!!!`);
 if(n)localStorage.setItem(k,Date.now());alert(n?`Recordatorio enviado a ${n} tester(s).`:'Todavía no tenés testers en esta app.')}
async function borrarMensajes(id){for(const x of (await mensajes(id).get()).docs)await x.ref.delete()}
async function borrar(id,appId,uid){await borrarMensajes(id);await db.doc(`apps/${appId}/cupos/${uid}`).delete();await db.doc('inscripciones/'+id).delete()}
let chatAbierto=null, soltar=null;
function abrirChat(id,titulo,otro,appId,app,mio){chatAbierto={id,titulo,otro,appId,app,mio};tab='chat';pintar()}
async function chat(vale){
 if(chatAbierto)return conversacion(vale);
 const [ins,mios]=await Promise.all([misPruebas(),db.collection('inscripciones').where('dueno','==',yo.uid).get()]);
 const charlas=[
  ...ins.filter(i=>i.app).map(i=>({id:i.id,titulo:i.app.nombre,app:i.app.nombre,mio:false,rol:'La estás probando',otro:i.dueno,appId:i.appId})),
  ...await Promise.all(lista(mios).map(async t=>{const a=await db.doc('apps/'+t.appId).get();return{borrada:!a.exists,id:t.id,titulo:t.nombre,app:a.exists?a.data().nombre:'',mio:true,rol:'Prueba tu app '+(a.exists?a.data().nombre:''),otro:t.uid,appId:t.appId}}))
 ].filter(c=>!c.borrada&&!bloqueados().includes(c.otro));
 await Promise.all(charlas.map(async c=>{c.ultimo=lista(await mensajes(c.id).orderBy('creado','desc').limit(1).get())[0]}));
 const propias=lista(await db.collection('apps').where('dueno','==',yo.uid).get()).filter(a=>a.estado==='abierta');
 if(!vale())return;M.innerHTML='<h2>Chat</h2>';
 db.collection('avisos').where('para','==',yo.uid).get().then(s=>{s.docs.forEach(x=>{const k=x.data().ins;if(!charlas.some(c=>c.id===k)){descartar(x);delete sinLeer[k]}});globos()}).catch(()=>{});
 if(nativo?.ajustesBateria){const on=nativo.notificacionesActivas();
  const d=tarjeta(`${on?'':'<p class="al">Las notificaciones de 12Testers están apagadas.</p>'}<p class="g">Para que los avisos lleguen con la app cerrada, permití que funcione en segundo plano. En Huawei/Honor: Batería → Inicio de aplicaciones → 12Testers → Gestionar manualmente, con las 3 opciones activadas.</p>`);
  if(!on)d.append(boton('Activar notificaciones',()=>nativo.ajustesNotificaciones()));
  d.append(boton('Ajustes de batería',()=>nativo.ajustesBateria(),'s'),boton('Probar notificación',()=>nativo.notificar('prueba'+Date.now(),'12Testers','Las notificaciones funcionan en este teléfono.'),'s'))}
 charlas.sort((a,b)=>(b.ultimo?.creado||0)-(a.ultimo?.creado||0));
 // Un grupo por cada app propia y otro para las que estoy probando.
 const grupos=new Map(propias.map(a=>[a.id,{titulo:a.nombre,app:a,charlas:[]}]));
 for(const c of charlas){const k=c.mio?c.appId:'probando';
  if(!grupos.has(k))grupos.set(k,{titulo:c.mio?c.app:'Apps que estoy probando',charlas:[]});
  grupos.get(k).charlas.push(c)}
 if(!grupos.size)tarjeta('Todavía no hay con quién chatear. Aparecen acá las apps que probás y las personas que prueban las tuyas.');
 for(const g of grupos.values()){
  const caja=document.createElement('details');caja.open=true;
  const n=g.charlas.length;
  caja.innerHTML=`<summary class="c"><b>${esc(g.titulo)}</b> <span class="g">${n} chat${n===1?'':'s'}</span></summary>`;
  M.append(caja);
  if(g.app){const d=tarjeta('');d.append(boton('📣 Recordar a todos que la abran',()=>recordar(g.app)));caja.append(d)}
  for(const c of g.charlas){
   const d=tarjeta(`<h3>${esc(c.titulo)} <i class="globo" data-globo="${esc(c.id)}" hidden></i></h3>${c.ultimo?`<div class="g">${c.ultimo.de===yo.uid?'Vos: ':''}${esc(c.ultimo.texto.slice(0,60))}</div>`:''}`);
   d.append(boton('Abrir chat',()=>abrirChat(c.id,c.titulo,c.otro,c.appId,c.app,c.mio),'s'));caja.append(d);
  }
 }
}
function conversacion(vale){
 const c=chatAbierto;M.innerHTML='';let ultimoDelOtro='';
 if(!nativo)M.append(boton('← Volver',()=>{chatAbierto=null;pintar()},'s'));
 const h=document.createElement('h2');h.textContent=c.titulo;M.append(h);
 const caja=document.createElement('div');M.append(caja);
 const t=document.createElement('textarea');t.placeholder='Escribí un mensaje';t.maxLength=1000;
 M.append(t,boton('Enviar',async()=>{const v=t.value.trim();if(!v)return;await enviar(c.id,c.otro,c.app,v);t.value=''}),
  boton('Denunciar',()=>denunciar(c.appId,c.otro,'este chat'+(ultimoDelOtro?' (último mensaje: '+ultimoDelOtro.slice(0,150)+')':'')),'s'),
  boton('Bloquear',async()=>{if(!confirm('No van a poder escribirse más. ¿Bloquear?'))return;await bloquear(c.otro);if(c.mio)await borrar(c.id,c.appId,c.otro);chatAbierto=null;pintar()},'s'));
 if(c.mio)M.append(document.createElement('br'),boton('📣 Recordar a todos que la abran',()=>recordar({id:c.appId,nombre:c.app}),'s'));
 // Lo que ya estoy leyendo deja de figurar como sin leer.
 delete sinLeer[c.id];globos();nativo?.limpiarAvisos?.();
 db.collection('avisos').where('para','==',yo.uid).get().then(s=>s.docs.forEach(x=>{if(x.data().ins===c.id)descartar(x)})).catch(()=>{});
 soltar=mensajes(c.id).orderBy('creado').onSnapshot(s=>{
  if(!vale())return;caja.innerHTML=s.docs.length?'':'<p class="g">Todavía no hay mensajes. Contá qué probaste o qué falló.</p>';
  for(const x of s.docs){const m=x.data();marcarLeido(c.id,m.creado);const p=document.createElement('div');p.className='msg'+(m.de===yo.uid?' yo':'');p.textContent=m.texto;p.dataset.n=m.de===yo.uid?'Vos':c.mio?c.titulo:'Desarrollador';caja.append(p);if(m.de!==yo.uid)ultimoDelOtro=m.texto}
  window.scrollTo(0,document.body.scrollHeight);
 },e=>{caja.textContent='No se pudo cargar el chat.'});
}

const VISTAS={explorar:['Explorar',explorar],hoy:['Mis pruebas',misDeHoy],mias:['Mis apps',mias],chat:['Chat',chat],perfil:['Perfil',miPerfil]};
// Lo último que se vio en cada pestaña se muestra al instante mientras se actualiza.
let cache={};
async function pintar(){
 if(!yo)return ingreso();
 nativo?.sesion?.(CONFIG.projectId,CONFIG.apiKey,yo.uid,yo.refreshToken||'');
 if(!perfil.acepto)return terminos();
 const t=++turno;if(soltar){soltar();soltar=null}N.hidden=false;N.innerHTML='';
 for(const[k,[n]]of Object.entries(VISTAS)){const b=document.createElement('button');b.textContent=n;b.dataset.k=k;if(k===tab)b.className='on';b.onclick=()=>{tab=k;chatAbierto=null;pintar()};
  if(k==='chat')b.insertAdjacentHTML('beforeend',' <i class="globo" data-globo="" hidden></i>');N.append(b)}
 globos();
 const clave=tab==='chat'&&chatAbierto?null:tab;
 if(cache[clave])M.replaceChildren(...cache[clave]);else M.innerHTML='Cargando…';
 try{await VISTAS[tab][1](()=>t===turno);if(t===turno){if(clave)cache[clave]=[...M.childNodes];globos()}}
 catch(e){if(t===turno){M.innerHTML='';tarjeta('No se pudo cargar: '+esc(e.message)).append(boton('Reintentar',pintar))}}
}
// Botón "atrás" del teléfono. Devuelve true si lo resolvió la app.
window.atras=()=>{
 if(!yo)return false;
 if(chatAbierto){chatAbierto=null;pintar();return true}
 if(tab!=='explorar'){tab='explorar';pintar();return true}
 return false};
window.salirSesion=()=>auth.signOut();
window.alVolver=()=>{buscarVersion();if(yo&&tab==='hoy')setTimeout(pintar,1200)};
auth.onAuthStateChanged(async u=>{yo=u;cache={};if(u){try{perfil=(await db.doc('users/'+u.uid).get()).data()||perfil}catch(e){}}else{nativo?.sesion?.(CONFIG.projectId,CONFIG.apiKey,'','');perfil={};chatAbierto=null;tab='explorar';if(soltar){soltar();soltar=null}}escuchar();pintar()});
})();
