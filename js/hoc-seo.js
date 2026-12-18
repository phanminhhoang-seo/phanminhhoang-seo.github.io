(() => {
  'use strict';
  const KEY = 'pmh-hoc-seo';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = (k, v) => { try { const d = read(); d[k] = v; localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* trình duyệt chặn lưu: bài học vẫn chạy */ } };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const slug = document.body.dataset.bai;

  $$('.quiz').forEach((quiz) => {
    const qs = $$('.q', quiz);
    const out = $('.quiz-score', quiz);
    const state = new Map();
    qs.forEach((q) => {
      const right = Number(q.dataset.a);
      q.addEventListener('change', (e) => {
        if (!e.target.matches('input[type="radio"]')) return;
        const pick = Number(e.target.value);
        if (!state.has(q)) state.set(q, pick === right);
        $$('.q-opt', q).forEach((o, i) => {
          o.classList.toggle('is-right', i === right);
          o.classList.toggle('is-wrong', i === pick && pick !== right);
        });
        q.classList.add('is-answered');
        $('.q-why strong', q).textContent = pick === right ? 'Đúng rồi.' : `Chưa đúng, đáp án là ${'ABCD'[right]}.`;
        $('.q-why', q).open = true;
        const ok = [...state.values()].filter(Boolean).length;
        if (state.size < qs.length) { out.textContent = `Đã làm ${state.size}/${qs.length} câu, đúng ${ok}.`; return; }
        out.textContent = `Xong. Bạn đúng ${ok}/${qs.length} câu (tính theo lần chọn đầu tiên).`;
        if (quiz.id === 'dau-vao') place(ok, qs);
      });
    });
    const place = (ok, all) => {
      const box = $('#ket-qua-dau-vao');
      const weak = all.filter((q) => !state.get(q)).map((q) => $(`.lessons a[href="/hoc-seo/${q.dataset.l}/"]`)).filter(Boolean);
      const lines = ok <= 2
        ? 'Bạn nên bắt đầu từ bài 1 và đi lần lượt. Nếu muốn có người ngồi cùng, gói SEO cơ bản 4 buổi là đúng chỗ.'
        : ok <= 4 ? 'Bạn đã có một phần nền tảng. Học lại những bài dưới đây trước, phần còn lại đọc lướt.'
          : 'Nền tảng của bạn ổn để đi tiếp sang GEO. Làm thử bài 9 và 10, hoặc xem lộ trình khoá học GEO.';
      box.textContent = '';
      const p = document.createElement('p'); p.textContent = lines; box.append(p);
      if (weak.length) {
        const h = document.createElement('p'); h.textContent = 'Những câu bạn chọn sai nằm ở các bài này:'; box.append(h);
        const ul = document.createElement('ul');
        weak.forEach((a) => { const li = document.createElement('li'); const c = document.createElement('a'); c.href = a.getAttribute('href'); c.textContent = a.textContent; li.append(c); ul.append(li); });
        box.append(ul);
      }
      box.hidden = false;
    };
  });

  if (slug) {
    const d = read();
    $$('.tasks input').forEach((c, i) => { const k = `${slug}:t${i}`; c.checked = !!d[k]; c.addEventListener('change', () => save(k, c.checked)); });
    $$('.bai-lam textarea').forEach((t, i) => { const k = `${slug}:b${i}`; if (d[k]) t.value = d[k]; t.addEventListener('input', () => save(k, t.value)); });
    const b = $('.js-done');
    if (b) {
      const show = (v) => { b.setAttribute('aria-pressed', String(v)); b.textContent = v ? 'Đã học xong bài này ✓' : 'Đánh dấu đã học xong'; };
      let v = !!d[`${slug}:done`]; show(v); b.hidden = false;
      b.addEventListener('click', () => { v = !v; save(`${slug}:done`, v); show(v); });
    }
  }

  const list = $$('.lessons li');
  if (list.length) {
    const d = read(); let n = 0;
    list.forEach((li) => { const s = $('a', li).getAttribute('href').split('/')[2]; if (d[`${s}:done`]) { li.classList.add('is-done'); n++; } });
    const p = $('#tien-do'); if (p && n) { p.textContent = `Bạn đã học xong ${n}/${list.length} bài.`; p.hidden = false; }
  }

  const serp = $('#lab-serp');
  if (serp) {
    const t = $('#sp-t'), m = $('#sp-d'), o = $('.lab-out', serp);
    const ctx = document.createElement('canvas').getContext('2d');
    const draw = () => {
      ctx.font = '20px Arial';
      const w = Math.round(ctx.measureText(t.value).width), len = m.value.length;
      $('.serp-prev .t', serp).textContent = t.value || 'Tiêu đề trang của bạn';
      $('.serp-prev .d', serp).textContent = m.value || 'Mô tả trang của bạn';
      o.textContent = !t.value ? 'Gõ tiêu đề để xem thử.' : `Title dài ${t.value.length} ký tự, khoảng ${w}px. ${w > 580 ? 'Dễ bị cắt, thử đưa ý chính lên đầu hoặc bỏ bớt chữ.' : w < 250 ? 'Còn ngắn, vẫn có chỗ cho một chi tiết giúp người tìm chọn bạn.' : 'Độ dài ổn.'}`;
      const s = document.createElement('small');
      s.textContent = `Description dài ${len} ký tự${len > 160 ? ', phần cuối dễ bị cắt.' : '.'} Đây là ước lượng: Google không công bố giới hạn cố định và có thể tự viết lại cả hai.`;
      o.append(s);
    };
    [t, m].forEach((e) => e.addEventListener('input', draw)); draw();
  }

  const rb = $('#lab-robots');
  if (rb) {
    const rules = (txt, bot) => {
      const groups = []; let cur = null, inRules = false;
      txt.split(/\r?\n/).forEach((l) => {
        const x = l.replace(/#.*/, '').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/); if (!x) return;
        const k = x[1].toLowerCase();
        if (k === 'user-agent') { if (!cur || inRules) { cur = { ua: [], r: [] }; groups.push(cur); inRules = false; } cur.ua.push(x[2].toLowerCase()); }
        else if ((k === 'allow' || k === 'disallow') && cur) { inRules = true; if (x[2]) cur.r.push({ allow: k === 'allow', p: x[2] }); }
      });
      const mine = groups.filter((g) => g.ua.includes(bot.toLowerCase()));
      return (mine.length ? mine : groups.filter((g) => g.ua.includes('*'))).flatMap((g) => g.r);
    };
    const hit = (p, path) => { const end = p.endsWith('$'); const re = (end ? p.slice(0, -1) : p).split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*'); return new RegExp('^' + re + (end ? '$' : '')).test(path); };
    const run = () => {
      const path = $('#rb-p').value.trim() || '/';
      let best = null;
      rules($('#rb-t').value, $('#rb-b').value).forEach((r) => { if (hit(r.p, path) && (!best || r.p.length > best.p.length || (r.p.length === best.p.length && r.allow))) best = r; });
      const o = $('.lab-out', rb), ok = !best || best.allow;
      o.textContent = ok ? 'Được phép crawl.' : 'Bị chặn crawl.';
      const s = document.createElement('small');
      s.textContent = best ? `Dòng quyết định: ${best.allow ? 'Allow' : 'Disallow'}: ${best.p}` : 'Không có dòng nào khớp, nên mặc định là được phép.';
      o.append(s);
    };
    ['#rb-t', '#rb-p', '#rb-b'].forEach((i) => $(i).addEventListener('input', run)); run();
  }

  const mt = $('#lab-mention');
  if (mt) {
    const run = () => {
      const [n, a, c, all] = ['#mt-n', '#mt-a', '#mt-c', '#mt-all'].map((i) => Math.max(0, Number($(i).value) || 0));
      const o = $('.lab-out', mt), pc = (x, y) => (Math.round(x / y * 1000) / 10).toLocaleString('vi-VN') + '%';
      if (!n) { o.textContent = 'Nhập tổng số câu trả lời đã ghi.'; return; }
      if (a > n || c > n || a > all) { o.textContent = 'Số liệu chưa khớp: lượt được nhắc và trích dẫn không thể lớn hơn tổng, và tổng lượt nhắc mọi thương hiệu phải gồm cả bạn.'; return; }
      o.textContent = `Tỷ lệ được nhắc ${pc(a, n)}, tỷ lệ được trích dẫn ${pc(c, n)}, share of voice ${all ? pc(a, all) : 'chưa tính được'}.`;
      const s = document.createElement('small');
      s.textContent = n < 30 ? 'Mới có dưới 30 câu trả lời, con số còn nhảy nhiều. Coi đây là lần tập, chưa dùng để kết luận.' : 'Giữ nguyên bộ câu hỏi và đo lại tháng sau, rồi so hai lần với nhau.';
      o.append(s);
    };
    $$('input', mt).forEach((i) => i.addEventListener('input', run)); run();
  }
})();
