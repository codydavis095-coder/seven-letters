"""Rebuild words.json from SCOWL (http://wordlist.aspell.net/).

Usage:
  curl -L -o scowl.tar.gz https://downloads.sourceforge.net/wordlist/scowl-2020.12.07.tar.gz
  tar xzf scowl.tar.gz
  python3 tools/build_words.py scowl-2020.12.07/final

Takes SCOWL size 60 (english + american words), keeps a-z words of 3 to 7
letters, and drops slurs, vulgar words and odd abbreviations (lists below).
Fails if any puzzle word would go missing. See WORDLIST-LICENSE.md.
"""
import sys,os,json,re,glob
F=sys.argv[1].rstrip('/')+'/'
def lvl(maxl,kinds=('english-words','american-words')):
    s=set()
    for k in kinds:
        for f in glob.glob(F+k+'.*'):
            if int(f.rsplit('.',1)[1])<=maxl:
                for line in open(f,encoding='latin-1'):
                    w=line.strip()
                    if re.fullmatch(r'[a-z]{3,7}',w): s.add(w)
    return s
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')+'/'
P=json.load(open(R+'puzzles.json'))
# Offensive / vulgar roots: any word starting with these is dropped.
ROOTS='''fuck shit cunt bitch bastard whore slut nigg nigga faggot fagot dyke kike chink gook spic wetback
cock dick pussy prick piss twat wank boob tits porn rapist retard tranny coon dago wop wog yid
negro honky gyp spaz skank jizz dildo poof gaylord bollock bugger hooker hussy pimp crap
'''.split()
EXACT=set('''ass asses fag fags tit tit rape raped rapes raping horny sexy anal anus arse arses
damn damned damns dammit nazi nazis homo homos queer queers lesbo dong dongs puss poop poops turd turds
spunk shag shags shagged bonk bonks bonked boner boners penis vagina vulva semen sperm scrotum testes
nude nudes nudity orgy orgasm erotic slutty heroin cocaine meth crackhead jap japs paki pakis
gypped gyps redskin squaw spade spades darkie darky beaner chinks gringo gringos honkie mick micks
hymie kraut krauts limey limeys  pommy pommie wigger pikey gippo coolie coolies
moron morons idiot idiots spastic cretin cretins mongol
bum bums bummed fart farts farted farting puke puked pukes barf
whitey whiteys bimbo bimbos gimp gimped gimping gimps gimpy sexpot sexpots sexting harlot harlots
'''.split())
# keep common-but-harmless words that the root filter would catch
ALLOW=set('''cocky cockle cockles cockpit cockpits cocktail cockatoo cockney cockade cockerel cocking cocked cocks cockier cockily
dickens dicker dickers dickey dickeys dickie pussycat prickle prickly prickles prickled pissoir
cockcrow peacock peacocks hancock shuttlecock coonskin cooncan raccoon cocoon cocoons tycoon tycoons
spice spices spicy spicier spiced spicing spick spicule crappie crappies crapper
mickle wopper spaded spadeful crape crapes gypsum spade spades spicily pimple pimples pimpled pimply pricked
'''.split())
ODD=set('''brr cis ssh mkay pwn pwned pwning pwns nth hes mes mys oms tho yer uni unis vac xis erst fer sim meg hoc pas pis
rems scotchs sangs nus ops ids ifs ins ens ems dos hos nae och oik guv mam meh duh shh hmm ugh pah bah nah yep yup ooh oho
eek aah aha huh yuk yow moi ecu deb dob til tum bap
'''.split())
def bad(w):
    if w in ALLOW: return False
    if w in EXACT: return True
    return any(w.startswith(r) for r in ROOTS)
s60=lvl(60)
words=sorted(w for w in s60 if not bad(w) and w not in ODD)
ws=set(words)
missingP=[p for p in P if p not in ws]
assert not missingP, missingP

def dump(lst,f): open(f,'w').write('[\n'+',\n'.join(json.dumps(x) for x in lst)+'\n]\n')
dump(words,R+'words.json')
print(len(words),'words written to words.json')
