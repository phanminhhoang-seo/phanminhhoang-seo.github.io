(function () {
'use strict';
var $ = function (i) { return document.getElementById(i); };
var file = $('p-file'), drop = document.querySelector('.drop'), rows = $('p-rows'), err = $('p-err');
if (!file) return;
var MODES = { 1: 1, 3: 3, 4: 4 };

// Chỉ đọc phần đầu và phần ảnh gộp ở cuối file PSD, bỏ qua toàn bộ layer.
async function readPsd(f, target, onP) {
  var rd = async function (a, n) {
    if (a + n > f.size) throw new Error('cut');
    return new DataView(await f.slice(a, a + n).arrayBuffer());
  };
  var h = await rd(0, 30);
  if (h.getUint32(0) !== 0x38425053) throw new Error('not');
  var psb = h.getUint16(4) === 2, ch = h.getUint16(12), H = h.getUint32(14), W = h.getUint32(18), depth = h.getUint16(22), mode = h.getUint16(24);
  var n = MODES[mode];
  if (!n || (depth !== 8 && depth !== 16) || ch < n) throw new Error('mode');
  var p = 26 + 4 + h.getUint32(26), rl = (await rd(p, 4)).getUint32(0);
  var res = await rd(p + 4, rl), icc = null, q = 0;
  while (q + 12 <= rl) {
    if (res.getUint32(q) !== 0x3842494d) break;
    var id = res.getUint16(q + 4), nl = res.getUint8(q + 6), s = q + 6 + ((nl + 2) & ~1), len = res.getUint32(s);
    if (id === 1039) icc = new Uint8Array(res.buffer, s + 4, len);
    if (id === 1057 && len > 4 && !res.getUint8(s + 8)) throw new Error('merged');
    q = s + 4 + ((len + 1) & ~1);
  }
  p += 4 + rl;
  var lm = await rd(p, psb ? 8 : 4);
  p += psb ? 8 + lm.getUint32(0) * 4294967296 + lm.getUint32(4) : 4 + lm.getUint32(0);
  var comp = (await rd(p, 2)).getUint16(0); p += 2;
  if (comp > 1) throw new Error('mode');
  var bpp = depth / 8, rowB = W * bpp, cnt = null, cs = psb ? 4 : 2;
  if (comp) { cnt = await rd(p, ch * H * cs); p += ch * H * cs; }
  var k = Math.max(1, Math.floor(Math.max(W, H) / target)), w = Math.ceil(W / k), hh = Math.ceil(H / k);
  var out = new Uint8ClampedArray(w * hh * 4).fill(255), cmyk = mode === 4 ? new Uint8ClampedArray(w * hh * 4) : null;
  var sum = new Float64Array(w), line = new Uint8Array(rowB), inRow = 0;
  for (var c = 0; c < n; c++) {
    var y = 0, oy = 0; inRow = 0; sum.fill(0);
    while (y < H) {
      var y1 = y, bytes = 0;
      while (y1 < H && (bytes < 8388608 || y1 === y)) { bytes += comp ? (psb ? cnt.getUint32((c * H + y1) * 4) : cnt.getUint16((c * H + y1) * 2)) : rowB; y1++; }
      var u = new Uint8Array((await rd(p, bytes)).buffer), i = 0; p += bytes;
      for (; y < y1; y++) {
        var L = line;
        if (comp) {
          var end = i + (psb ? cnt.getUint32((c * H + y) * 4) : cnt.getUint16((c * H + y) * 2)), o = 0;
          while (i < end && o < rowB) {
            var b = u[i++];
            if (b < 128) { for (b++; b-- && o < rowB;) L[o++] = u[i++]; }
            else if (b > 128) { var v = u[i++]; for (b = 257 - b; b-- && o < rowB;) L[o++] = v; }
          }
          i = end;
        } else { L = u.subarray(i, i + rowB); i += rowB; }
        for (var x = 0, t = 0, m = 0; x < W; x++) { sum[t] += L[x * bpp]; if (++m === k) { m = 0; t++; } }
        if (++inRow === k || y === H - 1) {
          for (t = 0; t < w; t++) {
            var val = sum[t] / (inRow * (t === w - 1 ? W - t * k : k)), z = (oy * w + t) * 4;
            if (cmyk) cmyk[z + c] = val; else if (n === 1) out[z] = out[z + 1] = out[z + 2] = val; else out[z + c] = val;
          }
          oy++; inRow = 0; sum.fill(0);
        }
      }
      onP((c + y / H) / n);
    }
  }
  if (cmyk) for (var a = 0; a < out.length; a += 4) for (var e = 0; e < 3; e++) out[a + e] = cmyk[a + e] * cmyk[a + 3] / 255;
  return { W: W, H: H, w: w, h: hh, px: out, icc: icc, cmyk: !!cmyk, rgb: mode === 3 };
}

// Gói điểm ảnh thành PNG kèm hồ sơ màu để trình duyệt tự đổi về sRGB.
var CRC = new Int32Array(256).map(function (_, n) { for (var k = 0; k < 8; k++) n = n & 1 ? -306674912 ^ (n >>> 1) : n >>> 1; return n; });
function chunk(t, d) {
  var b = new Uint8Array(d.length + 12), v = new DataView(b.buffer), c = -1;
  v.setUint32(0, d.length); for (var i = 0; i < 4; i++) b[4 + i] = t.charCodeAt(i);
  b.set(d, 8); for (i = 4; i < d.length + 8; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8);
  v.setUint32(d.length + 8, ~c >>> 0); return b;
}
async function z(d) { return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); }
async function withIcc(r) {
  var raw = new Uint8Array(r.h * (r.w * 4 + 1));
  for (var y = 0; y < r.h; y++) raw.set(r.px.subarray(y * r.w * 4, (y + 1) * r.w * 4), y * (r.w * 4 + 1) + 1);
  var ih = new Uint8Array(13), v = new DataView(ih.buffer); v.setUint32(0, r.w); v.setUint32(4, r.h); ih[8] = 8; ih[9] = 6;
  var zi = await z(r.icc), ic = new Uint8Array(zi.length + 3); ic[0] = 112; ic.set(zi, 3);
  var png = new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('iCCP', ic), chunk('IDAT', await z(raw)), chunk('IEND', new Uint8Array(0))], { type: 'image/png' });
  return createImageBitmap(png);
}

function slug(s) {
  return s.replace(/\.[^.]+$/, '').replace(/[đĐ]/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'anh';
}
function size(b) { return b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' MB'; }
function el(t, c, s) { var e = document.createElement(t); if (c) e.className = c; if (s) e.textContent = s; return e; }
var MSG = {
  not: 'Đây không phải file PSD/PSB. File .ai hãy dùng cách Google Drive bên dưới.',
  mode: 'Kiểu màu hoặc kiểu nén của file này trình duyệt chưa đọc được. Hãy dùng cách Google Drive bên dưới.',
  merged: 'File lưu không kèm ảnh gộp (tắt Maximize Compatibility). Hãy dùng cách Google Drive bên dưới để dựng lại từ layer.',
  cut: 'File bị thiếu dữ liệu, có thể do tải về chưa xong. Hãy tải lại file.'
};

async function one(f, names) {
  var li = el('li'), bar = el('div', 'bar'), cv = el('canvas', 'thumb'), info = el('div', 'info');
  var nm = el('p', 'fname', f.name), st = el('p', 'stat', 'Đang đọc…'), sz = el('p', 'size', size(f.size)), act = el('div', 'bar-a');
  info.append(nm, st, sz); bar.append(cv, info, act); li.append(bar); rows.append(li);
  try {
    var T = +$('p-size').value, r = await readPsd(f, T, function (p) { st.textContent = 'Đang đọc ' + Math.round(p * 100) + '%'; });
    var src = null;
    if (r.icc && r.rgb && window.CompressionStream) try { src = await withIcc(r); } catch (e) { src = null; }
    if (!src) { src = document.createElement('canvas'); src.width = r.w; src.height = r.h; src.getContext('2d').putImageData(new ImageData(r.px, r.w, r.h), 0, 0); }
    var s = Math.min(1, T / Math.max(r.W, r.H)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(r.W * s)); c.height = Math.max(1, Math.round(r.H * s));
    var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height);
    var type = $('p-fmt').value, blob = await new Promise(function (k) { c.toBlob(k, type, $('p-q').value / 100); });
    var note = '';
    if (blob && blob.type !== type) { blob = await new Promise(function (k) { c.toBlob(k, 'image/jpeg', $('p-q').value / 100); }); note = ' Trình duyệt này không xuất được WebP nên đổi sang JPG.'; }
    if (!blob) throw new Error('mem');
    if (r.cmyk) note += ' File hệ màu in CMYK: màu xem trước có thể lệch, cần đúng màu hãy dùng cách Google Drive.';
    var m = Math.min(112 / c.width, 112 / c.height); cv.width = c.width * m; cv.height = c.height * m; cv.style.objectFit = 'contain';
    cv.getContext('2d').drawImage(c, 0, 0, cv.width, cv.height);
    var base = slug(f.name), name = base, i = 2; while (names.has(name)) name = base + '-' + i++; names.add(name);
    name += blob.type === 'image/webp' ? '.webp' : '.jpg';
    nm.textContent = name; st.className = 'stat ok'; st.textContent = 'Xong, ' + c.width + ' × ' + c.height + ' px.' + note;
    sz.textContent = size(f.size) + ' → ' + size(blob.size);
    var a = el('a', 'btn', 'Tải về'); a.href = URL.createObjectURL(blob); a.download = name; act.append(a);
  } catch (e) { st.textContent = MSG[e.message] || 'Không chuyển được file này. Hãy dùng cách Google Drive bên dưới.'; }
}
var used = new Set(), q = Promise.resolve();
function add(list) {
  err.textContent = '';
  Array.from(list).forEach(function (f) { q = q.then(function () { return one(f, used); }).then(function () { $('p-all').hidden = rows.querySelectorAll('a[download]').length < 2; }); });
}
file.disabled = false;
file.addEventListener('change', function () { add(file.files); file.value = ''; });
['dragover', 'dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.toggle('over', t === 'dragover'); if (t === 'drop') add(e.dataTransfer.files); }); });
$('p-q').addEventListener('input', function () { $('p-qv').textContent = this.value; });
$('p-all').addEventListener('click', async function () { for (var a of rows.querySelectorAll('a[download]')) { a.click(); await new Promise(function (r) { setTimeout(r, 400); }); } });
})();
