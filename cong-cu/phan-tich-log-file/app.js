(function () {
  'use strict';
  const $ = i => document.getElementById(i), nf = n => n.toLocaleString('vi-VN');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const G = { u: 'Đọc để trả lời', s: 'Tìm kiếm AI', t: 'Huấn luyện', b: 'Công cụ tìm kiếm' };
  const K = { u: 'AI đang đọc để trả lời', s: 'Trong tầm tìm kiếm AI', t: 'Chỉ bot huấn luyện ghé', b: 'Chỉ Google, Bing ghé', n: 'Chưa bot nào ghé' };
  const TY = { log: 'Log', map: 'Sitemap', ip: 'Dải IP' };
  const SV = ['Chưa thấy dấu hiệu bị xâm nhập', 'Có người đang dò tìm lỗ hổng, chưa thấy vào được', 'Có dấu hiệu bị xâm nhập hoặc lộ file, cần kiểm tra ngay'];
  const EK = { nf: 'Không tồn tại', bl: 'Bị chặn', sv: 'Lỗi máy chủ', rd: 'Chuyển hướng' };
  const LV = { 1: 'Làm ngay', 2: 'Làm tiếp', 3: 'Theo dõi' };
  let got = [], sample = false, R = null, W = null, shown = 100;
  const day = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4), when = t => t ? day(t) + t.slice(10) : '';

  // ---------- Nhận file ----------
  const box = $('l-tool'), drop = box.querySelector('.drop'), inp = $('l-file');
  inp.disabled = false;
  inp.onchange = () => { if (inp.files.length) take([...inp.files]); };
  // Một ô nhận mọi file: tự nhận ra log, sitemap hay danh sách IP
  async function take(a) {
    if (sample) { got = []; sample = false; }
    for (const f of a) {
      let ty = 'log', text = '';
      if (f.size < 6e7 && !/\.gz$/i.test(f.name)) {
        const head = await f.slice(0, 4000).text();
        if (/<urlset|<sitemapindex|<loc>/i.test(head)) ty = 'map';
        else if (/^\s*\{/.test(head) && /ipv[46]Prefix|"prefixes"/i.test(head)) ty = 'ip';
        else { const l = head.split(/\r?\n/).filter(x => x.trim()).slice(0, 20); if (l.length && l.every((x, i) => /^(https?:\/\/|\/)\S*$/i.test(x.trim()) || (i === l.length - 1 && head.length > 3900))) ty = 'map'; }
        if (ty !== 'log') text = await f.text();
      }
      got = got.filter(x => x.name !== f.name); got.push({ name: f.name, ty, file: f, text });
    }
    inp.value = ''; chips(); go();
  }
  function chips() {
    $('l-got').hidden = !got.length;
    $('l-got').innerHTML = got.map((x, i) => '<li><b>' + TY[x.ty] + '</b> ' + esc(x.name) + '<button type="button" data-x="' + i + '" aria-label="Bỏ ' + esc(x.name) + '">×</button></li>').join('');
  }
  $('l-got').onclick = e => { const b = e.target.closest('[data-x]'); if (b) { got.splice(+b.dataset.x, 1); chips(); go(); } };
  function go() {
    if (got.some(x => x.ty === 'log')) return run();
    if (W) { W.terminate(); W = null; } $('l-run').hidden = true; $('l-out').hidden = true;
    $('l-err').textContent = got.length ? 'Đã nhận ' + got.map(x => TY[x.ty].toLowerCase()).join(', ') + '. Thả thêm file log để bắt đầu.' : '';
  }
  ['dragover', 'dragenter'].forEach(e => drop.addEventListener(e, () => drop.classList.add('over')));
  ['dragleave', 'drop'].forEach(e => drop.addEventListener(e, () => drop.classList.remove('over')));
  $('l-sample').onclick = () => { got = [{ name: 'log-mau.log', ty: 'log', file: new File([demo()], 'log-mau.log') }, { name: 'sitemap-mau.txt', ty: 'map', text: demoMap() }]; sample = true; chips(); run(); };
  $('l-q').onchange = $('l-fk').onchange = () => { if (got.some(x => x.ty === 'log')) run(); };

  function run() {
    if (W) W.terminate();
    const files = got.filter(x => x.ty === 'log').map(x => x.file), ip = got.filter(x => x.ty === 'ip').map(x => ({ name: x.name, text: x.text }));
    $('l-err').textContent = ''; $('l-run').hidden = false; $('l-prog').value = 0;
    $('l-name').textContent = 'Đang đọc ' + files.map(f => f.name).join(', ');
    W = new Worker('worker.js?v=2');
    W.onerror = () => fail('Trình duyệt không chạy được bộ đọc log. Hãy thử bản Chrome, Edge, Firefox hoặc Safari mới hơn.');
    W.onmessage = e => {
      const m = e.data;
      if (m.p !== undefined) { $('l-prog').value = m.p; return; }
      $('l-run').hidden = true; W.terminate(); W = null;
      if (m.err) return fail('Không đọc được file: ' + m.err);
      const s = m.r.sum;
      if (!s.lines) return fail((m.warn[0] || 'Không nhận ra định dạng log.') + ' Công cụ đọc access log của Apache, Nginx, LiteSpeed, IIS, Cloudflare và CSV có cột user agent.');
      if (s.noUa === s.lines) return fail('Log này không ghi user agent nên không biết bot nào ghé. Nhờ bên quản trị máy chủ bật định dạng “combined”.');
      R = m.r; draw(m.warn);
    };
    W.postMessage({ files, sitemap: got.filter(x => x.ty === 'map').map(x => x.text).join('\n'), opt: { keepQuery: $('l-q').checked, keepFake: !$('l-fk').checked, ipFiles: ip, noIp: sample } });
  }
  function fail(t) { $('l-run').hidden = true; $('l-err').textContent = t; $('l-out').hidden = true; }

  // ---------- Kết quả ----------
  function draw(warn) {
    const s = R.sum, w = warn.slice(), T = R.tot;
    const top = R.pages.filter(p => p.u), now = R.todo.filter(t => t.lv === 1).length;
    $('l-h').textContent = now ? 'Có ' + now + ' việc nên xử lý ngay' : 'Không thấy việc gấp trong log này';
    $('l-lead').innerHTML = (sample ? '<b>Đây là dữ liệu mẫu tự tạo của một website nội thất không có thật.</b> ' : '') + 'Đã đọc ' + nf(s.lines) + ' dòng log' + (s.first ? ', từ ' + day(s.first) + ' đến ' + day(s.last) + ' (' + s.span + ' ngày)' : '') + '. AI đang đọc ' + nf(top.length) + ' trang để trả lời. ' + (R.traffic.days.length ? 'Có ' + R.traffic.days.length + ' ngày lượt xem tăng đột biến. ' : '') + SV[R.sec.lv] + '.' + (s.span && !R.sum.site ? ' Thả thêm sitemap vào ô trên để tìm trang bị bỏ sót.' : '');
    if (s.span && s.span < 21) w.push('Log mới có ' + s.span + ' ngày. Nên lấy ít nhất 3 tuần để thấy xu hướng.');
    if (s.bad) w.push(nf(s.bad) + ' dòng không đọc được đã bị bỏ qua.');
    if (s.noUa) w.push(nf(s.noUa) + ' dòng không có user agent đã bị bỏ qua.');
    if (s.fake) w.push(($('l-fk').checked ? 'Đã loại ' : 'Đang tính cả ') + nf(s.fake) + ' lượt xưng là bot nhưng IP không nằm trong dải chính thức (dải IP ngày ' + LOG_IP.date + ').');
    if (s.scan) w.push('Đã loại ' + nf(s.scan) + ' lượt xưng là bot nhưng đi dò trang quản trị hoặc file nhạy cảm. Nhiều khả năng là bot giả.');
    $('l-warn').innerHTML = w.map(x => '<li>' + esc(x) + '</li>').join('');
    const D = fillDays(R.days), ck = Object.entries(R.clicks).sort((a, b) => b[1] - a[1]).map(x => x[0] + ' ' + nf(x[1])).join(', ');
    const names = g => R.bots.filter(b => b.g === g && b.n).slice(0, 3).map(b => b.name).join(', ') || 'chưa thấy bot nào';
    const rows = [['h', 5, 'Khách xem trang', 'Không tính bot tự khai tên'], ['b', 3, 'Google, Bing thu thập', names('b')], ['u', 0, 'Đọc để trả lời', names('u')], ['s', 1, 'Tìm kiếm AI', names('s')], ['t', 2, 'Huấn luyện', names('t')], ['n', 4, 'Khách bấm từ AI sang', ck || 'chưa thấy lượt nào']];
    $('l-days').innerHTML = rows.map(r => {
      const v = D.map(d => d.v[r[1]]), mx = Math.max(1, ...v), sum = v.reduce((a, b) => a + b, 0);
      return '<div class="day" style="--c:var(--' + r[0] + ')"><div><b>' + nf(sum) + '</b><span>' + r[2] + '</span><small>' + esc(r[3]) + '</small></div><div class="bars" role="img" aria-label="' + r[2] + ' theo ngày, cao nhất ' + nf(mx) + ' lượt">' + D.map((d, i) => '<i style="height:' + (v[i] ? Math.max(3, v[i] / mx * 100) : 0) + '%" title="' + day(d.d) + ': ' + nf(v[i]) + ' lượt"></i>').join('') + '</div></div>';
    }).join('') + (D.length ? '<div class="ax"><span>' + day(D[0].d) + '</span><span>' + day(D[D.length - 1].d) + '</span></div>' : '');
    $('l-todo').innerHTML = R.todo.map((t, i) => '<li data-a="' + t.area + '"' + (t.list.length ? '' : ' class="solo"') + '><div><span class="lv l' + t.lv + '">' + LV[t.lv] + '</span> <span class="tag">' + t.area + '</span><h3>' + esc(t.title) + '</h3><p>' + esc(t.why) + '</p><p>' + esc(t.how) + '</p>' + (t.list.length ? '<button type="button" class="linkbtn" data-go="' + i + '">Xem danh sách đầy đủ</button>' : '') + '</div>' + (t.list.length ? '<ul>' + t.list.map(x => '<li>' + esc(x[0]) + '<span>' + esc(x[1]) + '</span></li>').join('') + '</ul>' : '') + '</li>').join('') || '<li class="solo"><p>Chưa đủ dữ liệu để gợi ý việc.</p></li>';
    $('l-af').value = $('l-pf').value = $('l-ef').value = ''; $('l-ps').value = '';
    drawBots(); drawPages(); drawErrs(); drawSpike(); drawSeo(); drawSec(); drawPlat();
    $('l-out').hidden = false; tab('viec'); $('l-out').scrollIntoView({ block: 'start' });
  }
  // Mỗi nền tảng: [tên, công ty, tên nguồn khách bấm, ghi chú]
  const PL = [
    ['ChatGPT', 'OpenAI', 'ChatGPT', ''],
    ['Gemini, AI Overviews', 'Google', 'Gemini', 'Lấy dữ liệu từ kho tìm kiếm của Google nên xem ở cột Googlebot. Khách bấm từ AI Overviews nằm chung với khách từ Google'],
    ['Claude', 'Anthropic', 'Claude', ''],
    ['Perplexity', 'Perplexity', 'Perplexity', ''],
    ['Copilot', 'Microsoft', 'Copilot', 'Lấy dữ liệu từ Bing nên xem ở cột Bingbot'],
    ['Meta AI', 'Meta', 'Meta AI', ''], ['Mistral', 'Mistral', 'Mistral', ''], ['Grok', 'xAI', 'Grok', ''], ['DeepSeek', 'DeepSeek', 'DeepSeek', ''], ['Kimi', 'Moonshot AI', '', '']
  ];
  function drawPlat() {
    const rows = PL.map((p, i) => { const s = { u: 0, s: 0, t: 0, b: 0, o: 0 }; R.bots.forEach(b => { if (b.org === p[1]) s[b.g] += b.n; }); return { p, s, c: R.clicks[p[2]] || 0, i }; }).filter(x => x.i < 5 || x.s.u + x.s.s + x.s.t + x.c);
    $('l-plat').innerHTML = tb(['Nền tảng', '>Đọc để trả lời', '>Tìm kiếm AI', '>Huấn luyện', '>Googlebot, Bingbot', '>Khách bấm sang'], rows.map(x => { const own = x.p[1] === 'Google' || x.p[1] === 'Microsoft'; return [esc(x.p[0]) + (x.p[3] ? '<small>' + x.p[3] + '</small>' : ''), nf(x.s.u), own ? '–' : nf(x.s.s), own ? '–' : nf(x.s.t), own ? nf(x.s.b) : '–', nf(x.c)]; }), '');
  }
  function fillDays(a) {
    if (a.length < 2) return a;
    const m = new Map(a.map(x => [x.d, x.v])), out = [], end = Date.parse(a[a.length - 1].d);
    for (let t = Date.parse(a[0].d), i = 0; t <= end && i < 400; t += 864e5, i++) { const d = new Date(t).toISOString().slice(0, 10); out.push({ d, v: m.get(d) || [0, 0, 0, 0, 0, 0] }); }
    return out;
  }
  const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '';
  const ver = b => !b.hasIp ? 'Chưa đối chiếu' : b.fake && !b.real ? 'Toàn IP lạ' : b.real ? 'Đúng ' + nf(b.real) + (b.fake ? ', giả ' + nf(b.fake) : '') : 'Log không ghi IP thật';
  function drawBots() {
    $('l-bots').innerHTML = R.bots.map(b => '<tr><td class="p">' + esc(b.name) + '<small>' + esc(b.org + '. ' + b.note) + '</small></td><td><span class="tag ' + b.g + '">' + G[b.g] + '</span></td><td class="r">' + nf(b.n) + '</td><td class="r">' + nf(b.pages) + '</td><td class="r">' + pct(b.ok, b.n) + '</td><td class="r">' + nf(b.r3) + '</td><td class="r">' + nf(b.e4) + '</td><td class="r">' + nf(b.e5) + '</td><td class="r">' + nf(b.robots) + '</td><td>' + ver(b) + '</td><td class="r">' + when(b.last) + '</td></tr>').join('') || '<tr><td colspan="11">Không có bot nào trong danh sách theo dõi.</td></tr>';
    $('l-search').hidden = !R.search.length;
    $('l-searchl').textContent = R.search.slice(0, 40).map(x => x[0] + ' (' + x[1] + ')').join(', ');
  }
  function pageRows() {
    const f = $('l-pf').value, q = $('l-ps').value.trim().toLowerCase();
    return R.pages.filter(p => (!f || (f === 'dn' ? p.a >= 6 && p.z <= p.a / 2 : f === 'c' ? p.c : f === 'ng' ? p.m && !p.b : f === 'n' ? p.k === 'n' && p.m : p.k === f)) && (!q || p.path.toLowerCase().includes(q)));
  }
  const by = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0] + ' ' + nf(x[1])).join(', ');
  const tr = p => !p.u ? '' : R.sum.span < 14 ? '' : p.z > p.a * 1.25 ? 'Tăng ' + p.a + ' → ' + p.z : p.z < p.a * .75 ? 'Giảm ' + p.a + ' → ' + p.z : 'Ổn định';
  function drawPages() {
    const a = pageRows();
    $('l-pages').innerHTML = a.slice(0, shown).map(p => '<tr><td class="p">' + esc(p.path) + '<small>' + esc(by(p.by)) + '</small></td><td><span class="tag ' + p.k + '">' + K[p.k] + '</span></td><td class="r">' + nf(p.u) + '</td><td class="r">' + nf(p.s) + '</td><td class="r">' + nf(p.t) + '</td><td class="r">' + nf(p.b) + '</td><td class="r">' + nf(p.h) + '</td><td class="r">' + nf(p.se) + '</td><td class="r">' + nf(p.c) + '</td><td class="r">' + tr(p) + '</td></tr>').join('') || '<tr><td colspan="10">Không có trang nào khớp bộ lọc.</td></tr>';
    $('l-pc').textContent = a.length > shown ? 'Đang hiện ' + shown + ' trong ' + nf(a.length) + ' trang. File Excel có đủ danh sách.' : nf(a.length) + ' trang';
  }
  const guess = e => e.kind !== 'nf' ? '' : !e.u && !e.s && !e.t ? '' : e.old ? 'Cả Google hoặc khách cũng gọi, có thể là URL cũ' : 'Chỉ bot AI gọi, có thể AI tự đoán';
  function drawErrs() {
    const f = $('l-ef').value, a = R.errs.filter(e => !f || (f === 'bk' ? e.kind === 'nf' && e.ref.length : e.kind === f));
    $('l-errs').innerHTML = a.slice(0, shown).map(e => '<tr><td class="p">' + esc(e.path) + '<small>' + esc(guess(e)) + (e.ref.length ? (guess(e) ? '. ' : '') + 'Link từ ' + esc(e.ref.map(x => x[0]).slice(0, 2).join(', ')) : '') + '</small></td><td><span class="tag bad">' + e.st + '</span><small>' + EK[e.kind] + '</small></td><td class="r">' + nf(e.u) + '</td><td class="r">' + nf(e.s) + '</td><td class="r">' + nf(e.t) + '</td><td class="r">' + nf(e.b) + '</td><td class="r">' + nf(e.h) + '</td><td class="p">' + (e.kind === 'nf' ? e.sug ? esc(e.sug) : e.words ? '<small>Chưa có trang. Chủ đề: ' + esc(e.words) + '</small>' : '' : '') + '</td><td class="r">' + when(e.last) + '</td></tr>').join('') || '<tr><td colspan="9">Không có lỗi nào khớp bộ lọc.</td></tr>';
    $('l-ec').textContent = a.length > shown ? 'Đang hiện ' + shown + ' trong ' + nf(a.length) + ' URL. File Excel có đủ danh sách.' : nf(a.length) + ' URL';
    $('l-301').hidden = !R.errs.some(e => e.sug);
  }
  // ---------- Tăng đột biến ----------
  const tb = (h, rows, empty) => '<div class="lt" role="region" tabindex="0"><table><thead><tr>' + h.map(x => '<th scope="col"' + (x[0] === '>' ? ' class="r">' + x.slice(1) : '>' + x) + '</th>').join('') + '</tr></thead><tbody>' + (rows.length ? rows.map(r => '<tr>' + r.map((c, i) => '<td class="' + (i ? h[i][0] === '>' ? 'r' : 'x' : 'p') + '">' + c + '</td>').join('') + '</tr>').join('') : '<tr><td colspan="' + h.length + '">' + empty + '</td></tr>') + '</tbody></table></div>';
  const mini = (t, a) => '<div><h4>' + t + '</h4><ul>' + (a.length ? a.map(x => '<li>' + esc(x[0]) + '<span>' + nf(x[1]) + ' lượt' + (x[2] === undefined ? '' : ', ngày thường ' + nf(x[2])) + '</span></li>').join('') : '<li><span>Không có</span></li>') + '</ul></div>';
  const lv2 = s => s.a + s.z < 10 || R.sum.span < 14 ? '' : s.z > s.a * 1.25 ? 'Tăng' : s.z < s.a * .75 ? 'Giảm' : 'Ổn định';
  function drawSpike() {
    const V = R.traffic;
    $('l-tang').innerHTML = '<h3>Ngày tăng đột biến</h3>' + (V.days.length ? V.days.map(d => '<div class="spike"><p><b>' + day(d.d) + '</b> ' + nf(d.v) + ' lượt xem, ngày thường khoảng ' + nf(d.base) + '. <span class="tag ' + (d.bot ? 'bad' : 'u') + '">' + (d.bot ? 'Nghi lượt ảo' : 'Giống khách thật') + '</span></p><p class="cnt">' + (d.proxy ? 'Log ghi IP của CDN nên không đánh giá được theo IP.' : nf(d.ips) + ' IP. IP nhiều nhất (' + esc(d.ip) + ') chiếm ' + Math.round(d.share * 100) + '%, 5 IP đầu chiếm ' + Math.round(d.top5 * 100) + '%.') + '</p><div class="tri">' + mini('Trang tăng', d.pages) + mini('Nguồn tăng', d.srcs) + mini('Link giới thiệu', d.links) + '</div></div>').join('') : '<p>' + (R.sum.span < 7 ? 'Cần log từ 7 ngày trở lên để so sánh.' : 'Không có ngày nào gấp đôi mức thường. Mức thường là ' + nf(V.med) + ' lượt mỗi ngày.') + '</p>')
      + '<h3>Trang tăng bất thường</h3>' + tb(['Trang', 'Ngày cao nhất', '>Lượt', '>Ngày thường', 'Đến từ'], V.pages.slice(0, 50).map(p => [esc(p.path), day(p.d), nf(p.v), nf(p.base), esc(p.src.map(x => x[0] + ' ' + nf(x[1])).join(', ')) + (p.links.length ? '<small>' + esc(p.links.map(x => x[0]).join(', ')) + '</small>' : '')]), 'Không có trang nào tăng bất thường.')
      + '<h3>Nguồn truy cập</h3>' + tb(['Nguồn', '>Lượt', '>Nửa đầu', '>Nửa sau', 'Xu hướng', 'Trang nhận nhiều nhất'], V.src.map(s => [esc(s.name), nf(s.n), nf(s.a), nf(s.z), lv2(s), esc(s.top[0]) + '<small>' + nf(s.top[1]) + ' lượt</small>']), 'Log không ghi nguồn truy cập.')
      + '<h3>Link từ website khác</h3>' + tb(['Trang đặt link', 'Trỏ về', '>Lượt'], V.links.slice(0, 50).map(l => [esc(l.from), esc(l.to), nf(l.n)]), 'Chưa thấy lượt nào từ website khác.');
  }
  // ---------- SEO ----------
  const GK = [['ok', 'Trang bình thường'], ['pa', 'URL có tham số'], ['r3', 'Chuyển hướng'], ['e4', 'Lỗi 4xx'], ['e5', 'Lỗi 5xx'], ['as', 'Ảnh, CSS, JS'], ['ot', 'robots.txt, sitemap']];
  function drawSeo() {
    const Q = R.seo, m = Math.max(1, ...Object.values(Q.kind));
    $('l-seo').innerHTML = '<h3>Googlebot dành lượt cho đâu?</h3>' + (Q.n ? '<p>' + nf(Q.n) + ' lượt trong kỳ' + (R.sum.span >= 14 ? ', nửa đầu ' + nf(Q.a) + ', nửa sau ' + nf(Q.z) : '') + '.</p><div class="hb">' + GK.filter(k => Q.kind[k[0]]).map(k => '<div><span>' + k[1] + '</span><i class="' + (/pa|r3|e4|e5/.test(k[0]) ? 'w' : '') + '" style="width:' + Q.kind[k[0]] / m * 100 + '%"></i><b>' + nf(Q.kind[k[0]]) + ' (' + pct(Q.kind[k[0]], Q.n) + ')</b></div>').join('') + '</div><p class="cnt">Màu cam là lượt Googlebot dùng cho URL không giúp gì cho thứ hạng.</p>' : '<p>Không thấy Googlebot trong log. Nếu website dùng CDN, hãy lấy log ở CDN.</p>')
      + (Q.par.length ? '<p><b>Tham số Googlebot hay vào:</b> ' + esc(Q.par.map(x => x[0] + ' (' + nf(x[1]) + ')').join(', ')) + '</p>' : '')
      + (Q.sm ? '<p><b>Sitemap:</b> ' + nf(Q.no) + ' trong ' + nf(Q.sm) + ' URL chưa được Google, Bing ghé.</p>' : '<p>Thả sitemap vào ô chọn file để biết URL nào chưa được ghé.</p>')
      + '<h3>Theo thư mục</h3>' + tb(['Thư mục', '>Số trang', '>Google, Bing ghé', '>Bot dẫn nguồn ghé', '>Khách', '>Khách từ tìm kiếm'], Q.dirs.map(d => [esc(d.dir), nf(d.pages), nf(d.g), nf(d.ai), nf(d.h), nf(d.se)]), 'Chưa có dữ liệu.');
  }
  // ---------- An ninh ----------
  function drawSec() {
    const X = R.sec;
    $('l-an').innerHTML = '<p class="sv s' + X.lv + '">' + SV[X.lv] + '</p><p>Log chỉ cho thấy dấu hiệu, không chứng minh website đã bị hack. Website nào cũng bị quét mỗi ngày, đáng lo là khi có lượt “mở được”.</p>' + (X.proxy ? '<p>Log đang ghi IP của CDN hoặc mạng nội bộ, nên bảng IP có thể gộp nhiều người vào một dòng.</p>' : '')
      + tb(['Kiểu dò', '>Lượt', '>Số IP', '>Mở được', 'Gần nhất'], X.cats.map(c => ['<b>' + c.name + '</b><small>' + c.note + '</small>', nf(c.n), nf(c.ips), /file|shell|spam/.test(c.k) ? (c.ok ? '<span class="tag bad">' + nf(c.ok) + '</span>' : '0') : '–', when(c.last)]), 'Không thấy lượt dò quét nào.')
      + X.cats.map(c => '<details class="extra"' + (c.ok ? ' open' : '') + '><summary>' + c.name + ': URL cụ thể</summary>' + tb(['URL', '>Lượt', '>Mở được', 'Mã trả về'], c.urls.slice(0, 20).map(u => [esc(u.url), nf(u.n), u.ok ? '<span class="tag bad">' + nf(u.ok) + '</span>' : '0', esc(u.st)]), '') + '</details>').join('')
      + '<h3>IP đáng chú ý</h3>' + tb(['IP', '>Lượt dò', '>Lần thử đăng nhập', '>Tổng lượt', 'Dấu hiệu', 'Gần nhất'], X.ips.slice(0, 50).map(i => [esc(i.ip) + '<small>' + esc(i.ua) + '</small>', nf(i.atk), nf(i.post), nf(i.all), (i.in && !i.proxy ? '<span class="tag bad">Có thể đã vào được</span>' : '') + (i.kind ? '<small>' + esc(i.kind) + '</small>' : '<small>Gọi rất nhiều lượt</small>'), when(i.last)]), 'Không có IP nào đáng chú ý.');
  }
  $('l-af').onchange = function () { document.querySelectorAll('#l-todo>li').forEach(l => { l.hidden = !!this.value && l.dataset.a !== this.value; }); };
  $('l-pf').onchange = $('l-ps').oninput = drawPages; $('l-ef').onchange = drawErrs;

  const TB = [...document.querySelectorAll('.tabs button')];
  function tab(n) { TB.forEach(b => { const on = b.dataset.t === n; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('l-t-' + b.dataset.t).hidden = !on; }); }
  TB.forEach((b, i) => { b.onclick = () => tab(b.dataset.t); b.onkeydown = e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const x = TB[(i + d + TB.length) % TB.length]; tab(x.dataset.t); x.focus(); } }; });
  $('l-todo').onclick = e => {
    const b = e.target.closest('[data-go]'); if (!b) return; const t = R.todo[+b.dataset.go];
    if (t.tab === 'trang') { $('l-pf').value = t.flt || ''; $('l-ps').value = ''; drawPages(); } if (t.tab === 'loi') { $('l-ef').value = t.flt || ''; drawErrs(); }
    tab(t.tab); document.querySelector('.tabs').scrollIntoView({ block: 'start' });
  };
  $('l-301').onclick = async function () {
    const t = R.errs.filter(e => e.sug).map(e => 'Redirect 301 "' + e.path.split('?')[0].replace(/"/g, '') + '" "' + encodeURI(e.sug) + '"').join('\n');
    try { await navigator.clipboard.writeText(t); this.textContent = 'Đã chép, hãy kiểm tra từng dòng'; } catch (x) { this.textContent = 'Trình duyệt chặn chép, hãy dùng file Excel'; }
    setTimeout(() => { this.textContent = 'Chép lệnh 301 (.htaccess)'; }, 3000);
  };

  // ---------- Xuất Excel ----------
  $('l-xlsx').onclick = () => {
    const S = [
      ['Việc cần làm', [16, 12, 44, 60, 70, 60], [['Ưu tiên', 'Mảng', 'Việc', 'Căn cứ từ log', 'Cách làm', 'Ví dụ URL']].concat(R.todo.map(t => [LV[t.lv], t.area, t.title, t.why, t.how, t.list.map(x => x[0] + ' (' + x[1] + ')').join('\n')]))],
      ['Nền tảng AI', [26, 16, 16, 16, 20, 18], [['Nền tảng', G.u, G.s, G.t, 'Googlebot, Bingbot', 'Khách bấm sang']].concat(PL.map(p => { const n = g => R.bots.filter(b => b.org === p[1] && b.g === g).reduce((a, b) => a + b.n, 0); return [p[0], n('u'), n('s'), n('t'), n('b'), R.clicks[p[2]] || 0]; }))],
      ['Trang', [60, 26, 14, 14, 14, 18, 12, 18, 16, 18, 40, 18], [['Trang', 'Tình trạng', G.u, G.s, G.t, G.b, 'Khách', 'Khách từ tìm kiếm', 'Khách bấm từ AI', 'Nửa đầu → nửa sau', 'Bot ghé', 'Bot AI ghé gần nhất']].concat(R.pages.map(p => [p.path, K[p.k], p.u, p.s, p.t, p.b, p.h, p.se, p.c, tr(p), by(p.by), when(p.last)]))],
      ['Lỗi và URL lạ', [60, 10, 18, 14, 14, 14, 16, 12, 60, 36, 46, 60, 18], [['URL', 'Mã', 'Loại', G.u, G.s, G.t, G.b, 'Khách', 'Gợi ý trỏ về', 'Chủ đề', 'Nhận định', 'Link từ website khác', 'Gần nhất']].concat(R.errs.map(e => [e.path, e.st, EK[e.kind], e.u, e.s, e.t, e.b, e.h, e.sug, e.words, guess(e), e.ref.map(x => x[0]).join('\n'), when(e.last)]))],
      ['Bot', [24, 16, 20, 10, 10, 12, 14, 10, 10, 16, 24, 18, 70], [['Bot', 'Công ty', 'Nhóm', 'Lượt', 'Số trang', 'Thành công', 'Chuyển hướng', 'Lỗi 4xx', 'Lỗi 5xx', 'Đọc robots.txt', 'Đối chiếu IP', 'Gần nhất', 'Vai trò']].concat(R.bots.map(b => [b.name, b.org, G[b.g], b.n, b.pages, b.ok, b.r3, b.e4, b.e5, b.robots, ver(b), when(b.last), b.note]))],
      ['Tăng đột biến', [14, 50, 14, 14, 50, 60], [['Ngày', 'Trang', 'Lượt', 'Ngày thường', 'Nguồn', 'Link giới thiệu']].concat(R.traffic.days.map(d => [day(d.d), 'CẢ WEBSITE' + (d.bot ? ' (nghi lượt ảo)' : ''), d.v, d.base, d.srcs.map(x => x[0] + ' ' + x[1]).join(', '), d.links.map(x => x[0]).join('\n')]), R.traffic.pages.map(p => [day(p.d), p.path, p.v, p.base, p.src.map(x => x[0] + ' ' + x[1]).join(', '), p.links.map(x => x[0]).join('\n')]))],
      ['Nguồn truy cập', [50, 60, 12, 12, 12], [['Nguồn hoặc trang đặt link', 'Trang nhận', 'Lượt', 'Nửa đầu', 'Nửa sau']].concat(R.traffic.src.map(s => [s.name, s.top[0], s.n, s.a, s.z]), R.traffic.links.map(l => [l.from, l.to, l.n, '', '']))],
      ['An ninh', [34, 70, 12, 12, 24, 18], [['Kiểu dò', 'URL hoặc IP', 'Lượt', 'Mở được', 'Mã trả về, dấu hiệu', 'Gần nhất']].concat(R.sec.cats.flatMap(c => c.urls.map(u => [c.name, u.url, u.n, u.ok, u.st, when(c.last)])), R.sec.ips.map(i => ['IP đáng chú ý', i.ip, i.atk, '', (i.in && !i.proxy ? 'Có thể đã vào được. ' : '') + i.kind, when(i.last)]))],
      ['SEO theo thư mục', [40, 12, 18, 18, 12, 18], [['Thư mục', 'Số trang', 'Google, Bing ghé', 'Bot dẫn nguồn ghé', 'Khách', 'Khách từ tìm kiếm']].concat(R.seo.dirs.map(d => [d.dir, d.pages, d.g, d.ai, d.h, d.se]))],
      ['Theo ngày', [14, 16, 16, 16, 18, 20, 16], [['Ngày', G.u, G.s, G.t, G.b, 'Khách bấm từ AI', 'Khách xem trang']].concat(fillDays(R.days).map(d => [day(d.d)].concat(d.v)))]
    ];
    const a = document.createElement('a'); a.href = URL.createObjectURL(xlsx(S)); a.download = (sample ? 'mau-' : '') + 'phan-tich-log' + (R.sum.last ? '-' + R.sum.last.slice(0, 10) : '') + '.xlsx';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  function xlsx(S) {
    const x = s => esc(String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').slice(0, 32000)), H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', N = 'http://schemas.openxmlformats.org/', M = N + 'spreadsheetml/2006/main', O = N + 'officeDocument/2006/relationships', P = N + 'package/2006/';
    const col = i => String.fromCharCode(65 + i), F = {};
    F['[Content_Types].xml'] = H + '<Types xmlns="' + P + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + S.map((s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>';
    F['_rels/.rels'] = H + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="r1" Type="' + O + '/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    F['xl/workbook.xml'] = H + '<workbook xmlns="' + M + '" xmlns:r="' + O + '"><sheets>' + S.map((s, i) => '<sheet name="' + x(s[0]) + '" sheetId="' + (i + 1) + '" r:id="r' + (i + 1) + '"/>').join('') + '</sheets></workbook>';
    F['xl/_rels/workbook.xml.rels'] = H + '<Relationships xmlns="' + P + 'relationships">' + S.map((s, i) => '<Relationship Id="r' + (i + 1) + '" Type="' + O + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '<Relationship Id="rs" Type="' + O + '/styles" Target="styles.xml"/></Relationships>';
    F['xl/styles.xml'] = H + '<styleSheet xmlns="' + M + '"><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3EEFD"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf fontId="1" fillId="2" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    S.forEach((s, i) => {
      F['xl/worksheets/sheet' + (i + 1) + '.xml'] = H + '<worksheet xmlns="' + M + '"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + s[1].map((w, c) => '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols><sheetData>' + s[2].map((r, y) => '<row r="' + (y + 1) + '">' + r.map((v, c) => { const a = col(c) + (y + 1), t = y ? 0 : 1; return typeof v === 'number' ? '<c r="' + a + '" s="' + t + '"><v>' + v + '</v></c>' : '<c r="' + a + '" s="' + t + '" t="inlineStr"><is><t xml:space="preserve">' + x(v) + '</t></is></c>'; }).join('') + '</row>').join('') + '</sheetData><autoFilter ref="A1:' + col(s[1].length - 1) + s[2].length + '"/></worksheet>';
    });
    return zip(F);
  }
  function zip(F) {
    const T = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
    const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
    const E = new TextEncoder(), body = [], cen = []; let off = 0, n = 0, cs = 0;
    for (const k in F) {
      const nm = E.encode(k), d = E.encode(F[k]), h = new DataView(new ArrayBuffer(26));
      h.setUint16(0, 20, true); h.setUint16(2, 0x800, true); h.setUint16(8, 0x5921, true); h.setUint32(10, crc(d), true); h.setUint32(14, d.length, true); h.setUint32(18, d.length, true); h.setUint16(22, nm.length, true);
      const hb = new Uint8Array(h.buffer), t = new DataView(new ArrayBuffer(14)); t.setUint32(10, off, true);
      body.push(new Uint8Array([80, 75, 3, 4]), hb, nm, d); cen.push(new Uint8Array([80, 75, 1, 2, 20, 0]), hb, new Uint8Array(t.buffer), nm);
      off += 30 + nm.length + d.length; cs += 46 + nm.length; n++;
    }
    const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
    return new Blob(body.concat(cen, [new Uint8Array(e.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  // ---------- Dữ liệu mẫu ----------
  const DP = ['/', '/sofa-da/', '/sofa-vai/', '/ban-an-6-ghe/', '/giuong-go-soi/', '/bang-gia-sofa/', '/blog/cach-chon-sofa-phong-khach-nho/', '/blog/sofa-da-that-va-da-cong-nghiep/', '/blog/kich-thuoc-ban-an-6-nguoi/', '/blog/go-soi-co-tot-khong/', '/chinh-sach-bao-hanh/', '/gioi-thieu/', '/blog/cach-ve-sinh-sofa-vai/', '/tu-bep-go-cong-nghiep/'];
  const demoMap = () => DP.concat('/ke-tivi-go/', '/blog/phong-ngu-nho-10m2/', '/showroom/').join('\n');
  function demo() {
    let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, out = [], M = ['Nov', 'Dec'];
    const c = n => 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ' + n + '/1.0', H = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/142.0.0.0 Safari/537.36';
    const uw = [2, 3, 1, 1, 0, 9, 11, 14, 8, 5, 2, 0, 0, 0];
    for (let d = 0; d < 28; d++) {
      const dt = new Date(Date.UTC(2026, 10, 23 + d)), ds = String(dt.getUTCDate()).padStart(2, '0') + '/' + M[dt.getUTCMonth() - 10] + '/2026';
      const IP = { 'ChatGPT-User': '4.151.71.180', 'OAI-SearchBot': '13.66.216.180', GPTBot: '4.227.36.9', ClaudeBot: '34.153.21.190', 'Claude-User': '34.153.21.190', 'Claude-SearchBot': '34.153.21.190', 'Perplexity-User': '18.97.43.81', PerplexityBot: '3.41.218.161', Googlebot: '66.249.66.12' };
      const add = (ua, p, s, ref, ip, mt) => out.push((ip || IP[(/; ([\w-]+)\//.exec(ua) || [])[1]] || '203.0.113.' + (1 + Math.floor(rnd() * 250))) + ' - - [' + ds + ':' + String(Math.floor(rnd() * 24)).padStart(2, '0') + ':' + String(Math.floor(rnd() * 60)).padStart(2, '0') + ':00 +0700] "' + (mt || 'GET') + ' ' + p + ' HTTP/1.1" ' + s + ' 18234 "' + (ref || '-') + '" "' + ua + '"');
      DP.forEach((p, i) => {
        const w = uw[i] * (i === 9 ? (d < 14 ? 1.7 : .3) : .6 + d / 35);
        for (const b of [['ChatGPT-User', .11], ['Perplexity-User', .03], ['Claude-User', .02]]) for (let k = 0; k < 3; k++) if (rnd() < w * b[1]) add(c(b[0]), p, 200);
        if (i < 13) for (const b of [['OAI-SearchBot', .3], ['PerplexityBot', .15], ['Claude-SearchBot', .08]]) if (rnd() < b[1]) add(c(b[0]), p, 200);
        for (const b of [['GPTBot', .5], ['ClaudeBot', .35], ['meta-externalagent', .2]]) if (rnd() < b[1]) add(c(b[0]), p, 200);
        if (rnd() < .6) add('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', p, 200);
        for (let k = 0; k < 6; k++) add(H, p, 200, rnd() < .5 ? 'https://www.google.com/' : '-');
        if (rnd() < uw[i] * .03) add(H, p + '?utm_source=chatgpt.com', 200, 'https://chatgpt.com/');
        if (rnd() < uw[i] * .008) add(H, p, 200, 'https://www.perplexity.ai/');
        if (rnd() < uw[i] * .012) add(H, p, 200, 'https://gemini.google.com/');
        if (rnd() < uw[i] * .01) add(c('Google-Agent'), p, 200);
        if (rnd() < .35) add(c('bingbot'), p, 200, '-', '13.66.139.7');
      });
      if (rnd() < .5) add(c('ChatGPT-User'), '/blog/sofa-da-that-va-da-cong-nghiep-loai-nao-tot/', 404);
      if (rnd() < .3) add(c('ChatGPT-User'), '/bang-gia-sofa-da/', 404);
      if (rnd() < .3) add(c('Perplexity-User'), '/chinh-sach-doi-tra/', 404);
      if (rnd() < .4) { add(c('OAI-SearchBot'), '/sofa-goc.html', 404); add(H, '/sofa-goc.html', 404); }
      if (rnd() < .35) add(c('Claude-User'), '/bang-gia-sofa/', 403);
      if (rnd() < .3) add(c('PerplexityBot'), '/giuong-go-soi/', 503);
      if (rnd() < .4) add(c('OAI-SearchBot'), '/sofa-da', 301);
      const GB = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', OW = 'https://noithat-mau.example/';
      add(H, '/style.css', 200, OW); add(H, '/logo.webp', 200, OW);
      for (let k = 0; k < 4; k++) add(GB, '/sofa-vai/?mau=' + k + '&sapxep=gia', 200);
      if (d % 3 === 0) { add(GB, '/ghe-thu-gian-cu/', 404); add(H, '/catalogue-2025/', 404, 'https://tapchi-nha-dep.example/goi-y-sofa/'); }
      if (d === 18) for (let k = 0; k < 240; k++) add(H, '/blog/kich-thuoc-ban-an-6-nguoi/', 200, k % 4 ? 'https://dien-dan-nha.example/chu-de/ban-an-may-nguoi/' : 'https://www.facebook.com/');
      if (d === 24) for (let k = 0; k < 260; k++) add(H, '/bang-gia-sofa/', 200, '-', '198.51.100.' + (7 + k % 2));
      for (const s of ['/.env', '/wp-config.php.bak', '/wp-content/uploads/2024/x.php', '/?id=1%20UNION%20SELECT%201,2']) if (rnd() < .5) add('Mozilla/5.0', s, 404, '-', '198.51.100.44');
      if (d === 21) { add('Mozilla/5.0', '/backup.zip', 200, '-', '198.51.100.44'); for (let k = 0; k < 35; k++) add('Mozilla/5.0', '/wp-login.php', 200, '-', '198.51.100.90', 'POST'); }
    }
    return out.join('\n');
  }
})();
