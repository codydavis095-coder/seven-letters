import json,glob,collections,random
import gen
TH=dict(gen.THEMES)
C=collections.defaultdict(list)
for f in sorted(glob.glob('old/*.jsonl')+glob.glob('out*.jsonl')):
    for l in open(f):
        if l.startswith('{'):
            o=json.loads(l)
            if o['theme'] in TH and o['rows'] not in C[o['theme']]: C[o['theme']].append(o['rows'])
def words(g): return [''.join(g[p[0]][p[1]] for p in s[1]) for s in gen.slots(g)]
want={t:3 for t in TH}; want['Bakery']=2; want['In the garden']=2; want['Winter fun']=4; want['Under the sea']=4
use=collections.Counter(); pick=collections.defaultdict(list)
cap=lambda w:6 if len(w)==3 else 4
for rnd in range(8):
    if rnd==4: cap=lambda w:8 if len(w)==3 else 5
    for t in TH:
        if len(pick[t])>=want[t]: continue
        best=None
        for g in C[t]:
            if g in pick[t]: continue
            ws=words(g)
            if any(use[w]>=cap(w) for w in ws): continue
            tw=sum(w in TH[t] for w in ws)
            sc=-tw*2+sum(use[w] for w in ws)*.7
            if best is None or sc<best[0]: best=(sc,g)
        if best: pick[t].append(best[1]); use.update(words(best[1]))
print({t:len(pick[t]) for t in TH if len(pick[t])<want[t]})
order=list(TH); random.Random(42).shuffle(order)
out=[]
for rnd in range(4):
    for t in order:
        if len(pick[t])>rnd:
            g=pick[t][rnd]; out.append({'theme':t,'rows':g,'themed':[w for w in words(g) if w in TH[t]]})
json.dump(out,open('themed.json','w'))
print(len(out),'puzzles',len(use),'distinct words')

