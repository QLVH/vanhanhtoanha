// Lưu sẵn giao diện để mở app ngay từ máy, không chờ mạng. Dữ liệu gửi đi không qua đây.
// v134: tệp trong TEP luôn lấy bản lưu trên máy. Bản mới được tải ngầm đủ bộ, đúng mã từng tệp rồi mới thay; thiếu hay sai một tệp thì giữ nguyên bản đang dùng, lần sau thử lại.
// Đổi bất kỳ tệp nào cũng phải dựng lại sw.js (đổi BAN và MA), nếu không máy đã cài sẽ không nhận bản mới.
var BAN = 'qlvh-v205';
var MA = {'./':'eb6b1200','index.html':'eb6b1200','styles.css':'5cea15eb','bieutuong.css':'7b491b69','chung.js':'14e107b7','kythuat.js':'7297b03d','hanhchinh.js':'7cdd484b','app.js':'fb173234','dieukhoan.js':'43f4bdf5','db.js':'127b67fe','config.js':'21791210','api.js':'a5baf199','manifest.json':'8c552d7b','logo-qlvh.png':'e6d08c44','logo-qlvh-192.png':'6f43aaf7','logo-qlvh-180.png':'bace02ad','icon.svg':'82995eee','caiapp.js':'a2d59c85','baotin.js':'50750b8a','vendor/jsQR.js':'bc40c8a1','vendor/qrcode.js':'f4fe3f3f','cudan.html':'4c0d2685','cudan.js':'f20bfb20','dangky.html':'e1a727f4','dangky.js':'66517161','tem.html':'f74b55a3','temqr.js':'c1892293','thoitiet.js':'734ba06f','sinhhoc.js':'a8056391','sinhtrac.js':'3efcb771','quanly.html':'3bbef17c','quanly.js':'21fbe5f0','quanly.css':'58948156'};   // 8 ký tự đầu SHA-256 của từng tệp, bước dựng bản tự điền
var TEP = ['./', 'index.html', 'styles.css', 'bieutuong.css', 'chung.js', 'kythuat.js', 'hanhchinh.js', 'app.js', 'dieukhoan.js', 'db.js', 'config.js', 'api.js', 'manifest.json', 'logo-qlvh.png', 'logo-qlvh-192.png', 'logo-qlvh-180.png', 'icon.svg', 'caiapp.js', 'baotin.js', 'vendor/jsQR.js', 'vendor/qrcode.js', 'cudan.html', 'cudan.js', 'dangky.html', 'dangky.js', 'tem.html', 'temqr.js', 'thoitiet.js', 'sinhhoc.js', 'sinhtrac.js', 'quanly.html', 'quanly.js', 'quanly.css'];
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
/* v178: tin hiện cả khi app đang tắt. Máy chủ gửi { t: tiêu đề, b: nội dung, o: { ma, loai, lk, duAn } }. Nhận được là phải hiện, iPhone ngừng gửi nếu tin không hiện */
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data.json(); } catch (x) {}
  var o = d.o || {};
  e.waitUntil(self.registration.showNotification(d.t || 'QLVH có việc mới', { body: d.b || 'Mở app để xem', icon: 'logo-qlvh-192.png', tag: o.ma || 'qlvh', lang: 'vi', data: o }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close(); var o = e.notification.data || {};
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (ds) {
    var goc = new URL('./', self.location.href).pathname, w = ds.filter(function (c) { var p = new URL(c.url).pathname; return p === goc || p === goc + 'index.html'; })[0];
    if (!w) return self.clients.openWindow('./' + (o.ma ? '?tin=' + encodeURIComponent(JSON.stringify(o)) : ''));
    if (o.ma) w.postMessage({ moTin: o });
    return w.focus();
  }));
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
