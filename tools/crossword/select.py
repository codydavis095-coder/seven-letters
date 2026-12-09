import ast,json,glob,collections,random,sys
from build import analyse
C=set()
for f in glob.glob('c*.txt'):
    for l in open(f):
        if '|' in l: C.add(l.split('|')[0])
G=[]
for f in ['fill_first.log']+sorted(glob.glob('pool_*.log')):
    for l in open(f):
        if l[0].isdigit() and '[' in l:
            g=ast.literal_eval(l.split(' ',2)[2])
            if g not in G: G.append(g)
def words(g):
    A,D=analyse(g); return list(A.values())+list(D.values())
N=int(sys.argv[1]); CAP=3
first=[ast.literal_eval(l.split(' ',2)[2]) for l in open('fill_first.log') if l[0].isdigit() and '[' in l]
use=collections.Counter(); sel=[]
for g in first:  # keep the first batch (already clued) in order
    if all(use[w]<(CAP+2 if len(w)==3 else CAP) for w in words(g)): sel.append(g); use.update(words(g))
rest=[g for g in G if g not in sel]; random.Random(5).shuffle(rest)
while len(sel)<N:
    best=None
    for g in rest:
        ws=words(g)
        if any(use[w]>=(CAP+2 if len(w)==3 else CAP) for w in ws): continue
        sc=sum(w not in C for w in ws)+0.5*sum(use[w]>0 for w in ws)
        if best is None or sc<best[0]: best=(sc,g)
    if not best: break
    sel.append(best[1]); rest.remove(best[1]); use.update(words(best[1]))
json.dump(sel,open('selected.json','w'))
need=sorted({w for g in sel for w in words(g) if w not in C})
print(len(sel),'selected of',len(G),'| distinct',len(use),'| need clues',len(need))
print(' '.join(need))
