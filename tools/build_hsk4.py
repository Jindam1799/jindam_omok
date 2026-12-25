"""HSK 4급 짝꿍어휘 단어장(jindam_hsk3.0_dapei_H4)의 data.js → hsk4.js
   python3 tools/build_hsk4.py <단어장 data.js 경로>      (pip install pypinyin)
단어장을 고친 뒤 다시 실행하면 오목 문제도 같이 바뀜. 짝꿍어휘는 병음 띄어쓰기대로 덩어리(/)로 나눔."""
import json, os, re, sys, unicodedata
from pypinyin import pinyin, Style
s = open(sys.argv[1], encoding='utf8').read()
W = [json.loads(l.strip().rstrip(',')) for l in s.splitlines() if l.strip().startswith('{"no"')]
def flat(p):
    return ''.join(c for c in unicodedata.normalize('NFD', p.lower()) if not unicodedata.combining(c) or c == '\u0308').replace('u\u0308', 'v').replace("'", '').replace('’', '')
def reads(c):
    r = {flat(x) for x in pinyin(c, style=Style.TONE, heteronym=True)[0]} | {flat(x) for x in pinyin(c, style=Style.NORMAL, heteronym=True)[0]}
    return r | ({'r'} if c == '儿' else set())
HAN = re.compile(r'[\u3400-\u9fff]')
def split(zh, py):
    toks = [t for t in re.split(r'[\s，,。.！!？?、…—;；:：“”"\-]+', py) if t]
    out, i = [], 0
    for t in toks:
        t = flat(t); st = {(i, 0)}; ends = set()
        while st:
            nx = set()
            for a, b in st:
                if b == len(t): ends.add(a); continue
                if a >= len(zh): continue
                c = zh[a]
                if HAN.match(c):
                    for r in reads(c):
                        if t.startswith(r, b): nx.add((a + 1, b + len(r)))
                elif c.isalnum():
                    if t.startswith(c.lower(), b): nx.add((a + 1, b + 1))
                elif b == 0: nx.add((a + 1, 0))
            st = nx
        if not ends: return None
        e = max(ends)
        while e < len(zh) and not HAN.match(zh[e]) and not zh[e].isalnum(): e += 1
        out.append(zh[i:e]); i = e
    return out if i == len(zh) else None
bad = []; rows = []
for w in W:
    ps = []
    for zh, py, ko in w['pairs']:
        m = re.search(r' ([A-Z]{2,})$', py)          # 뜻 첫 낱말(TV)이 병음 칸에 붙은 것 되돌리기
        if m and m.group(1) not in zh: py, ko = py[:m.start()], m.group(1) + ' ' + ko
        c = split(zh, py)
        if not c: bad.append(f"{w['no']} {zh} {py}"); c = [zh]
        ps.append(['/'.join(c), py, ko])
    rows.append([w['no'], w['word'], w['pinyin'], w['meaning'], ps])
out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'hsk4.js')
with open(out, 'w', encoding='utf8') as f:
    f.write('// HSK 4급 짝꿍어휘 (단어장 jindam_hsk3.0_dapei_H4 의 data.js 에서 tools/build_hsk4.py 로 만듦. 직접 고치지 마세요)\n// © 2026 진담중국어(진심을 담은 중국어). 짝꿍어휘는 진담중국어의 저작물입니다. 무단 복제·배포 금지.\n// [번호, 단어, 병음, 뜻, [[덩어리/덩어리, 병음, 뜻] × 3]]\nconst HSK4 = [\n')
    for r in rows: f.write(json.dumps(r, ensure_ascii=False, separators=(',', ':')) + ',\n')
    f.write('];\n')
print(len(rows), '단어, 나누지 못한 것', len(bad)); print('\n'.join(bad))
