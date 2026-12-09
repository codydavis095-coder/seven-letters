import json,random,sys,collections
sys.path.insert(0,'.')
V=json.load(open('v20.json'))
BAN=set(open('ban.txt').read().split())|set(open('ban2.txt').read().split())
W=set(json.load(open('../../words.json')))
THEMES=[]
for l in open('themes.txt'):
    t,ws=l.strip().split('|'); THEMES.append((t,[w for w in ws.split() if w in W and 3<=len(w)<=5]))
ALLTHEME={w for t,ws in THEMES for w in ws}
V=sorted({w for w in V if w not in BAN}|ALLTHEME)
T={'A':["#....",".....",".....",".....","....#"],'B':["....#",".....",".....",".....","#...."],
   'C':["##...","#....",".....","....#","...##"],'D':["...##","....#",".....","#....","##..."],
   'F':["#...#",".....",".....",".....","#...#"]}
def slots(g):
    out=[]
    for r in range(5):
        c=0
        while c<5:
            if g[r][c]=='#': c+=1; continue
            s=c
            while c<5 and g[r][c]!='#': c+=1
            if c-s>=3: out.append(('A',[(r,x) for x in range(s,c)]))
    for c in range(5):
        r=0
        while r<5:
            if g[r][c]=='#': r+=1; continue
            s=r
            while r<5 and g[r][c]!='#': r+=1
            if r-s>=3: out.append(('D',[(x,c) for x in range(s,r)]))
    return out
byLen=collections.defaultdict(list)
for w in V: byLen[len(w)].append(w)
IDX=collections.defaultdict(set)
for w in V:
    for k,c in enumerate(w): IDX[(len(w),k,c)].add(w)
def fill(tk,rng,uses,pre,theme):
    g=T[tk]; S=slots(g); grid={}; words=[None]*len(S)
    def ok(w): return uses[w]<(5 if len(w)==3 else 3)
    lists={}
    for i,s in enumerate(S):
        l=[w for w in byLen[len(s[1])] if ok(w)]; rng.shuffle(l)
        l.sort(key=lambda w:(0 if w in theme else 1)+uses[w]*.4+rng.random()) ; lists[i]=l
    for i,w in pre.items():
        words[i]=w
        for k,p in enumerate(S[i][1]):
            if grid.get(p,w[k])!=w[k]: return None
            grid[p]=w[k]
    nodes=[0]
    rank={i:{w:k for k,w in enumerate(l)} for i,l in lists.items()}
    def cands(i):
        pat=[grid.get(p) for p in S[i][1]]; L=len(pat); R=rank[i]
        sets=sorted([IDX[(L,k,c)] for k,c in enumerate(pat) if c is not None],key=len)
        if not sets: return lists[i]
        base=sets[0].intersection(*sets[1:]) if len(sets)>1 else sets[0]
        return sorted((w for w in base if w in R and w not in words),key=R.get)
    def rec():
        nodes[0]+=1
        if nodes[0]>30000: return False
        op=[i for i in range(len(S)) if words[i] is None]
        if not op: return True
        best=None
        for i in op:
            c=cands(i)
            if not c: return False
            if best is None or len(c)<len(best[1]): best=(i,c)
        i,c=best
        for w in c[:40]:
            saved={p:grid.get(p) for p in S[i][1]}
            for k,p in enumerate(S[i][1]): grid[p]=w[k]
            words[i]=w
            if rec(): return True
            words[i]=None
            for p,v in saved.items():
                if v is None: grid.pop(p,None)
                else: grid[p]=v
        return False
    if not rec(): return None
    return [''.join(grid.get((r,c),'#') if g[r][c]!='#' else '#' for c in range(5)) for r in range(5)]
def make(theme_name,theme,rng,uses):
    for attempt in range(300):
        tk=rng.choice('CDFCDFAB'); S=slots(T[tk])
        acr=[i for i,s in enumerate(S) if s[0]=='A']; dn=[i for i,s in enumerate(S) if s[0]=='D']
        a=rng.randrange(len(S))
        ta=[w for w in theme if len(w)==len(S[a][1]) and uses[w]<3]
        if not ta: continue
        r=fill(tk,rng,uses,{a:rng.choice(ta)},set(theme))
        if not r: continue
        ws=[''.join(r[p[0]][p[1]] for p in s[1]) for s in slots(r)]
        if sum(w.endswith('s') or w.endswith('ed') for w in ws)>3: continue
        tw=[w for w in ws if w in theme]
        if len(tw)<2: continue
        return r,tw
    return None,None
if __name__=='__main__':
    seed=int(sys.argv[1]); names=sys.argv[2].split(','); per=int(sys.argv[3])
    rng=random.Random(seed); uses=collections.Counter()
    for t,ws in THEMES:
        if t not in names: continue
        for k in range(per):
            r,tw=make(t,ws,rng,uses)
            if r:
                for s in slots(r): uses[''.join(r[p[0]][p[1]] for p in s[1])]+=1
                print(json.dumps({'theme':t,'rows':r,'themeWords':tw}),flush=True)
            else: print('FAIL',t,flush=True)
