(function () {
  'use strict';
  const $ = i => document.getElementById(i), nf = n => n.toLocaleString('vi-VN');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const G = { u: 'Đọc để trả lời', s: 'Tìm kiếm AI', t: 'Huấn luyện', b: 'Công cụ tìm kiếm' };
  const K = { u: 'AI đang đọc để trả lời', s: 'Trong tầm tìm kiếm AI', t: 'Chỉ bot huấn luyện ghé', b: 'Chỉ Google, Bing ghé', n: 'Chưa bot nào ghé' };
  const EK = { nf: 'Không tồn tại', bl: 'Bị chặn', sv: 'Lỗi máy chủ', rd: 'Chuyển hướng' };
  const LV = { 1: 'Làm ngay', 2: 'Làm tiếp', 3: 'Theo dõi' };
  let files = [], sample = false, R = null, W = null, shown = 100, ip = [];
  const day = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4), when = t => t ? day(t) + t.slice(10) : '';

  // ---------- Nhận file ----------
  const box = $('l-tool'), drop = box.querySelector('.drop'), inp = $('l-file');
  inp.disabled = false;
  inp.onchange = () => { if (inp.files.length) { files = [...inp.files]; sample = false; run(); } inp.value = ''; };
  ['dragover', 'dragenter'].forEach(e => drop.addEventListener(e, () => drop.classList.add('over')));
  ['dragleave', 'drop'].forEach(e => drop.addEventListener(e, () => drop.classList.remove('over')));
  $('l-sample').onclick = () => { files = [new File([demo()], 'log-mau.log')]; sample = true; run(); };
  $('l-ip').onchange = async function () {
    const bad = []; ip = [];
    for (const f of this.files) { const t = await f.text(), r = LogAI.readIpFile(f.name, t); if (r) ip.push({ name: f.name, text: t, bots: r.bots }); else bad.push(f.name); }
    $('l-ipok').textContent = (ip.length ? 'Đã nhận dải IP của ' + ip.flatMap(x => x.bots).join(', ') + '. ' : '') + (bad.length ? 'Không nhận ra: ' + bad.join(', ') + '. Hãy giữ nguyên tên file gốc.' : '');
    if (files.length) run();
  };
  $('l-mapf').onchange = async function () { if (this.files[0]) { $('l-map').value = await this.files[0].text(); if (files.length) run(); } };
  $('l-map').onchange = $('l-q').onchange = () => { if (files.length) run(); };

  function run() {
    if (W) W.terminate();
    $('l-err').textContent = ''; $('l-run').hidden = false; $('l-prog').value = 0;
    $('l-name').textContent = 'Đang đọc ' + files.map(f => f.name).join(', ');
    W = new Worker('worker.js?v=1');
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
    W.postMessage({ files, sitemap: $('l-map').value || (sample ? demoMap() : ''), opt: { keepQuery: $('l-q').checked, ipFiles: ip } });
  }
  function fail(t) { $('l-run').hidden = true; $('l-err').textContent = t; $('l-out').hidden = true; }

  // ---------- Kết quả ----------
  function draw(warn) {
    const s = R.sum, w = warn.slice(), T = R.tot;
    const top = R.pages.filter(p => p.u);
    $('l-h').textContent = !(T.u + T.s + T.t) ? 'Chưa thấy bot AI nào trong log này' : top.length ? 'AI đang đọc ' + nf(top.length) + ' trang để trả lời người dùng' : 'Chưa có trang nào được AI đọc để trả lời';
    $('l-lead').innerHTML = (sample ? '<b>Đây là dữ liệu mẫu tự tạo của một website nội thất không có thật.</b> ' : '') + 'Đã đọc ' + nf(s.lines) + ' dòng log' + (s.first ? ', từ ' + day(s.first) + ' đến ' + day(s.last) + ' (' + s.span + ' ngày)' : '') + '.';
    if (s.span && s.span < 21) w.push('Log mới có ' + s.span + ' ngày. Nên lấy ít nhất 3 tuần để thấy xu hướng.');
    if (s.bad) w.push(nf(s.bad) + ' dòng không đọc được đã bị bỏ qua.');
    if (s.noUa) w.push(nf(s.noUa) + ' dòng không có user agent đã bị bỏ qua.');
    if (s.fake) w.push('Đã loại ' + nf(s.fake) + ' lượt mạo danh bot vì IP không nằm trong dải chính thức.');
    if (s.scan) w.push('Đã loại ' + nf(s.scan) + ' lượt xưng là bot AI nhưng đi dò file nhạy cảm như wp-login.php, .env. Nhiều khả năng là bot giả.');
    if (!ip.length && T.u + T.s + T.t && !sample) w.push('Chưa đối chiếu IP nên số liệu dựa trên tên bot tự khai. Thêm file dải IP ở phần “Lọc bot giả” để chắc hơn.');
    $('l-warn').innerHTML = w.map(x => '<li>' + esc(x) + '</li>').join('');
    const D = fillDays(R.days), ck = Object.entries(R.clicks).sort((a, b) => b[1] - a[1]).map(x => x[0] + ' ' + nf(x[1])).join(', ');
    const names = g => R.bots.filter(b => b.g === g && b.n).slice(0, 3).map(b => b.name).join(', ') || 'chưa thấy bot nào';
    const rows = [['u', 0, 'Đọc để trả lời', names('u')], ['s', 1, 'Tìm kiếm AI', names('s')], ['t', 2, 'Huấn luyện', names('t')], ['n', 4, 'Khách bấm từ AI sang', ck || 'chưa thấy lượt nào']];
    $('l-days').innerHTML = rows.map(r => {
      const v = D.map(d => d.v[r[1]]), mx = Math.max(1, ...v), sum = v.reduce((a, b) => a + b, 0);
      return '<div class="day" style="--c:var(--' + r[0] + ')"><div><b>' + nf(sum) + '</b><span>' + r[2] + '</span><small>' + esc(r[3]) + '</small></div><div class="bars" role="img" aria-label="' + r[2] + ' theo ngày, cao nhất ' + nf(mx) + ' lượt">' + D.map((d, i) => '<i style="height:' + (v[i] ? Math.max(3, v[i] / mx * 100) : 0) + '%" title="' + day(d.d) + ': ' + nf(v[i]) + ' lượt"></i>').join('') + '</div></div>';
    }).join('') + (D.length ? '<div class="ax"><span>' + day(D[0].d) + '</span><span>' + day(D[D.length - 1].d) + '</span></div>' : '');
    $('l-todo').innerHTML = R.todo.map((t, i) => '<li' + (t.list.length ? '' : ' class="solo"') + '><div><span class="lv l' + t.lv + '">' + LV[t.lv] + '</span><h3>' + esc(t.title) + '</h3><p>' + esc(t.why) + '</p><p>' + esc(t.how) + '</p>' + (t.list.length ? '<button type="button" class="linkbtn" data-go="' + i + '">Xem danh sách đầy đủ</button>' : '') + '</div>' + (t.list.length ? '<ul>' + t.list.map(x => '<li>' + esc(x[0]) + '<span>' + esc(x[1]) + '</span></li>').join('') + '</ul>' : '') + '</li>').join('') || '<li class="solo"><p>Chưa đủ dữ liệu để gợi ý việc.</p></li>';
    $('l-pf').value = $('l-ef').value = ''; $('l-ps').value = '';
    drawBots(); drawPages(); drawErrs();
    $('l-out').hidden = false; tab('viec'); $('l-out').scrollIntoView({ block: 'start' });
  }
  function fillDays(a) {
    if (a.length < 2) return a;
    const m = new Map(a.map(x => [x.d, x.v])), out = [], end = Date.parse(a[a.length - 1].d);
    for (let t = Date.parse(a[0].d), i = 0; t <= end && i < 400; t += 864e5, i++) { const d = new Date(t).toISOString().slice(0, 10); out.push({ d, v: m.get(d) || [0, 0, 0, 0, 0] }); }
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
    return R.pages.filter(p => (!f || (f === 'dn' ? p.a >= 6 && p.z <= p.a / 2 : f === 'c' ? p.c : p.k === f)) && (!q || p.path.toLowerCase().includes(q)));
  }
  const by = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0] + ' ' + nf(x[1])).join(', ');
  const tr = p => !p.u ? '' : R.sum.span < 14 ? '' : p.z > p.a * 1.25 ? 'Tăng ' + p.a + ' → ' + p.z : p.z < p.a * .75 ? 'Giảm ' + p.a + ' → ' + p.z : 'Ổn định';
  function drawPages() {
    const a = pageRows();
    $('l-pages').innerHTML = a.slice(0, shown).map(p => '<tr><td class="p">' + esc(p.path) + '<small>' + esc(by(p.by)) + '</small></td><td><span class="tag ' + p.k + '">' + K[p.k] + '</span></td><td class="r">' + nf(p.u) + '</td><td class="r">' + nf(p.s) + '</td><td class="r">' + nf(p.t) + '</td><td class="r">' + nf(p.b) + '</td><td class="r">' + nf(p.c) + '</td><td class="r">' + tr(p) + '</td></tr>').join('') || '<tr><td colspan="8">Không có trang nào khớp bộ lọc.</td></tr>';
    $('l-pc').textContent = a.length > shown ? 'Đang hiện ' + shown + ' trong ' + nf(a.length) + ' trang. File Excel có đủ danh sách.' : nf(a.length) + ' trang';
  }
  const guess = e => e.kind !== 'nf' ? '' : e.old ? 'Cả Google hoặc khách cũng gọi, có thể là URL cũ' : 'Chỉ bot AI gọi, có thể AI tự đoán';
  function drawErrs() {
    const f = $('l-ef').value, a = R.errs.filter(e => !f || e.kind === f);
    $('l-errs').innerHTML = a.slice(0, shown).map(e => '<tr><td class="p">' + esc(e.path) + '<small>' + esc(guess(e)) + '</small></td><td><span class="tag bad">' + e.st + '</span><small>' + EK[e.kind] + '</small></td><td class="r">' + nf(e.u) + '</td><td class="r">' + nf(e.s) + '</td><td class="r">' + nf(e.t) + '</td><td class="p">' + (e.kind === 'nf' ? e.sug ? esc(e.sug) : e.words ? '<small>Chưa có trang. Chủ đề AI tìm: ' + esc(e.words) + '</small>' : '' : '') + '</td><td class="r">' + when(e.last) + '</td></tr>').join('') || '<tr><td colspan="7">Không có lỗi nào khớp bộ lọc.</td></tr>';
    $('l-ec').textContent = a.length > shown ? 'Đang hiện ' + shown + ' trong ' + nf(a.length) + ' URL. File Excel có đủ danh sách.' : nf(a.length) + ' URL';
    $('l-301').hidden = !R.errs.some(e => e.sug);
  }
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
      ['Việc cần làm', [16, 44, 60, 70, 60], [['Ưu tiên', 'Việc', 'Căn cứ từ log', 'Cách làm', 'Ví dụ URL']].concat(R.todo.map(t => [LV[t.lv], t.title, t.why, t.how, t.list.map(x => x[0] + ' (' + x[1] + ')').join('\n')]))],
      ['Trang', [60, 26, 14, 14, 14, 18, 16, 18, 40, 18], [['Trang', 'Tình trạng', G.u, G.s, G.t, G.b, 'Khách bấm từ AI', 'Nửa đầu → nửa sau', 'Bot ghé', 'Bot AI ghé gần nhất']].concat(R.pages.map(p => [p.path, K[p.k], p.u, p.s, p.t, p.b, p.c, tr(p), by(p.by), when(p.last)]))],
      ['Lỗi và URL lạ', [60, 10, 18, 14, 14, 14, 60, 36, 46, 18], [['URL', 'Mã', 'Loại', G.u, G.s, G.t, 'Gợi ý trỏ về', 'Chủ đề AI tìm', 'Nhận định', 'Gần nhất']].concat(R.errs.map(e => [e.path, e.st, EK[e.kind], e.u, e.s, e.t, e.sug, e.words, guess(e), when(e.last)]))],
      ['Bot', [24, 16, 20, 10, 10, 12, 14, 10, 10, 16, 24, 18, 70], [['Bot', 'Công ty', 'Nhóm', 'Lượt', 'Số trang', 'Thành công', 'Chuyển hướng', 'Lỗi 4xx', 'Lỗi 5xx', 'Đọc robots.txt', 'Đối chiếu IP', 'Gần nhất', 'Vai trò']].concat(R.bots.map(b => [b.name, b.org, G[b.g], b.n, b.pages, b.ok, b.r3, b.e4, b.e5, b.robots, ver(b), when(b.last), b.note]))],
      ['Theo ngày', [14, 16, 16, 16, 18, 20], [['Ngày', G.u, G.s, G.t, G.b, 'Khách bấm từ AI']].concat(fillDays(R.days).map(d => [day(d.d)].concat(d.v)))]
    ];
    const a = document.createElement('a'); a.href = URL.createObjectURL(xlsx(S)); a.download = (sample ? 'mau-' : '') + 'phan-tich-log-bot-ai' + (R.sum.last ? '-' + R.sum.last.slice(0, 10) : '') + '.xlsx';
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
      const add = (ua, p, s, ref) => out.push('203.0.113.' + (1 + Math.floor(rnd() * 250)) + ' - - [' + ds + ':' + String(Math.floor(rnd() * 24)).padStart(2, '0') + ':' + String(Math.floor(rnd() * 60)).padStart(2, '0') + ':00 +0700] "GET ' + p + ' HTTP/1.1" ' + s + ' 18234 "' + (ref || '-') + '" "' + ua + '"');
      DP.forEach((p, i) => {
        const w = uw[i] * (i === 9 ? (d < 14 ? 1.7 : .3) : .6 + d / 35);
        for (const b of [['ChatGPT-User', .11], ['Perplexity-User', .03], ['Claude-User', .02]]) for (let k = 0; k < 3; k++) if (rnd() < w * b[1]) add(c(b[0]), p, 200);
        if (i < 13) for (const b of [['OAI-SearchBot', .3], ['PerplexityBot', .15], ['Claude-SearchBot', .08]]) if (rnd() < b[1]) add(c(b[0]), p, 200);
        for (const b of [['GPTBot', .5], ['ClaudeBot', .35], ['meta-externalagent', .2]]) if (rnd() < b[1]) add(c(b[0]), p, 200);
        if (rnd() < .6) add('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', p, 200);
        for (let k = 0; k < 6; k++) add(H, p, 200, rnd() < .5 ? 'https://www.google.com/' : '-');
        if (rnd() < uw[i] * .03) add(H, p + '?utm_source=chatgpt.com', 200, 'https://chatgpt.com/');
        if (rnd() < uw[i] * .008) add(H, p, 200, 'https://www.perplexity.ai/');
      });
      if (rnd() < .5) add(c('ChatGPT-User'), '/blog/sofa-da-that-va-da-cong-nghiep-loai-nao-tot/', 404);
      if (rnd() < .3) add(c('ChatGPT-User'), '/bang-gia-sofa-da/', 404);
      if (rnd() < .3) add(c('Perplexity-User'), '/chinh-sach-doi-tra/', 404);
      if (rnd() < .4) { add(c('OAI-SearchBot'), '/sofa-goc.html', 404); add(H, '/sofa-goc.html', 404); }
      if (rnd() < .35) add(c('Claude-User'), '/bang-gia-sofa/', 403);
      if (rnd() < .3) add(c('PerplexityBot'), '/giuong-go-soi/', 503);
      if (rnd() < .4) add(c('OAI-SearchBot'), '/sofa-da', 301);
    }
    return out.join('\n');
  }
})();
