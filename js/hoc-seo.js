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
        if (slug && quiz.id === 'trac-nghiem-q' && !read()[`${slug}:q`]) save(`${slug}:q`, { ok, n: qs.length });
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

  /* ---- Đăng ký học, nộp bài, tính điểm ---- */
  const t0 = Date.now();
  const CONSENT_VER = '2026-12-19';
  const BAI = ['google-hoat-dong-the-nao', 'crawl-index', 'y-dinh-tim-kiem', 'nghien-cuu-tu-khoa', 'title-meta-heading', 'viet-noi-dung', 'internal-link', 'doc-search-console', 'ai-chon-nguon', 'do-thuong-hieu-tren-ai', 'phan-tich-doi-thu', 'ke-hoach-90-ngay'];
  const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
  const send = (hv, service, website, message) => fetch(PMH_ENDPOINT, { method: 'POST', mode: 'no-cors', body: new URLSearchParams({
    name: hv.name, email: hv.email, phone: hv.phone, website: website || '', service, message, company_url: '',
    consent: '1', consent_at: hv.at, consent_ver: CONSENT_VER, page: location.href, t: String(Date.now() - t0) }) });
  const tongTracNghiem = (d) => BAI.reduce((x, b) => x + (d[`${b}:q`] ? d[`${b}:q`].ok : 0), 0);
  const diemTracNghiem = (d) => Math.round(tongTracNghiem(d) / (BAI.length * 3) * 400) / 10;

  const regForm = (done) => {
    const f = el('form', { className: 'lead-form hv-form', noValidate: true });
    const fld = (id, label, type, ac, max) => el('p', { className: 'lf-field' }, el('label', { htmlFor: id, textContent: label }), el('input', { id, name: id, type, autocomplete: ac, required: true, maxLength: max }));
    const goal = el('select', { id: 'hv-goal', name: 'hv-goal' }, ...['Làm cho công việc hiện tại', 'Tìm việc SEO', 'Làm cho doanh nghiệp của tôi', 'Tìm hiểu thêm'].map((x) => el('option', { textContent: x })));
    const ck = (id, ...txt) => el('p', { className: 'lf-consent' }, el('label', {}, el('input', { type: 'checkbox', id, name: id }), el('span', {}, ...txt)));
    const st = el('p', { className: 'lf-status' }); st.setAttribute('role', 'status'); st.setAttribute('aria-live', 'polite');
    const trap = el('input', { name: 'company_url', type: 'text', tabIndex: -1, autocomplete: 'off' });
    const hp = el('p', { className: 'lf-hp' }, trap); hp.setAttribute('aria-hidden', 'true');
    const btn = el('button', { className: 'btn', type: 'submit', textContent: 'Đăng ký và bắt đầu làm bài' });
    f.append(
      el('div', { className: 'lf-grid' }, fld('hv-name', 'Họ tên *', 'text', 'name', 120), fld('hv-email', 'Email *', 'email', 'email', 160), fld('hv-phone', 'Số điện thoại *', 'tel', 'tel', 30), el('p', { className: 'lf-field' }, el('label', { htmlFor: 'hv-goal', textContent: 'Bạn học để làm gì?' }), goal)), hp,
      ck('hv-ok', 'Tôi đồng ý để Phan Minh Hoàng dùng thông tin này để chấm bài và liên hệ về việc học. Dữ liệu được lưu, xử lý bởi Google (máy chủ ngoài Việt Nam) theo ', el('a', { href: '/chinh-sach-quyen-rieng-tu/', target: '_blank', rel: 'noopener', textContent: 'Chính sách quyền riêng tư' }), '. *'),
      ck('hv-job', 'Không bắt buộc: tôi muốn được đánh giá năng lực để kết nối cơ hội việc làm. Hồ sơ chỉ được gửi cho nhà tuyển dụng sau khi tôi đồng ý từng nơi cụ thể.'),
      el('p', { className: 'lf-actions' }, btn), st);
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = (i) => $('#' + i, f), say = (m, c) => { st.textContent = m; st.className = 'lf-status' + (c ? ' ' + c : ''); };
      const bad = (i, m) => { v(i).setAttribute('aria-invalid', 'true'); v(i).focus(); say(m, 'err'); };
      $$('input', f).forEach((i) => i.removeAttribute('aria-invalid'));
      const hv = { name: v('hv-name').value.trim(), email: v('hv-email').value.trim(), phone: v('hv-phone').value.trim(), job: v('hv-job').checked };
      if (!hv.name) return bad('hv-name', 'Vui lòng nhập họ tên.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(hv.email)) return bad('hv-email', 'Email chưa đúng định dạng.');
      if (!/^\+?[\d\s.-]{9,20}$/.test(hv.phone) || hv.phone.replace(/\D/g, '').length < 9) return bad('hv-phone', 'Số điện thoại chưa đúng.');
      if (!v('hv-ok').checked) return bad('hv-ok', 'Vui lòng tick ô đồng ý để đăng ký.');
      if (trap.value) return undefined;
      hv.at = new Date().toISOString(); hv.ma = 'HV-' + Math.random().toString(36).slice(2, 7).toUpperCase();
      btn.disabled = true; say('Đang gửi…');
      try {
        await send(hv, 'Học SEO: đăng ký', '', `Mã học viên: ${hv.ma}\nMục tiêu: ${v('hv-goal').value}\nĐánh giá năng lực, kết nối việc làm: ${hv.job ? 'CÓ đồng ý' : 'Không'}\n\n[Đồng ý xử lý dữ liệu: ${hv.at} | chính sách ${CONSENT_VER}]`);
        save('hv', hv);
        if (typeof gtag === 'function') gtag('event', 'sign_up', { method: 'hoc-seo' });
        done(hv);
      } catch (err) { btn.disabled = false; say('Chưa gửi được. Bạn kiểm tra mạng rồi thử lại.', 'err'); }
    });
    return f;
  };

  if (slug) {
    const khoa = ['#trac-nghiem', '#bai-tap', '#dap-an'].map((i) => $(i)).filter(Boolean);
    const nop = (hv) => {
      const box = $('.bai-lam'); if (!box || $('.nop-bai', box)) return;
      const ta = $('textarea', box), url = el('input', { type: 'url', id: 'nop-link', placeholder: 'https://', maxLength: 300 });
      const b = el('button', { className: 'btn', type: 'button', textContent: 'Nộp bài để tôi chấm' });
      const st = el('p', { className: 'lf-status' }); st.setAttribute('role', 'status'); st.setAttribute('aria-live', 'polite');
      const old = read()[`${slug}:nop`]; if (old) { st.textContent = `Bạn đã nộp bài này ngày ${new Date(old.at).toLocaleDateString('vi-VN')}. Có thể sửa và nộp lại.`; b.textContent = 'Nộp lại'; }
      box.append(el('div', { className: 'nop-bai' }, el('label', { htmlFor: 'nop-link', textContent: 'Link website hoặc file bài làm (nếu có)' }), url, b, st));
      b.addEventListener('click', async () => {
        const d = read(), q = d[`${slug}:q`], say = (m, c) => { st.textContent = m; st.className = 'lf-status' + (c ? ' ' + c : ''); };
        if (!q) return say('Bạn làm xong phần trắc nghiệm ở trên trước, rồi nộp bài.', 'err');
        if (ta.value.trim().length < 80) { ta.focus(); return say('Bài làm còn ngắn. Viết ít nhất vài câu để tôi có cái chấm.', 'err'); }
        if (url.value && !/^https?:\/\/\S+\.\S+/.test(url.value.trim())) { url.focus(); return say('Link cần bắt đầu bằng http:// hoặc https://', 'err'); }
        const k = BAI.indexOf(slug) + 1, lan = (d[`${slug}:nop`] ? d[`${slug}:nop`].lan : 0) + 1, viec = $$('.tasks input');
        b.disabled = true; say('Đang gửi…');
        try {
          await send(hv, `Học SEO: nộp bài ${k}`, url.value.trim(), `Mã học viên: ${hv.ma} | Bài ${k} | Nộp lần ${lan}\nTrắc nghiệm bài này: ${q.ok}/${q.n}\nTổng trắc nghiệm: ${tongTracNghiem(d)}/${BAI.length * 3} câu = ${diemTracNghiem(d)}/40 điểm\nĐầu việc đã tick: ${viec.filter((c) => c.checked).length}/${viec.length}\nKết nối việc làm: ${hv.job ? 'CÓ' : 'Không'}\n\nBÀI LÀM:\n${ta.value.trim()}`);
          save(`${slug}:nop`, { at: new Date().toISOString(), lan });
          b.textContent = 'Nộp lại'; say('Đã gửi bài. Tôi chấm tay và trả điểm kèm nhận xét qua email của bạn.', 'ok');
          if (typeof gtag === 'function') gtag('event', 'submit_assignment', { lesson: slug });
        } catch (err) { say('Chưa gửi được. Bài vẫn còn trên trình duyệt, bạn thử lại sau.', 'err'); }
        setTimeout(() => { b.disabled = false; }, 8000);
      });
    };
    const mo = (hv) => { khoa.forEach((s) => s.classList.remove('is-locked')); $$('.hv-card, .hv-lock').forEach((e) => e.remove()); nop(hv); };
    const hv = read().hv;
    if (hv && hv.ma) nop(hv);
    else if (khoa.length) {
      khoa.forEach((s, i) => { s.classList.add('is-locked'); if (i) s.append(el('p', { className: 'hv-lock note', textContent: 'Mở sau khi bạn đăng ký ở phần trắc nghiệm.' })); });
      khoa[0].append(el('div', { className: 'hv-card' }, el('h3', { textContent: 'Đăng ký một lần để làm bài và được chấm điểm' }), el('p', { textContent: 'Miễn phí. Bạn làm trắc nghiệm có điểm ngay, nộp bài tập để tôi chấm tay và nhận xét.' }), regForm((h) => { mo(h); khoa[0].scrollIntoView({ block: 'start' }); })));
    }
  }

  const bang = $('#bang-diem');
  if (bang) {
    const ve = () => {
      const d = read(), hv = d.hv; bang.textContent = '';
      if (!hv || !hv.ma) { bang.append(regForm(ve)); return; }
      const lam = BAI.filter((b) => d[`${b}:q`]).length, nopN = BAI.filter((b) => d[`${b}:nop`]).length, sau = BAI.find((b) => !d[`${b}:nop`]);
      bang.append(el('p', {}, el('strong', { textContent: `Chào ${hv.name}. Mã học viên của bạn: ${hv.ma}` })),
        el('dl', { className: 'facts' }, ...[['Trắc nghiệm', `${diemTracNghiem(d).toLocaleString('vi-VN')}/40 điểm (đã làm ${lam}/${BAI.length} bài)`], ['Bài thực hành', `Đã nộp ${nopN}/${BAI.length} bài, điểm tối đa 60, tôi chấm và trả qua email`]].map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b })))));
      if (sau) bang.append(el('p', {}, el('a', { className: 'btn', href: `/hoc-seo/${sau}/`, textContent: nopN || lam ? 'Học tiếp' : 'Vào bài đầu tiên' })));
    };
    ve();
  }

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
