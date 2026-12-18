(function () {
  'use strict';
  var LANG = document.documentElement.lang.slice(0, 2), LOC = { en: 'en-US', zh: 'zh-CN', ru: 'ru-RU' }[LANG] || 'vi-VN';
  var TEXT = {
    vi: {
      fig: "Ảnh tạo bằng AI",
      base: "anh",
      less: "Thu gọn",
      more: "Chi tiết",
      keep: "Giữ nguyên ảnh, chỉ nén",
      done: "Đã xoá logo",
      miss: "Không thấy logo quanh điểm vừa bấm",
      none: "Không thấy logo",
      again: "Chỉ lại chỗ logo",
      pick: "Tự chỉ chỗ logo",
      orig: "File gốc đã nhẹ, giữ nguyên ",
      nowebp: " · Trình duyệt này không xuất được WebP nên dùng PNG",
      add: "+ Thêm ảnh",
      drop: "Chọn ảnh hoặc kéo thả vào đây",
      busy: "Đang xử lý ",
      copied: "Đã sao chép",
      blocked: "Trình duyệt chặn sao chép",
      tap: "Bấm vào giữa logo trên ảnh",
      fail: "Không mở được “",
      big1: "Ảnh có cạnh dài hơn ",
      type: "Hãy dùng ảnh PNG, JPG hoặc WebP. ",
      smp: "anh-mau-hoang-hon.png",
      zip: "anh-da-xu-ly",
      dots: " ảnh…",
      n: function (n) { return n + ' ảnh'; }, l: function (n) { return ', đã xoá logo ở ' + n + ' ảnh'; }
    },
    en: {
      fig: "AI-generated image",
      base: "image",
      less: "Close",
      more: "Details",
      keep: "Image unchanged, compressed only",
      done: "Logo removed",
      miss: "No logo found near that point",
      none: "No logo found",
      again: "Point to the logo again",
      pick: "Point to the logo",
      orig: "Original already small, kept as is: ",
      nowebp: " · This browser can’t export WebP, so PNG was used",
      add: "+ Add images",
      drop: "Choose images or drop them here",
      busy: "Processing ",
      copied: "Copied",
      blocked: "Browser blocked copying",
      tap: "Click the centre of the logo",
      fail: "Couldn’t open “",
      big1: "One side is longer than ",
      type: "Please use a PNG, JPG or WebP image. ",
      smp: "sample-sunset.png",
      zip: "processed-images",
      dots: " images…",
      n: function (n) { return n + (n === 1 ? ' image' : ' images'); }, l: function (n) { return ', logo removed from ' + (n === 1 ? '1 image' : n + ' images'); }
    },
    zh: {
      fig: "AI 生成图片",
      base: "image",
      less: "收起",
      more: "详情",
      keep: "图片内容未改动，仅压缩",
      done: "",
      miss: "",
      none: "",
      again: "",
      pick: "",
      orig: "原文件已经很小，保持不变：",
      nowebp: " · 此浏览器无法导出 WebP，已改用 PNG",
      add: "+ 添加图片",
      drop: "选择图片或拖放到这里",
      busy: "正在处理 ",
      copied: "已复制",
      blocked: "浏览器禁止复制",
      tap: "",
      fail: "无法打开“",
      big1: "图片有一边超过 ",
      type: "请使用 PNG、JPG 或 WebP 图片。",
      smp: "示例-日落.png",
      zip: "已处理图片",
      dots: " 张…",
      seen: "检测到 Gemini 标识，已保留并标记为 AI 图片",
      n: function (n) { return n + ' 张图片'; }, l: function () { return ''; }
    },
    ru: {
      fig: "Изображение создано ИИ",
      base: "image",
      less: "Свернуть",
      more: "Подробнее",
      keep: "Изображение не изменено, только сжато",
      done: "Логотип удалён",
      miss: "Рядом с этой точкой логотип не найден",
      none: "Логотип не найден",
      again: "Указать логотип заново",
      pick: "Указать логотип",
      orig: "Исходный файл уже лёгкий, оставлен без изменений: ",
      nowebp: " · Браузер не умеет сохранять WebP, использован PNG",
      add: "+ Добавить изображения",
      drop: "Выберите изображения или перетащите их сюда",
      busy: "Обработка ",
      copied: "Скопировано",
      blocked: "Браузер запретил копирование",
      tap: "Нажмите на центр логотипа",
      fail: "Не удалось открыть «",
      big1: "Одна из сторон больше ",
      type: "Используйте PNG, JPG или WebP. ",
      smp: "primer-zakat.png",
      zip: "gotovye-izobrazheniya",
      dots: "…",
      n: function (n) { return 'Изображений: ' + n; }, l: function (n) { return ', логотип удалён: ' + n; }
    }
  }, T = TEXT[LANG] || TEXT.vi;
  var A = window.AnhAI, $ = function (s, r) { return (r || document).querySelector(s); };
  var file = $('#t-file'), drop = $('.drop'), rows = $('.rows'), tpl = $('#t-row'), side = $('.side'), say = $('#t-sum'), err = $('#t-err');
  var LOGO = $('#o-logo'); /* trang không có ô này thì chỉ nhận ra logo để ghi dấu ảnh AI, không xoá */
  var opt = { logo: LOGO || { checked: false, addEventListener: function () {} }, ai: $('#o-ai'), name: $('#o-name'), type: $('#o-type'), max: $('#o-max'), q: $('#o-q') };
  var items = [], MAX_SIDE = 8192, queue = Promise.resolve();
  var EXT = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };

  function kb(n) { return n < 1024 * 1000 ? Math.max(1, Math.round(n / 1024)).toLocaleString(LOC) + ' KB' : (n / 1048576).toLocaleString(LOC, { maximumFractionDigits: 2 }) + ' MB'; }
  function ctxOf(c) { return c.getContext('2d', { willReadFrequently: true }); }
  function breathe() { return new Promise(function (r) { setTimeout(r, 20); }); }
  function fullName(it) { return it.name + '.' + it.ext; }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function isAI(it) { return opt.ai.checked || !!it.logo; } /* có logo Gemini thì chắc chắn là ảnh AI */
  function tag(it) { var t = img(it); return it.marked ? '<figure>\n  ' + t + '\n  <figcaption>' + T.fig + '</figcaption>\n</figure>' : t; }
  function img(it) { return '<img src="/images/' + encodeURI(fullName(it)) + '" width="' + it.w + '" height="' + it.h + '" alt="' + esc(it.alt.value.trim()) + '" loading="lazy" decoding="async">'; }

  function unique(base, me) {
    var n = base || T.base, k = 2;
    while (items.some(function (o) { return o !== me && o.name === n; })) n = (base || T.base) + '-' + k++;
    return n;
  }
  function autoName(it) {
    var key = A.slug(opt.name.value);
    it.name = ''; it.name = unique(key || A.slug(it.src.name.replace(/\.[^.]+$/, '')), it); it.nameIn.value = it.name; label(it);
  }
  function label(it) { $('.fname', it.el).textContent = fullName(it); }
  function open(it) { /* mỗi lúc chỉ mở một ảnh */
    items.forEach(function (o) { var on = o === it; $('.more', o.el).hidden = !on; $('.a-more', o.el).textContent = on ? T.less : T.more; $('.a-more', o.el).setAttribute('aria-expanded', on); });
  }

  function decode(f) {
    return new Promise(function (ok, fail) {
      var u = URL.createObjectURL(f), i = new Image();
      i.onload = function () {
        var w = i.naturalWidth, h = i.naturalHeight; if (!w || Math.max(w, h) > MAX_SIDE) { URL.revokeObjectURL(u); return fail(new Error('size')); }
        var c = A.canvas(w, h); ctxOf(c).drawImage(i, 0, 0); URL.revokeObjectURL(u); ok(c);
      };
      i.onerror = function () { URL.revokeObjectURL(u); fail(new Error('type')); };
      i.src = u;
    });
  }

  function resize(src, side, bg) {
    var k = side ? Math.min(1, side / Math.max(src.width, src.height)) : 1, w = Math.round(src.width * k), h = Math.round(src.height * k), cur = src;
    while (cur.width / 2 > w) { var m = A.canvas(Math.round(cur.width / 2), Math.round(cur.height / 2)), mx = m.getContext('2d'); mx.imageSmoothingQuality = 'high'; mx.drawImage(cur, 0, 0, m.width, m.height); cur = m; }
    var o = A.canvas(w, h), x = o.getContext('2d'); x.imageSmoothingQuality = 'high';
    if (bg) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }
    x.drawImage(cur, 0, 0, w, h); return o;
  }

  function crop(to, from, p) {
    var s = Math.min(from.width, from.height, p.s * 1.9), x = Math.max(0, Math.min(from.width - s, p.x + p.s / 2 - s / 2)), y = Math.max(0, Math.min(from.height - s, p.y + p.s / 2 - s / 2));
    to.width = to.height = 300; to.getContext('2d').drawImage(from, x, y, s, s, 0, 0, 300, 300);
  }

  function findLogo(it, near) {
    var p = A.detect(ctxOf(it.orig), it.orig.width, it.orig.height, near);
    it.logo = p && p.found ? p : null;
    it.work = null;
    if (it.logo && LOGO) {
      var c = A.canvas(it.orig.width, it.orig.height), x = ctxOf(c); x.drawImage(it.orig, 0, 0);
      A.clean(x, it.logo, !/png/.test(it.src.type)); it.work = c;
    }
    it.looked = true;
  }

  function show(it, missed) {
    var on = opt.logo.checked, st = $('.stat', it.el), done = on && it.logo;
    st.className = 'stat' + (done ? ' ok' : '');
    st.textContent = !on ? (!LOGO && it.logo ? T.seen : T.keep) : it.logo ? T.done : missed ? T.miss : T.none;
    var from = done ? it.work : it.orig, pv = $('.pic canvas', it.el), k = Math.min(1, 900 / Math.max(from.width, from.height));
    pv.width = Math.round(from.width * k); pv.height = Math.round(from.height * k); pv.getContext('2d').drawImage(from, 0, 0, pv.width, pv.height);
    var t = $('.thumb', it.el), m = Math.min(from.width, from.height); t.width = t.height = 144;
    t.getContext('2d').imageSmoothingQuality = 'high'; t.getContext('2d').drawImage(from, (from.width - m) / 2, (from.height - m) / 2, m, m, 0, 0, 144, 144);
    var z = $('.zoom', it.el); z.hidden = !done;
    if (done) { var cs = z.querySelectorAll('canvas'); crop(cs[0], it.orig, it.logo); crop(cs[1], it.work, it.logo); }
    $('.a-pick', it.el).hidden = !on;
    $('.a-pick', it.el).textContent = it.logo ? T.again : T.pick;
  }

  function encode(it) {
    var type = opt.type.value, from = opt.logo.checked && it.work ? it.work : it.orig, c = resize(from, +opt.max.value, type === 'image/jpeg');
    return new Promise(function (r) { c.toBlob(r, type, opt.q.value / 100); }).then(function (b) {
      if (!b) throw new Error('encode');
      it.marked = isAI(it);
      it.kept = !it.marked && b.type === it.src.type && c.width === it.orig.width && c.height === it.orig.height && b.size >= it.src.size;
      if (it.kept) return it.src; /* file gốc đã nhẹ hơn thì dùng luôn file gốc */
      return it.marked ? A.markAI(b, c.width, c.height) : b;
    }).then(function (b) {
      it.blob = b; it.w = c.width; it.h = c.height; it.ext = EXT[b.type] || 'png';
      var d = Math.round((1 - b.size / it.src.size) * 100);
      $('.size', it.el).textContent = (it.kept ? T.orig : kb(it.src.size) + ' → ') + kb(b.size) + (it.kept ? '' : d > 0 ? ' (−' + d + '%)' : d < 0 ? ' (+' + -d + '%)' : '') + ' · ' + it.w + ' × ' + it.h + ' px' + (b.type !== type ? T.nowebp : '');
      $('.ai', it.el).hidden = !it.marked;
      $('.ext', it.el).textContent = '.' + it.ext; label(it);
      $('.a-dl', it.el).disabled = false;
    });
  }

  function total() {
    var ok = items.filter(function (i) { return i.blob; });
    side.hidden = !items.length;
    $('.tool').classList.toggle('has', !!items.length); $('.drop b').textContent = items.length ? T.add : T.drop;
    if (!items.length) return;
    var a = 0, b = 0, l = 0; ok.forEach(function (i) { a += i.src.size; b += i.blob.size; if (opt.logo.checked && i.logo) l++; });
    say.textContent = ok.length < items.length ? T.busy + (ok.length + 1) + '/' + items.length + T.dots : T.n(ok.length) + ', ' + kb(a) + ' → ' + kb(b) + (l ? T.l(l) : '');
    $('#b-zip').disabled = $('#b-tags').disabled = ok.length < items.length;
  }

  function save(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }
  function copy(text, btn) {
    var old = btn.dataset.t || (btn.dataset.t = btn.textContent);
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { btn.textContent = T.copied; }, function () { window.getSelection().removeAllRanges(); btn.textContent = T.blocked; }).then(function () { setTimeout(function () { btn.textContent = old; }, 1600); });
  }
  function remove(it) { items = items.filter(function (o) { return o !== it; }); it.gone = true; it.el.remove(); total(); }

  function add(files) {
    err.textContent = '';
    Array.prototype.forEach.call(files, function (f) {
      var el = tpl.content.firstElementChild.cloneNode(true), it = { src: f, el: el, name: '', ext: 'webp', nameIn: $('.f-name', el), alt: $('.f-alt', el) };
      var id = 'r' + Math.random().toString(36).slice(2, 8);
      it.nameIn.id = id + 'n'; $('.l-name', el).htmlFor = id + 'n'; it.alt.id = id + 'a'; $('.l-alt', el).htmlFor = id + 'a';
      items.push(it); autoName(it); rows.appendChild(el);
      it.nameIn.addEventListener('change', function () { var v = A.slug(it.nameIn.value); it.name = ''; it.name = unique(v, it); it.nameIn.value = it.name; label(it); });
      $('.a-more', el).addEventListener('click', function () { open($('.more', el).hidden ? it : null); });
      $('.a-dl', el).addEventListener('click', function () { save(it.blob, fullName(it)); });
      $('.a-tag', el).addEventListener('click', function (e) { if (it.blob) copy(tag(it), e.target); });
      $('.a-rm', el).addEventListener('click', function () { remove(it); });
      var pic = $('.pic', el);
      $('.a-pick', el).addEventListener('click', function () { if (!it.orig) return; pic.classList.add('pick'); $('.stat', el).textContent = T.tap; pic.scrollIntoView({ block: 'nearest' }); });
      pic.addEventListener('click', function (e) {
        if (!pic.classList.contains('pick')) return; pic.classList.remove('pick');
        var c = $('canvas', pic), b = c.getBoundingClientRect(), k = Math.min(b.width / c.width, b.height / c.height), x = (e.clientX - b.left - (b.width - c.width * k) / 2) / (c.width * k), y = (e.clientY - b.top - (b.height - c.height * k) / 2) / (c.height * k);
        run(function () { findLogo(it, { x: x * it.orig.width, y: y * it.orig.height }); show(it, true); return encode(it); }, it);
      });
      run(function () {
        return decode(f).then(function (c) { it.orig = c; if (opt.logo.checked || !LOGO) findLogo(it); show(it); return encode(it); });
      }, it);
    });
    open(items.length === 1 ? items[0] : null);
    total();
  }

  function run(job, it) {
    queue = queue.then(breathe).then(function () { return it.gone ? null : job(); }).catch(function (e) {
      remove(it); err.textContent += T.fail + it.src.name + (LANG === 'ru' ? '». ' : '”. ') + (e.message === 'size' ? T.big1 + MAX_SIDE + ' px. ' : T.type);
    }).then(total);
  }
  function redo(withShow) {
    items.forEach(function (it) { it.blob = null; $('.a-dl', it.el).disabled = true; run(function () { if (!it.orig) return; if (opt.logo.checked && !it.looked) findLogo(it); if (withShow) show(it); return encode(it); }, it); });
    total();
  }

  function sample() { /* vẽ một cảnh núi lúc hoàng hôn rồi đóng logo lên */
    var W = 1408, H = 768, c = A.canvas(W, H), x = ctxOf(c), g = x.createLinearGradient(0, 0, 0, H), i, k;
    g.addColorStop(0, '#24365f'); g.addColorStop(.45, '#b65f6b'); g.addColorStop(.7, '#f0a868'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = '#ffe3b0'; x.beginPath(); x.arc(930, 400, 62, 0, 7); x.fill();
    ['#8a5570', '#5a4468', '#33325a', '#1b2342'].forEach(function (col, n) {
      x.fillStyle = col; x.beginPath(); x.moveTo(0, H);
      for (i = 0; i <= W; i += 8) x.lineTo(i, 430 + n * 82 + Math.sin(i / (150 - n * 18) + n * 2.1) * (52 - n * 6) + Math.sin(i / (41 + n * 7) + n) * 13);
      x.lineTo(W, H); x.fill();
    });
    var d = x.getImageData(0, 0, W, H), s = 11; for (i = 0; i < d.data.length; i += 4) { s = s * 16807 % 2147483647; k = (s % 9) - 4; d.data[i] += k; d.data[i + 1] += k; d.data[i + 2] += k; } x.putImageData(d, 0, 0);
    A.stamp(x, { x: W - 64 - 96, y: H - 64 - 96, s: 96, g: .6 });
    c.toBlob(function (b) { add([new File([b], T.smp, { type: 'image/png' })]); }, 'image/png');
  }

  /* Video: ảnh bìa chỉ tải khi sắp cuộn tới, file video chỉ tải khi bấm phát */
  var vid = $('.vid video');
  if (vid) {
    if (!window.IntersectionObserver) vid.poster = vid.dataset.poster;
    else new IntersectionObserver(function (e, o) { if (e.some(function (i) { return i.isIntersecting; })) { vid.poster = vid.dataset.poster; o.disconnect(); } }, { rootMargin: '150px' }).observe(vid);
  }

  A.loadMask().then(function () {
    file.disabled = false;
    file.addEventListener('change', function () { add(file.files); file.value = ''; });
    ['dragover', 'dragenter'].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (n) { drop.addEventListener(n, function () { drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); add(e.dataTransfer.files); });
    document.addEventListener('paste', function (e) { var f = e.clipboardData && e.clipboardData.files; if (f && f.length) add(f); });
    $('#b-sample').addEventListener('click', sample);
    opt.logo.addEventListener('change', function () { redo(true); });
    opt.ai.addEventListener('change', function () { redo(); });
    opt.type.addEventListener('change', function () { opt.q.disabled = opt.type.value === 'image/png'; redo(); });
    opt.max.addEventListener('change', function () { redo(); });
    opt.q.addEventListener('input', function () { $('#o-qv').textContent = opt.q.value; });
    opt.q.addEventListener('change', function () { redo(); });
    opt.name.addEventListener('change', function () { items.forEach(function (i) { i.name = ''; }); items.forEach(autoName); });
    $('#b-zip').addEventListener('click', function () {
      Promise.all(items.map(function (i) { return i.blob.arrayBuffer().then(function (b) { return { name: fullName(i), bytes: new Uint8Array(b) }; }); })).then(function (f) { save(A.zip(f), (A.slug(opt.name.value) || T.zip) + '.zip'); });
    });
    $('#b-tags').addEventListener('click', function (e) { copy(items.map(tag).join('\n'), e.target); });
  });
})();
