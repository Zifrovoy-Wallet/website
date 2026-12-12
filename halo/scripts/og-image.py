"""Usage: python3 halo/scripts/og-image.py <zifrovoy-mobile checkout> halo/public/og.png  (needs Pillow)

Zifra share card (1200x630) in the Print design: graphite ground, the Tide
two-plate print rising from the right, the white 36-dot mark, Inter type."""
import math, re, sys, os
from PIL import Image, ImageDraw, ImageFont
MOB = sys.argv[1]; OUT = sys.argv[2]
src = open(f'{MOB}/src/components/sarab/core/print-mark.ts').read()
dots_src = src[src.index('export const MARK_DOTS'):]
DOTS = [(float(x), float(y)) for c in ['nw','se','ne','sw'] for x, y in re.findall(r'\[([\d.]+), ([\d.]+)\]', re.search(c + r': \[([\s\S]*?)\n  \],', dots_src).group(1))]
CROSS = re.search(r'MARK_CROSS =\s*"([^"]+)"', src).group(1)
F = f'{MOB}/src/assets/fonts/print'
GROUND=(0x0F,0x10,0x13); TEXT1=(0xF4,0xF5,0xF7); TEXT2=(0xAB,0xAF,0xBA); TEXT3=(0x73,0x78,0x88)
BLUE=(0x00,0x3B,0xFF); AQUA=(0x3F,0xD0,0xE8)
W,H,SS = 1200,630,3
def bez(p0,p1,p2,p3,n=24):
    return [(((1-t)**3)*p0[0]+3*((1-t)**2)*t*p1[0]+3*(1-t)*t*t*p2[0]+t**3*p3[0],((1-t)**3)*p0[1]+3*((1-t)**2)*t*p1[1]+3*(1-t)*t*t*p2[1]+t**3*p3[1]) for t in [i/n for i in range(1,n+1)]]
def path_pts(d):
    toks=re.findall(r'[MHVCLZ]|-?[\d.]+',d); i=0; pts=[]; cur=(0,0); cmd=None
    while i<len(toks):
        if re.match(r'[A-Z]',toks[i]): cmd=toks[i]; i+=1
        if cmd=='M': cur=(float(toks[i]),float(toks[i+1])); i+=2; pts.append(cur); cmd='L'
        elif cmd=='L': cur=(float(toks[i]),float(toks[i+1])); i+=2; pts.append(cur)
        elif cmd=='H': cur=(float(toks[i]),cur[1]); i+=1; pts.append(cur)
        elif cmd=='V': cur=(cur[0],float(toks[i])); i+=1; pts.append(cur)
        elif cmd=='C':
            c=[float(x) for x in toks[i:i+6]]; i+=6; pts+=bez(cur,(c[0],c[1]),(c[2],c[3]),(c[4],c[5])); cur=(c[4],c[5])
        elif cmd=='Z': cmd=None
    return pts
def smooth(a,b,x):
    t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
def rA(p,t): return 0.445*p*math.sqrt(max(0,min(1.85,t)))
def rB(p,t,tA): return min(0.26*p*math.sqrt(max(0,min(0.9,t))), 0.7*p-rA(p,tA))
img=Image.new('RGB',(W*SS,H*SS),GROUND); dr=ImageDraw.Draw(img)
# the print: plate A Blue on the nodes, plate B Aqua at the cell centres, tone by L1 distance from a core right of centre
p=13; k=p/math.sqrt(2); cx,cy,R = 985,315,375
mark=230; mx,my = cx-mark/2, cy-mark/2
# the mark's own L1 reach from its centre, so the clearing follows the print's 45 deg lines
reach=max(abs(mx+x*mark/148-cx)+abs(my+y*mark/148-cy) for x,y in DOTS)+6.076*mark/148
c0,c1=reach+18,reach+70
for a in range(-2,int(W/k)+3):
    for b in range(-2,int(H/k)+3):
        x,y=a*k,b*k; B=(a+b)%2==1
        L=abs(x-cx)+abs(y-cy)
        if L<c0: continue
        d=L/R
        if d>=1: continue
        tA=0.8*(1-d)*smooth(c0,c1,L)
        if B:
            t=0.7*smooth(0.42,0.58,d)*(1-smooth(0.88,1,d))*smooth(c0,c1,L); r=rB(p,t,tA); col=AQUA
        else:
            t=tA; r=rA(p,t); col=BLUE
        if t<0.03 or r<0.4: continue
        X,Y,Rr=x*SS,y*SS,r*SS; dr.ellipse([X-Rr,Y-Rr,X+Rr,Y+Rr],fill=col)
def draw_mark(ox,oy,size,col):
    sc=size/148
    for x,y in DOTS:
        X,Y,Rr=(ox+x*sc)*SS,(oy+y*sc)*SS,6.076*sc*SS; dr.ellipse([X-Rr,Y-Rr,X+Rr,Y+Rr],fill=col)
    dr.polygon([((ox+x*sc)*SS,(oy+y*sc)*SS) for x,y in path_pts(CROSS)],fill=col)
draw_mark(mx,my,mark,TEXT1)
# brand row: the app icon tile and the name
tile=56; tx,ty=80,72
dr.rounded_rectangle([tx*SS,ty*SS,(tx+tile)*SS,(ty+tile)*SS],radius=13*SS,fill=(0x1D,0x1F,0x24))
draw_mark(tx+tile*0.21,ty+tile*0.21,tile*0.58,TEXT1)
f=lambda n,s: ImageFont.truetype(f'{F}/{n}.ttf',s*SS)
dr.text(((tx+tile+18)*SS,(ty+tile/2)*SS),'Zifra',font=f('Inter-SemiBold',34),fill=TEXT1,anchor='lm')
dr.text((77*SS,272*SS),'Все активы.',font=f('InterDisplay-SemiBold',80),fill=TEXT1,anchor='ls')
dr.text((77*SS,364*SS),'Один кошелёк.',font=f('InterDisplay-Regular',80),fill=TEXT2,anchor='ls')
dr.text((80*SS,556*SS),'КОШЕЛЁК  ·  ТОРГОВЛЯ  ·  ИИ-АГЕНТ',font=f('NotoSansMono-Medium',19),fill=TEXT3,anchor='ls')
img.resize((W,H),Image.LANCZOS).save(OUT, optimize=True)
