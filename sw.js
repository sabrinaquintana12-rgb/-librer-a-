const V='biblioteca-v9';
const CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const CDN=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!=='biblioteca-pal').map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{const d=e.data;if(d&&d.type==='pal'&&d.color)e.waitUntil(caches.open('biblioteca-pal').then(c=>c.put('pal',new Response(JSON.stringify({color:d.color})))))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin&&u.pathname.endsWith('manifest.webmanifest')){
    e.respondWith((async()=>{
      let base=null;
      try{const n=await fetch(r);if(n.ok)base=await n.json()}catch(_){}
      if(!base){const h=await (await caches.open(V)).match('./manifest.webmanifest');if(h)base=await h.json()}
      if(!base)return new Response('{}',{headers:{'content-type':'application/manifest+json'}});
      try{const p=await (await caches.open('biblioteca-pal')).match('pal');if(p){const d=await p.json();if(d&&d.color)base.theme_color=d.color}}catch(_){}
      return new Response(JSON.stringify(base),{headers:{'content-type':'application/manifest+json'}});
    })());
    return;
  }
  const same=u.origin===location.origin, cdn=CDN.includes(u.hostname);
  if(!same&&!cdn)return;
  e.respondWith((async()=>{
    const c=await caches.open(V);
    const hit=await c.match(r,{ignoreSearch:same});
    const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}
    const res=await net;
    if(res)return res;
    if(r.mode==='navigate'){const h=await c.match('./index.html');if(h)return h}
    return new Response('',{status:504});
  })());
});
