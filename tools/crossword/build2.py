import json,collections,sys
sys.path.insert(0,'.')
from build import analyse
G={}
for f in ['clues_general.txt']:
    for l in open(f):
        if '|' in l: w,c=l.rstrip('\n').split('|',1); G[w]=c.split('||')
TC={}
for l in open('clues_themed.txt'):
    if l.count('|')>=2: t,w,c=l.rstrip('\n').split('|',2); TC[(t,w)]=c
old=json.load(open('../../crosswords.json'))
themed=json.load(open('themed.json'))
seen=collections.Counter(); out=[old[0]]; miss=set()
for p in themed:
    A,D=analyse(p['rows']); pz={'theme':p['theme'],'themed':p['themed'],'rows':p['rows'],'across':{},'down':{}}
    for key,M in (('across',A),('down',D)):
        for n,w in M.items():
            if w in p['themed'] and (p['theme'],w) in TC: c=TC[(p['theme'],w)]
            elif w in G: alts=G[w]; c=alts[seen[w]%len(alts)]; seen[w]+=1
            else: miss.add(w); c='?'
            pz[key][str(n)]=c
    out.append(pz)
if miss: print('MISSING',sorted(miss))
open('crosswords.json','w').write('[\n'+',\n'.join(json.dumps(p,ensure_ascii=False) for p in out)+'\n]\n')
print(len(out))
