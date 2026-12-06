import sys; sys.path.insert(0,'/tmp/font2')
from lib import *; exec(open('/tmp/font2/spec.py').read())
import potrace
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.t2CharStringPen import T2CharStringPen
def clean(m):
    n,lab,st,_=cv2.connectedComponentsWithStats((m>0).astype(np.uint8))
    if n<=1: return m
    big=1+np.argmax(st[1:,4]); A=st[big,4]; h,w=m.shape; out=np.zeros_like(m)
    for i in range(1,n):
        x,y,bw,bh,a=st[i]
        if i==big or (a>.08*A and x>0 and x+bw<w): out[lab==i]=255
    return out
def crop(m):
    ys,xs=np.nonzero(m); return m[ys.min():ys.max()+1,xs.min():xs.max()+1]
TH=400; RATIO=.13
def stroke(m):
    d=cv2.distanceTransform((m>0).astype(np.uint8),cv2.DIST_L2,5)
    sk=d[d>0]; return 2*np.percentile(sk,90)
def norm(m,h=TH):
    m=crop(m); m=cv2.resize(m,(max(1,int(m.shape[1]*h/m.shape[0])),h),interpolation=cv2.INTER_CUBIC)
    m=((m>127)*255).astype(np.uint8)
    m=cv2.copyMakeBorder(m,40,40,40,40,cv2.BORDER_CONSTANT,value=0)
    tgt=RATIO*TH
    for _ in range(12):
        s=stroke(m)
        if s<tgt*.92: m=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
        elif s>tgt*1.12: m=cv2.erode(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3)))
        else: break
    m=cv2.GaussianBlur(m,(7,7),0); m=((m>127)*255).astype(np.uint8)
    return crop(m)
BM={}
for k,(img,roi,rot,(a,b,c,d)) in SPEC.items():
    m=clean(mask(img,roi,rot)[c:d,a:b])
    if k in "',": BM[k]=('p',crop(m),(a,b,c,d))
    else: BM[k]=('g',norm(m),None)
rng=np.random.default_rng(7)
def brush(polys,w=None,h=TH):
    w=w or int(h*.8); c=np.zeros((h+80,w+80),np.uint8); t=int(RATIO*TH)
    for pl in polys:
        pts=[]
        for (x0,y0),(x1,y1) in zip(pl,pl[1:]):
            for u in np.linspace(0,1,20): pts.append((40+x0+(x1-x0)*u+rng.normal(0,1.2),40+y0+(y1-y0)*u+rng.normal(0,1.2)))
        cv2.polylines(c,[np.int32(pts)],False,255,t,cv2.LINE_AA)
    c=cv2.GaussianBlur(c,(7,7),0); return crop(((c>127)*255).astype(np.uint8))
g=BM['G'][1].copy(); gh,gw=g.shape; bar=brush([[(0,4),(int(gw*.42),0)]],int(gw*.45),10)
bh,bw=bar.shape; y=int(gh*.52); x=int(gw*.5); g[y:y+bh,x:x+bw]|=bar[:gh-y,:gw-x]; BM['G']=('g',g,None)
BM['Z']=('g',brush([[(10,20),(290,8),(20,392),(300,380)]],330),None)
BM['J']=('g',brush([[(60,10),(250,6)],[(170,8),(178,300),(150,370),(90,392),(30,350)]],280),None)
o=BM['O'][1].copy(); h,w=o.shape; t=brush([[(0,0),(int(w*.4),int(h*.35))]],int(w*.45),int(h*.35))
o=cv2.copyMakeBorder(o,0,int(h*.12),0,int(w*.12),cv2.BORDER_CONSTANT,value=0)
y=int(h*.68); x=int(w*.55); th,tw=t.shape; o[y:y+th,x:x+tw]|=t[:o.shape[0]-y,:o.shape[1]-x]
BM['Q']=('q',crop(o),None)
BM['.']=('dot',brush([[(0,0),(3,6)]],10,10),None)
BM['-']=('dash',brush([[(0,6),(180,0)]],190,10),None)
BM['!']=('g',brush([[(20,0),(14,270)],[(14,370),(16,378)]],40),None)
BM['?']=('g',brush([[(10,70),(40,15),(110,0),(175,30),(180,105),(120,160),(95,215),(96,270)],[(95,370),(97,378)]],200),None)
BM[':']=('g',brush([[(10,150),(12,156)],[(10,370),(12,376)]],30),None)
UPM=1000; CAP=680; SB=45
order=['.notdef','space']; cmap={32:'space',160:'space'}; adv={'.notdef':500,'space':280}; cs={}
names={"'":'quotesingle',',':'comma','.':'period','-':'hyphen','!':'exclam',':':'colon','?':'question'}
def trace(bm,scale,base):
    h,w=bm.shape
    path=potrace.Bitmap(~(bm>0)).trace(turdsize=20,alphamax=1.0,opticurve=True,opttolerance=0.3)
    def T(p): return (round(SB+p.x*scale), round(base+(h-p.y)*scale))
    a=int(SB*2+w*scale); pen=T2CharStringPen(a,None)
    for cu in path:
        pen.moveTo(T(cu.start_point))
        for s in cu.segments:
            if s.is_corner: pen.lineTo(T(s.c)); pen.lineTo(T(s.end_point))
            else: pen.curveTo(T(s.c1),T(s.c2),T(s.end_point))
        pen.closePath()
    return pen.getCharString(),a
hdr=SPEC['W'][3][3]-SPEC['W'][3][2]
for k,(kind,bm,box) in BM.items():
    h=bm.shape[0]
    if kind=='g': s=CAP/h; base=0
    if k=='Y': s=(CAP+150)/h; base=-150
    if kind=='q': s=(CAP*1.12)/h; base=-CAP*.12
    if kind=='p':
        s=CAP/hdr*1.0 if k=="'" else CAP/hdr
        s=s*bm.shape[0]/ (box[3]-box[2]) * ( (box[3]-box[2])/bm.shape[0])
        # thicken punctuation to match
        bm=cv2.dilate(bm,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3)))
        base= CAP-h*s if k=="'" else -h*s*.45
    if kind=='dot': s=1.0; base=0
    if k=='.': s=CAP/TH; base=0
    if kind=='dash': s=1.0; base=CAP*.4
    n=names.get(k,k); c,a=trace(bm,s,base); order.append(n); cs[n]=c; adv[n]=a
    cmap[ord(k)]=n
    if k.isalpha(): cmap[ord(k.lower())]=n
cmap[0x2019]='quotesingle'; cmap[0x2018]='quotesingle'
for n in ['.notdef','space']: cs[n]=T2CharStringPen(adv[n],None).getCharString()
fb=FontBuilder(UPM,isTTF=False); fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap)
fb.setupCFF("DavidPrint-Regular",{"FullName":"David Print"},cs,{})
fb.setupHorizontalMetrics({n:(adv[n],0) for n in order})
fb.setupHorizontalHeader(ascent=880,descent=-220)
fb.setupNameTable({"familyName":"David Print","styleName":"Regular","copyright":"Letterforms traced from David Wetherow's hand-printed graphics. Draft; J, Q, Z drawn to match."})
fb.setupOS2(sTypoAscender=880,sTypoDescender=-220,sTypoLineGap=0,usWinAscent=900,usWinDescent=240,sCapHeight=CAP,sxHeight=CAP)
fb.setupPost(); fb.save('/tmp/font2/david-print.otf')
fb.font.flavor='woff2'; fb.font.save('/tmp/font2/david-print.woff2')
print(len(order),sorted(k for k in BM))
