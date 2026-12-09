import json,random,sys,collections
V=json.load(open(sys.argv[1]))
BAN=set(open('ban.txt').read().split()) if __import__('os').path.exists('ban.txt') else set()
V=[w for w in V if w not in BAN]
T={'A':["#....",".....",".....",".....","....#"],
   'B':["....#",".....",".....",".....","#...."],
   'C':["##...","#....",".....","....#","...##"],
   'D':["...##","....#",".....","#....","##..."],
   'F':["#...#",".....",".....",".....","#...#"],
   'E':[".....",".....",".....",".....","....."]}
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
def fill(tk,rng,uses,cap):
    g=T[tk]; S=slots(g); grid={}
    words=[None]*len(S)
    lists={i:[w for w in byLen[len(s[1])] if uses[w]<cap] for i,s in enumerate(S)}
    for l in lists.values():
        rng.shuffle(l); l.sort(key=lambda w:uses[w]+rng.random()*1.5)
    nodes=[0]
    def cands(i):
        pat=[grid.get(p) for p in S[i][1]]
        L=len(pat); sets=[IDX[(L,k,c)] for k,c in enumerate(pat) if c is not None]
        if not sets: return [w for w in lists[i] if w not in words]
        sets.sort(key=len); base=sets[0]
        return [w for w in lists[i] if w in base and all(w in s for s in sets[1:]) and w not in words] if len(base)>len(lists[i])//4 else [w for w in base if uses[w]<cap and w not in words and all(w in s for s in sets[1:])]
    def rec():
        nodes[0]+=1
        if nodes[0]>4000: return False
        open_=[i for i in range(len(S)) if words[i] is None]
        if not open_: return True
        best=None
        for i in open_:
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
    rows=[''.join(grid.get((r,c),'#') if g[r][c]!='#' else '#' for c in range(5)) for r in range(5)]
    return rows
if __name__=='__main__':
    n=int(sys.argv[2]); seed=int(sys.argv[3]); rng=random.Random(seed); CAP=int(sys.argv[4]) if len(sys.argv)>4 else 2
    uses=collections.Counter(json.load(open('seeduse.json'))) if __import__('os').path.exists('seeduse.json') else collections.Counter(); out=[]; keys='ABCDF'
    tries=0
    while len(out)<n and tries<5000:
        tries+=1
        tk=keys[len(out)%len(keys)] if rng.random()<.9 else rng.choice(keys)
        r=fill(tk,rng,uses,CAP)
        if not r: continue
        ws=[''.join(r[p[0]][p[1]] for p in s[1]) for s in slots(r)]
        if sum(w.endswith('s') or w.endswith('ed') for w in ws)>3: continue
        print(len(out),tk,r,flush=True)
        for w in ws: uses[w]+=1
        out.append(r)
    json.dump(out,open('grids.json','w'))
    print(len(out),'grids',tries,'tries',len(uses),'distinct words')
