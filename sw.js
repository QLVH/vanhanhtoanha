// Lưu sẵn giao diện để mở app khi mất sóng. Dữ liệu gửi đi không qua đây.
var BAN = 'qlvh-v122';
var TEP = ['./', 'index.html', 'styles.css', 'bieutuong.css', 'chung.js', 'app.js', 'dieukhoan.js', 'db.js', 'config.js', 'api.js', 'manifest.json', 'logo-qlvh.png', 'logo-qlvh-192.png', 'logo-qlvh-180.png', 'logo-qlvh-maskable.png', 'icon.svg', 'caiapp.js', 'vendor/jsQR.js', 'vendor/qrcode.js', 'cudan.html', 'cudan.js', 'thoitiet.js', 'sinhhoc.js', 'sinhtrac.js'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(BAN).then(function (c) { return c.addAll(TEP); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== BAN; }).map(function (k) { return caches.delete(k); })); }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Mạng trước, mất sóng thì lấy bản đã lưu (để bản mới luôn được cập nhật)
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (r) {
    if (r.ok) { var c = r.clone(); caches.open(BAN).then(function (ca) { ca.put(e.request, c); }); } return r;   // không lưu bản chuyển hướng và trang lỗi
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || caches.match('index.html'); }).then(sach); }));
});
// Cloudflare Pages chuyển index.html về /: bản lưu có dấu chuyển hướng thì trình duyệt không mở được khi mất sóng, nên tạo lại
function sach(r) { return r && r.redirected ? new Response(r.body, { status: 200, headers: r.headers }) : r; }
