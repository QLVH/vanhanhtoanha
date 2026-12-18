/* © 2026 QLVH. Bản quyền thuộc QLVH. Cấm sao chép. */
/* Ô thời tiết trên header trang Nhật ký: vị trí GPS + nhiệt độ, độ ẩm (Open-Meteo) */
(function () {
  "use strict";
  var KHOA = "qlvh_thoiTiet", HAN = 30 * 60 * 1000, dangLay = false;

  function doc() { try { return JSON.parse(localStorage.getItem(KHOA) || "null"); } catch (e) { return null; } }
  function ghi(d) { try { localStorage.setItem(KHOA, JSON.stringify(d)); } catch (e) {} }

  function hien(d) {
    var o = document.getElementById("thoiTiet");
    if (!o) return;
    if (!d || d.nhiet == null) { o.classList.add("an"); return; }
    o.textContent = "";
    var noi = document.createElement("span");
    noi.className = "noi";
    noi.textContent = "📍 " + (d.noi || "Vị trí hiện tại");
    var so = document.createElement("b");
    so.textContent = Math.round(d.nhiet) + "° · 💧" + Math.round(d.am) + "%";
    o.appendChild(noi);
    o.appendChild(so);
    o.title = "Cập nhật lúc " + new Date(d.t).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    o.classList.remove("an");
  }

  function layJson(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }

  function layViTri() {
    return new Promise(function (ok, loi) {
      if (!navigator.geolocation) return loi(new Error("Không có GPS"));
      navigator.geolocation.getCurrentPosition(function (p) {
        ok({ lat: p.coords.latitude, lon: p.coords.longitude });
      }, loi, { enableHighAccuracy: false, timeout: 15000, maximumAge: HAN });
    });
  }

  function tenNoi(lat, lon, cu) {
    // Tên nơi ít đổi: dùng lại nếu vẫn ở gần chỗ cũ (~1 km)
    if (cu && cu.noi && Math.abs(cu.lat - lat) < 0.01 && Math.abs(cu.lon - lon) < 0.01) return Promise.resolve(cu.noi);
    return layJson("https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=" + lat + "&longitude=" + lon + "&localityLanguage=vi")
      .then(function (g) {
        var ds = (g.localityInfo && g.localityInfo.administrative) || [];
        // Ưu tiên cấp quận/huyện (adminLevel 6), rồi phường, rồi thành phố
        var quan = ds.filter(function (a) { return a.adminLevel === 6; })[0];
        return String((quan && quan.name) || g.locality || g.city || g.principalSubdivision || "")
          .replace(/^(Quận|Huyện|Thị xã|Phường|Xã|Thành phố)\s+/i, "");
      })
      .catch(function () { return cu && cu.noi || ""; });
  }

  window.veThoiTiet = function () {
    var cu = doc();
    hien(cu);
    if (dangLay || !navigator.onLine || (cu && Date.now() - cu.t < HAN)) return;
    dangLay = true;
    layViTri().then(function (v) {
      return Promise.all([
        layJson("https://api.open-meteo.com/v1/forecast?latitude=" + v.lat.toFixed(3) + "&longitude=" + v.lon.toFixed(3) + "&current=temperature_2m,relative_humidity_2m&timezone=auto"),
        tenNoi(v.lat, v.lon, cu)
      ]).then(function (kq) {
        var c = kq[0].current || {};
        var d = { t: Date.now(), lat: v.lat, lon: v.lon, noi: kq[1], nhiet: c.temperature_2m, am: c.relative_humidity_2m };
        if (d.nhiet != null) { ghi(d); hien(d); }
      });
    }).catch(function () {}).then(function () { dangLay = false; });
  };
})();
