(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, T = JSON.parse($('#v-text').textContent);
  var HERE = document.currentScript.src, file = $('#v-file'), drop = $('.drop'), ed = $('.ed'), cv = $('#v-cv'), ctx = cv.getContext('2d', { alpha: false });
  var vid = document.createElement('video'), play = $('#v-play'), zoom = $('#v-zoom'), pos = $('#v-pos'), color = $('#v-color'), size = $('#v-size'), go = $('#v-go'), stop = $('#v-stop'), bar = $('#v-bar'), say = $('#v-say'), err = $('#v-err'), get = $('#v-get');
  var src = null, job = null, busy = false, P = { r: [9, 16], bg: 'blur', z: 0, px: .5, py: .5 }, core = null;
  vid.muted = true; vid.loop = true; vid.playsInline = true; vid.preload = 'auto';

  function canvas(w, h, read) { var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d', { alpha: false, willReadFrequently: !!read }); x.imageSmoothingQuality = 'high'; return { c: c, x: x }; }
  function dims(short) { var a = P.r[0], b = P.r[1], k = short / Math.min(a, b); return [Math.round(a * k / 2) * 2, Math.round(b * k / 2) * 2]; }
  function place(s, W, H) { /* ảnh nằm ở đâu trong khung */
    var a = Math.min(W / s.w, H / s.h), b = Math.max(W / s.w, H / s.h), k = a + (b - a) * P.z, w = s.w * k, h = s.h * k;
    return { w: w, h: h, x: (W - w) * P.px, y: (H - h) * P.py, fx: W - w, fy: H - h };
  }

  /* Nền mờ: thu thật nhỏ, làm mờ, phóng to lại. Chạy được cả trên trình duyệt không có ctx.filter */
  var mid = null, tiny = null;
  function backdrop(x, s, W, H) {
    var k = 48 / Math.min(W, H), w = Math.round(W * k), h = Math.round(H * k), c = Math.max(W / s.w, H / s.h), i;
    if (!tiny || tiny.c.width !== w || tiny.c.height !== h) { mid = canvas(w * 6, h * 6); tiny = canvas(w, h, true); }
    var f = c * k * 6; s.draw(mid.x, (w * 6 - s.w * f) / 2, (h * 6 - s.h * f) / 2, s.w * f, s.h * f);
    tiny.x.drawImage(mid.c, 0, 0, w, h);
    var im = tiny.x.getImageData(0, 0, w, h); for (i = 0; i < 2; i++) { blur(im.data, w, h, 4, w * 4); blur(im.data, h, w, w * 4, 4); } tiny.x.putImageData(im, 0, 0);
    x.imageSmoothingQuality = 'high'; x.drawImage(tiny.c, -W * .04, -H * .04, W * 1.08, H * 1.08);
    x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(0, 0, W, H);
  }
  function blur(d, n, m, step, line) { /* trung bình trượt, bán kính 2 */
    var t = new Uint8Array(n);
    for (var j = 0; j < m; j++) for (var ch = 0; ch < 3; ch++) {
      var o = j * line + ch, sum = 0, i;
      for (i = -2; i <= 2; i++) sum += d[o + Math.max(0, Math.min(n - 1, i)) * step];
      for (i = 0; i < n; i++) { t[i] = sum / 5; sum += d[o + Math.min(n - 1, i + 3) * step] - d[o + Math.max(0, i - 2) * step]; }
      for (i = 0; i < n; i++) d[o + i * step] = t[i];
    }
  }
  function paint(x, s, W, H) {
    var p = place(s, W, H);
    if (p.fx > .5 || p.fy > .5) { if (P.bg === 'blur') backdrop(x, s, W, H); else { x.fillStyle = color.value; x.fillRect(0, 0, W, H); } }
    s.draw(x, p.x, p.y, p.w, p.h); return p;
  }

  function view() {
    if (!src || busy || vid.readyState < 2) return;
    var p = paint(ctx, src, cv.width, cv.height), free = Math.max(Math.abs(p.fx), Math.abs(p.fy)) > 1;
    pos.disabled = !free; return p;
  }
  function loop() { if (!vid.paused) { view(); requestAnimationFrame(loop); } }
  function axis() { var p = place(src, cv.width, cv.height); return Math.abs(p.fx) >= Math.abs(p.fy) ? 'px' : 'py'; }
  function sync() { /* đưa thiết lập lên giao diện */
    var d = dims(+size.value), q = dims(540); if (cv.width !== q[0] || cv.height !== q[1]) { cv.width = q[0]; cv.height = q[1]; }
    cv.style.aspectRatio = P.r.join('/'); cv.parentNode.dataset.r = P.r.join('x');
    zoom.value = Math.round(P.z * 100); $('#v-zv').textContent = zoom.value + '%'; if (src) pos.value = Math.round(P[axis()] * 100);
    $('#v-fit').setAttribute('aria-pressed', P.z === 0); $('#v-fill').setAttribute('aria-pressed', P.z === 1);
    $('#v-cw').hidden = P.bg !== 'color'; go.textContent = T.go.replace('{s}', d[0] + ' × ' + d[1]);
    get.hidden = true; go.hidden = busy; say.textContent = ''; view();
  }

  function clock(t) { t = Math.round(t); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }
  function mb(n) { return (n / 1048576).toLocaleString(T.loc, { maximumFractionDigits: 1 }) + ' MB'; }
  function slug(s) { return s.replace(/\.[^.]+$/, '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'video'; }
  function load() { return core || (core = import(new URL('loi.js?v=1', HERE).href).catch(function (e) { core = null; throw e; })); }

  function open(f) {
    if (busy) return; err.textContent = ''; src = null; ed.hidden = true;
    if (vid.src) URL.revokeObjectURL(vid.src);
    vid.src = URL.createObjectURL(f); vid.load();
    vid.onerror = function () { err.textContent = T.bad; };
    vid.onloadeddata = function () {
      vid.onloadeddata = null;
      if (!vid.videoWidth) { err.textContent = T.bad; return; }
      src = { f: f, w: vid.videoWidth, h: vid.videoHeight, draw: function (x, a, b, c, d) { x.drawImage(vid, a, b, c, d); } };
      P.r = src.w > src.h ? [9, 16] : [16, 9]; P.z = 0; P.px = P.py = .5;
      $('input[name="v-r"][value="' + P.r.join(':') + '"]').checked = true;
      $('#v-info').textContent = f.name + ' · ' + src.w + ' × ' + src.h + (isFinite(vid.duration) ? ' · ' + clock(vid.duration) : '') + ' · ' + mb(f.size);
      ed.hidden = false; $('.tool').classList.add('has'); $('.drop b').textContent = T.other; sync();
      vid.play().then(loop, function () {});
      load().catch(function () {});
    };
  }

  function lock(on) { busy = on; ed.querySelectorAll('.ctl input,.ctl select,#v-fit,#v-fill').forEach(function (e) { e.disabled = on; }); file.disabled = on; go.hidden = on; stop.hidden = bar.hidden = !on; play.disabled = on; }
  async function run() {
    if (!src || busy) return;
    var d = dims(+size.value), out = canvas(d[0], d[1]), was = !vid.paused, t0 = Date.now(), lamp = null, done = false;
    err.textContent = ''; get.hidden = true; vid.pause(); lock(true); bar.value = 0; say.textContent = T.prep;
    try { if (navigator.wakeLock) lamp = await navigator.wakeLock.request('screen'); } catch (e) {}
    try {
      var m = await load(); if (!await m.canExport(d[0], d[1])) throw new Error('encode');
      job = await m.convert(src.f, {
        w: d[0], h: d[1], paint: function (s) { paint(out.x, s, d[0], d[1]); return out.c; },
        progress: function (p) { bar.value = p; say.textContent = T.run.replace('{p}', Math.floor(p * 100)); ctx.drawImage(out.c, 0, 0, cv.width, cv.height); }
      });
      var mute = job.muted, raw = job.raw, b = await job.run(); done = true;
      if (get.href) URL.revokeObjectURL(get.href);
      get.href = URL.createObjectURL(b); get.download = slug(src.f.name) + '-' + P.r.join('x') + '.mp4'; get.hidden = false;
      say.textContent = T.ok.replace('{s}', d[0] + ' × ' + d[1]).replace('{m}', mb(b.size)).replace('{t}', clock((Date.now() - t0) / 1000)) + (mute ? ' ' + T.mute : raw ? ' ' + T.raw : '');
    } catch (e) {
      say.textContent = ''; if (!job || !job.off) err.textContent = e.message === 'encode' ? T.enc : e.message === 'decode' ? T.bad : T.fail;
    }
    job = null; if (lamp) lamp.release().catch(function () {});
    lock(false); if (!done) view(); pos.disabled = false; if (was) vid.play().then(loop, function () {});
    if (done) { go.hidden = true; get.focus({ preventScroll: true }); }
  }

  file.disabled = false;
  file.addEventListener('change', function () { if (file.files[0]) open(file.files[0]); file.value = ''; });
  ['dragover', 'dragenter'].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (n) { drop.addEventListener(n, function () { drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer.files[0]) open(e.dataTransfer.files[0]); });
  $('#v-sample').addEventListener('click', function () { var b = this; b.disabled = true; fetch(new URL('video-mau.mp4', HERE)).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { open(new File([b], T.smp, { type: 'video/mp4' })); }).catch(function () { err.textContent = T.net; }).then(function () { b.disabled = false; }); });
  document.querySelectorAll('input[name="v-r"]').forEach(function (e) { e.addEventListener('change', function () { P.r = e.value.split(':').map(Number); P.px = P.py = .5; sync(); }); });
  document.querySelectorAll('input[name="v-bg"]').forEach(function (e) { e.addEventListener('change', function () { P.bg = e.value; sync(); }); });
  color.addEventListener('input', sync); size.addEventListener('change', sync);
  zoom.addEventListener('input', function () { P.z = zoom.value / 100; sync(); });
  pos.addEventListener('input', function () { P[axis()] = pos.value / 100; sync(); });
  $('#v-fit').addEventListener('click', function () { P.z = 0; sync(); }); $('#v-fill').addEventListener('click', function () { P.z = 1; sync(); });
  play.addEventListener('click', function () { if (vid.paused) vid.play().then(loop, function () {}); else vid.pause(); });
  vid.addEventListener('play', function () { play.textContent = T.pause; }); vid.addEventListener('pause', function () { play.textContent = T.play; });
  vid.addEventListener('seeked', view);
  go.addEventListener('click', run); stop.addEventListener('click', function () { if (job) { job.off = true; job.cancel(); } });
  var grab = null; /* kéo hình trong khung xem trước */
  cv.addEventListener('pointerdown', function (e) { if (!src || busy) return; grab = { x: e.clientX, y: e.clientY, px: P.px, py: P.py, p: place(src, cv.width, cv.height), k: cv.width / cv.getBoundingClientRect().width }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', function (e) {
    if (!grab) return; var g = grab, f = function (v, d, s) { return Math.abs(s) < 1 ? v : Math.max(0, Math.min(1, v + d * g.k / s)); };
    P.px = f(g.px, e.clientX - g.x, g.p.fx); P.py = f(g.py, e.clientY - g.y, g.p.fy); sync();
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { grab = null; }); });
  addEventListener('beforeunload', function (e) { if (busy) e.preventDefault(); });
})();
