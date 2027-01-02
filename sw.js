// Canlı Atlas: önce ağ, çevrimdışıysa önbellek. Veri dosyaları uygulamanın kendi önbelleğinde (za-data) durur.
const V='ca-shell-5';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('ca-shell-')&&k!==V)await caches.delete(k);await self.clients.claim()})())});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
 e.respondWith((async()=>{try{const res=await fetch(r,{cache:'no-cache'});if(res.ok&&res.status===200&&!u.pathname.includes('/p/')){const c=await caches.open(V);c.put(/\.js$/.test(u.pathname)?u.origin+u.pathname:r,res.clone())}return res}
  catch(err){const m=await caches.match(r,{ignoreSearch:true});if(m)return m;if(r.mode==='navigate'){const i=await caches.match('./')||await caches.match('index.html');if(i)return i}throw err}})())});

// Günlük "bugün tarihte" bildirimi: tıklayınca uygulamayı aç; destekleyen tarayıcılarda periyodik arka plan eşitlemesi
self.addEventListener('notificationclick',e=>{e.notification.close();const adm=e.notification.data?.adm,y=e.notification.data?.day?'day':e.notification.data?.y;e.waitUntil((async()=>{const cs=await clients.matchAll({type:'window',includeUncontrolled:true});for(const c of cs){if('focus' in c){await c.focus();if(adm){c.postMessage({type:'adm'});return}if(y!=null)c.postMessage({type:'otd',y:y==='day'?null:y,day:y==='day'});return}}return clients.openWindow('./'+(adm?'#yonetim':y!=null?'#otd='+y:''))})())});
self.addEventListener('periodicsync',e=>{if(e.tag==='otd-daily')e.waitUntil((async()=>{try{
 const tr=(self.navigator.language||'en').toLowerCase().startsWith('tr'),d=new Date(),k=String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 const D=await (await fetch('otd.json')).json(),x=D[k];if(!x)return;const l=(tr&&x.tr.length?x.tr:x.en).filter(v=>v[1].length<160);if(!l.length)return;
 const all=[...(tr&&x.tr.length?x.tr:x.en)].sort((p,q)=>p[0]-q[0]),yr=v=>v<0?(tr?'MÖ '+(-v):(-v)+' BC'):String(v);let body='';for(const [y,t] of all){const ln=yr(y)+' · '+t;if((body+ln).length>1500)break;body+=(body?'\n':'')+ln}
 await self.registration.showNotification((tr?'Bugün tarihte · ':'On this day · ')+d.toLocaleDateString(tr?'tr-TR':'en-US',{day:'numeric',month:'long'}),{body,icon:'icon-192.png',badge:'icon-192.png',tag:'otd',data:{url:'./#otd=day',day:1}})}catch(err){}})())});

// Sunucudan gelen günlük "bugün tarihte" bildirimi (Web Push)
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(err){d={title:'Canlı Atlas',body:e.data?e.data.text():''}}
 if(d.adm)return e.waitUntil(self.registration.showNotification(d.title,{body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',tag:d.tag||'adm',data:{adm:1}}));   // sahibe özel: yeni kayıt, deneme isteği
 e.waitUntil(self.registration.showNotification(d.title||'Canlı Atlas',{body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',tag:'otd',data:{url:'./#otd=day',day:1}}))});