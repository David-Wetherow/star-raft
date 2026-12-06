import numpy as np, cv2
from PIL import Image
_c={}
def load(p):
    if p not in _c: _c[p]=np.array(Image.open(p).convert('RGB'))
    return _c[p]
def mask(p,box,rot=0):
    im=load(p); x0,y0,x1,y1=box
    roi=im[y0:y1,x0:x1]
    hsv=cv2.cvtColor(roi,cv2.COLOR_RGB2HSV).astype(int)
    h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
    m=((v<130)|(s>100))
    m&=~((h>=120)&(h<=165)&(v>100))   # purple guide lines
    m&=~((h>=18)&(h<=35)&(s>60)&(v>150))  # yellow lines
    m=m.astype(np.uint8)*255
    if rot:
        M=cv2.getRotationMatrix2D((m.shape[1]/2,m.shape[0]/2),rot,1)
        m=cv2.warpAffine(m,M,(m.shape[1],m.shape[0]))
        m=(m>127).astype(np.uint8)*255
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
    return m
def groups(m,minarea=120):
    n,lab,st,_=cv2.connectedComponentsWithStats((m>0).astype(np.uint8))
    bs=sorted([st[i] for i in range(1,n) if st[i][4]>minarea],key=lambda b:b[0])
    g=[]
    for b in bs:
        if g and b[0]<g[-1][1]-4: g[-1]=[g[-1][0],max(g[-1][1],b[0]+b[2]),min(g[-1][2],b[1]),max(g[-1][3],b[1]+b[3])]
        else: g.append([b[0],b[0]+b[2],b[1],b[1]+b[3]])
    return [tuple(int(v) for v in x) for x in g]
