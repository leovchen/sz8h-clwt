const BUILD = 'm20261215cdn2';
const CACHE_PREFIX = 'sz8hclwt-';
const CACHE = CACHE_PREFIX + BUILD;
const IMG_CACHE = CACHE_PREFIX + 'img-' + BUILD;

/* install 绝不预缓存网络资源：只建缓存 + 秒激活。
   旧版在 install 里 c.add('./')，会把慢源站的 index.html 拉完才激活，
   导致二次访问缓存长期不生效。导航壳改由 fetch 拦截时后台回填。 */
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE && k !== IMG_CACHE)
      .map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);

  /* ① 跨域 CDN 图片：cache-first。
     旧版 `if(u.origin!==location.origin) return;` 直接放行，
     跨域图片永远进不了 SW 缓存，二次访问/重复做题每张图都要重新下载。 */
  if ((u.hostname === 'gcore.jsdelivr.net' || u.hostname === 'fastly.jsdelivr.net')
      && /\.(webp|png|jpe?g|gif)$/i.test(u.pathname)) {
    e.respondWith(caches.open(IMG_CACHE).then(c => c.match(req, { ignoreVary: true })).then(hit => {
      if (hit) return hit;
      return fetch(req).then(r => {
        /* 跨域 <img> 是 no-cors，response.type 为 opaque，同样可缓存 */
        if (r && (r.ok || r.type === 'opaque')) {
          const cp = r.clone();
          caches.open(IMG_CACHE).then(c => c.put(req, cp)).catch(() => {});
        }
        return r;
      }).catch(() => hit || fetch(req));
    }));
    return;
  }

  /* 跨域 CDN 数据：交给浏览器 HTTP 缓存（jsDelivr 自身缓存很稳） */
  if (u.origin !== location.origin) return;

  /* ② 页面导航：network-first，成功即回填 */
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) {
      if (r && r.ok) {
        const cp = r.clone();
        caches.open(CACHE).then(function (c) {
          c.put('./', cp); c.put('index.html', cp.clone());
        }).catch(() => {});
      }
      return r;
    }).catch(function () { return caches.match('index.html').then(h => h || caches.match('./')); }));
    return;
  }

  /* ③ 代码文件网络优先 + 后台回填，避免旧 app.js 被缓存后永不更新 */
  if (/\.(js|html)$/.test(u.pathname)) {
    e.respondWith(fetch(req).then(r => {
      if (r && r.ok) {
        const cp = r.clone();
        caches.open(CACHE).then(c => c.put(req, cp)).catch(() => {});
      }
      return r;
    }).catch(() => caches.match(req).then(hit => hit || caches.match('index.html'))));
    return;
  }

  /* ④ 同源图片：缓存优先 + 后台刷新 */
  e.respondWith(caches.match(req).then(hit => {
    if (hit) return hit;
    return fetch(req).then(r => {
      if (r && r.ok && /\.(webp|jpg|png|jpeg|gif)$/i.test(u.pathname)) {
        const cp = r.clone();
        caches.open(IMG_CACHE).then(c => c.put(req, cp)).catch(() => {});
      }
      return r;
    }).catch(() => caches.match('index.html'));
  }));
});