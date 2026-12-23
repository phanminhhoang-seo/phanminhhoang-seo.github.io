importScripts('ip.js?v=1', 'loi.js?v=2');
self.onmessage = async function (ev) {
  const { files, opt, sitemap } = ev.data, warn = [];
  try {
    const A = LogAI.create(opt), total = files.reduce((n, f) => n + f.size, 0) || 1;
    let done = 0, tick = 0;
    for (const f of files) {
      const h = new Uint8Array(await f.slice(0, 4).arrayBuffer());
      if (h[0] === 0x50 && h[1] === 0x4b) { warn.push(f.name + ' là file ZIP, hãy giải nén rồi thả file log bên trong.'); done += f.size; continue; }
      const base = done;
      let st = f.stream().pipeThrough(new TransformStream({ transform(c, k) { done += c.byteLength; if (Date.now() - tick > 120) { tick = Date.now(); postMessage({ p: done / total }); } k.enqueue(c); } }));
      if (h[0] === 0x1f && h[1] === 0x8b) st = st.pipeThrough(new DecompressionStream('gzip'));
      const rd = st.pipeThrough(new TextDecoderStream()).getReader(), read = LogAI.lineReader();
      let rest = '', first = true, whole = false;
      try {
        for (;;) {
          const { value, done: end } = await rd.read(); if (end) break;
          rest += value;
          if (first) { first = false; whole = /^\s*[[{]\s*\r?\n/.test(rest); }
          if (whole) continue;
          const a = rest.split('\n'); rest = a.pop();
          for (const l of a) if (l.length > 1) A.add(read(l.endsWith('\r') ? l.slice(0, -1) : l));
        }
      } catch (e) { warn.push(f.name + ' đọc dở giữa chừng, số liệu có thể thiếu phần cuối.'); }
      if (whole) {
        try { let o = JSON.parse(rest); if (!Array.isArray(o)) o = Object.values(o).find(Array.isArray) || [o]; const r = LogAI.lineReader(); o.forEach(x => A.add(r(JSON.stringify(x)))); }
        catch (e) { warn.push(f.name + ' không phải JSON hợp lệ.'); }
      } else if (rest.trim()) A.add(read(rest));
      done = base + f.size;
    }
    postMessage({ r: A.finish(sitemap), warn });
  } catch (e) { postMessage({ err: String(e && e.message || e) }); }
};
