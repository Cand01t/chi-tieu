/* Lưu sẵn giao diện để app mở nhanh; dữ liệu luôn lấy mới từ Google Sheets */
var CACHE = 'chitieu-v151';
var SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE && k !== 'share'; }).map(function (k) { return caches.delete(k); })); }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method === 'POST' && u.origin === location.origin && /\/share\/?$/.test(u.pathname)) {   // ảnh chia sẻ từ app ngân hàng
    e.respondWith(e.request.formData().then(function (fd) {
      var f = fd.get('image');
      return caches.open('share').then(function (c) { return f ? c.put('shared-image', new Response(f, { headers: { 'content-type': f.type || 'image/jpeg' } })) : null; });
    }).then(function () { return Response.redirect(new URL('./?shared=1', self.registration.scope).href, 303); }));
    return;
  }
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // không đụng tới API Google
  // ưu tiên bản mới; mạng chậm quá 4 giây hoặc mất mạng thì mở bản lưu (tránh kẹt ở màn hình logo)
  var net = fetch(e.request, { cache: 'no-store' }).then(function (r) {
    if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
    return r;
  });
  var slow = new Promise(function (res) { setTimeout(res, 4000); }).then(function () { return caches.match(e.request, { ignoreSearch: true }); });
  e.respondWith(Promise.race([net.catch(function () { return null; }), slow]).then(function (r) {
    return r || net.catch(function () { return caches.match(e.request, { ignoreSearch: true }); });
  }).then(function (r) { return r || caches.match(e.request, { ignoreSearch: true }); }));
});
