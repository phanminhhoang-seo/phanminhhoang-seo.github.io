/* So trang trước và sau khi chạy JavaScript, đọc robots.txt theo từng bot AI. */
(function (root) {
  'use strict';
  const BOTS = [
    ['ChatGPT-User', 'ChatGPT', 'u'], ['OAI-SearchBot', 'ChatGPT', 's'], ['GPTBot', 'ChatGPT', 't'],
    ['Claude-User', 'Claude', 'u'], ['Claude-SearchBot', 'Claude', 's'], ['ClaudeBot', 'Claude', 't'],
    ['Perplexity-User', 'Perplexity', 'u'], ['PerplexityBot', 'Perplexity', 's'],
    ['Googlebot', 'Gemini, AI Overviews', 's'], ['Google-Extended', 'Gemini', 't'],
    ['Bingbot', 'Copilot', 's'], ['meta-webindexer', 'Meta AI', 's'], ['meta-externalagent', 'Meta AI', 't'], ['CCBot', 'Nhiều mô hình', 't']
  ];
  const norm = s => (s || '').normalize('NFC').replace(/[\s\u00a0\u200b]+/g, ' ').trim();
  const parse = h => new DOMParser().parseFromString(h || '', 'text/html');
  const WALL = /cf-chl|challenge-platform\/h\/|_cf_chl_opt|Just a moment\.\.\.|Enable JavaScript and cookies to continue|Checking your browser|Verifying you are human|DDoS protection by|sucuri_cloudproxy|aws-waf-token|awsWafCookieDomainList|px-captcha|captcha-delivery\.com|_Incapsula_Resource|geo\.captcha/i;

  function view(html) {
    const d = parse(html), q = s => d.querySelector(s), at = (s, a) => { const e = q(s); return e ? norm(e.getAttribute(a)) : ''; };
    const ld = [...d.querySelectorAll('script[type="application/ld+json"]')].flatMap(x => (x.textContent.match(/"@type"\s*:\s*"([^"]+)"/g) || []).map(y => y.replace(/.*"([^"]+)"$/, '$1')));
    const title = norm((q('title') || {}).textContent), b = d.body || d.documentElement;
    const out = { title, desc: at('meta[name="description" i]', 'content'), canon: at('link[rel="canonical" i]', 'href'), robots: at('meta[name="robots" i]', 'content'), ld: [...new Set(ld)] };
    b.querySelectorAll('script,style,template,svg,noscript,iframe,button,select,dialog,[role=dialog],[id*=cookie i],[class*=cookie i],[class*=consent i],[id*=chat-widget i],[class*=chat-widget i],[class*=chat-box i],[class*=chatbot i]').forEach(e => { if (e !== b) e.remove(); });
    b.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,td,th,dt,dd,div,section,article,summary,blockquote,figcaption,br,label,a').forEach(e => e.after(' '));
    const blocks = [], seen = new Set();
    b.querySelectorAll('h1,h2,h3,h4,p,li,td,th,dt,dd,summary,blockquote,figcaption,label,a,span,div').forEach(e => {
      // Chỉ lấy phần chữ nằm ngay trong thẻ hoặc thẻ chữ nhỏ bên trong, tránh đếm trùng khối cha
      if (e.querySelector('h1,h2,h3,h4,p,li,td,dt,dd,div,blockquote,summary')) return;
      const t = norm(e.textContent); if (t.length < 3 || seen.has(t)) return;
      const up = e.parentElement && e.parentElement.closest('h1,h2,h3,h4,p,li,td,th,dt,dd,summary,blockquote,figcaption,label,button,a');
      if (up && !up.querySelector('h1,h2,h3,h4,p,li,td,dt,dd,div,blockquote,summary')) return;
      seen.add(t); blocks.push({ tag: e.tagName.toLowerCase(), t });
    });
    out.text = norm(b.textContent); out.flat = out.text.replace(/\s/g, '').toLowerCase(); out.words = out.text ? out.text.split(' ').length : 0;
    out.blocks = blocks; out.h1 = blocks.filter(x => x.tag === 'h1').map(x => x.t); out.h2 = blocks.filter(x => x.tag === 'h2').map(x => x.t);
    out.links = new Set([...b.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => h && !/^(#|javascript:|mailto:|tel:)/i.test(h))).size;
    out.price = (out.text.match(/\d[\d.,]{2,}\s?(₫|đ\b|vnđ|vnd|usd)|\$\s?\d[\d.,]*/gi) || []).length;
    return out;
  }
  function compare(rawHtml, fullHtml) {
    const a = view(rawHtml), b = fullHtml ? view(fullHtml) : null, wall = rawHtml.length < 60000 && WALL.test(rawHtml) && a.words < 120;
    if (!b) return { a, b, wall, pct: null, miss: [] };
    const src = rawHtml.replace(/\\u([0-9a-f]{4})/gi, (m, x) => String.fromCharCode(parseInt(x, 16))).replace(/\\[nrt"\/]/g, '').replace(/\s/g, '').toLowerCase();
    let all = 0, got = 0; const miss = [];
    b.blocks.forEach(x => { const f = x.t.replace(/\s/g, '').toLowerCase(), n = f.length; all += n; if (a.flat.includes(f)) got += n; else miss.push({ tag: x.tag, t: x.t, data: src.includes(f) }); });
    const ord = { h1: 0, h2: 1, h3: 2, p: 3, td: 4, li: 5 };
    miss.sort((x, y) => (ord[x.tag] === undefined ? 6 : ord[x.tag]) - (ord[y.tag] === undefined ? 6 : ord[y.tag]) || y.t.length - x.t.length);
    return { a, b, wall, pct: all ? Math.floor(got / all * 100) : a.words ? 100 : 0, miss };
  }

  // robots.txt: nhóm khớp tên bot trước, không có thì dùng *; quy tắc dài nhất thắng
  function robots(txt) {
    const G = []; let cur = null, open = false;
    txt.split(/\r?\n/).forEach(l => {
      const m = /^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i.exec(l.replace(/#.*/, '')); if (!m) return; const k = m[1].toLowerCase(), v = m[2];
      if (k === 'user-agent') { if (!open) { G.push(cur = { ua: [], r: [] }); open = true; } cur.ua.push(v.toLowerCase()); }
      else if ((k === 'allow' || k === 'disallow') && cur) { open = false; if (v) cur.r.push([k === 'allow', v]); }
      else if (cur) open = false;
    });
    return (bot, path) => {
      const n = bot.toLowerCase(); let g = G.filter(x => x.ua.includes(n)); const own = g.length > 0; if (!own) g = G.filter(x => x.ua.includes('*'));
      let best = null;
      g.flatMap(x => x.r).forEach(([ok, p]) => { const re = new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$')); if (re.test(path) && (!best || p.length > best.p.length || (p.length === best.p.length && ok))) best = { ok, p }; });
      return { ok: !best || best.ok, rule: best ? (best.ok ? 'Allow: ' : 'Disallow: ') + best.p : '', own };
    };
  }
  root.AIBot = { BOTS, view, compare, robots, WALL };
})(typeof self !== 'undefined' ? self : globalThis);
