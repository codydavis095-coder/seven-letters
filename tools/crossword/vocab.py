import glob,re,json,sys
F='/tmp/scowl/scowl-2020.12.07/final/'
W=set(json.load(open('/home/claude/seven-letters/words.json')))
def lvl(maxl):
    s=set()
    for k in ('english-words','american-words'):
        for f in glob.glob(F+k+'.*'):
            if int(f.rsplit('.',1)[1])<=maxl:
                for line in open(f,encoding='latin-1'):
                    w=line.strip()
                    if re.fullmatch(r'[a-z]{3,5}',w) and w in W: s.add(w)
    return s
for l in (10,20,35):
    s=lvl(l); print(l,{n:sum(len(w)==n for w in s) for n in (3,4,5)})
json.dump(sorted(lvl(20)),open('v20.json','w'));json.dump(sorted(lvl(35)),open('v35.json','w'))
