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
    ['Kimi-User', 'Moonshot AI', 'u', /Kimi-(User|Agent)/i, 'Mở trang khi người dùng hỏi Kimi'],
    ['Gemini API', 'Google', 'u', /GoogleAgent-(URLContext|Mariner)|Gemini-Deep-Research/i, 'Gemini mở link theo yêu cầu của người dùng hoặc ứng dụng'],
    ['Manus-User', 'Manus', 'u', /Manus-User/i, 'Tác nhân duyệt web làm việc hộ người dùng'],
    ['MistralAI-Index', 'Mistral', 's', /MistralAI-Index/i, 'Lập chỉ mục tìm kiếm cho Mistral'],
    ['Kimi-SearchBot', 'Moonshot AI', 's', /Kimi-SearchBot/i, 'Lập chỉ mục tìm kiếm cho Kimi'],
    ['YouBot', 'You.com', 's', /YouBot/i, 'Tìm kiếm AI của You.com'],
    ['ExaBot', 'Exa', 's', /Exa(Search)?Bot/i, 'Tìm kiếm cấp dữ liệu cho ứng dụng AI'],
    ['TavilyBot', 'Tavily', 's', /TavilyBot/i, 'Tìm kiếm cấp dữ liệu cho ứng dụng AI'],
    ['OAI-SearchBot', 'OpenAI', 's', /OAI-SearchBot/i, 'Đưa trang vào kết quả tìm kiếm của ChatGPT'],
    ['Claude-SearchBot', 'Anthropic', 's', /Claude-SearchBot/i, 'Cải thiện kết quả tìm kiếm trong Claude'],
    ['PerplexityBot', 'Perplexity', 's', /PerplexityBot/i, 'Đưa trang vào kết quả của Perplexity, không dùng để huấn luyện'],
    ['Meta-WebIndexer', 'Meta', 's', /meta-webindexer/i, 'Lập chỉ mục để Meta AI trích dẫn và dẫn link'],
    ['Amzn-SearchBot', 'Amazon', 's', /Amzn-SearchBot/i, 'Tìm kiếm trong sản phẩm Amazon, không dùng để huấn luyện'],
    ['GPTBot', 'OpenAI', 't', /GPTBot/i, 'Huấn luyện mô hình. Nếu cho phép cả OAI-SearchBot, một lượt thu thập có thể dùng cho cả hai việc'],
    ['ClaudeBot', 'Anthropic', 't', /ClaudeBot|Claude-Web|anthropic-ai/i, 'Huấn luyện mô hình Claude'],
    ['Meta-ExternalAgent', 'Meta', 't', /meta-externalagent|FacebookBot/i, 'Huấn luyện mô hình, đồng thời lập chỉ mục cho sản phẩm Meta'],
    ['Amazonbot', 'Amazon', 't', /Amazonbot/i, 'Cải thiện sản phẩm Amazon, có thể dùng để huấn luyện'],
    ['CCBot', 'Common Crawl', 't', /CCBot/i, 'Kho dữ liệu mở, nhiều mô hình dùng để huấn luyện'],
    ['Bytespider', 'ByteDance', 't', /Bytespider/i, 'Thu thập dữ liệu cho AI của ByteDance'],
    ['MistralAI-Training', 'Mistral', 't', /MistralAI-Training/i, 'Huấn luyện mô hình Mistral'],
    ['DeepSeekBot', 'DeepSeek', 't', /DeepSeekBot/i, 'Bot của DeepSeek, hãng chưa mô tả rõ mục đích'],
    ['GrokBot', 'xAI', 't', /GrokBot|Grok Bot|xAI-Grok/i, 'Bot của xAI, hãng chưa mô tả rõ mục đích'],
    ['KimiBot', 'Moonshot AI', 't', /KimiBot|MoonshotBot/i, 'Thu thập dữ liệu cho Kimi'],
    ['Cohere', 'Cohere', 't', /cohere-(training|ai)/i, 'Dữ liệu huấn luyện của Cohere'],
    ['Diffbot', 'Diffbot', 't', /Diffbot(?!-User)/i, 'Thu thập dữ liệu có cấu trúc, bán lại cho bên làm AI'],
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

  const REFS = [
    ['Google', /(^|\.)google\.[a-z.]+$|googlequicksearchbox/], ['Bing', /(^|\.)bing\.com$/], ['Cốc Cốc', /(^|\.)coccoc\.com$/], ['Yahoo', /(^|\.)yahoo\.[a-z.]+$/], ['DuckDuckGo', /(^|\.)duckduckgo\.com$/], ['Yandex', /(^|\.)yandex\.[a-z.]+$/],
    ['Facebook', /(^|\.)(facebook|fb|messenger)\.com$|com\.facebook/], ['Instagram', /(^|\.)instagram\.com$/], ['Zalo', /(^|\.)(zalo\.me|zaloapp\.com|zalo\.vn)$|com\.zing\.zalo/], ['TikTok', /(^|\.)tiktok\.com$/], ['YouTube', /(^|\.)(youtube\.com|youtu\.be)$/], ['X', /^(x|twitter|t)\.(com|co)$/], ['LinkedIn', /(^|\.)(linkedin\.com|lnkd\.in)$|com\.linkedin/], ['Pinterest', /(^|\.)pinterest\.[a-z.]+$/], ['Threads', /(^|\.)threads\.(net|com)$/]
  ];
  const SE = new Set(['Google', 'Bing', 'Cốc Cốc', 'Yahoo', 'DuckDuckGo', 'Yandex']);
  const NOREF = 'Không rõ nguồn', OWN = 'Trong website';
  const refHost = ref => { const m = /^[a-z][a-z-]*:\/\/([^/:?#]+)/i.exec(ref || ''); return m ? m[1].toLowerCase().replace(/^www\./, '') : ''; };
  // Trả về [tên nguồn, link giới thiệu đầy đủ]; tên bắt đầu bằng @ là website khác, chưa biết có phải chính mình không
  function source(ref, qs, own) {
    const a = aiRef(ref, qs); if (a) return [a, ''];
    if (/(^|&)(gclid|gbraid|wbraid)=/.test(qs)) return ['Quảng cáo Google', ''];
    const h = refHost(ref);
    if (h && h === own) return [OWN, ''];
    for (const x of REFS) if (h && x[1].test(h)) return [x[0], ''];
    if (/(^|&)fbclid=/.test(qs)) return ['Facebook', ''];
    const u = /(?:^|&)utm_source=([^&]+)/i.exec(qs);
    if (u) { const s = show(u[1]).toLowerCase().slice(0, 40); for (const x of REFS) if (s === x[0].toLowerCase() || x[1].test(s)) return [x[0], '']; return ['utm: ' + s, '']; }
    if (h) return ['@' + h, show(splitUrl(ref)[0]).slice(0, 200)];
    return [NOREF, ''];
  }

  // ---------- Dấu hiệu tấn công ----------
  const SEC = {
    login: ['Dò đăng nhập', 'Thử vào trang quản trị'],
    file: ['Tìm file nhạy cảm', 'File cấu hình, mã nguồn, bản sao lưu'],
    shell: ['Tìm mã độc cài sẵn', 'File PHP lạ, nhất là trong thư mục ảnh'],
    inject: ['Chèn mã vào URL', 'Thử lỗi cơ sở dữ liệu, chèn script, đọc file hệ thống'],
    redir: ['Lợi dụng chuyển hướng', 'URL của bạn bị gắn thêm link sang website khác'],
    spam: ['Trang có dấu hiệu bị chèn nội dung lạ', 'URL chứa từ khoá cờ bạc, thuốc hoặc tiếng Nhật mà vẫn mở được']
  };
  const RX = {
    login: /\/(wp-login\.php|xmlrpc\.php|administrator(\/index\.php)?\/?$|admin\/login|admin\.php|user\/login)/i,
    file: /\/\.(env|git|aws|svn|ssh|htpasswd|ds_store)|\/wp-config|\/phpinfo|\/phpmyadmin|\/(id_rsa|credentials)|\.(sql|bak|old|swp)(\.(gz|zip))?$|\/(backup|www|site|db|database|public_html|wwwroot)[\w.-]*\.(zip|rar|gz|tar|7z)$|\/vendor\/phpunit|\/cgi-bin\/|\/server-status|\/actuator\//i,
    shell: /\/(uploads|images|cache|tmp)\/.*\.(php\d?|phtml|phar)$|\/(alfa|alfanew|wso|c99|r57|b374k|shell|cmd|indoxploit|wp-shell|mini)\.php$/i,
    inject: /union[\s+(\/*]+(all[\s+]+)?select|information_schema|sleep\(\d|benchmark\(|<script|onerror\s*=|\.\.\/\.\.\/|\/etc\/passwd|php:\/\/|base64_decode|\$\{jndi:/i
  };
  const SPAM = /(^|[\/_-])(viagra|cialis|casino|slot-?gacor|slot-?online|togel|judi|nha-cai-uy-tin|keo-nha-cai|ca-cuoc|xoc-dia|soi-keo|replica-watch\w*)([\/_.-]|$)|[\u3040-\u30ff]/i;
  function attack(p, qs) {
    if (RX.shell.test(p)) return 'shell';
    if (RX.file.test(p)) return 'file';
    if (RX.login.test(p)) return 'login';
    if ((qs || p.includes('..') || p.includes('<') || p.includes('(')) && RX.inject.test(p + '?' + show(show(qs.replace(/\+/g, ' '))))) return 'inject';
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
    return { ip: i ? i[1] : '', t: time(m[1]), method: r[1], url: r[2], st: +m[3], sz: m[4] === '-' ? 0 : +m[4], ref: m[5] || '', ua: m[6] };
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
    const BI = root.LOG_IP || {}; for (const k in BI) if (k !== 'date') ranges[k] = BI[k].split(' ').map(cidr).filter(Boolean);
    ['Claude-User', 'Claude-SearchBot'].forEach(k => { if (ranges.ClaudeBot) ranges[k] = ranges.ClaudeBot; });
    const mine = {};
    (opt.ipFiles || []).forEach(f => { const r = readIpFile(f.name, f.text); if (r) r.bots.forEach(b => { mine[b] = (mine[b] || []).concat(r.list.map(cidr).filter(Boolean)); ranges[b] = mine[b]; }); });
    const S = { lines: 0, bad: 0, noUa: 0, first: '', last: '', human: 0, views: 0, other: 0, fake: 0, scan: 0 };
    const bots = new Map(), pages = new Map(), errs = new Map(), days = new Map(), okPaths = new Set(), miss = new Map(), clicks = {}, sec = {}, ips = new Map(), flow = new Map(), hosts = new Map(), gb = { n: 0, days: new Map(), kind: {}, dirs: new Map(), par: new Map() }, ipCache = new Map(), search = new Map();
    let clickN = 0, own = '';
    const inc = (m, k, cap) => { const v = m.get(k); if (v !== undefined) m.set(k, v + 1); else if (m.size < cap) m.set(k, 1); };

    function check(bot, ip) {
      if (!ranges[bot] || !ip) return 0;
      const k = bot + ip; let v = ipCache.get(k);
      if (v === undefined) { v = inRange(ip, PROXY) ? 0 : inRange(ip, ranges[bot]) ? 1 : -1; ipCache.set(k, v); }
      return v;
    }
    const page = p => { let x = pages.get(p); if (!x) pages.set(p, x = { g: [0, 0, 0, 0], d: {}, by: {}, c: 0, h: 0, se: 0, last: '' }); return x; };

    function add(r) {
      if (!r) { if (r === null) S.bad++; return; }
      S.lines++;
      if (r.ua === undefined) { S.noUa++; return; }
      const day = r.t.slice(0, 10);
      if (r.t) { if (!S.first || r.t < S.first) S.first = r.t; if (r.t > S.last) S.last = r.t; }
      const [raw, qs] = splitUrl(r.url || ''); if (!raw) return;
      let p = show(raw); if (opt.keepQuery && qs) p += '?' + show(qs);
      const asset = ASSET.test(raw);
      if (asset && r.ref && r.ref !== '-') { const h = refHost(r.ref); if (h) { inc(hosts, h, 5000); if (hosts.get(h) > (hosts.get(own) || 0)) own = h; } }
      const atk = attack(p, qs), I = ipOf(r.ip);
      if (I) { I.all++; if (!I.first) { I.first = r.t; I.ua = r.ua.slice(0, 160); } if (r.t > I.last) I.last = r.t; if (r.t < I.first) I.first = r.t; }
      const bot = classify(r.ua), isPage = !asset && !/^\/(robots\.txt|llms[^/]*\.txt|[^/]*sitemap[^/]*\.xml(\.gz)?)$/i.test(raw);
      const ok = (r.st >= 200 && r.st < 300) || r.st === 304;
      if (atk) {
        note(atk, r, p, I, qs);
        if (!bot || bot === '*' || INFO[bot].g !== 'b') { if (bot && bot !== '*') { b0(bot).scan++; S.scan++; } return; }
      } else if (r.st >= 300 && r.st < 400 && qs && /=(https?:)?\/\/[^/]/i.test(show(qs)) && !/oembed/.test(raw)) {
        const h = refHost((/=((?:https?:)?\/\/[^&]+)/i.exec(show(qs)) || [])[1].replace(/^\/\//, 'http://')); if (h && h !== own) note('redir', r, p + '?' + show(qs).slice(0, 120), I, '');
      }
      if (isPage && ok && SPAM.test(p)) note('spam', r, p, null, '');
      if (!bot || bot === '*' || INFO[bot].g === 'o') {
        if (isPage && ok && okPaths.size < 80000) okPaths.add(p);
        if (isPage && r.st === 404 && (miss.has(p) || miss.size < 50000) && bot) miss.set(p, (miss.get(p) || 0) + 1);
        if (bot) { S.other++; return; }
        S.human++;
        if (isPage && (r.method || 'GET') === 'GET') {
          const [sn, su] = source(r.ref, qs, own);
          if (ok) {
            S.views++;
            if (pages.has(p) || pages.size < 60000) { const x = page(p); x.h++; if (SE.has(sn)) x.se++; if (AI_REF.some(a => a[0] === sn)) { x.c++; clicks[sn] = (clicks[sn] || 0) + 1; clickN++; dayOf(day)[4]++; } }
            dayOf(day)[5]++;
            let F = flow.get(day); if (!F) flow.set(day, F = { m: new Map(), ip: new Map() });
            inc(F.m, p + '\t' + sn + '\t' + su, 60000); if (r.ip) inc(F.ip, r.ip, 60000);
          } else if (r.st >= 400) {
            const e = err(r.st, p); if (e) { e.h++; if (r.t > e.last) e.last = r.t; if (su && (e.ref[su] || Object.keys(e.ref).length < 5)) e.ref[su] = (e.ref[su] || 0) + 1; }
          }
        }
        return;
      }
      const g = INFO[bot].g, gi = GI[g];
      const b = b0(bot);
      const v = check(bot, r.ip);
      if (v < 0) { b.fake++; S.fake++; if (!opt.keepFake) return; }
      if (v > 0) b.real++;
      b.n++; if (r.t > b.last) b.last = r.t;
      if (/^\/robots\.txt$/i.test(raw)) b.robots++; else if (/^\/llms/i.test(raw)) b.llms++;
      if (ok) b.ok++; else if (r.st >= 500) b.e5++; else if (r.st >= 400) { b.e4++; if (BLOCK.has(r.st)) b.bl++; } else if (r.st >= 300) b.r3++;
      if (bot === 'Googlebot') {
        gb.n++; let d = gb.days.get(day); if (!d) gb.days.set(day, d = [0, 0]); d[0]++; if (!ok) d[1]++;
        const k = asset ? 'as' : !isPage ? 'ot' : r.st >= 500 ? 'e5' : r.st >= 400 ? 'e4' : r.st >= 300 && r.st !== 304 ? 'r3' : qs ? 'pa' : 'ok'; gb.kind[k] = (gb.kind[k] || 0) + 1;
        if (isPage && qs) qs.split('&').forEach(x => inc(gb.par, show(x.split('=')[0]).slice(0, 40), 2000));
      }
      if (!isPage) return;
      dayOf(day)[gi]++;
      if (g !== 'b' && qs) { const m = /(?:^|&)(?:s|q|query|keyword|search|tu-khoa)=([^&]+)/i.exec(qs); if (m) { const k = show(m[1].replace(/\+/g, ' ')).trim().toLowerCase(); if (k) search.set(k, (search.get(k) || 0) + 1); } }
      if (ok) {
        const x = page(p); x.g[gi]++; b.pages.add(p); x.by[bot] = (x.by[bot] || 0) + 1; if (g !== 'b' && r.t > x.last) x.last = r.t;
        if (g === 'u') x.d[day] = (x.d[day] || 0) + 1;
        if (okPaths.size < 80000) okPaths.add(p);
      } else if (r.st >= 300) {
        const e = err(r.st, p); if (!e) return;
        e.g[gi]++; e.by[bot] = (e.by[bot] || 0) + 1; if (r.t > e.last) e.last = r.t;
      }
    }
    function dayOf(d) { let x = days.get(d); if (!x) days.set(d, x = [0, 0, 0, 0, 0, 0]); return x; }
    function b0(n) { let b = bots.get(n); if (!b) bots.set(n, b = { n: 0, ok: 0, r3: 0, e4: 0, e5: 0, bl: 0, robots: 0, llms: 0, scan: 0, fake: 0, real: 0, pages: new Set(), last: '' }); return b; }
    function err(st, p) { const k = st + ' ' + p; let e = errs.get(k); if (!e && errs.size < 80000) errs.set(k, e = { path: p, st, g: [0, 0, 0, 0], h: 0, ref: {}, by: {}, last: '' }); return e; }
    function ipOf(ip) { if (!ip) return null; let x = ips.get(ip); if (!x && ips.size < 150000) ips.set(ip, x = { all: 0, atk: 0, post: 0, in: '', kind: {}, first: '', last: '', ua: '' }); return x; }
    function note(k, r, p, I, qs) {
      const c = sec[k] || (sec[k] = { n: 0, ok: 0, urls: new Map(), ips: new Set(), last: '' }), post = r.method === 'POST';
      // Chỉ tính là mở được khi máy chủ thật sự trả nội dung
      const ok = (k === 'spam' || k === 'shell' || (k === 'file' && !/wp-config\.php$/i.test(p))) && r.st >= 200 && r.st < 300 && r.sz !== 0;
      c.n++; if (ok) c.ok++; if (r.ip && c.ips.size < 50000) c.ips.add(r.ip); if (r.t > c.last) c.last = r.t;
      const u = p + (k === 'inject' && qs ? '?' + show(qs).slice(0, 140) : ''); let x = c.urls.get(u);
      if (!x && c.urls.size < 5000) c.urls.set(u, x = { n: 0, ok: 0, st: {} }); if (x) { x.n++; if (ok) x.ok++; x.st[r.st] = (x.st[r.st] || 0) + 1; }
      if (!I) return; I.atk++; I.kind[k] = 1;
      if (k === 'login' && post) { if (/wp-login/i.test(p) && r.st === 302) { if (I.post >= 10 && !I.in) I.in = r.t; } else I.post++; }
    }

    function finish(sitemapText) {
      const me = guessOwn(sitemapText);
      const site = readSitemap(sitemapText), known = new Set(okPaths); site.forEach(p => known.add(p));
      const find = matcher(known);
      const mid = S.first ? new Date((Date.parse(S.first.slice(0, 10)) + Date.parse(S.last.slice(0, 10)) + 864e5) / 2).toISOString().slice(0, 10) : '';
      const span = S.first ? Math.round((Date.parse(S.last.slice(0, 10)) - Date.parse(S.first.slice(0, 10))) / 864e5) + 1 : 0;
      const P = [];
      pages.forEach((x, p) => {
        if (x.h && !x.g.some(Boolean) && !x.c && x.h < 2 && !site.has(p)) return;
        let a = 0, z = 0; for (const d in x.d) if (d < mid) a += x.d[d]; else z += x.d[d];
        P.push({ path: p, u: x.g[0], s: x.g[1], t: x.g[2], b: x.g[3], c: x.c, h: x.h, se: x.se, by: x.by, last: x.last, a, z, m: site.has(p), k: x.g[0] ? 'u' : x.g[1] ? 's' : x.g[2] ? 't' : x.g[3] ? 'b' : 'n' });
      });
      const seen = new Set(P.map(x => bare(x.path)));
      site.forEach(p => { if (!seen.has(bare(p))) P.push({ path: p, u: 0, s: 0, t: 0, b: 0, c: 0, h: 0, se: 0, by: {}, last: '', a: 0, z: 0, m: true, k: 'n' }); });
      P.sort((x, y) => y.u - x.u || y.s - x.s || y.t - x.t || y.b - x.b || y.h - x.h || (x.path < y.path ? -1 : 1));
      const E = [];
      errs.forEach(e => {
        const ai = e.g[0] + e.g[1] + e.g[2], rf = Object.entries(e.ref).filter(x => refHost('http://' + x[0].replace(/^https?:\/\//, '')) !== me).sort((a, b) => b[1] - a[1]); if (!ai && !e.g[3] && e.h < 3 && !rf.length) return;
        const nf = e.st === 404 || e.st === 410, kind = nf ? 'nf' : BLOCK.has(e.st) ? 'bl' : e.st >= 500 ? 'sv' : 'rd';
        const old = nf && (e.g[3] > 0 || e.h > 0 || miss.has(e.path));
        E.push({ path: e.path, st: e.st, u: e.g[0], s: e.g[1], t: e.g[2], b: e.g[3], h: e.h, ref: rf, ai, by: e.by, last: e.last, kind, old, sug: nf ? find(e.path) : '', words: nf ? words(e.path) : '' });
      });
      const w = e => e.u * 5 + e.s * 2 + e.b * 2 + e.t + e.h / 2 + e.ref.length * 3;
      E.sort((x, y) => w(y) - w(x));
      const B = [];
      bots.forEach((b, n) => B.push(Object.assign({}, INFO[n], b, { pages: b.pages.size, hasIp: !!ranges[n] })));
      const o = { u: 0, s: 1, t: 2, b: 3 }; B.sort((x, y) => o[x.g] - o[y.g] || y.n - x.n);
      const D = [...days].filter(x => x[0]).sort((x, y) => x[0] < y[0] ? -1 : 1).map(x => ({ d: x[0], v: x[1] }));
      const tot = { u: 0, s: 0, t: 0, b: 0 }; B.forEach(b => { tot[b.g] += b.n; });
      const R = { sum: Object.assign({ span, site: site.size, clicks: clickN }, S), tot, clicks, bots: B, pages: P, errs: E, days: D, search: [...search].sort((a, b) => b[1] - a[1]).slice(0, 100), traffic: traffic(me, mid), sec: security(), seo: seo(mid, P, site.size), own: me };
      R.todo = todo(R); return R;
    }
    // ---------- Tăng đột biến ----------
    function guessOwn(sm) {
      if (own) return own;
      const m = /https?:\/\/([^/\s<]+)/i.exec((/<loc>\s*(\S+)/i.exec(sm || '') || ['', sm || ''])[1]); if (m) return m[1].toLowerCase().replace(/^www\./, '');
      const H = new Map(); flow.forEach(F => F.m.forEach((n, k) => { const a = k.split('\t'); if (a[1][0] === '@') { const h = a[1].slice(1), x = H.get(h) || [0, 0]; x[0]++; if (okPaths.has(a[2])) x[1]++; H.set(h, x); } }));
      let b = '', s = 0; H.forEach((x, h) => { if (x[1] >= 3 && x[1] / x[0] >= .5 && x[1] > s) { s = x[1]; b = h; } }); return b;
    }
    function traffic(me, mid) {
      const ds = []; if (S.first) for (let t = Date.parse(S.first.slice(0, 10)), e = Date.parse(S.last.slice(0, 10)); t <= e && ds.length < 400; t += 864e5) ds.push(new Date(t).toISOString().slice(0, 10));
      const n = ds.length, nm = s => s[0] === '@' ? (s.slice(1) === me ? OWN : s.slice(1)) : s;
      const med = a => { const b = a.slice().sort((x, y) => x - y), h = b.length >> 1; return !b.length ? 0 : b.length % 2 ? b[h] : (b[h - 1] + b[h]) / 2; };
      const pd = new Map(), sd = new Map(), tot = Array(n).fill(0), links = new Map(), src = new Map();
      const put = (m, k, i, v) => { let a = m.get(k); if (!a) m.set(k, a = new Map()); a.set(i, (a.get(i) || 0) + v); };
      ds.forEach((d, i) => { const F = flow.get(d); if (!F) return; F.m.forEach((v, k) => {
        const [p, s0, u] = k.split('\t'), s = nm(s0); tot[i] += v; put(pd, p, i, v); put(sd, s, i, v);
        let x = src.get(s); if (!x) src.set(s, x = { name: s, n: 0, a: 0, z: 0, pg: new Map() }); x.n += v; if (d < mid) x.a += v; else x.z += v; x.pg.set(p, (x.pg.get(p) || 0) + v);
        if (u && s !== OWN) { const q = s0.slice(1) + u + '\t' + p; links.set(q, (links.get(q) || 0) + v); }
      }); });
      const base = m => med(ds.map((d, i) => m.get(i) || 0)), md = med(tot), out = [], pg = [];
      const srcOf = (p, i) => { const a = new Map(), l = new Map(); flow.get(ds[i]).m.forEach((v, k) => { const x = k.split('\t'); if (p !== null && x[0] !== p) return; const s = nm(x[1]); a.set(s, (a.get(s) || 0) + v); if (x[2] && s !== OWN) { const u = x[1].slice(1) + x[2]; l.set(u, (l.get(u) || 0) + v); } }); const so = m => [...m].sort((x, y) => y[1] - x[1]); return { s: so(a), l: so(l) }; };
      if (n >= 7) {
        tot.forEach((v, i) => { if (v >= Math.max(md * 2, md + 30)) out.push({ d: ds[i], i, v, base: Math.round(md) }); });
        out.sort((a, b) => b.v - a.v); out.splice(8);
        out.forEach(o => {
          const top = m => { const a = []; m.forEach((x, k) => { const c = x.get(o.i) || 0; if (c >= 3) { const b = Math.round(base(x)); if (c - b >= (o.v - o.base) * .1) a.push([k, c, b]); } }); return a.sort((x, y) => (y[1] - y[2]) - (x[1] - x[2])).slice(0, 5); };
          o.pages = top(pd); o.srcs = top(sd); o.links = srcOf(null, o.i).l.slice(0, 5);
          const I = [...flow.get(o.d).ip].sort((x, y) => y[1] - x[1]), all = I.reduce((x, y) => x + y[1], 0) || 1; o.ips = I.length; o.ip = I[0] ? I[0][0] : ''; o.share = I[0] ? I[0][1] / all : 0; o.top5 = I.slice(0, 5).reduce((x, y) => x + y[1], 0) / all;
          o.proxy = !!o.ip && inRange(o.ip, PROXY); o.bot = !o.proxy && (o.share >= .25 || o.top5 >= .6);
        });
        pd.forEach((m, p) => { let bi = -1, bv = 0; m.forEach((v, i) => { if (v > bv) { bv = v; bi = i; } }); if (bv < 15) return; const b = base(m); if (bv < Math.max(b * 3, b + 15)) return; const s = srcOf(p, bi); pg.push({ path: p, d: ds[bi], v: bv, base: Math.round(b), src: s.s.slice(0, 3), links: s.l.slice(0, 2) }); });
        pg.sort((a, b) => (b.v - b.base) - (a.v - a.base));
      }
      const L = [...links].sort((a, b) => b[1] - a[1]).slice(0, 200).map(x => { const k = x[0].split('\t'); return { from: k[0], to: k[1], n: x[1] }; });
      return { med: Math.round(md), days: out, pages: pg.slice(0, 200), links: L, src: [...src.values()].filter(x => x.name !== OWN).sort((a, b) => b.n - a.n).slice(0, 60).map(x => ({ name: x.name, n: x.n, a: x.a, z: x.z, top: [...x.pg].sort((a, b) => b[1] - a[1])[0] })) };
    }
    // ---------- An ninh ----------
    function security() {
      const C = Object.keys(SEC).filter(k => sec[k]).map(k => { const c = sec[k]; return { k, name: SEC[k][0], note: SEC[k][1], n: c.n, ok: c.ok, ips: c.ips.size, last: c.last, urls: [...c.urls].map(x => ({ url: x[0], n: x[1].n, ok: x[1].ok, st: Object.entries(x[1].st).sort((a, b) => b[1] - a[1]).map(y => y[0]).join(', ') })).sort((a, b) => b.ok - a.ok || b.n - a.n).slice(0, 100) }; });
      const A = [];
      ips.forEach((x, ip) => { if (x.atk >= 3 || x.in || (S.views >= 500 && x.all >= S.lines * .05 && !INFO[classify(x.ua)])) A.push({ ip, all: x.all, atk: x.atk, post: x.post, in: x.in, kind: Object.keys(x.kind).map(k => SEC[k][0]).join(', '), first: x.first, last: x.last, ua: x.ua, bot: classify(x.ua), proxy: inRange(ip, PROXY) }); });
      A.sort((a, b) => !!b.in - !!a.in || b.atk - a.atk || b.all - a.all);
      const ok = k => sec[k] ? sec[k].ok : 0, sp = sec.spam ? [...sec.spam.urls.values()].filter(x => x.ok).length : 0, inn = A.filter(a => a.in && !a.proxy), brute = A.filter(a => a.post >= 20);
      const lv = ok('file') || ok('shell') || inn.length || sp >= 5 ? 2 : brute.length || sp || sec.inject || sec.redir ? 1 : 0;
      return { lv, cats: C, ips: A.slice(0, 300), inn: inn.length, brute: brute.length, spam: sp, proxy: A.some(a => a.proxy) };
    }
    // ---------- SEO ----------
    function seo(mid, P, sm) {
      const D = [...gb.days].filter(x => x[0]).sort((a, b) => a[0] < b[0] ? -1 : 1); let a = 0, z = 0; D.forEach(x => { if (x[0] < mid) a += x[1][0]; else z += x[1][0]; });
      const dirs = new Map(); P.forEach(p => { const q = p.path.split('?')[0], s = q.split('/').filter(Boolean), k = s.length > 1 ? '/' + s[0] + '/' : 'Trang gốc và trang cấp 1'; let x = dirs.get(k); if (!x) dirs.set(k, x = { dir: k, pages: 0, g: 0, ai: 0, h: 0, se: 0 }); x.pages++; x.g += p.b; x.ai += p.u + p.s; x.h += p.h; x.se += p.se; });
      return { n: gb.n, a, z, kind: gb.kind, par: [...gb.par].sort((x, y) => y[1] - x[1]).slice(0, 30), dirs: [...dirs.values()].sort((x, y) => y.g - x.g || y.h - x.h).slice(0, 100), sm, no: sm ? P.filter(p => p.m && !p.b).length : 0 };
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
    const T = [], add = (lv, title, why, how, list, tab, flt, area) => T.push({ area: area || 'GEO', lv, title, why, how, list: list.slice(0, 5), tab, flt });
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
    const no = R.pages.filter(p => p.k === 'n' && p.m);
    if (no.length) add(2, 'Dẫn bot tới trang chưa ai ghé', nf(no.length) + ' trong ' + nf(R.sum.site) + ' URL của sitemap không có lượt nào từ bot AI hay công cụ tìm kiếm.', 'Đặt link nội bộ từ các trang AI đọc nhiều, rồi kiểm tra trang có bị noindex không.', no.map(p => [p.path, 'chưa có lượt nào']), 'trang', 'n');
    const X = R.sec, V = R.traffic, Q = R.seo, cat = k => X.cats.find(c => c.k === k), bad = k => (cat(k) || { urls: [] }).urls.filter(u => u.ok), pc = (x, y) => Math.round(x / Math.max(y, 1) * 100) + '%';
    if (X.inn) add(1, 'Kiểm tra tài khoản quản trị', X.inn + ' IP thử đăng nhập WordPress nhiều lần rồi có một lần được chuyển tiếp, giống như đã vào được.', 'Hỏi xem có phải người trong team quên mật khẩu không. Nếu không, đổi mật khẩu, đăng xuất mọi phiên, xem lại danh sách quản trị viên và bật xác thực 2 bước.', X.ips.filter(i => i.in).map(i => [i.ip, i.post + ' lần thử, vào lúc ' + i.in.replace(/^(\d+)-(\d+)-(\d+)/, '$3/$2/$1')]), 'an', '', 'An ninh');
    if (bad('shell').length) add(1, 'Kiểm tra file PHP lạ', bad('shell').length + ' file PHP ở chỗ không nên có vẫn trả về nội dung.', 'Nhờ kỹ thuật mở từng file. Nếu không phải của mình thì cách ly, quét mã độc toàn bộ website và cập nhật plugin, theme.', bad('shell').map(u => [u.url, u.ok + ' lượt mở được']), 'an', '', 'An ninh');
    if (bad('file').length) add(1, 'Khoá file nhạy cảm đang mở công khai', bad('file').length + ' địa chỉ cấu hình, mã nguồn hoặc sao lưu trả về nội dung.', 'Mở thử từng địa chỉ. Nếu thấy dữ liệu thật thì xoá hoặc chặn truy cập, rồi đổi mật khẩu cơ sở dữ liệu và khoá API nằm trong đó. Nếu chỉ hiện trang chủ hoặc trang báo lỗi thì bỏ qua.', bad('file').map(u => [u.url, u.ok + ' lượt mở được']), 'an', '', 'An ninh');
    if (X.spam) add(X.spam >= 5 ? 1 : 2, 'Xem các trang có từ khoá lạ', X.spam + ' URL chứa từ khoá cờ bạc, thuốc hoặc tiếng Nhật vẫn mở được.', 'Nếu không phải trang của mình thì website có thể đã bị chèn nội dung. Gõ site:tenmien.com trên Google và xem mục Vấn đề bảo mật trong Search Console.', bad('spam').map(u => [u.url, u.n + ' lượt']), 'an', '', 'An ninh');
    if (X.brute && !X.inn) add(2, 'Hạn chế dò mật khẩu', X.brute + ' IP gửi từ 20 lần đăng nhập trở lên, chưa thấy dấu hiệu vào được.', 'Giới hạn số lần đăng nhập, bật xác thực 2 bước, tắt xmlrpc.php nếu không dùng.', X.ips.filter(i => i.post >= 20).map(i => [i.ip, nf(i.post) + ' lần thử']), 'an', '', 'An ninh');
    V.days.slice(0, 3).forEach(d => { const s = d.srcs[0], p = d.pages[0]; add(2, (d.bot ? 'Kiểm tra lượt ảo ngày ' : 'Xem đợt tăng ngày ') + d.d.slice(8) + '/' + d.d.slice(5, 7), nf(d.v) + ' lượt xem, ngày thường khoảng ' + nf(d.base) + '.' + (s ? ' Nguồn tăng nhiều nhất là ' + s[0] + '.' : '') + (d.bot ? ' Lượt dồn vào vài IP nên nhiều khả năng do máy tự động.' : ''), d.bot ? 'Đối chiếu GA4 cùng ngày. Nếu GA4 không tăng thì đây là bot, nên giới hạn tốc độ theo IP.' : 'Mở trang và link giới thiệu bên cạnh để biết vì sao tăng, rồi đặt link từ trang này sang trang ra tiền khi còn nóng.', d.pages.map(x => [x[0], nf(x[1]) + ' lượt, ngày thường ' + nf(x[2])]), 'tang', '', 'Traffic'); });
    const g5 = R.errs.filter(e => e.kind === 'sv' && e.b), g4 = R.errs.filter(e => e.kind === 'nf' && e.b).sort((x, y) => y.b - x.b), bk = R.errs.filter(e => e.kind === 'nf' && e.ref.length), K = Q.kind;
    if (g5.length) add(1, 'Sửa lỗi máy chủ mà Google, Bing gặp', nf(sum(g5, e => e.b)) + ' lượt thu thập gặp lỗi 5xx.', 'Lỗi 5xx kéo dài làm Google giảm tốc độ thu thập và có thể bỏ trang khỏi chỉ mục.', g5.sort((x, y) => y.b - x.b).map(e => [e.path, e.st + ', ' + nf(e.b) + ' lượt']), 'loi', 'sv', 'SEO');
    if (bk.length) add(1, 'Cứu link từ website khác trỏ về trang 404', nf(bk.length) + ' URL lỗi đang nhận khách từ link bên ngoài.', 'Đặt 301 về trang phù hợp để giữ khách và sức mạnh của link.', bk.map(e => [e.path, 'link từ ' + e.ref[0][0]]), 'loi', 'bk', 'SEO');
    if (g4.length) add(2, 'Dọn URL 404 mà Google, Bing vẫn ghé', nf(g4.length) + ' URL, tổng ' + nf(sum(g4, e => e.b)) + ' lượt.', 'Có trang thay thế thì đặt 301. Trang bỏ hẳn thì gỡ link nội bộ và xoá khỏi sitemap.', g4.map(e => [e.path, nf(e.b) + ' lượt' + (e.sug ? ', trỏ về ' + e.sug : '')]), 'loi', 'nf', 'SEO');
    const ws = (K.pa || 0) + (K.r3 || 0) + (K.e4 || 0) + (K.e5 || 0), pn = ws + (K.ok || 0);
    if (pn >= 50 && ws / pn > .2) add(2, 'Giảm lượt Googlebot đi lạc', pc(ws, pn) + ' lượt Googlebot vào trang là URL có tham số, chuyển hướng hoặc lỗi.', 'Chặn tham số lọc, sắp xếp không cần thiết trong robots.txt và sửa link nội bộ về URL chuẩn.', Q.par.map(x => ['?' + x[0] + '=', nf(x[1]) + ' lượt']), 'seo', '', 'SEO');
    if (R.sum.span >= 14 && Q.a >= 50 && Q.z < Q.a * .6) add(2, 'Tìm lý do Googlebot ghé ít đi', 'Từ ' + nf(Q.a) + ' lượt ở nửa đầu xuống ' + nf(Q.z) + ' lượt ở nửa sau.', 'Xem báo cáo Số liệu thống kê về hoạt động thu thập dữ liệu trong Search Console, kiểm tra tốc độ phản hồi, lỗi 5xx và thay đổi robots.txt gần đây.', [], 'seo', '', 'SEO');
    if (Q.no) add(2, 'Đưa Google tới trang còn bị bỏ sót', nf(Q.no) + ' trong ' + nf(Q.sm) + ' URL của sitemap chưa được Google, Bing ghé trong kỳ log.', 'Thêm link nội bộ từ trang được ghé nhiều. Trang nội dung mỏng thì gộp hoặc viết lại trước.', R.pages.filter(p => p.m && !p.b).map(p => [p.path, p.h ? nf(p.h) + ' lượt khách' : 'chưa có khách']), 'trang', 'ng', 'SEO');
    const top = R.pages.filter(p => p.u);
    if (top.length) add(3, 'Giữ và nhân rộng trang AI đọc nhiều', nf(top.length) + ' trang có lượt đọc để trả lời. ' + (R.sum.clicks ? 'Log ghi nhận ' + nf(R.sum.clicks) + ' lượt khách bấm từ AI sang.' : 'Chưa thấy lượt khách bấm từ AI sang.'), 'Xem các trang này giống nhau ở điểm nào (độ dài, bảng, câu hỏi, số liệu) để làm mẫu. Đặt link từ đây sang trang dịch vụ, sản phẩm.', top.map(p => [p.path, nf(p.u) + ' lượt đọc' + (p.c ? ', ' + nf(p.c) + ' lượt bấm' : '')]), 'trang', 'u');
    const tr = R.pages.filter(p => p.k === 't');
    if (tr.length) add(3, 'Xem lại trang chỉ có bot huấn luyện ghé', nf(tr.length) + ' trang chỉ được lấy về để huấn luyện, chưa có dấu hiệu được dẫn nguồn.', 'Kiểm tra thông tin thương hiệu trên các trang này còn đúng không. Muốn được dẫn nguồn thì robots.txt phải mở cho OAI-SearchBot, Claude-SearchBot, PerplexityBot.', tr.map(p => [p.path, nf(p.t) + ' lượt huấn luyện']), 'trang', 't');
    return T.sort((a, b) => a.lv - b.lv);
  }

  root.LogAI = { attack, source, create, lineReader, classify, INFO, readIpFile, inRange, cidr, aiRef, time };
})(typeof self !== 'undefined' ? self : globalThis);
