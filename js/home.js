(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vi = document.documentElement.lang === 'vi';
  const BLUE = '#1a73e8', PURPLE = '#5e35b1', TEAL = '#00897b', ORANGE = '#e8710a';
  const photo = document.querySelector('.hero-photo');
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const span = (t, a, b) => clamp((t - a) / (b - a));
  const out3 = (p) => 1 - Math.pow(1 - p, 3);
  const inOut = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const back = (p) => (p <= 0 ? 0 : 1 + 2.4 * Math.pow(p - 1, 3) + 1.4 * Math.pow(p - 1, 2));
  const mix = (a, b, p) => a + (b - a) * p;

  /* ---------- Opening: the entity graph builds, folds into the portrait, then uncovers the page ---------- */
  // from, relation, name, colour, wide-screen x/y, phone x/y (share of the screen)
  const G = [
    [-1, '', '', BLUE, .5, .5, .5, .48],
    [0, vi ? 'dẫn dắt team SEO tại' : 'leads the SEO team at', 'Forza', BLUE, .24, .3, .24, .25],
    [0, vi ? 'chuyên về' : 'specialises in', 'SEO', TEAL, .64, .24, .72, .3],
    [0, vi ? 'chuyên về' : 'specialises in', 'GEO', PURPLE, .74, .6, .76, .67],
    [0, vi ? 'dạy' : 'teaches', vi ? 'Khoá học 1 kèm 1' : '1-on-1 courses', ORANGE, .33, .75, .3, .72],
    [0, vi ? 'làm việc ở' : 'based in', vi ? 'TP. Hồ Chí Minh' : 'Ho Chi Minh City', ORANGE, .16, .55, .205, .395],
    [2, vi ? 'tối ưu cho' : 'optimises for', 'Google', TEAL, .84, .16, .68, .15],
    [3, vi ? 'tối ưu cho' : 'optimises for', 'ChatGPT', PURPLE, .89, .43, .8, .82],
    [3, '', 'Gemini', PURPLE, .88, .8, .4, .85],
  ];
  const T_FOLD = 3.7, T_FLY = 4.05, T_OPEN = 4.5, T_END = 5.3;

  const uncover = () => document.documentElement.classList.remove('kg-wait');
  const intro = (from) => {
    if (reduce || !photo || document.querySelector('.kg')) { uncover(); return; }
    const root = document.createElement('div');
    root.className = 'kg';
    const cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.textContent = vi ? 'Bỏ qua' : 'Skip';
    root.append(cv, skip);
    document.body.append(root);
    const c = cv.getContext('2d');
    if (!c) { root.remove(); uncover(); return; }
    document.documentElement.classList.add('ck-lock');
    skip.focus({ preventScroll: true });

    let W = 0, H = 0, pts = [], dust = [];
    const font = getComputedStyle(document.body).fontFamily;
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight;
      cv.width = W * d; cv.height = H * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      const tall = W < 720;
      pts = G.map((g) => ({ x: g[tall ? 6 : 4] * W, y: g[tall ? 7 : 5] * H }));
      // unnamed neighbours: fixed pseudo-random spots, each tied to its two nearest nodes
      let s = 7;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      dust = [];
      for (let i = 0; i < (tall ? 34 : 72); i++) {
        const p = { x: rnd() * W, y: rnd() * H, r: 2 + rnd() * 3.5, col: [BLUE, PURPLE, TEAL, ORANGE][i % 4], a: rnd() * 6.28 };
        const near = [...pts, ...dust].sort((m, n) => Math.hypot(m.x - p.x, m.y - p.y) - Math.hypot(n.x - p.x, n.y - p.y));
        p.to = near.slice(0, 2);
        p.t = 1.3 + 1.5 * Math.hypot(p.x - W / 2, p.y - H / 2) / Math.hypot(W / 2, H / 2) + rnd() * .3;
        dust.push(p);
      }
    };
    size();
    addEventListener('resize', size);

    const PAPER = '#f7f8fa';
    let start = 0, shift = 0, raf = 0; // the clock starts on the first drawn frame, so a background tab still gets the whole opening
    const done = () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', size);
      removeEventListener('keydown', key);
      document.documentElement.classList.remove('ck-lock');
      root.remove();
    };
    const jump = () => { if (!start) return; const t = (performance.now() - start) / 1000 + shift; if (t < T_FLY) shift += T_FLY - t; };
    const key = (e) => { if (e.key === 'Escape') jump(); };
    root.addEventListener('click', jump);
    addEventListener('keydown', key);

    const frame = (now) => {
      if (!start) start = now;
      const t = Math.max(0, (now - start) / 1000) + shift;
      if (t >= T_END) { done(); return; }
      root.classList.toggle('out', t > T_FOLD);
      c.clearRect(0, 0, W, H);
      c.globalAlpha = from.covered ? 1 : out3(span(t, 0, .3));
      c.fillStyle = PAPER;
      c.fillRect(0, 0, W, H);
      uncover();

      const fold = inOut(span(t, T_FOLD, T_FLY + .25));
      const me = { x: pts[0].x, y: pts[0].y };
      const pull = (p, k) => ({ x: mix(p.x + Math.sin(t * .9 + k) * 4, me.x, fold), y: mix(p.y + Math.cos(t * .8 + k) * 4, me.y, fold) });
      const fade = 1 - span(fold, .55, 1);

      for (const d of dust) {
        const g = out3(span(t, d.t, d.t + .6));
        if (!g || !fade) continue;
        const p = pull(d, d.a);
        c.lineWidth = 1; c.strokeStyle = '#8a97a8';
        for (const q of d.to) {
          const e = pull(q, q.a || 0);
          c.globalAlpha = .28 * fade;
          c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(mix(e.x, p.x, g), mix(e.y, p.y, g)); c.stroke();
        }
        c.globalAlpha = .55 * fade; c.fillStyle = d.col;
        c.beginPath(); c.arc(p.x, p.y, d.r * back(g), 0, 7); c.fill();
      }

      const pos = pts.map((p, i) => (i ? pull(p, i) : me));
      const when = (i) => .85 + (i - 1) * .24;
      for (let i = 1; i < G.length; i++) {
        const g = inOut(span(t, when(i), when(i) + .5));
        if (!g || !fade) continue;
        const a = pos[G[i][0]], b = pos[i];
        c.globalAlpha = fade; c.strokeStyle = G[i][3]; c.lineWidth = 2.5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(mix(a.x, b.x, g), mix(a.y, b.y, g)); c.stroke();
        const run = (t - when(i) - .6) / .9;
        if (run > 0) {
          const k = run % 1;
          c.globalAlpha = fade * Math.sin(k * Math.PI); c.fillStyle = G[i][3];
          c.beginPath(); c.arc(mix(a.x, b.x, k), mix(a.y, b.y, k), 5, 0, 7); c.fill();
        }
      }
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const small = W < 720;
      for (let i = 1; i < G.length; i++) {
        const b = pos[i], a = pos[G[i][0]];
        const rel = span(t, when(i) + .25, when(i) + .55) * (1 - span(fold, 0, .3));
        if (rel && G[i][1] && !(small && i === 5)) {
          const m = G[i][0] ? .5 : (small ? .66 : .56), x = mix(a.x, b.x, m), y = mix(a.y, b.y, m);
          c.font = `500 ${small ? 11.5 : 14}px ${font}`;
          const w = c.measureText(G[i][1]).width;
          c.globalAlpha = rel; c.fillStyle = PAPER;
          c.beginPath(); c.roundRect(x - w / 2 - 6, y - 10, w + 12, 20, 6); c.fill();
          c.fillStyle = '#586371'; c.fillText(G[i][1], x, y);
        }
        const pop = back(span(t, when(i) + .35, when(i) + .75)) * (1 - span(fold, .3, 1));
        if (pop > 0) {
          const first = G[i][0] === 0;
          c.font = `600 ${small ? (first ? 14 : 13) : (first ? 19 : 16)}px ${font}`;
          const w = c.measureText(G[i][2]).width + (small ? 26 : 38), h = small ? 32 : (first ? 46 : 38);
          c.save(); c.translate(b.x, b.y); c.scale(pop, pop);
          c.globalAlpha = 1; c.fillStyle = G[i][3];
          c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, h / 2); c.fill();
          c.fillStyle = '#fff'; c.fillText(G[i][2], 0, 1);
          c.restore();
        }
      }

      const named = span(t, .7, 1) * (1 - span(fold, 0, .3));
      if (named) {
        const y = me.y + (small ? 44 : 62) + (small ? 20 : 26);
        c.font = `700 ${small ? 16 : 22}px ${font}`;
        const w = c.measureText('Phan Minh Hoàng').width + 16;
        c.globalAlpha = named; c.fillStyle = PAPER;
        c.beginPath(); c.roundRect(me.x - w / 2, y - 14, w, 28, 8); c.fill();
        c.fillStyle = '#17202c'; c.fillText('Phan Minh Hoàng', me.x, y);
      }

      // the page opens up from behind the portrait
      const r0 = photo.getBoundingClientRect();
      const seen = r0.bottom > 0 && r0.top < H && r0.width;
      const goal = seen ? { x: r0.left + r0.width / 2, y: r0.top + r0.height / 2, r: r0.width / 2 } : { x: me.x, y: me.y, r: 0 };
      const fly = inOut(span(t, T_FLY, T_OPEN + .15));
      const born = out3(span(t, .1, .8));
      const big = small ? 44 : 62;
      const px = mix(mix(from.x, me.x, born), goal.x, fly), py = mix(mix(from.y, me.y, born), goal.y, fly);
      const pr = mix(big * back(span(t, .1, .8)), goal.r, fly);
      const open = inOut(span(t, T_OPEN, T_END));
      if (open > 0) {
        const far = Math.hypot(Math.max(px, W - px), Math.max(py, H - py)) + 60;
        c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out';
        c.beginPath(); c.arc(px, py, open * far, 0, 7); c.fill();
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = 1 - open; c.strokeStyle = BLUE; c.lineWidth = 3;
        c.beginPath(); c.arc(px, py, open * far, 0, 7); c.stroke();
      }
      if (pr > 1 && (seen || open < .4)) {
        c.globalAlpha = 1;
        c.fillStyle = mixRing(fly); c.beginPath(); c.arc(px, py, pr + 4 * (1 - fly), 0, 7); c.fill();
        c.save(); c.beginPath(); c.arc(px, py, Math.max(0, pr - 2 * fly), 0, 7); c.clip();
        if (photo.complete && photo.naturalWidth) { const z = mix(1.55, 1, fly) * pr; c.drawImage(photo, px - z * 1.08 + z * .08 * fly, py + pr - 2 * z, z * 2, z * 2); }
        c.restore();
      }
      raf = requestAnimationFrame(frame);
    };
    const mixRing = (p) => (p < .9 ? BLUE : '#fff');
    raf = requestAnimationFrame(frame);
  };
  addEventListener('pmh-consent', (e) => intro(e.detail)); // first visit: right after the cookie choice
  // every later visit: straight away (the inline script in <head> sets kg-wait; links to a section such as /#du-an skip it)
  const centre = () => ({ x: innerWidth / 2, y: innerHeight / 2, covered: true });
  if (document.documentElement.classList.contains('kg-wait')) intro(centre());
  addEventListener('pageshow', (e) => { if (e.persisted && !location.hash && !document.querySelector('.ck-overlay:not([hidden])')) intro(centre()); });

  /* ---------- Experience: a path the portrait travels as the visitor scrolls ---------- */
  const ol = document.querySelector('.timeline');
  if (!ol || !photo || !('ResizeObserver' in window)) return;
  const jobs = [...ol.querySelectorAll('.job')];
  const COLS = [ORANGE, ORANGE, TEAL, TEAL, PURPLE, BLUE];
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  jobs.forEach((j, i) => {
    j.style.setProperty('--c', COLS[i] || BLUE);
    const card = j.querySelector(':scope > div');
    card.className = 'xj-card';
    card.prepend(j.querySelector('.when'));
    const sk = document.createElement('div');
    sk.className = 'xj-skills';
    sk.setAttribute('aria-hidden', 'true');
    (j.dataset.skills || '').split('|').filter(Boolean).forEach((s) => { const e = document.createElement('span'); e.textContent = s; sk.append(e); });
    j.append(sk);
  });
  ol.classList.add('xj');
  if (!reduce) ol.classList.add('xj-anim');

  const svg = mk('svg', { class: 'xj-svg', 'aria-hidden': 'true' });
  const grad = mk('linearGradient', { id: 'xj-grad', gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0, y1: 0 });
  const defs = mk('defs', {}); defs.append(grad);
  const base = mk('path', { class: 'xj-base' }), run = mk('path', { class: 'xj-run' });
  const links = mk('g', {}), stops = mk('g', {});
  svg.append(defs, base, links, run, stops);
  const holder = document.createElement('li');
  holder.setAttribute('role', 'presentation');
  holder.style.cssText = 'margin:0;position:static';
  const me = document.createElement('div');
  me.className = 'xj-me'; me.setAttribute('aria-hidden', 'true');
  me.style.backgroundImage = `url("${photo.currentSrc || photo.src}")`;
  holder.append(svg, me);
  ol.append(holder);

  let nodes = [], table = [], total = 0, cur = null, raf = 0;
  const layout = () => {
    const box = ol.getBoundingClientRect(), phone = matchMedia('(max-width: 800px)').matches, w = ol.clientWidth;
    nodes = jobs.map((j, i) => ({ x: phone ? (i % 2 ? 40 : 16) : w / 2 + (i % 2 ? -62 : 62), y: j.getBoundingClientRect().top - box.top + 18 }));
    let d = `M${phone ? 28 : w / 2} 0`, px = phone ? 28 : w / 2, py = 0;
    nodes.forEach((n) => { const h = (n.y - py) / 2; d += ` C${px} ${py + h} ${n.x} ${n.y - h} ${n.x} ${n.y}`; px = n.x; py = n.y; });
    base.setAttribute('d', d); run.setAttribute('d', d);
    total = run.getTotalLength();
    run.style.strokeDasharray = `${total} ${total}`;
    table = [];
    for (let i = 0, k = Math.ceil(total / 6); i <= k; i++) { const l = total * i / k, p = run.getPointAtLength(l); table.push([p.y, l, p.x]); }
    grad.setAttribute('y2', py);
    grad.replaceChildren(...nodes.map((n, i) => mk('stop', { offset: n.y / py, 'stop-color': COLS[i] || BLUE })));
    stops.replaceChildren(...nodes.map((n, i) => { const e = mk('circle', { class: 'xj-stop', cx: n.x, cy: n.y, r: 8 }); e.style.setProperty('--c', COLS[i] || BLUE); return e; }));
    links.replaceChildren();
    if (!phone) jobs.forEach((j, i) => j.querySelectorAll('.xj-skills span').forEach((s) => {
      let x = s.offsetLeft, y = s.offsetTop + s.offsetHeight / 2, o = s.offsetParent;
      while (o && o !== ol) { x += o.offsetLeft; y += o.offsetTop; o = o.offsetParent; }
      if (i % 2 === 0) x += s.offsetWidth;
      const n = nodes[i], m = (n.x + x) / 2;
      const l = mk('path', { class: 'xj-link', pathLength: 1, d: `M${n.x} ${n.y} C${m} ${n.y} ${m} ${y} ${x} ${y}` });
      l.style.setProperty('--c', COLS[i] || BLUE); l.dataset.i = i; links.append(l);
    }));
    paint();
  };
  const paint = () => {
    const end = nodes[nodes.length - 1].y, y = Math.min(end, Math.max(0, cur === null ? 0 : cur));
    let lo = 0, hi = table.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (table[m][0] < y) lo = m + 1; else hi = m; }
    const [, l, x] = table[lo];
    run.style.strokeDashoffset = total - l;
    me.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    me.classList.toggle('home', y >= end - 1);
    nodes.forEach((n, i) => {
      const on = y >= n.y - 46;
      if (jobs[i].classList.contains('on') !== on || stops.children[i].classList.contains('on') !== on) {
        jobs[i].classList.toggle('on', on); stops.children[i].classList.toggle('on', on);
      }
    });
    for (const k of links.children) k.classList.toggle('on', jobs[k.dataset.i].classList.contains('on'));
  };
  const goal = () => {
    const end = nodes[nodes.length - 1].y;
    return reduce ? end : Math.min(end, Math.max(0, innerHeight * .58 - ol.getBoundingClientRect().top));
  };
  const tick = () => {
    const g = goal();
    cur = cur === null ? g : cur + (g - cur) * .14;
    if (Math.abs(g - cur) < .5) cur = g;
    paint();
    raf = cur === g ? 0 : requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  new ResizeObserver(() => { layout(); wake(); }).observe(ol);
  layout(); wake();
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', wake);
})();
