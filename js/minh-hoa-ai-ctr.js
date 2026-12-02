(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  function mk(ns, tag, a, kids) {
    var el = ns ? document.createElementNS(ns, tag) : document.createElement(tag);
    if (a) for (var k in a) {
      var v = a[k];
      if (v == null || v === false) continue;
      if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    if (kids) [].concat(kids).forEach(function (c) {
      if (c == null || c === false) return;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return el;
  }
  function h(t, a, k) { return mk(null, t, a, k); }
  function s(t, a, k) { return mk(NS, t, a, k); }
  var EN = /^en/i.test(document.documentElement.lang || '');
  function T(vi, en) { return EN ? en : vi; }
  function vn(x, d) {
    var p = x.toFixed(d || 0).split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, EN ? ',' : '.');
    return p[1] ? p[0] + (EN ? '.' : ',') + p[1] : p[0];
  }
  var DEC = EN ? '\\.' : ',';
  function kfmt(x) {
    if (x < 1000) return String(Math.round(x));
    var k = x / 1000;
    var out = vn(k, k < 10 ? 2 : k < 100 ? 1 : 0).replace(new RegExp(DEC + '0+$'), '').replace(new RegExp('(' + DEC + '\\d*?)0+$'), '$1');
    return EN ? out + 'K' : out + '\u00a0N';
  }

  /* Đọc lại từ biểu đồ Search Console, 2/11 – 29/11/2026, làm tròn */
  var CLICKS = [41, 39, 45, 45, 51, 35, 42, 34, 64, 57, 49, 53, 41, 62, 61, 65, 65, 71, 59, 42, 49, 45, 63, 57, 73, 63, 59, 84];
  var IMPR = [1150, 1250, 1280, 1150, 1150, 1030, 1250, 1350, 1710, 2010, 1830, 1680, 1730, 2160, 2710, 3660, 3360, 3390, 3460, 2710, 3130, 2460, 2630, 3010, 3760, 3360, 3110, 3910];
  var DAYS = CLICKS.map(function (_, i) { return EN ? 'Nov ' + (i + 2) : (i + 2) + '/11'; });
  var N = DAYS.length;

  function sum(a, from, to) { var t = 0; for (var i = from; i < to; i++) t += a[i]; return t; }
  var M = [
    { key: 'c', name: T('Lượt nhấp', 'Clicks'), color: 'var(--clicks,#1a73e8)', data: CLICKS, fmt: function (x) { return vn(x); },
      total: function (a, b) { return kfmt(sum(CLICKS, a, b)); } },
    { key: 'i', name: T('Lượt hiển thị', 'Impressions'), color: 'var(--impr,#5e35b1)', data: IMPR, fmt: function (x) { return vn(x); },
      total: function (a, b) { return kfmt(sum(IMPR, a, b)); } },
    { key: 'r', name: 'CTR', color: 'var(--ctr,#00897b)', data: CLICKS.map(function (c, i) { return c / IMPR[i] * 100; }),
      fmt: function (x) { return vn(x, 1) + '%'; },
      total: function (a, b) { return vn(sum(CLICKS, a, b) / sum(IMPR, a, b) * 100, 1) + '%'; } }
  ];

  var CSS = [
    '.ac-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:12px}',
    '.ac-card{text-align:left;border:1px solid var(--rule,#dce1e8);border-radius:10px;padding:8px 12px;background:var(--surface,#fff);color:var(--ink,#17202c);font:inherit;cursor:pointer;min-height:64px}',
    '.ac-card[aria-pressed=true]{background:var(--m);border-color:var(--m);color:#fff}',
    '.ac-card small{display:block;font-size:.78rem;opacity:.9}',
    '.ac-card b{display:block;font-size:1.35rem;font-weight:600;font-variant-numeric:tabular-nums;line-height:1.3}',
    '.ac-card:focus-visible{outline:2px solid var(--clicks,#1a73e8);outline-offset:2px}',
    '.ac-svg{display:block;width:100%;height:auto;touch-action:pan-y}',
    '.ac-svg text{font-size:11px;fill:var(--muted,#586371);font-family:inherit}',
    '.ac-tip{display:flex;flex-wrap:wrap;gap:2px 12px;font-size:.86rem;min-height:1.6em;margin:6px 0 0;font-variant-numeric:tabular-nums}',
    '.ac-tip span{white-space:nowrap}',
    '.ac-scale{font-size:.78rem;color:var(--muted,#586371);margin:2px 0 0}',
    '.ac-cmp{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px}',
    '.ac-cmp div{background:var(--paper,#f7f8fa);border-radius:10px;padding:10px 12px;font-size:.86rem;font-variant-numeric:tabular-nums}',
    '.ac-cmp b{display:block;margin-bottom:2px}',
    '@media (max-width:520px){.ac-card{padding:8px 10px}.ac-card small{font-size:.72rem}.ac-card b{font-size:1.1rem}.ac-cmp{grid-template-columns:1fr}}'
  ].join('');

  function render(fig) {
    if (fig.__ac) return; fig.__ac = 1;
    if (!document.getElementById('ac-css')) document.head.appendChild(h('style', { id: 'ac-css' }, CSS));
    var on = { c: true, i: true, r: false };
    var range = [0, N];

    var box = h('div', { 'class': 'mh-box' });
    box.appendChild(h('div', { 'class': 'mh-head' }, [
      h('span', { 'class': 'mh-title' }, T('Báo cáo AI tạo sinh của một website, 28 ngày', 'Generative AI report for one site, 28 days')),
      h('span', { 'class': 'mh-fake' }, T('Số liệu thật, đã ẩn tên website', 'Real data, site name hidden'))
    ]));

    var bar = h('div', { 'class': 'mh-bar', role: 'group', 'aria-label': T('Chọn khoảng thời gian', 'Choose a date range') });
    var R = [[T('28 ngày', '28 days'), 0, N], [T('Tuần đầu (2–8/11)', 'First week (Nov 2–8)'), 0, 7], [T('Tuần cuối (23–29/11)', 'Last week (Nov 23–29)'), 21, 28]];
    var rbtns = R.map(function (r, i) {
      return h('button', { type: 'button', 'class': 'mh-btn', 'aria-pressed': i === 0 ? 'true' : 'false', onclick: function () {
        range = [r[1], r[2]];
        rbtns.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
        update();
      } }, r[0]);
    });
    rbtns.forEach(function (b) { bar.appendChild(b); });
    box.appendChild(bar);

    var cards = h('div', { 'class': 'ac-cards', role: 'group', 'aria-label': T('Chọn chỉ số hiển thị trên biểu đồ', 'Choose metrics to show on the chart') });
    var cardEls = M.map(function (m) {
      var val = h('b');
      var el = h('button', { type: 'button', 'class': 'ac-card', style: '--m:' + m.color, 'aria-pressed': on[m.key] ? 'true' : 'false', onclick: function () {
        on[m.key] = !on[m.key];
        if (!on.c && !on.i && !on.r) on[m.key] = true;
        el.setAttribute('aria-pressed', on[m.key] ? 'true' : 'false');
        draw();
      } }, [h('small', null, m.name), val]);
      cards.appendChild(el);
      return { el: el, val: val };
    });
    box.appendChild(cards);

    var holder = h('div');
    box.appendChild(holder);
    var scaleNote = h('p', { 'class': 'ac-scale' });
    var tip = h('p', { 'class': 'ac-tip', 'aria-live': 'polite' }, T('Rê chuột hoặc chạm vào biểu đồ để xem từng ngày.', 'Hover or tap the chart to see each day.'));
    box.appendChild(scaleNote);
    box.appendChild(tip);

    var cmp = h('div', { 'class': 'ac-cmp' });
    function wk(a, b, label) {
      var c = sum(CLICKS, a, b), im = sum(IMPR, a, b);
      return h('div', null, [h('b', null, label), T('Lượt nhấp ', 'Clicks ') + vn(c) + T(' · Hiển thị ', ' · Impressions ') + vn(im) + ' · CTR ' + vn(c / im * 100, 1) + '%']);
    }
    cmp.appendChild(wk(0, 7, R[1][0]));
    cmp.appendChild(wk(21, 28, R[2][0]));
    box.appendChild(cmp);
    box.appendChild(h('p', { 'class': 'mh-note' }, EN ? 'Last-week impressions were about 2.7 times the first week, but clicks only about 1.5 times, so CTR fell from 3.6% to 2.0%. Daily figures were read off the Search Console chart, so totals may differ by a few units from Search Console (1.51K clicks, 65.4K impressions).' : 'Hiển thị tuần cuối gấp khoảng 2,7 lần tuần đầu, lượt nhấp chỉ gấp khoảng 1,5 lần, nên CTR giảm từ 3,6% xuống 2,0%. Số theo ngày đọc lại từ biểu đồ nên tổng có thể lệch vài đơn vị so với Search Console (1,51\u00a0N lượt nhấp, 65,4\u00a0N lượt hiển thị).'));

    var cap = fig.querySelector('figcaption');
    fig.insertBefore(box, cap);

    function update() {
      M.forEach(function (m, k) { cardEls[k].val.textContent = m.total(range[0], range[1]); });
      draw();
    }

    function draw() {
      while (holder.firstChild) holder.removeChild(holder.firstChild);
      var W = Math.max(300, holder.clientWidth || 600), H = W < 480 ? 220 : 260;
      var pl = 34, pr = 40, pt = 12, pb = 26, iw = W - pl - pr, ih = H - pt - pb;
      var svg = s('svg', { 'class': 'ac-svg', viewBox: '0 0 ' + W + ' ' + H, role: 'img',
        'aria-label': T('Biểu đồ lượt nhấp, lượt hiển thị và CTR theo ngày từ 2/11 đến 29/11/2026', 'Daily clicks, impressions and CTR from 2 to 29 November 2026') });
      function x(i) { return pl + iw * i / (N - 1); }
      var maxC = 90, maxI = 4500, maxR = 5;
      for (var g = 0; g <= 3; g++) {
        var y = pt + ih - ih * g / 3;
        svg.appendChild(s('line', { x1: pl, x2: pl + iw, y1: y, y2: y, stroke: 'var(--rule,#dce1e8)', 'stroke-width': 1 }));
        var left = on.c ? String(maxC * g / 3) : on.r ? vn(maxR * g / 3, 1) + '%' : '';
        var right = on.i ? kfmt(maxI * g / 3) : '';
        if (left) svg.appendChild(s('text', { x: pl - 6, y: y + 4, 'text-anchor': 'end', text: left }));
        if (right) svg.appendChild(s('text', { x: pl + iw + 6, y: y + 4, text: right }));
      }
      if (range[1] - range[0] < N) {
        svg.appendChild(s('rect', { x: x(range[0]) - 4, y: pt, width: x(range[1] - 1) - x(range[0]) + 8, height: ih,
          fill: 'var(--paper,#f7f8fa)', stroke: 'var(--rule,#dce1e8)', 'stroke-dasharray': '3 3', rx: 6 }));
      }
      for (var d = 0; d < N; d += (W < 480 ? 7 : 4)) {
        svg.appendChild(s('text', { x: x(d), y: H - 6, 'text-anchor': 'middle', text: DAYS[d] }));
      }
      var scale = { c: maxC, i: maxI, r: maxR };
      M.forEach(function (m) {
        if (!on[m.key]) return;
        var pts = m.data.map(function (v, i) { return x(i).toFixed(1) + ',' + (pt + ih - ih * Math.min(v, scale[m.key]) / scale[m.key]).toFixed(1); });
        svg.appendChild(s('polyline', { points: pts.join(' '), fill: 'none', stroke: m.color, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
      });
      var cur = s('line', { y1: pt, y2: pt + ih, stroke: 'var(--muted,#586371)', 'stroke-width': 1, visibility: 'hidden' });
      svg.appendChild(cur);
      var hit = s('rect', { x: pl, y: pt, width: iw, height: ih, fill: 'transparent' });
      function at(ev) {
        var r = svg.getBoundingClientRect();
        var cx = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) * W / r.width;
        var i = Math.max(0, Math.min(N - 1, Math.round((cx - pl) / iw * (N - 1))));
        cur.setAttribute('x1', x(i)); cur.setAttribute('x2', x(i)); cur.setAttribute('visibility', 'visible');
        while (tip.firstChild) tip.removeChild(tip.firstChild);
        tip.appendChild(h('b', null, DAYS[i] + T('/2026', ', 2026')));
        M.forEach(function (m) { tip.appendChild(h('span', { style: 'color:' + m.color }, m.name + ': ' + m.fmt(m.data[i]))); });
      }
      hit.addEventListener('mousemove', at);
      hit.addEventListener('touchstart', at, { passive: true });
      hit.addEventListener('touchmove', at, { passive: true });
      svg.appendChild(hit);
      holder.appendChild(svg);
      scaleNote.textContent = on.r && on.c ? T('Đường CTR dùng thang riêng 0–5%, không theo trục bên trái.', 'The CTR line uses its own 0–5% scale, not the left axis.') : '';
    }

    update();
    var t, last = holder.clientWidth;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () {
      if (Math.abs(holder.clientWidth - last) > 4) { last = holder.clientWidth; draw(); }
    }, 120); });
    fig.classList.add('mh-ready');
  }

  function init() {
    [].forEach.call(document.querySelectorAll('figure.mh[data-mh="aictr"]'), render);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
