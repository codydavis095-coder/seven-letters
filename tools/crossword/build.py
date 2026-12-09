import json,sys,ast
def parse_clues():
    d={}
    for f in sys.argv[2:]:
        for l in open(f):
            if '|' in l: w,c=l.rstrip('\n').split('|',1); d[w]=c
    return d
def analyse(rows):
    sol=[rows[r][c] if rows[r][c]!='#' else None for r in range(5) for c in range(5)]
    op=lambda r,c:0<=r<5 and 0<=c<5 and sol[r*5+c] is not None
    n=0;A={};D={}
    for r in range(5):
        for c in range(5):
            if not op(r,c): continue
            a=not op(r,c-1) and op(r,c+1) and op(r,c+2); d=not op(r-1,c) and op(r+1,c) and op(r+2,c)
            if not(a or d): continue
            n+=1
            if a:
                i=c;w=''
                while op(r,i): w+=sol[r*5+i]; i+=1
                A[n]=w
            if d:
                i=r;w=''
                while op(i,c): w+=sol[i*5+c]; i+=1
                D[n]=w
    return A,D
if __name__=='__main__':
  grids=json.load(open(sys.argv[1]))
  C=parse_clues();out=[];miss=set()
  for g in grids:
      A,D=analyse(g)
      for w in list(A.values())+list(D.values()):
          if w not in C: miss.add(w)
      out.append({'rows':g,'across':{str(k):C.get(v,'?') for k,v in A.items()},'down':{str(k):C.get(v,'?') for k,v in D.items()}})
  if miss: print('MISSING',len(miss),' '.join(sorted(miss)))
  s='[\n'+',\n'.join(json.dumps(p,ensure_ascii=False) for p in out)+'\n]\n'
  open('crosswords.json','w').write(s);print(len(out),'puzzles')
