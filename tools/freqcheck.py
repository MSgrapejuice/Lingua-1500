# Compares the word list with online frequency lists: words in our list that are rare/unknown, and frequent words we lack.
import re,sys,glob,unicodedata
src,freq=sys.argv[1],sys.argv[2]
def toks(s): return re.findall(r"[^\W\d_]+",s.lower())
F={}
for l,f in dict(en='en',es='es',pt='pt_br',it='it').items():
    F[l]={}
    for i,line in enumerate(open(f'{freq}/{f}.txt',encoding='utf8')):
        F[l].setdefault(line.split()[0],i+1)
have={l:set() for l in F}; odd=[]
for fn in sorted(glob.glob(src+'/0*.txt')):
    for line in open(fn,encoding='utf8'):
        line=line.strip()
        if not line or line[0]=='#': continue
        p=line.split('|')
        for l,v in zip(['en','es','pt','it'],p):
            have[l]|=set(toks(v))
            if l=='en': continue
            for alt in v.split('/'):
                for t in toks(alt):
                    r=F[l].get(t)
                    if not r or r>30000: odd.append((l,t,r,p[0]))
                # looks like another language?
                w=toks(alt)[-1]
                r=F[l].get(w,99999)
                for o in ('es','pt','it'):
                    if o!=l and F[o].get(w,99999)*8<r and r>6000: odd.append((l,'LOOKS '+o,w,p[0]))
print('ODD');[print(*o) for o in odd]
stem=lambda w:re.sub(r'(ing|ed|es|s|er|ly|d)$','',w)
hs={stem(w) for w in have['en']}
print('MISSING EN');print(' '.join(w for w,r in F['en'].items() if r<2600 and w not in have['en'] and stem(w) not in hs and len(w)>2))
