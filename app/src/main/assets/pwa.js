(()=>{
const $=i=>document.getElementById(i), web=!window.Android, m=$('m');
if($('comp'))$('comp').onclick=async()=>{
 const repo=window.Android?.repo?.(), url=web?location.origin+location.pathname:!repo?'https://play.google.com/store/apps/details?id=com.codemarket.testers':'https://github.com/'+repo+'/releases/latest';
 const texto='12Testers: conseguí testers para tu app. '+url;
 try{if(window.Android?.compartir)Android.compartir(texto);else if(navigator.share)await navigator.share({text:texto});else{await navigator.clipboard.writeText(texto);alert('Enlace copiado')}}catch(e){}
};
if(!web)return;
const franja=(texto,boton,fn)=>{const d=document.createElement('div');d.className='c nueva';d.innerHTML='<b></b><br>';d.firstChild.textContent=texto;const b=document.createElement('button');b.textContent=boton;b.onclick=()=>fn(d);d.append(b);m.before(d)};
let pedido=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();pedido=e;franja('Instalá 12Testers en tu teléfono','Instalar',d=>{pedido.prompt();d.remove()})});
if(/iphone|ipad/i.test(navigator.userAgent)&&!navigator.standalone)franja('En iPhone: tocá Compartir y después "Agregar a inicio"','Entendido',d=>d.remove());
if('Notification'in window&&Notification.permission==='default')franja('Recibí avisos mientras la app está abierta','Activar',async d=>{await Notification.requestPermission();d.remove()});
const vistos=new Set();
window.avisoWeb=async(id,t,x)=>{if(vistos.has(id)||window.Notification?.permission!=='granted')return;vistos.add(id);(await navigator.serviceWorker.ready).showNotification(t,{body:x,tag:id,icon:'icon-192.png'})};
if(!('serviceWorker'in navigator))return;
let tocado=false;
navigator.serviceWorker.register('sw.js').then(r=>{
 const avisar=()=>franja('Hay una versión nueva de la app','Actualizar',()=>{tocado=true;r.waiting?.postMessage('actualizar')});
 if(r.waiting)avisar();
 r.onupdatefound=()=>{const w=r.installing;w.onstatechange=()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)avisar()}};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update()});
});
navigator.serviceWorker.addEventListener('controllerchange',()=>{if(tocado)location.reload()});
})();
