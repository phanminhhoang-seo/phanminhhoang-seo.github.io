"""27 diem audit ky thuat GEO cho website tinh. Cach chay: python3 audit-geo.py <thu-muc-website> <ten-mien>
Nhom: SEO nen (12), Bot AI doc duoc (4), Doan noi dung (5), Thuc the va du kien (6)"""
import re, glob, os, json, sys, collections
from bs4 import BeautifulSoup
R, H = sys.argv[1].rstrip('/'), sys.argv[2].rstrip('/')
META = lambda s, v: re.search(r'<meta name="robots" content="[^"]*' + v, s)
P = {}
for f in sorted(glob.glob(R + '/**/*.html', recursive=True)):
    u = '/' + os.path.relpath(f, R); u = u[:-10] if u.endswith('index.html') else u
    s = open(f, encoding='utf8', errors='ignore').read()
    if u.startswith(('/demo', '/truoc')) or re.search(r'<meta http-equiv="refresh"', s) or META(s, 'noindex') or '<html' not in s: continue
    P[u] = (s, BeautifulSoup(s, 'lxml'))
KQ = []
def chk(nhom, ten, loi):
    KQ.append((nhom, ten, len(loi))); print(f'{len(KQ):2}. [{nhom}] {ten}: {len(loi)} loi', loi[:8] if loi else '')
def q(d, **k): e = d.find('meta', attrs=k); return e.get('content', '') if e else ''
rel = lambda h: h.replace(H, '')
# chuan bi
sm = [rel(x) for x in re.findall(r'<loc>([^<]+)</loc>', open(R + '/sitemap.xml').read()) if not re.search(r'\.(webp|png|jpg)$', x)]
inl, gay = collections.Counter(), set()
for u, (s, d) in P.items():
    ra = set()
    for a in d.find_all('a', href=True):
        h = rel(a['href'])
        if not h.startswith('/'): continue
        p, _, an = h.partition('#'); p = p.split('?')[0]; ra.add(p)
        if not os.path.exists(R + p + ('index.html' if p.endswith('/') else '')): gay.add((u, p))
        elif an and p in P and not P[p][1].find(id=an): gay.add((u, h))
    for p in ra - {u}: inl[p] += 1
def than(d):
    m = BeautifulSoup(str(d.find('main') or d.body), 'lxml'); [t.decompose() for t in m.select('script,style,nav,form')]; return m
B = {u: than(d) for u, (s, d) in P.items()}
W = lambda e: len(e.get_text(' ').split())
blog = [u for u in P if re.match(r'/(en/)?blog/.+', u)]
JL, JE = {}, []
for u, (s, d) in P.items():
    JL[u] = []
    for x in d.find_all('script', type='application/ld+json'):
        try: JL[u].append(json.loads(x.string))
        except Exception: JE.append(u)
J = {u: json.dumps(JL[u], ensure_ascii=False) for u in P}
# 1. SEO nen
N = 'SEO nen'; tt = collections.Counter(d.title.string for s, d in P.values() if d.title)
hf = {u: [rel(a['href']) for a in d.find_all('link', rel='alternate', hreflang=True)] for u, (s, d) in P.items()}
chk(N, 'Trang khong co trong sitemap', [u for u in P if u not in sm])
chk(N, 'Sitemap chua URL khong duoc index', [u for u in sm if u not in P])
chk(N, 'Canonical khong tro ve chinh no', [u for u, (s, d) in P.items() if not d.find('link', rel='canonical') or d.find('link', rel='canonical')['href'] != H + u])
chk(N, 'Link noi bo hoac anchor gay', sorted(gay))
chk(N, 'Trang co duoi 2 trang khac tro toi', [u for u in P if inl[u] < 2])
chk(N, 'Title trung nhau', [u for u, (s, d) in P.items() if d.title and tt[d.title.string] > 1])
chk(N, 'Title dai hon 65 ky tu', [u for u, (s, d) in P.items() if d.title and len(d.title.string) > 65])
chk(N, 'Meta description thieu hoac dai hon 160 ky tu', [u for u, (s, d) in P.items() if not 50 <= len(q(d, name='description')) <= 160])
chk(N, 'Khong co dung mot H1', [u for u, (s, d) in P.items() if len(d.find_all('h1')) != 1])
chk(N, 'Anh thieu thuoc tinh alt', [u for u, b in B.items() for i in b.find_all('img') if i.get('alt') is None])
chk(N, 'hreflang khong tro nguoc lai', [(u, h) for u in P for h in hf[u] if h in P and u not in hf[h]])
chk(N, 'hreflang tro toi trang khong ton tai', [(u, h) for u in P for h in hf[u] if h not in P])
# 2. Bot AI
N = 'Bot AI doc duoc'; rb = open(R + '/robots.txt').read()
chk(N, 'Bot tim kiem AI bi chan hoac khong khai bao', [b for b in ('OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot') if b not in rb or re.search(b + r'(?:\nUser-agent:[^\n]+)*\nDisallow: /', rb)])
chk(N, 'HTML goc duoi 150 tu khi chua chay JavaScript', [(u, W(b)) for u, b in B.items() if W(b) < 150])
chk(N, 'HTML nang hon 1 MB', [u for u, (s, d) in P.items() if len(s.encode()) > 1e6])
ll = open(R + '/llms.txt').read(); chk(N, 'Bai viet, dich vu thieu trong llms.txt', [u for u in P if re.match(r'/(en/)?(blog|dich-vu|services)/.+', u) and H + u + ')' not in ll])
# 3. Doan noi dung
N = 'Doan noi dung'
def muc(u):
    for h in B[u].find_all('h2'):
        n, h3 = 0, False
        for e in h.find_all_next():
            if e.name == 'h2': break
            if e.name == 'h3': h3 = True
            if e.name in ('p', 'li', 'td', 'dd') and not e.find_parent(['li', 'td', 'p', 'dd']): n += W(e)
        yield h.get_text(' ', strip=True), n, h3
chk(N, 'Muc H2 dai hon 400 tu ma khong co H3', [(u, h, n) for u in blog for h, n, h3 in muc(u) if n > 400 and not h3])
chk(N, 'Bai viet khong co doan tra loi mo dau', [u for u in blog if not B[u].select_one('.lead')])
chk(N, 'Doan mo dau dai hon 80 tu', [(u, W(B[u].select_one('.lead'))) for u in blog if B[u].select_one('.lead') and W(B[u].select_one('.lead')) > 80])
chk(N, 'Doan van dai hon 120 tu', [(u, W(p)) for u, b in B.items() for p in b.find_all('p') if W(p) > 120])
chk(N, 'Bang khong co tieu de cot', [u for u, b in B.items() for t in b.find_all('table') if not t.find('th')])
# 4. Thuc the va du kien
N = 'Thuc the va du kien'
ngay = lambda u: (re.search(r'"datePublished": "(\d{4}-\d\d-\d\d)', J[u]) or [None, None])[1]
hien = lambda u: (P[u][1].find('time') or {}).get('datetime')
nen = lambda t: re.sub(r'\s+', '', re.sub('<[^>]+>', '', t))
def faq(u):
    t = nen(B[u].get_text('')); return [x['name'] for o in JL[u] if o.get('@type') == 'FAQPage' for x in o['mainEntity'] if nen(x['name']) not in t or nen(x['acceptedAnswer']['text']) not in t]
chk(N, 'JSON-LD sai cu phap', JE)
chk(N, 'Trang khong co JSON-LD', [u for u in P if not JL[u]])
chk(N, 'Bai viet khong noi voi ma dinh danh tac gia', [u for u in blog if f'"@id": "{H}/#person"' not in J[u]])
chk(N, 'Ngay trong schema lech ngay hien thi', [(u, ngay(u), hien(u)) for u in blog if ngay(u) != hien(u)])
chk(N, 'Ngay trong the meta lech schema', [(u, q(P[u][1], property='article:published_time')[:10], ngay(u)) for u in blog if q(P[u][1], property='article:published_time')[:10] != ngay(u)])
chk(N, 'FAQ trong schema khong khop chu tren trang', [(u, faq(u)) for u in P if faq(u)])
print('\nTrang:', len(P), '| diem dat:', sum(n == 0 for *_, n in KQ), '/', len(KQ), '| tong loi:', sum(n for *_, n in KQ))
