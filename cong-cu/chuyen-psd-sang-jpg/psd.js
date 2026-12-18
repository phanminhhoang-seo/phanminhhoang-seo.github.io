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
  var k = target ? Math.max(1, Math.floor(Math.max(W, H) / target)) : 1, w = Math.ceil(W / k), hh = Math.ceil(H / k);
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

// File .ai lưu kèm PDF: mỗi artboard là một trang.
var lib = null;
async function openPdf(f) {
  if ((await f.slice(0, 1024).text()).indexOf('%PDF') < 0) throw new Error(/\.ai$/i.test(f.name) ? 'ai' : 'pdf');
  var base = new URL('/cong-cu/chuyen-psd-sang-jpg/pdfjs/', location.href).href;
  lib = lib || await import(base + 'pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs';
  var task = lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()), wasmUrl: base + 'wasm/' });
  await task.promise; return task;
}
async function readAi(f, target, onPage) {
  var task = await openPdf(f), d = await task.promise;
  for (var i = 1; i <= d.numPages; i++) {
    var pg = await d.getPage(i), v = pg.getViewport({ scale: 1 }); var big = Math.max(v.width, v.height); v = pg.getViewport({ scale: (target || Math.min(Math.max(big * 2, 3840), 8000)) / big });
    var c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height);
    await pg.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: v, background: '#fff' }).promise;
    await onPage(c, i, d.numPages);
  }
  await task.destroy();
}

// Tách ảnh nhúng trong PDF ở đúng độ phân giải gốc, ảnh lặp lại chỉ lấy một lần.
async function readPdfImgs(f, target, onImg, onP) {
  var task = await openPdf(f), d = await task.promise, seen = new Set(), n = 0, O = lib.OPS;
  for (var i = 1; i <= d.numPages; i++) {
    onP(i, d.numPages);
    var pg = await d.getPage(i), ops = await pg.getOperatorList(), here = new Set();
    for (var j = 0; j < ops.fnArray.length; j++) {
      var fn = ops.fnArray[j], a = ops.argsArray[j], im = null;
      if (fn === O.paintInlineImageXObject) im = a[0];
      else if ((fn === O.paintImageXObject || fn === O.paintImageXObjectRepeat) && !here.has(a[0])) {
        here.add(a[0]);
        im = await new Promise(function (k) { (a[0].startsWith('g_') ? pg.commonObjs : pg.objs).get(a[0], k); });
      }
      if (!im || Math.max(im.width, im.height) < 300) continue;
      var c = document.createElement('canvas'), g; c.width = im.width; c.height = im.height; g = c.getContext('2d', { willReadFrequently: true });
      if (im.bitmap) g.drawImage(im.bitmap, 0, 0);
      else {
        var px = new Uint8ClampedArray(im.width * im.height * 4).fill(255), s = im.data, x, y, t;
        if (im.kind === 3) px.set(s.subarray(0, px.length));
        else if (im.kind === 2) for (t = 0, x = 0; t < px.length; t += 4) { px[t] = s[x++]; px[t + 1] = s[x++]; px[t + 2] = s[x++]; }
        else for (var rb = (im.width + 7) >> 3, yy = 0; yy < im.height; yy++) for (x = 0; x < im.width; x++) { y = s[yy * rb + (x >> 3)] >> (7 - (x & 7)) & 1 ? 255 : 0; t = (yy * im.width + x) * 4; px[t] = px[t + 1] = px[t + 2] = y; }
        g.putImageData(new ImageData(px, im.width, im.height), 0, 0);
      }
      var th = document.createElement('canvas'); th.width = th.height = 24; var tg = th.getContext('2d'); tg.drawImage(c, 0, 0, 24, 24);
      var key = im.width + 'x' + im.height + ':' + tg.getImageData(0, 0, 24, 24).data.join();
      if (seen.has(key)) continue; seen.add(key);
      var big = Math.max(c.width, c.height);
      if (target && big > target) { var r = document.createElement('canvas'); r.width = Math.round(c.width * target / big); r.height = Math.round(c.height * target / big); g = r.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, r.width, r.height); c = r; }
      await onImg(c, ++n, i, big);
    }
    pg.cleanup();
  }
  await task.destroy();
  if (!n) throw new Error('noimg');
}

// Gộp ảnh thành ZIP, không nén lại vì JPG, WebP đã nén.
async function zip(items) {
  var parts = [], cen = [], off = 0, enc = new TextEncoder();
  for (var it of items) {
    var d = new Uint8Array(await it.blob.arrayBuffer()), n = enc.encode(it.name), c = -1;
    for (var i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8);
    var h = new DataView(new ArrayBuffer(30)), e = new DataView(new ArrayBuffer(46));
    h.setUint32(0, 0x504b0304); e.setUint32(0, 0x504b0102); e.setUint16(4, 20, true);
    [[h, 4], [e, 6]].forEach(function (x) { var v = x[0], o = x[1]; v.setUint16(o, 20, true); v.setUint16(o + 8, 33, true); v.setUint32(o + 10, ~c >>> 0, true); v.setUint32(o + 14, d.length, true); v.setUint32(o + 18, d.length, true); v.setUint16(o + 22, n.length, true); });
    e.setUint32(42, off, true); parts.push(h, n, d); cen.push(e, n); off += 30 + n.length + d.length;
  }
  var cs = cen.reduce(function (a, b) { return a + b.byteLength; }, 0), z = new DataView(new ArrayBuffer(22));
  z.setUint32(0, 0x504b0506); z.setUint16(8, items.length, true); z.setUint16(10, items.length, true); z.setUint32(12, cs, true); z.setUint32(16, off, true);
  return new Blob(parts.concat(cen, z), { type: 'application/zip' });
}

function slug(s) {
  return s.replace(/\.[^.]+$/, '').replace(/[đĐ]/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'anh';
}
function size(b) { return b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' MB'; }
function el(t, c, s) { var e = document.createElement(t); if (c) e.className = c; if (s) e.textContent = s; return e; }
function type0() { return $('p-fmt').value; }
function keep() { return $('p-mode').value === 'goc'; }
var MSG = {
  mem: 'Ảnh quá lớn so với bộ nhớ trình duyệt. Hãy chọn Nhẹ cho web, hoặc dùng bản Google Drive để giữ nguyên kích thước.',
  not: 'Đây không phải file PSD/PSB. ',
  ai: 'File .ai này không lưu kèm PDF. Hãy mở Illustrator, lưu lại và tick Create PDF Compatible File.',
  pdf: 'File này không phải PDF hợp lệ, có thể do tải về chưa xong.',
  noimg: 'PDF này không có ảnh nhúng nào đủ lớn. Hãy đổi mục File PDF sang Xuất nguyên trang.',
  mode: 'Kiểu màu hoặc kiểu nén của file này trình duyệt chưa đọc được. Hãy dùng bản Google Drive.',
  merged: 'File lưu không kèm ảnh gộp (tắt Maximize Compatibility). Hãy dùng bản Google Drive để dựng lại từ layer.',
  cut: 'File bị thiếu dữ liệu, có thể do tải về chưa xong. Hãy tải lại file.'
};

function row(f) {
  var li = el('li'), bar = el('div', 'bar'), o = { cv: el('canvas', 'thumb'), nm: el('p', 'fname', f.name), st: el('p', 'stat', 'Đang đọc…'), sz: el('p', 'size', size(f.size)), act: el('div', 'bar-a') }, info = el('div', 'info');
  info.append(o.nm, o.st, o.sz); bar.append(o.cv, info, o.act); li.append(bar); rows.append(li); return o;
}
async function save(o, f, c, title, note, part) {
  if (type0() === 'image/jpeg') { var fl = document.createElement('canvas'); fl.width = c.width; fl.height = c.height; var fg = fl.getContext('2d'); fg.fillStyle = '#fff'; fg.fillRect(0, 0, fl.width, fl.height); fg.drawImage(c, 0, 0); c = fl; }
  var type = $('p-fmt').value, ql = keep() ? 1 : $('p-q').value / 100, blob = await new Promise(function (k) { c.toBlob(k, type, ql); });
  if (blob && blob.type !== type) { blob = await new Promise(function (k) { c.toBlob(k, 'image/jpeg', ql); }); note += ' Trình duyệt này không xuất được WebP nên đổi sang JPG.'; }
  if (!blob) throw new Error('mem');
  var m = Math.min(112 / c.width, 112 / c.height); o.cv.width = Math.max(1, c.width * m); o.cv.height = Math.max(1, c.height * m); o.cv.style.objectFit = 'contain';
  o.cv.getContext('2d').drawImage(c, 0, 0, o.cv.width, o.cv.height);
  var name = title, i = 2; while (used.has(name)) name = title + '-' + i++; used.add(name);
  name += blob.type === 'image/webp' ? '.webp' : '.jpg';
  o.nm.textContent = name; o.st.className = 'stat ok'; o.st.textContent = 'Xong, ' + c.width + ' × ' + c.height + ' px.' + note;
  o.sz.textContent = (part ? '' : size(f.size) + ' → ') + size(blob.size);
  var a = el('a', 'btn', 'Tải về'); a.href = URL.createObjectURL(blob); a.download = name; o.act.append(a); done.push({ name: name, blob: blob });
}
async function one(f) {
  var o = row(f), T = keep() ? 0 : +$('p-size').value, base = slug(f.name);
  try {
    var isPdf = /\.pdf$/i.test(f.name);
    if (isPdf && $('p-pdf').value === 'anh') {
      var first = true;
      await readPdfImgs(f, T, async function (c, i, p, big) {
        if (!first) o = row(f); first = false;
        await save(o, f, c, base + '-anh-' + i, ' Trang ' + p + '.' + (big < 1000 ? ' Ảnh hơi nhỏ, nên xin file gốc.' : ''), true);
      }, function (i, n) { if (first) o.st.textContent = 'Đang đọc trang ' + i + '/' + n; });
      return;
    }
    if (isPdf || /\.ai$/i.test(f.name)) {
      await readAi(f, T, async function (c, i, n) { if (i > 1) o = row(f); await save(o, f, c, isPdf ? base + '-trang-' + i : n > 1 ? base + '-' + i : base, n > 1 ? (isPdf ? ' Trang ' : ' Artboard ') + i + '/' + n + '.' : ''); });
      return;
    }
    var r = await readPsd(f, T, function (p) { o.st.textContent = 'Đang đọc ' + Math.round(p * 100) + '%'; }), src = null;
    if (r.icc && r.rgb && window.CompressionStream) try { src = await withIcc(r); } catch (e) { src = null; }
    if (r.w * r.h > 250000000) throw new Error('mem');
    if (!src) { src = document.createElement('canvas'); src.width = r.w; src.height = r.h; src.getContext('2d').putImageData(new ImageData(r.px, r.w, r.h), 0, 0); }
    var s = T ? Math.min(1, T / Math.max(r.W, r.H)) : 1, c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(r.W * s)); c.height = Math.max(1, Math.round(r.H * s));
    var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height);
    await save(o, f, c, base, r.cmyk ? ' File hệ màu in CMYK: màu có thể lệch, cần đúng màu hãy dùng bản Google Drive.' : '');
  } catch (e) { o.st.className = 'stat'; o.st.textContent = MSG[e.message] || 'Không chuyển được file này. Hãy dùng bản Google Drive.'; }
}
var used = new Set(), done = [], q = Promise.resolve();
function add(list) {
  err.textContent = '';
  Array.from(list).forEach(function (f) { q = q.then(function () { return one(f); }).then(function () { $('p-all').hidden = done.length < 2; $('p-all').textContent = 'Tải tất cả ' + done.length + ' ảnh (ZIP)'; }); });
}
file.disabled = false;
file.addEventListener('change', function () { add(file.files); file.value = ''; });
['dragover', 'dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.toggle('over', t === 'dragover'); if (t === 'drop') add(e.dataTransfer.files); }); });
function mode() { document.querySelectorAll('.p-web').forEach(function (e) { e.hidden = keep(); }); $('p-hint').hidden = !keep(); }
$('p-mode').addEventListener('change', mode); mode();
$('p-q').addEventListener('input', function () { $('p-qv').textContent = this.value; });
$('p-all').addEventListener('click', async function () {
  this.disabled = true;
  try { var a = el('a'); a.href = URL.createObjectURL(await zip(done)); a.download = 'anh-web.zip'; a.click(); } catch (e) { err.textContent = 'Không gộp được ZIP vì quá nhiều ảnh. Hãy tải từng ảnh.'; }
  this.disabled = false;
});
})();
