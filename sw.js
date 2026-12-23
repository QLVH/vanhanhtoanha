// Lưu sẵn giao diện để mở app ngay từ máy, không chờ mạng. Dữ liệu gửi đi không qua đây.
// v134: tệp trong TEP luôn lấy bản lưu trên máy. Bản mới được tải ngầm đủ bộ, đúng mã từng tệp rồi mới thay; thiếu hay sai một tệp thì giữ nguyên bản đang dùng, lần sau thử lại.
// Đổi bất kỳ tệp nào cũng phải dựng lại sw.js (đổi BAN và MA), nếu không máy đã cài sẽ không nhận bản mới.
var BAN = 'qlvh-v172';
var MA = {'./':'e12f3505','index.html':'e12f3505','styles.css':'62e7d439','bieutuong.css':'6634791a','chung.js':'9d2bfa85','kythuat.js':'bf144831','app.js':'c9316b79','dieukhoan.js':'fcd2f510','db.js':'127b67fe','config.js':'21791210','api.js':'a5382b47','manifest.json':'8c552d7b','logo-qlvh.png':'ee6e0c89','logo-qlvh-192.png':'1b1e2b79','logo-qlvh-180.png':'f4ca3eb9','logo-qlvh-maskable.png':'25107740','icon.svg':'82995eee','caiapp.js':'a2d59c85','vendor/jsQR.js':'bc40c8a1','vendor/qrcode.js':'f4fe3f3f','cudan.html':'7abb5640','cudan.js':'b8f9645b','dangky.html':'10c1c3d3','dangky.js':'c9a63f3a','thoitiet.js':'734ba06f','sinhhoc.js':'a8056391','sinhtrac.js':'3efcb771','quanly.html':'a1f3efc9','quanly.js':'91c99fd2','quanly.css':'58948156'};   // 8 ký tự đầu SHA-256 của từng tệp, bước dựng bản tự điền
var TEP = ['./', 'index.html', 'styles.css', 'bieutuong.css', 'chung.js', 'kythuat.js', 'app.js', 'dieukhoan.js', 'db.js', 'config.js', 'api.js', 'manifest.json', 'logo-qlvh.png', 'logo-qlvh-192.png', 'logo-qlvh-180.png', 'logo-qlvh-maskable.png', 'icon.svg', 'caiapp.js', 'vendor/jsQR.js', 'vendor/qrcode.js', 'cudan.html', 'cudan.js', 'dangky.html', 'dangky.js', 'thoitiet.js', 'sinhhoc.js', 'sinhtrac.js', 'quanly.html', 'quanly.js', 'quanly.css'];
function tai(t) {
  return fetch(t, { cache: 'no-cache' }).then(function (r) {
    if (!r.ok) throw new Error('Không tải được ' + t);
    return r.arrayBuffer().then(function (b) {
      return crypto.subtle.digest('SHA-256', b).then(function (h) {
        var ma = [].map.call(new Uint8Array(h).subarray(0, 4), function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('');
        if (MA[t] && MA[t] !== ma) throw new Error('Tệp chưa đúng bản: ' + t);
        var hd = new Headers(r.headers); hd.delete('content-encoding'); hd.delete('content-length');
        return [t, new Response(b, { status: 200, headers: hd })];   // tạo lại: bản có dấu chuyển hướng (Cloudflare đổi index.html về /) trình duyệt không mở được
      });
    });
  });
}
self.addEventListener('install', function (e) {
  e.waitUntil(Promise.all(TEP.map(tai)).then(function (ds) {
    return caches.open(BAN).then(function (c) { return Promise.all(ds.map(function (d) { return c.put(d[0], d[1]); })); });
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== BAN; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(BAN).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (r) { return r || (e.request.mode === 'navigate' ? c.match(u.origin + u.pathname + '.html') : null); }).then(function (r) {   // /cudan, /quanly của Cloudflare
      return r || fetch(e.request).catch(function (er) {   // tệp không lưu sẵn: lấy từ mạng, mất sóng thì mở trang chính
        if (e.request.mode !== 'navigate') throw er;
        return c.match('index.html');
      });
    });
  }));
});
