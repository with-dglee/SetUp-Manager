// Online-only app: never cache authenticated responses or private files.
self.addEventListener('install',event=>{self.skipWaiting()});
self.addEventListener('activate',event=>{event.waitUntil(self.clients.claim())});
self.addEventListener('fetch',event=>{
 if(event.request.method==='GET'&&new URL(event.request.url).origin===self.location.origin){
  event.respondWith(fetch(event.request).catch(()=>new Response('인터넷 연결 후 다시 실행해 주세요.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})));
 }
});
