const BUILD = 'm20261214adclean1';
const CACHE = 'sz8hclwt-'+BUILD;
/* install 绝不预缓存网络资源：只建缓存 + 秒激活。
   旧版在 install 里 c.add('./')，会把慢源站的 index.html 拉完才激活，
   导致二次访问缓存长期不生效。导航壳改由 fetch 拦截时后台回填。 */
self.addEventListener('install', e=>{
  e.waitUntil(caches.open(CACHE).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch', e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  const u=new URL(req.url);
  if(u.origin!==location.origin) return;  /* 跨域 CDN 交给浏览器 HTTP 缓存 */
  if(req.mode==='navigate'){
    e.respondWith(fetch(req).then(function(r){
      if(r && r.ok){ var cp=r.clone(); caches.open(CACHE).then(function(c){
        c.put('./',cp); c.put('index.html',cp.clone());
      }); }
      return r;
    }).catch(function(){ return caches.match('index.html')||caches.match('./'); }));
    return;
  }
  /* 代码文件网络优先 + 后台回填，避免旧 app.js 被缓存后永不更新 */
  const isCode = u.pathname.endsWith('.js') || u.pathname.endsWith('.html');
  if(isCode){
    e.respondWith(fetch(req).then(r=>{
      if(r.ok){ const cp=r.clone(); caches.open(CACHE).then(c=>c.put(req,cp)); }
      return r;
    }).catch(()=>caches.match(req).then(hit=>hit||caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(req).then(hit=>{
    if(hit) return hit;
    return fetch(req).then(r=>{
      if(r.ok && /\.(webp|jpg|png)$/.test(u.pathname)){
        const cp=r.clone(); caches.open(CACHE).then(c=>c.put(req,cp));
      }
      return r;
    }).catch(()=>caches.match('index.html'));
  }));
});
