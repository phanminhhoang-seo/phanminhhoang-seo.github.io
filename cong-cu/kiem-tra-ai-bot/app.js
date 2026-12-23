(function () {
  'use strict';
  const $ = i => document.getElementById(i), nf = n => n.toLocaleString('vi-VN');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DEMO = 'https://phanminhhoang-seo.github.io/demo/csr-ssr/csr.html', NH = { u: 'Đọc để trả lời', s: 'Tìm kiếm', t: 'Huấn luyện' };
  let run = 0;

  function urls() {
    const out = [];
    for (let s of $('k-url').value.split(/[\s,]+/)) {
      if (!s) continue; if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
      try { const u = new URL(s); u.hash = ''; if (/\./.test(u.hostname) && !out.includes(u.href)) out.push(u.href); } catch (e) { return null; }
    }
    return out;
  }
  // Jina Reader, engine direct: tải HTML thô, không chạy JavaScript, giống phần lớn bot AI
  async function get(u, extra) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 60000);
    try {
      const r = await fetch('https://r.jina.ai/' + u, { signal: c.signal, headers: { Accept: 'application/json', 'X-Respond-With': 'html', 'X-No-Cache': 'true', ...extra } });
      let j = {}; try { j = await r.json(); } catch (e) {}
      if (r.status === 429) throw new Error('Dịch vụ đọc trang đang quá lượt. Chờ một phút rồi thử lại.');
      const d = j.data || {};
      if (!r.ok || !d.html) throw new Error(j.readableMessage || j.message || 'Không tải được trang (mã ' + r.status + ').');
      return { html: d.html, warn: d.warning || '' };
    } catch (e) { throw e.name === 'AbortError' ? new Error('Trang phản hồi quá lâu.') : e instanceof TypeError ? new Error('Không kết nối được dịch vụ đọc trang.') : e; }
    finally { clearTimeout(t); }
  }

  $('k-form').onsubmit = async e => {
    e.preventDefault(); const L = urls(), id = ++run; $('k-err').textContent = '';
    if (!L) return void ($('k-err').textContent = 'Có dòng không phải URL hợp lệ.');
    if (!L.length) return void ($('k-err').textContent = 'Hãy nhập ít nhất một URL.');
    const list = L.slice(0, 5); if (L.length > 5) $('k-err').textContent = 'Mỗi lần kiểm tra tối đa 5 URL, công cụ lấy 5 URL đầu.';
    $('k-out').innerHTML = ''; $('k-go').disabled = true;
    const rb = {};
    for (let i = 0; i < list.length; i++) {
      const u = list[i], o = new URL(u).origin; $('k-st').hidden = false; $('k-stt').textContent = 'Đang kiểm tra ' + (i + 1) + '/' + list.length + ': ' + u;
      const [a, r] = await Promise.all([get(u, { 'X-Engine': 'direct' }).catch(x => x), rb[o] || (rb[o] = get(o + '/robots.txt', { 'X-Engine': 'direct' }).catch(x => x))]);
      if (id !== run) return;
      $('k-out').insertAdjacentHTML('beforeend', card(u, a, null, r));
    }
    $('k-st').hidden = true; $('k-go').disabled = false; cmd();
  };
  $('k-demo').onclick = () => { $('k-url').value = DEMO; $('k-form').requestSubmit(); };

  function rules(r) {
    if (r instanceof Error) return null;
    const x = r.text !== undefined ? r.text : new DOMParser().parseFromString(r.html, 'text/html').body.textContent;
    return /404|not found/i.test(r.warn) || !/^\s*(user-agent|allow|disallow|sitemap)\s*:/im.test(x) ? '' : x;
  }
  function card(u, a, b, r) {
    const path = new URL(u).pathname + new URL(u).search, fail = x => x instanceof Error;
    if (fail(a)) return '<section class="kq"><h2>' + esc(u) + '</h2><p class="vd bad">Không đọc được trang này</p><p>' + esc(a.message) + '</p><p>Có thể website chặn máy tự động, cũng là điều bot AI dễ gặp. Hãy thử phần Kiểm tra tường lửa bên dưới, hoặc dán mã nguồn.</p></section>';
    const c = AIBot.compare(a.html, b ? b.html : ''), http = (/error (\d{3})/i.exec(a.warn) || [])[1];
    const shell = c.a.words < 30 || (c.a.words < 80 && !c.a.h1.length) || (!c.a.h1.length && c.a.words < 200 && /<(div|main|section)[^>]+id=["']?(root|app|__next|__nuxt)["' >]/i.test(a.html));
    const tx = rules(r), can = tx ? AIBot.robots(tx) : () => ({ ok: true, rule: '' });
    const block = AIBot.BOTS.map(x => ({ n: x[0], p: x[1], g: x[2], ...can(x[0], path) })), cite = block.filter(x => !x.ok && x.g !== 't');
    const v = c.wall ? ['bad', 'Website bắt chạy JavaScript mới cho vào, bot AI sẽ bị chặn'] : http ? ['bad', 'Máy chủ trả mã ' + http + ' cho máy tự động'] : c.pct === null ? shell ? ['bad', 'HTML gần như trống, bot AI không thấy nội dung'] : ['ok', 'Bot AI đọc được ' + nf(c.a.words) + ' chữ trên trang này'] : c.pct >= 90 ? ['ok', 'JavaScript không cản bot AI'] : c.pct >= 50 ? ['mid', 'Bot AI bị mất một phần nội dung'] : ['bad', 'Phần lớn nội dung chỉ hiện khi có JavaScript, bot AI không thấy'];
    const no = '<span class="tag bad">Không thấy</span>', cut = s => s.length > 90 ? s.slice(0, 90) + '…' : s;
    const A = c.a, B = c.b || c.a, row = (n, x, y) => '<tr><th scope="row">' + n + '</th><td>' + (x ? esc(cut(String(x))) : y ? no : 'Không có') + '</td>' + (c.b ? '<td>' + (y ? esc(cut(String(y))) : 'Không có') + '</td>' : '') + '</tr>';
    const noidx = /noindex/i.test(A.robots) ? A.robots : '', jsn = !noidx && /noindex/i.test(B.robots);
    return '<section class="kq"><h2>' + esc(u) + '</h2><p class="vd ' + v[0] + '">' + v[1] + '</p>'
      + (c.pct !== null ? '<div class="meter" role="img" aria-label="Bot AI đọc được ' + c.pct + '%"><i class="' + v[0] + '" style="width:' + c.pct + '%"></i></div><p><b>' + c.pct + '%</b> chữ trên trang có sẵn trong HTML. ' + (c.pct >= 90 ? 'ChatGPT, Claude, Perplexity đọc được gần như đủ.' : 'ChatGPT, Claude, Perplexity chỉ thấy phần này. Google chạy được JavaScript nên Gemini, AI Overviews vẫn có thể thấy đủ.') + '</p>' : '')
+ (!c.b ? '<p><b>Phần chữ AI nhận được:</b> ' + (c.a.text ? esc(c.a.text.slice(0, 420)) + (c.a.text.length > 420 ? '…' : '') : 'không có chữ nào') + '</p><p>Mở trang bằng trình duyệt, nếu thấy nhiều nội dung hơn thì phần chênh là do JavaScript. Dùng <a href="#chinh-xac">nút so chính xác</a> để biết thiếu đúng đoạn nào.</p>' : '')
      + (cite.length ? '<p class="note2"><b>robots.txt đang chặn:</b> ' + esc(cite.map(x => x.n).join(', ')) + '. Các bot này quyết định việc được dẫn nguồn.</p>' : '')
      + (noidx ? '<p class="note2"><b>Trang đang noindex</b> (' + esc(noidx) + '), công cụ tìm kiếm sẽ bỏ qua trang này.</p>' : '') + (jsn ? '<p class="note2"><b>JavaScript đang thêm noindex</b> vào trang.</p>' : '')
      + ('<h3>' + (c.b ? 'AI thấy gì, người dùng thấy gì' : 'AI thấy gì') + '</h3><div class="lt"><table><thead><tr><th></th><th scope="col">ChatGPT, Claude, Perplexity</th>' + (c.b ? '<th scope="col">Người dùng, Google</th>' : '') + '</tr></thead><tbody>'
        + row('Số chữ', A.words && nf(A.words), B.words && nf(B.words)) + row('Title', A.title, B.title) + row('Mô tả', A.desc, B.desc) + row('H1', A.h1.join(' | '), B.h1.join(' | ')) + row('Số H2', A.h2.length, B.h2.length) + row('Số link', A.links, B.links) + (B.price ? row('Số chỗ ghi giá', A.price, B.price) : '') + row('Schema', A.ld.join(', '), B.ld.join(', ')) + row('Canonical', A.canon, B.canon) + '</tbody></table></div>')
      + (c.miss.length ? '<details class="extra"' + (c.pct < 90 ? ' open' : '') + '><summary>Nội dung AI không thấy (' + nf(c.miss.length) + ' đoạn)</summary><ul class="ms">' + c.miss.slice(0, 15).map(m => '<li><span class="tag">' + m.tag.toUpperCase() + '</span> ' + esc(m.t.length > 220 ? m.t.slice(0, 220) + '…' : m.t) + (m.data ? '<small>Có trong dữ liệu script nhưng không nằm trong thẻ chữ</small>' : '') + '</li>').join('') + '</ul></details>' : '')
      + '<details class="extra"' + (cite.length ? ' open' : '') + '><summary>robots.txt với từng bot</summary>' + (tx === null ? '<p>Không tải được robots.txt.</p>' : tx === '' ? '<p>Không thấy robots.txt hợp lệ, mặc định là mọi bot được vào.</p>' : '') + (tx ? '<div class="lt"><table><thead><tr><th scope="col">Bot</th><th scope="col">Nền tảng</th><th scope="col">Vai trò</th><th scope="col">Với URL này</th></tr></thead><tbody>' + block.map(x => '<tr><td><b>' + x.n + '</b></td><td>' + x.p + '</td><td>' + NH[x.g] + '</td><td><span class="tag ' + (x.ok ? 's' : 'bad') + '">' + (x.ok ? 'Được vào' : 'Bị chặn') + '</span>' + (x.rule ? '<small>' + esc(x.rule) + '</small>' : '') + '</td></tr>').join('') + '</tbody></table></div>' : '') + '</details>' + fix(c, !c.b && shell, cite, http) + '</section>';
  }
  function fix(c, empty, cite, http) {
    const L = [];
    if (empty && !c.wall && !http) L.push('Trả nội dung chính (H1, mô tả, giá, câu trả lời) ngay trong HTML từ máy chủ, bằng SSR hoặc trang tĩnh.');
    if (c.wall || http) L.push('Trong tường lửa hoặc CDN, cho phép nhóm bot AI đã xác minh. Đừng tắt hết bảo vệ.');
    if (cite.length) L.push('Sửa robots.txt, mở cho ' + cite.map(x => x.n).join(', ') + '.');
    if (!c.wall && !http && c.b && c.pct < 90) { const h = !c.a.h1.length && c.b.h1.length; L.push('Đưa ' + (h ? 'H1, ' : '') + (c.b.price && !c.a.price ? 'giá, ' : '') + 'đoạn mô tả chính và câu trả lời quan trọng vào HTML trả về từ máy chủ (SSR hoặc trang tĩnh).'); if (c.a.links < c.b.links / 2) L.push('Để link nội bộ dạng thẻ a có href ngay trong HTML, nếu không bot khó tìm sang trang khác.'); if (!c.a.ld.length && c.b.ld.length) L.push('Chuyển schema từ JavaScript sang HTML.'); }
    return L.length ? '<h3>Nên sửa</h3><ul>' + L.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '';
  }

  // ---------- So chính xác: nút đánh dấu gửi hai bản của trang sang đây ----------
  const HERE = location.origin + location.pathname;
  $('k-bm').href = 'javascript:' + encodeURIComponent("(async()=>{const w=window.open('" + HERE + "#nhan');if(!w)return alert('Hãy cho phép mở cửa sổ mới rồi bấm lại.');const g=async u=>{try{const r=await fetch(u,{credentials:'omit',cache:'no-store'});return{html:await r.text(),st:r.status}}catch(e){return{err:1}}};const full=document.documentElement.outerHTML,d=Promise.all([g(location.href.split('#')[0]),g('/robots.txt')]);addEventListener('message',async e=>{if(e.source!==w||e.data!=='aibot-san-sang')return;const[a,r]=await d;w.postMessage({aibot:1,url:location.href.split('#')[0],raw:a,full,robots:r},'" + location.origin + "')})})()");
  $('k-bm').onclick = e => { e.preventDefault(); $('k-bmt').textContent = 'Đừng bấm ở đây. Hãy kéo nút này lên thanh dấu trang, rồi mở website cần kiểm tra và bấm vào dấu trang đó.'; };
  if (location.hash === '#nhan' && window.opener) {
    let ok = false; $('k-st').hidden = false; $('k-stt').textContent = 'Đang nhận dữ liệu từ trang cần kiểm tra';
    const wait = m => { if (!ok) { $('k-st').hidden = true; $('k-err').textContent = m; } };
    addEventListener('message', e => {
      const m = e.data; if (ok || !m || m.aibot !== 1 || typeof m.full !== 'string' || !/^https?:\/\//.test(m.url)) return;
      ok = true; $('k-st').hidden = true; const bad = x => !x || x.err || typeof x.html !== 'string';
      if (bad(m.raw)) return void ($('k-err').textContent = 'Website không cho tải lại HTML gốc nên không so được.');
      $('k-url').value = m.url; cmd();
      $('k-out').innerHTML = card(m.url, { html: m.raw.html, warn: m.raw.st >= 400 ? 'error ' + m.raw.st : '' }, { html: m.full }, bad(m.robots) ? new Error('') : { text: m.robots.st < 400 ? m.robots.html : '', warn: '' });
      $('k-out').scrollIntoView({ block: 'start' });
    });
    opener.postMessage('aibot-san-sang', '*'); setTimeout(() => wait('Không nhận được dữ liệu. Có thể website chặn trao đổi giữa hai cửa sổ, hãy dùng cách nhập URL.'), 25000);
  } else if (location.hash === '#nhan') $('k-err').textContent = 'Website kia chặn trao đổi giữa hai cửa sổ, hãy dùng cách nhập URL.';

  // ---------- Dán mã nguồn ----------
  $('k-src-go').onclick = () => {
    const h = $('k-src').value; if (h.trim().length < 50) return void ($('k-src-out').innerHTML = '<p>Hãy dán toàn bộ mã nguồn của trang.</p>');
    const c = AIBot.compare(h, ''), A = c.a, few = A.words < 80;
    $('k-src-out').innerHTML = '<p class="vd ' + (c.wall || few ? 'bad' : 'ok') + '">' + (c.wall ? 'Đây là trang kiểm tra JavaScript của tường lửa, không phải nội dung thật' : few ? 'HTML gần như trống, nội dung có lẽ chỉ hiện khi chạy JavaScript' : 'HTML có sẵn ' + nf(A.words) + ' chữ') + '</p><p><b>H1:</b> ' + esc(A.h1.join(' | ') || 'không có') + '</p><p><b>Phần chữ AI đọc được:</b> ' + esc(A.text.slice(0, 600)) + (A.text.length > 600 ? '…' : '') + '</p>';
  };

  // ---------- Kiểm tra tường lửa ----------
  const M = 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ', UA = [['Chrome', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36'], ['ChatGPT-User', M + 'ChatGPT-User/1.0; +https://openai.com/bot'], ['OAI-SearchBot', M + 'OAI-SearchBot/1.4; +https://openai.com/searchbot'], ['GPTBot', M + 'GPTBot/1.4; +https://openai.com/gptbot'], ['Claude-User', M + 'Claude-User/1.0; +Claude-User@anthropic.com'], ['ClaudeBot', M + 'ClaudeBot/1.0; +claudebot@anthropic.com'], ['PerplexityBot', M + 'PerplexityBot/1.0; +https://perplexity.ai/perplexitybot'], ['Perplexity-User', M + 'Perplexity-User/1.0; +https://perplexity.ai/perplexity-user']];
  function cmd() {
    const win = $('k-os').value === 'win', u = ((urls() || [])[0] || 'https://tenmien.com/').replace(/'/g, '%27'), q = win ? '"' : "'";
    $('k-cmd').textContent = UA.map(x => (win ? 'curl.exe' : 'curl') + ' -sL -m 20 -o ' + (win ? 'NUL' : '/dev/null') + ' -w ' + q + x[0] + ' %{http_code} %{size_download}\\n' + q + ' -A ' + q + x[1] + q + ' ' + q + u + q).join('\n');
  }
  $('k-os').value = /Win/i.test(navigator.userAgent) ? 'win' : 'mac'; $('k-os').onchange = cmd; $('k-url').addEventListener('input', cmd); cmd();
  $('k-copy').onclick = async function () { try { await navigator.clipboard.writeText($('k-cmd').textContent + '\n'); this.textContent = 'Đã chép'; } catch (e) { this.textContent = 'Hãy bôi đen để chép'; } setTimeout(() => { this.textContent = 'Chép lệnh'; }, 2500); };
  $('k-res').oninput = () => {
    const R = {}; for (const m of $('k-res').value.matchAll(/^\s*([A-Za-z-]+) (\d{3}) (\d+)\s*$/gm)) if (UA.some(x => x[0] === m[1])) R[m[1]] = [+m[2], +m[3]];
    const b = R.Chrome, k = Object.keys(R).filter(x => x !== 'Chrome');
    if (!k.length) return void ($('k-res-out').innerHTML = '');
    const st = x => { const [s, z] = R[x]; if (s === 0) return ['bad', 'Không kết nối được']; if (s === 403 || s === 401 || s === 406 || s === 429 || s === 503) return b && b[0] === s ? ['bad', 'Bị chặn, trình duyệt giả lập cũng bị'] : ['bad', 'Bị chặn']; if (s >= 400) return ['bad', 'Lỗi ' + s]; if (b && b[0] < 400 && b[1] > 2000 && z < b[1] * .5) return ['n', 'Vào được nhưng nội dung ngắn hơn nhiều']; return ['s', 'Vào được']; };
    $('k-res-out').innerHTML = '<div class="lt"><table><thead><tr><th scope="col">Bot</th><th scope="col">Mã</th><th scope="col">Dung lượng</th><th scope="col">Kết luận</th></tr></thead><tbody>' + Object.keys(R).map(x => { const s = x === 'Chrome' ? ['', 'Mốc so sánh'] : st(x); return '<tr><td><b>' + x + '</b></td><td>' + R[x][0] + '</td><td>' + nf(R[x][1]) + ' byte</td><td><span class="tag ' + s[0] + '">' + s[1] + '</span></td></tr>'; }).join('') + '</tbody></table></div>';
  };
})();
