"""Thu nghiem BM25 tieng Viet tren website phanminhhoang-seo.github.io
Cach chay: python3 thu-nghiem.py <thu-muc-website> cau-hoi.csv"""
import sys, re, csv, math, glob, os, unicodedata, collections
from bs4 import BeautifulSoup
root, qfile = sys.argv[1], sys.argv[2]
K1, B, MAXW = 1.2, 0.75, 180

# --- 1. Tach trang thanh doan theo H2/H3, toi da 180 tu ---
def pages():
    for f in sorted(glob.glob(root + '/**/index.html', recursive=True)):
        u = '/' + os.path.relpath(f, root)[:-10]
        if re.match(r'/(en|zh|ru|demo|nghien-cuu|nlp_pipeline)/', u) or u in ('/blog/', '/hoc-seo/', '/cong-cu/', '/dich-vu/'): continue
        s = open(f, encoding='utf8').read()
        if re.search(r'<meta http-equiv="refresh"|<meta name="robots" content="[^"]*noindex', s): continue
        yield u, BeautifulSoup(s, 'lxml')
def chunks():
    for u, d in pages():
        m = d.find('main')
        if not m: continue
        for t in m.select('nav,script,style,form,.toc,.post-foot'): t.decompose()
        title = m.find('h1').get_text(' ', strip=True) if m.find('h1') else ''
        head, buf, out = '', [], []
        def flush():
            w = ' '.join(buf).split()
            for i in range(0, len(w), MAXW):
                if len(w[i:i+MAXW]) >= 12: out.append((u, title, head, ' '.join(w[i:i+MAXW])))
            buf.clear()
        for e in m.find_all(['h2','h3','p','li','td','th','dt','dd','summary','figcaption','span']):
            if e.name in ('h2','h3'): flush(); head = e.get_text(' ', strip=True); continue
            if e.name == 'span' and e.parent.name != 'li': continue
            if e.find_parent(['p','td','th','dd','li','summary','figcaption']) and e.name != 'span': continue
            if e.name == 'li' and e.find('span', recursive=False): buf.append(e.find('b').get_text(' ') if e.find('b') else ''); continue
            buf.append(e.get_text(' ', strip=True))
        flush(); yield from out

# --- 2. Cac kieu go ---
TONE = '\u0300\u0301\u0303\u0309\u0323'
def kieu(s, cu):
    """Doi vi tri dau thanh o oa, oe, uy: cu=True -> khóa, cu=False -> khoá"""
    def f(m):
        w = unicodedata.normalize('NFD', m.group(0)); t = [c for c in w if c in TONE]
        if not t: return m.group(0)
        b = unicodedata.normalize('NFC', ''.join(c for c in w if c not in TONE))
        g = re.fullmatch(r'(.*?)(oa|oe|uy)', b, re.I)
        if not g or (g.group(1).lower() == 'q'): return m.group(0)
        i = len(g.group(1)) + (0 if cu else 1)
        return unicodedata.normalize('NFC', b[:i+1] + t[0] + b[i+1:])
    return re.sub(r'\w+', f, unicodedata.normalize('NFC', s))
def khong_dau(s):
    s = unicodedata.normalize('NFD', s); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return s.replace('đ', 'd').replace('Đ', 'D')
def tok(s): return re.findall(r'\w+(?:\.\w+)*', unicodedata.normalize('NFC', s).lower())

# --- 3. BM25 ---
class BM25:
    def __init__(s, docs):
        s.tf = [collections.Counter(d) for d in docs]; s.n = [len(d) for d in docs]; s.avg = sum(s.n)/len(docs)
        df = collections.Counter(w for t in s.tf for w in t); N = len(docs)
        s.idf = {w: math.log(1 + (N-c+.5)/(c+.5)) for w, c in df.items()}
    def rank(s, q):
        sc = [sum(s.idf.get(w,0)*t[w]*(K1+1)/(t[w]+K1*(1-B+B*n/s.avg)) for w in q if w in t) for t, n in zip(s.tf, s.n)]
        return sorted(range(len(sc)), key=lambda i: -sc[i]), sc

C = list(chunks()); Q = list(csv.DictReader(open(qfile, encoding='utf8')))
print('trang', len({c[0] for c in C}), 'doan', len(C), 'cau hoi', len(Q))
txt = ' '.join(' '.join(c[1:]) for c in C)
def run(doc, qf, full=True):
    ix = BM25([tok(doc(' '.join(c[1:]) if full else c[3])) for c in C]); r = []
    for q in Q:
        ok = set(q['trang_dung'].split('|')); o, sc = ix.rank(tok(qf(q['cau_hoi']))); seen = []
        for i in o:
            if sc[i] <= 0: break
            if C[i][0] not in seen: seen.append(C[i][0])
        r.append(next((k+1 for k, u in enumerate(seen) if u in ok), 0)); q['_top'] = seen[:3]
    return r
def show(n, r): print(f"{n:44} dung o hang 1: {sum(x==1 for x in r):2}/30 | top 3: {sum(0<x<=3 for x in r):2}/30 | MRR {sum(1/x for x in r if x)/len(r):.3f}")
idt = lambda s: s
cases = {
 'A. go kieu moi (khoá), website giu nguyen': (idt, lambda s: kieu(s, False), True),
 'B. go kieu cu (khóa), website giu nguyen': (idt, lambda s: kieu(s, True), True),
 'C. go khong dau, website giu nguyen': (idt, khong_dau, True),
 'D. go kieu cu, chuan hoa ca hai': (lambda s: kieu(s, False), lambda s: kieu(s, False), True),
 'E. go khong dau, bo dau ca hai': (khong_dau, khong_dau, True),
 'F. nhu A nhung bo tieu de khoi doan': (idt, lambda s: kieu(s, False), False)}
res = {}
for n, a in cases.items():
    res[n] = run(*a); show(n, res[n])
    if n[0] == 'A': tops = [q['_top'] for q in Q]
    if n[0] == 'C': topc = [q['_top'] for q in Q]
w = csv.writer(open('ket-qua.csv', 'w', encoding='utf8', newline=''))
w.writerow(['id','cau_hoi','trang_dung'] + ['hang_' + n[0] for n in cases] + ['trang_hang_1_A','trang_hang_1_C'])
for i, q in enumerate(Q): w.writerow([q['id'], q['cau_hoi'], q['trang_dung']] + [res[n][i] for n in cases] + [tops[i][0] if tops[i] else '', topc[i][0] if topc[i] else ''])
low = txt.lower(); print('"khoá"', len(re.findall(r'\bkhoá\b', low)), '"khóa"', len(re.findall(r'\bkhóa\b', low)))
ch = [q['id'] for q in Q if kieu(q['cau_hoi'], True) != kieu(q['cau_hoi'], False)]; print('cau co tu doi kieu dau:', ch)
