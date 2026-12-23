/* Lõi đọc log: chạy trong Web Worker, không gửi dữ liệu đi đâu. */
(function (root) {
  'use strict';

  // Nhóm: u = đọc để trả lời, s = tìm kiếm AI, t = huấn luyện, b = công cụ tìm kiếm, o = bot khác
  const BOTS = [
    ['ChatGPT-User', 'OpenAI', 'u', /ChatGPT-User/i, 'Mở trang khi người dùng hỏi ChatGPT hoặc Custom GPT'],
    ['Claude-User', 'Anthropic', 'u', /Claude-User/i, 'Mở trang khi người dùng hỏi Claude'],
    ['Perplexity-User', 'Perplexity', 'u', /Perplexity-User/i, 'Mở trang khi người dùng hỏi Perplexity'],
    ['MistralAI-User', 'Mistral', 'u', /MistralAI-User/i, 'Mở trang khi người dùng hỏi Mistral'],
    ['DuckAssistBot', 'DuckDuckGo', 'u', /DuckAssistBot/i, 'Lấy nội dung cho câu trả lời AI của DuckDuckGo'],
    ['Meta-ExternalFetcher', 'Meta', 'u', /meta-externalfetcher/i, 'Mở link theo yêu cầu người dùng'],
    ['Amzn-User', 'Amazon', 'u', /Amzn-User/i, 'Lấy thông tin mới cho câu hỏi trên Alexa'],
    ['Google-GeminiNotebook', 'Google', 'u', /Google-(GeminiNotebook|NotebookLM)/i, 'Đọc link người dùng thêm vào NotebookLM'],
    ['Google-Agent', 'Google', 'u', /Google-Agent/i, 'Tác nhân duyệt web làm việc hộ người dùng'],
    ['Claude-Agent', 'Anthropic', 'u', /Claude-Agent/i, 'Tác nhân duyệt web làm việc hộ người dùng'],
    ['OAI-SearchBot', 'OpenAI', 's', /OAI-SearchBot/i, 'Đưa trang vào kết quả tìm kiếm của ChatGPT'],
    ['Claude-SearchBot', 'Anthropic', 's', /Claude-SearchBot/i, 'Cải thiện kết quả tìm kiếm trong Claude'],
    ['PerplexityBot', 'Perplexity', 's', /PerplexityBot/i, 'Đưa trang vào kết quả của Perplexity, không dùng để huấn luyện'],
    ['Meta-WebIndexer', 'Meta', 's', /meta-webindexer/i, 'Lập chỉ mục để Meta AI trích dẫn và dẫn link'],
    ['Amzn-SearchBot', 'Amazon', 's', /Amzn-SearchBot/i, 'Tìm kiếm trong sản phẩm Amazon, không dùng để huấn luyện'],
    ['GPTBot', 'OpenAI', 't', /GPTBot/i, 'Huấn luyện mô hình. Nếu cho phép cả OAI-SearchBot, một lượt thu thập có thể dùng cho cả hai việc'],
    ['ClaudeBot', 'Anthropic', 't', /ClaudeBot|anthropic-ai/i, 'Huấn luyện mô hình Claude'],
    ['Meta-ExternalAgent', 'Meta', 't', /meta-externalagent|FacebookBot/i, 'Huấn luyện mô hình, đồng thời lập chỉ mục cho sản phẩm Meta'],
    ['Amazonbot', 'Amazon', 't', /Amazonbot/i, 'Cải thiện sản phẩm Amazon, có thể dùng để huấn luyện'],
    ['CCBot', 'Common Crawl', 't', /CCBot/i, 'Kho dữ liệu mở, nhiều mô hình dùng để huấn luyện'],
    ['Bytespider', 'ByteDance', 't', /Bytespider/i, 'Thu thập dữ liệu cho AI của ByteDance'],
    ['Ai2Bot', 'Ai2', 't', /Ai2Bot/i, 'Dữ liệu huấn luyện cho mô hình mở'],
    ['Googlebot', 'Google', 'b', /Googlebot(?!-(Image|Video|News))/i, 'Google Search, gồm cả AI Overviews và AI Mode. Log không tách riêng được phần AI'],
    ['Bingbot', 'Microsoft', 'b', /bingbot/i, 'Bing, cũng là nguồn của Copilot'],
    ['Applebot', 'Apple', 'b', /Applebot/i, 'Siri, Spotlight, Safari'],
    ['DuckDuckBot', 'DuckDuckGo', 'b', /DuckDuckBot/i, 'Tìm kiếm DuckDuckGo'],
    ['Coccocbot', 'Cốc Cốc', 'b', /coccocbot/i, 'Tìm kiếm Cốc Cốc'],
    ['YandexBot', 'Yandex', 'b', /YandexBot/i, 'Tìm kiếm Yandex'],
    ['OAI-AdsBot', 'OpenAI', 'o', /OAI-?AdsBot/i, 'Kiểm tra trang đích quảng cáo trên ChatGPT']
  ];
  const INFO = {};
  BOTS.forEach(b => { INFO[b[0]] = { name: b[0], org: b[1], g: b[2], note: b[4] }; });
  const OTHER = /bot\b|bot\/|crawl|spider|slurp|facebookexternalhit|curl\/|wget|python|axios|go-http|java\/|scrapy|headless|monitor|uptime|preview|okhttp|libwww|node-fetch/i;

  const uaCache = new Map();
  function classify(ua) {
    let r = uaCache.get(ua);
    if (r !== undefined) return r;
    r = '';
    for (const b of BOTS) if (b[3].test(ua)) { r = b[0]; break; }
    if (!r && (OTHER.test(ua) || !ua || ua === '-')) r = '*';
    if (uaCache.size > 60000) uaCache.clear();
    uaCache.set(ua, r);
    return r;
  }

  const AI_REF = [
    ['ChatGPT', /(^|\.)(chatgpt\.com|chat\.openai\.com)$/], ['Perplexity', /(^|\.)perplexity\.ai$/],
    ['Gemini', /^(gemini|bard)\.google\.com$/], ['Copilot', /^copilot\.(microsoft|cloud\.microsoft)(\.com)?$/],
    ['Claude', /(^|\.)claude\.ai$/], ['DeepSeek', /(^|\.)deepseek\.com$/], ['Grok', /(^|\.)grok\.com$/],
    ['Meta AI', /(^|\.)meta\.ai$/], ['Mistral', /^chat\.mistral\.ai$/]
  ];
  function aiRef(ref, query) {
    let h = '';
    const m = /^https?:\/\/([^/:?#]+)/i.exec(ref || '');
    if (m) h = m[1].toLowerCase();
    const u = /(?:^|[?&])utm_source=([^&#]+)/i.exec(query || '');
    const s = u ? u[1].toLowerCase() : '';
    for (const r of AI_REF) if ((h && r[1].test(h)) || (s && r[1].test(s))) return r[0];
    return '';
  }

  // ---------- IP ----------
  function ip4(s) {
    const p = s.split('.'); if (p.length !== 4) return null;
    let n = 0; for (const x of p) { if (!/^\d{1,3}$/.test(x) || +x > 255) return null; n = n * 256 + +x; }
    return n;
  }
  function ip6(s) {
    s = s.split('%')[0]; const h = s.split('::'); if (h.length > 2 || s.indexOf(':') < 0) return null;
    const a = h[0] ? h[0].split(':') : [], b = h.length > 1 && h[1] ? h[1].split(':') : [];
    const f = 8 - a.length - b.length; if (h.length === 1 ? f !== 0 : f < 0) return null;
    const w = a.concat(Array(h.length > 1 ? f : 0).fill('0'), b);
    if (w.some(x => !/^[0-9a-f]{1,4}$/i.test(x))) return null;
    return w.map(x => parseInt(x, 16).toString(2).padStart(16, '0')).join('');
  }
  function cidr(c) {
    const [a, l] = c.trim().split('/');
    const n = ip4(a); if (n !== null) { const len = l === undefined ? 32 : +l; return { v: 4, k: Math.floor(n / 2 ** (32 - len)), d: 2 ** (32 - len) }; }
    const x = ip6(a); if (x) return { v: 6, k: x.slice(0, l === undefined ? 128 : +l) };
    return null;
  }
  function inRange(ip, list) {
    ip = ip.replace(/^::ffff:(?=\d+\.)/i, '');
    const n = ip4(ip);
    if (n !== null) return list.some(r => r.v === 4 && Math.floor(n / r.d) === r.k);
    const x = ip6(ip); return !!x && list.some(r => r.v === 6 && x.startsWith(r.k));
  }
  // IP nội bộ hoặc IP của Cloudflare: log không ghi IP thật nên không kết luận được
  const PROXY = ['10.0.0.0/8', '127.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18', '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13', '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22', '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32', '::1/128', 'fc00::/7'].map(cidr);
  const IPFILE = [
    [/gptbot/i, ['GPTBot']], [/chatgpt-user/i, ['ChatGPT-User']], [/adsbot/i, ['OAI-AdsBot']], [/perplexitybot/i, ['PerplexityBot']],
    [/perplexity-user/i, ['Perplexity-User']], [/bingbot/i, ['Bingbot']], [/common-crawlers|googlebot/i, ['Googlebot']],
    [/user-triggered-agents/i, ['Google-Agent']], [/searchbot/i, ['OAI-SearchBot']], [/^bots\b/i, ['ClaudeBot', 'Claude-User', 'Claude-SearchBot']]
  ];
  function readIpFile(name, text) {
    const hit = IPFILE.find(x => x[0].test(name));
    const list = (text.match(/"(?:ipv4Prefix|ipv6Prefix|ip_?prefix|cidr)"\s*:\s*"([^"]+)"/gi) || []).map(x => /:\s*"([^"]+)"$/.exec(x)[1]);
    const all = list.length ? list : (text.match(/"[0-9a-f:.]+\/\d{1,3}"/gi) || []).map(x => x.slice(1, -1));
    return hit && all.length ? { bots: hit[1], list: all } : null;
  }

  // ---------- Đọc dòng log ----------
  const MON = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
  function time(v) {
    if (v === undefined || v === null || v === '') return '';
    const s = String(v).trim();
    let m = /^(\d{1,2})\/(\w{3})\/(\d{4}):(\d\d:\d\d)/.exec(s);
    if (m && MON[m[2]]) return m[3] + '-' + MON[m[2]] + '-' + m[1].padStart(2, '0') + ' ' + m[4];
    m = /^(\d{4}-\d\d-\d\d)(?:[T ](\d\d:\d\d))?/.exec(s);
    if (m) return m[1] + ' ' + (m[2] || '00:00');
    if (/^\d{10,19}(\.\d+)?$/.test(s)) {
      let n = parseFloat(s); while (n > 1e11 * 50) n /= 1000; if (n < 1e11) n *= 1000;
      const d = new Date(n); if (!isNaN(d)) return d.toISOString().slice(0, 16).replace('T', ' ');
    }
    return '';
  }
  const LINE = /\[([^\]]+)\]\s+(?:\S+\s+)?"((?:[^"\\]|\\.)*)"\s+(\d{3})\s+(\S+)(?:\s+"((?:[^"\\]|\\.)*)"\s+"((?:[^"\\]|\\.)*)")?/;
  const IPRE = /(?:^|[\s,"])((?:\d{1,3}\.){3}\d{1,3}|[0-9a-f]{0,4}(?::[0-9a-f]{0,4}){2,7})(?=[\s,:"]|$)/i;
  function parseText(l) {
    const m = LINE.exec(l); if (!m) return null;
    const r = /^([A-Z]+)\s+(\S+)/.exec(m[2]) || [0, '', ''];
    const i = IPRE.exec(l.slice(0, m.index));
    return { ip: i ? i[1] : '', t: time(m[1]), method: r[1], url: r[2], st: +m[3], ref: m[5] || '', ua: m[6] };
  }
  const KEYS = {
    ua: ['clientrequestuseragent', 'useragent', 'httpuseragent', 'csuseragent', 'requestuseragent', 'agent', 'ua'],
    url: ['clientrequesturi', 'requesturi', 'csuristem', 'uri', 'requesturl', 'url', 'clientrequestpath', 'requestpath', 'path', 'request'],
    st: ['edgeresponsestatus', 'responsestatuscode', 'scstatus', 'statuscode', 'httpstatus', 'responsestatus', 'status', 'response', 'code'],
    ip: ['clientip', 'cip', 'realip', 'remoteip', 'remoteaddr', 'remotehost', 'ipaddress', 'ip'],
    t: ['edgestarttimestamp', 'timestamp', 'datetime', 'timelocal', 'timeiso8601', 'eventtime', 'starttime', 'ts', 'time', 'date'],
    ref: ['clientrequestreferer', 'httpreferer', 'csreferer', 'referer', 'referrer'],
    method: ['clientrequestmethod', 'requestmethod', 'csmethod', 'method']
  };
  const norm = k => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');
  function fromMap(o) {
    const g = f => { for (const k of KEYS[f]) if (o[k] !== undefined && o[k] !== '' && o[k] !== '-') return o[k]; };
    let url = String(g('url') || ''), method = String(g('method') || '');
    const q = /^([A-Z]+)\s+(\S+)\s+HTTP/.exec(url); if (q) { method = q[1]; url = q[2]; }
    if (o.csuriquery && o.csuriquery !== '-') url += '?' + o.csuriquery;
    let t = o.date && o.time && /^\d{4}-/.test(o.date) ? o.date + ' ' + o.time : g('t');
    return { ip: String(g('ip') || ''), t: time(t), method, url, st: +g('st') || 0, ref: String(g('ref') || ''), ua: g('ua') === undefined ? undefined : String(g('ua')) };
  }
  function flat(o, out, d) {
    for (const k in o) {
      let v = o[k]; if (Array.isArray(v)) v = v[0];
      if (v && typeof v === 'object') { if (d < 4) flat(v, out, d + 1); } else { const n = norm(k); if (out[n] === undefined) out[n] = v; }
    }
    return out;
  }
  function csvSplit(l, sep) {
    const out = []; let c = '', q = false;
    for (let i = 0; i < l.length; i++) {
      const x = l[i];
      if (q) { if (x === '"') { if (l[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
      else if (x === '"') q = true; else if (x === sep) { out.push(c); c = ''; } else c += x;
    }
    out.push(c); return out;
  }
  function lineReader() {
    let mode = '', head = null, sep = ',';
    return function (l) {
      if (l.charCodeAt(0) === 0xFEFF) l = l.slice(1);
      if (l[0] === '#') {
        if (/^#Fields:/i.test(l)) { mode = 'w3c'; head = l.slice(8).trim().split(/\s+/).map(norm); }
        return undefined;
      }
      if (!mode) {
        const s = l.trim(); if (!s) return undefined;
        if (s[0] === '{' || s[0] === '[' && !/^\[\d/.test(s)) mode = 'json';
        else if (LINE.test(l)) mode = 'text';
        else {
          for (const x of [',', '\t', ';']) {
            const h = csvSplit(l, x).map(norm);
            if (h.length > 2 && h.some(k => KEYS.ua.includes(k)) && h.some(k => KEYS.url.includes(k))) { mode = 'csv'; sep = x; head = h; return undefined; }
          }
          return null;
        }
      }
      if (mode === 'text') return parseText(l);
      if (mode === 'json') {
        const s = l.trim().replace(/^\[(?=\{)/, '').replace(/[,\]]+$/, ''); if (!s || s === '[') return undefined;
        try { return fromMap(flat(JSON.parse(s), {}, 0)); } catch (e) { return null; }
      }
      const v = mode === 'csv' ? csvSplit(l, sep) : l.split(/\t|\s+/), o = {};
      if (v.length < head.length - 1) return null;
      head.forEach((k, i) => { if (o[k] === undefined) o[k] = v[i]; });
      const r = fromMap(o);
      if (mode === 'w3c' && r.ua) { try { r.ua = decodeURIComponent(r.ua); } catch (e) {} r.ua = r.ua.replace(/\+(?!http)/g, ' '); }
      return r;
    };
  }

  // ---------- Gom số liệu ----------
  const ASSET = /\.(css|js|mjs|map|json|png|jpe?g|gif|webp|avif|svg|ico|bmp|woff2?|ttf|otf|eot|mp4|webm|mp3|wasm|zip|gz|rar)$/i;
  const SCAN = /(^|\/)(\.env|\.git|\.aws|wp-login\.php|xmlrpc\.php|wp-config|phpmyadmin|vendor\/phpunit|cgi-bin|\.well-known\/(?!security)|admin\.php|shell|wp-content\/plugins\/.*\.php)/i;
  const GI = { u: 0, s: 1, t: 2, b: 3 };
  const BLOCK = new Set([401, 403, 406, 429]);

  function splitUrl(u) {
    const m = /^https?:\/\/[^/?#]*(.*)$/i.exec(u); if (m) u = m[1] || '/';
    u = u.split('#')[0]; const i = u.indexOf('?');
    return i < 0 ? [u, ''] : [u.slice(0, i), u.slice(i + 1)];
  }
  function show(p) { try { return decodeURIComponent(p); } catch (e) { return p; } }

  function create(opt) {
    opt = opt || {};
    const ranges = {};
    (opt.ipFiles || []).forEach(f => { const r = readIpFile(f.name, f.text); if (r) r.bots.forEach(b => { ranges[b] = (ranges[b] || []).concat(r.list.map(cidr).filter(Boolean)); }); });
    const S = { lines: 0, bad: 0, noUa: 0, first: '', last: '', human: 0, other: 0, fake: 0, scan: 0 };
    const bots = new Map(), pages = new Map(), errs = new Map(), days = new Map(), okPaths = new Set(), miss = new Map(), clicks = {}, ipCache = new Map(), search = new Map();
    let clickN = 0;

    function check(bot, ip) {
      if (!ranges[bot] || !ip) return 0;
      const k = bot + ip; let v = ipCache.get(k);
      if (v === undefined) { v = inRange(ip, PROXY) ? 0 : inRange(ip, ranges[bot]) ? 1 : -1; ipCache.set(k, v); }
      return v;
    }
    const page = p => { let x = pages.get(p); if (!x) pages.set(p, x = { g: [0, 0, 0, 0], d: {}, by: {}, c: 0, last: '' }); return x; };

    function add(r) {
      if (!r) { if (r === null) S.bad++; return; }
      S.lines++;
      if (r.ua === undefined) { S.noUa++; return; }
      const day = r.t.slice(0, 10);
      if (r.t) { if (!S.first || r.t < S.first) S.first = r.t; if (r.t > S.last) S.last = r.t; }
      const [raw, qs] = splitUrl(r.url || ''); if (!raw) return;
      let p = show(raw); if (opt.keepQuery && qs) p += '?' + show(qs);
      const bot = classify(r.ua), isPage = !ASSET.test(raw) && !/^\/(robots\.txt|llms[^/]*\.txt|[^/]*sitemap[^/]*\.xml(\.gz)?)$/i.test(raw);
      const ok = (r.st >= 200 && r.st < 300) || r.st === 304;
      if (!bot || bot === '*' || INFO[bot].g === 'o') {
        if (isPage && ok && okPaths.size < 80000) okPaths.add(p);
        if (isPage && r.st === 404 && !SCAN.test(raw) && (miss.has(p) || miss.size < 50000)) miss.set(p, (miss.get(p) || 0) + 1);
        if (bot) { S.other++; return; }
        S.human++;
        if (isPage && r.st < 400 && (r.method || 'GET') === 'GET') {
          const a = aiRef(r.ref, qs);
          if (a) { clicks[a] = (clicks[a] || 0) + 1; clickN++; page(p).c++; dayOf(day)[4]++; }
        }
        return;
      }
      const g = INFO[bot].g, gi = GI[g];
      let b = bots.get(bot);
      if (!b) bots.set(bot, b = { n: 0, ok: 0, r3: 0, e4: 0, e5: 0, bl: 0, robots: 0, llms: 0, scan: 0, fake: 0, real: 0, pages: new Set(), last: '' });
      const v = check(bot, r.ip);
      if (v < 0) { b.fake++; S.fake++; return; }
      if (SCAN.test(raw)) { b.scan++; S.scan++; return; }
      if (v > 0) b.real++;
      b.n++; if (r.t > b.last) b.last = r.t;
      if (/^\/robots\.txt$/i.test(raw)) b.robots++; else if (/^\/llms/i.test(raw)) b.llms++;
      if (ok) b.ok++; else if (r.st >= 500) b.e5++; else if (r.st >= 400) { b.e4++; if (BLOCK.has(r.st)) b.bl++; } else if (r.st >= 300) b.r3++;
      if (!isPage) return;
      dayOf(day)[gi]++;
      if (g !== 'b' && qs) { const m = /(?:^|&)(?:s|q|query|keyword|search|tu-khoa)=([^&]+)/i.exec(qs); if (m) { const k = show(m[1].replace(/\+/g, ' ')).trim().toLowerCase(); if (k) search.set(k, (search.get(k) || 0) + 1); } }
      if (ok) {
        const x = page(p); x.g[gi]++; b.pages.add(p); x.by[bot] = (x.by[bot] || 0) + 1; if (g !== 'b' && r.t > x.last) x.last = r.t;
        if (g === 'u') x.d[day] = (x.d[day] || 0) + 1;
        if (okPaths.size < 80000) okPaths.add(p);
      } else if (r.st >= 300) {
        const k = r.st + ' ' + p; let e = errs.get(k);
        if (!e) errs.set(k, e = { path: p, st: r.st, g: [0, 0, 0, 0], by: {}, last: '' });
        e.g[gi]++; e.by[bot] = (e.by[bot] || 0) + 1; if (r.t > e.last) e.last = r.t;
      }
    }
    function dayOf(d) { let x = days.get(d); if (!x) days.set(d, x = [0, 0, 0, 0, 0]); return x; }

    function finish(sitemapText) {
      const site = readSitemap(sitemapText), known = new Set(okPaths); site.forEach(p => known.add(p));
      const find = matcher(known);
      const mid = S.first ? new Date((Date.parse(S.first.slice(0, 10)) + Date.parse(S.last.slice(0, 10)) + 864e5) / 2).toISOString().slice(0, 10) : '';
      const span = S.first ? Math.round((Date.parse(S.last.slice(0, 10)) - Date.parse(S.first.slice(0, 10))) / 864e5) + 1 : 0;
      const P = [];
      pages.forEach((x, p) => {
        let a = 0, z = 0; for (const d in x.d) if (d < mid) a += x.d[d]; else z += x.d[d];
        P.push({ path: p, u: x.g[0], s: x.g[1], t: x.g[2], b: x.g[3], c: x.c, by: x.by, last: x.last, a, z, k: x.g[0] ? 'u' : x.g[1] ? 's' : x.g[2] ? 't' : 'b' });
      });
      const seen = new Set(P.map(x => bare(x.path)));
      site.forEach(p => { if (!seen.has(bare(p))) P.push({ path: p, u: 0, s: 0, t: 0, b: 0, c: 0, by: {}, last: '', a: 0, z: 0, k: 'n' }); });
      P.sort((x, y) => y.u - x.u || y.s - x.s || y.t - x.t || y.b - x.b || (x.path < y.path ? -1 : 1));
      const E = [];
      errs.forEach(e => {
        const ai = e.g[0] + e.g[1] + e.g[2]; if (!ai) return;
        const nf = e.st === 404 || e.st === 410, kind = nf ? 'nf' : BLOCK.has(e.st) ? 'bl' : e.st >= 500 ? 'sv' : 'rd';
        const old = nf && (e.g[3] > 0 || miss.has(e.path));
        E.push({ path: e.path, st: e.st, u: e.g[0], s: e.g[1], t: e.g[2], ai, by: e.by, last: e.last, kind, old, sug: nf ? find(e.path) : '', words: nf ? words(e.path) : '' });
      });
      const w = e => e.u * 5 + e.s * 2 + e.t;
      E.sort((x, y) => w(y) - w(x));
      const B = [];
      bots.forEach((b, n) => B.push(Object.assign({}, INFO[n], b, { pages: b.pages.size, hasIp: !!ranges[n] })));
      const o = { u: 0, s: 1, t: 2, b: 3 }; B.sort((x, y) => o[x.g] - o[y.g] || y.n - x.n);
      const D = [...days].filter(x => x[0]).sort((x, y) => x[0] < y[0] ? -1 : 1).map(x => ({ d: x[0], v: x[1] }));
      const tot = { u: 0, s: 0, t: 0, b: 0 }; B.forEach(b => { tot[b.g] += b.n; });
      const R = { sum: Object.assign({ span, site: site.size, clicks: clickN }, S), tot, clicks, bots: B, pages: P, errs: E, days: D, search: [...search].sort((a, b) => b[1] - a[1]).slice(0, 100) };
      R.todo = todo(R); return R;
    }
    return { add, finish };
  }

  const bare = p => p.split('?')[0].replace(/\/+$/, '') || '/';
  function readSitemap(t) {
    const out = new Set(); if (!t) return out;
    const locs = t.match(/<loc>\s*([^<]+?)\s*<\/loc>/gi);
    (locs ? locs.map(x => x.replace(/<\/?loc>/gi, '').trim().replace(/&amp;/g, '&')) : t.split(/[\r\n]+/)).forEach(u => {
      u = u.trim(); if (!/^(https?:\/\/|\/)/i.test(u) || /\.xml(\.gz)?$/i.test(u)) return;
      out.add(show(splitUrl(u)[0]));
    });
    return out;
  }
  const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const toks = p => [...new Set(fold(bare(p).split('/').pop().replace(/\.(html?|php|aspx?)$/, '')).split(/[^a-z0-9]+/).filter(x => x.length > 1))];
  const words = p => bare(p).split('/').pop().replace(/\.(html?|php|aspx?)$/i, '').replace(/[-_+]+/g, ' ').trim();
  function matcher(known) {
    let idx = null; const tk = new Map(), flatName = new Map();
    return function (p) {
      if (!idx) {
        idx = new Map();
        known.forEach(k => { if (/\/page\/\d+|\/feed\/?$|\/tag\//.test(k)) return; const t = toks(k); tk.set(k, t); flatName.set(fold(bare(k)), k); t.forEach(x => { let a = idx.get(x); if (!a) idx.set(x, a = []); a.push(k); }); });
      }
      const same = flatName.get(fold(bare(p))); if (same && same !== p) return same;
      const t = toks(p); if (!t.length) return '';
      const c = new Map(); t.forEach(x => (idx.get(x) || []).forEach(k => c.set(k, (c.get(k) || 0) + 1)));
      let best = '', bs = 0;
      c.forEach((n, k) => { if (k === p) return; const s = n / (t.length + tk.get(k).length - n); if (s > bs || (s === bs && k.length < best.length)) { bs = s; best = k; } });
      return bs >= .5 ? best : '';
    };
  }

  // ---------- Việc cần làm ----------
  const nf = n => n.toLocaleString('vi-VN');
  function todo(R) {
    const T = [], add = (lv, title, why, how, list, tab, flt) => T.push({ lv, title, why, how, list: list.slice(0, 5), tab, flt });
    const sum = (a, f) => a.reduce((x, y) => x + f(y), 0), us = e => e.u + e.s;
    const bl = R.errs.filter(e => e.kind === 'bl' && us(e));
    const blk = sum(bl, us), all = R.tot.u + R.tot.s;
    if (blk) add(1, 'Mở chặn cho bot dẫn nguồn', nf(blk) + ' lượt của bot đọc để trả lời và bot tìm kiếm AI bị trả mã 401, 403, 406 hoặc 429.', 'Kiểm tra tường lửa, plugin bảo mật và phần chặn bot của CDN. Trang bị chặn thì AI không có gì để dẫn.', bl.map(e => [e.path, e.st + ', ' + nf(us(e)) + ' lượt']), 'loi', 'bl');
    const sv = R.errs.filter(e => e.kind === 'sv' && us(e));
    if (sv.length) add(1, 'Sửa trang lỗi máy chủ', nf(sum(sv, us)) + ' lượt gặp lỗi 5xx đúng lúc AI cần đọc.', 'Gửi danh sách cho bên kỹ thuật kèm thời điểm gần nhất để dò log lỗi.', sv.map(e => [e.path, e.st + ', gần nhất ' + e.last.replace(/^(\d+)-(\d+)-(\d+)/, '$3/$2/$1')]), 'loi', 'sv');
    const n4 = R.errs.filter(e => e.kind === 'nf' && us(e)), sg = n4.filter(e => e.sug);
    if (n4.length) add(1, 'Chuyển hướng URL không tồn tại mà AI đang gọi', nf(n4.length) + ' URL trả về 404 cho bot dẫn nguồn, ' + nf(sg.length) + ' URL trong đó có trang gần giống để trỏ về.', 'Kiểm tra lại gợi ý rồi đặt 301. URL không có trang tương ứng là gợi ý chủ đề nên viết, vì AI đã đi tìm nó.', n4.map(e => [e.path, e.sug ? 'trỏ về ' + e.sug : 'chưa có trang tương ứng']), 'loi', 'nf');
    if (R.sum.lines && !R.tot.s) add(1, 'Chưa thấy bot tìm kiếm AI nào', 'Log không có OAI-SearchBot, Claude-SearchBot hay PerplexityBot.', 'Xem robots.txt và tường lửa có chặn không. Nếu website dùng CDN, lấy log ở CDN vì trang đã lưu đệm không để lại dấu trong log máy chủ.', [], 'bot');
    const dn = R.sum.span >= 14 ? R.pages.filter(p => p.a >= 6 && p.z <= p.a / 2).sort((x, y) => (y.a - y.z) - (x.a - x.z)) : [];
    if (dn.length) add(2, 'Làm mới trang đang bị AI đọc ít đi', nf(dn.length) + ' trang giảm từ một nửa trở lên ở nửa sau kỳ log.', 'Cập nhật số liệu, ngày sửa và đoạn trả lời đầu bài. Hỏi lại câu liên quan trên ChatGPT để xem nguồn nào đang thay chỗ.', dn.map(p => [p.path, p.a + ' còn ' + p.z + ' lượt']), 'trang', 'dn');
    const so = R.pages.filter(p => p.k === 's').sort((x, y) => y.s - x.s);
    if (so.length) add(2, 'Sửa trang đã vào tầm tìm kiếm nhưng chưa được đọc', nf(so.length) + ' trang được bot tìm kiếm AI thu thập nhưng chưa có lượt đọc để trả lời nào.', 'Đưa câu trả lời lên đầu mục, thêm số liệu và bảng so sánh, đặt tiêu đề gần với cách khách hỏi. Làm trước các trang ra tiền.', so.map(p => [p.path, nf(p.s) + ' lượt tìm kiếm AI']), 'trang', 's');
    const rd = R.errs.filter(e => e.kind === 'rd' && us(e)), rn = sum(rd, us);
    if (rn && rn / Math.max(all, 1) > .05) add(2, 'Trỏ link thẳng về URL cuối', nf(rn) + ' lượt của bot dẫn nguồn phải đi qua chuyển hướng.', 'Sửa link nội bộ, sitemap và canonical về URL cuối.', rd.map(e => [e.path, e.st + ', ' + nf(us(e)) + ' lượt']), 'loi', 'rd');
    const no = R.pages.filter(p => p.k === 'n');
    if (no.length) add(2, 'Dẫn bot tới trang chưa ai ghé', nf(no.length) + ' trong ' + nf(R.sum.site) + ' URL của sitemap không có lượt nào từ bot AI hay công cụ tìm kiếm.', 'Đặt link nội bộ từ các trang AI đọc nhiều, rồi kiểm tra trang có bị noindex không.', no.map(p => [p.path, 'chưa có lượt nào']), 'trang', 'n');
    const top = R.pages.filter(p => p.u);
    if (top.length) add(3, 'Giữ và nhân rộng trang AI đọc nhiều', nf(top.length) + ' trang có lượt đọc để trả lời. ' + (R.sum.clicks ? 'Log ghi nhận ' + nf(R.sum.clicks) + ' lượt khách bấm từ AI sang.' : 'Chưa thấy lượt khách bấm từ AI sang.'), 'Xem các trang này giống nhau ở điểm nào (độ dài, bảng, câu hỏi, số liệu) để làm mẫu. Đặt link từ đây sang trang dịch vụ, sản phẩm.', top.map(p => [p.path, nf(p.u) + ' lượt đọc' + (p.c ? ', ' + nf(p.c) + ' lượt bấm' : '')]), 'trang', 'u');
    const tr = R.pages.filter(p => p.k === 't');
    if (tr.length) add(3, 'Xem lại trang chỉ có bot huấn luyện ghé', nf(tr.length) + ' trang chỉ được lấy về để huấn luyện, chưa có dấu hiệu được dẫn nguồn.', 'Kiểm tra thông tin thương hiệu trên các trang này còn đúng không. Muốn được dẫn nguồn thì robots.txt phải mở cho OAI-SearchBot, Claude-SearchBot, PerplexityBot.', tr.map(p => [p.path, nf(p.t) + ' lượt huấn luyện']), 'trang', 't');
    return T.sort((a, b) => a.lv - b.lv);
  }

  root.LogAI = { create, lineReader, classify, INFO, readIpFile, inRange, cidr, aiRef, time };
})(typeof self !== 'undefined' ? self : globalThis);
