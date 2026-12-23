import json,numpy as np,base64,sys
from PIL import Image,ImageFilter
D='/tmp/w/assets/mh/makehuman/data/'
V=[];UV=[];F=[];FT=[];G=[];g=None
for l in open(D+'3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v':V.append(list(map(float,p[1:4])))
    elif p[0]=='vt':UV.append(list(map(float,p[1:3])))
    elif p[0]=='g':g=p[1]
    elif p[0]=='f':
        q=[a.split('/') for a in p[1:]]
        i=[int(a[0])-1 for a in q];t=[int(a[1])-1 for a in q]
        if len(i)==3:i.append(i[2]);t.append(t[2])
        F.append(i);FT.append(t);G.append(g)
V=np.array(V);UV=np.array(UV);F=np.array(F);FT=np.array(FT);G=np.array(G)
def target(f,w):
    for l in open(D+'targets/'+f):
        if l[0]=='#' or not l.strip():continue
        a=l.split();V[int(a[0])]+=w*np.array(list(map(float,a[1:4])))
M='macrodetails/'
m=.62 # musculoso pero normal
target(M+'caucasian-male-young.target',1)
target(M+'universal-male-young-maxmuscle-averageweight.target',m)
target(M+'universal-male-young-averagemuscle-averageweight.target',1-m)
P=M+'proportions/male-young-%smuscle-averageweight-idealproportions.target'
target(P%'max',m*.7);target(P%'average',(1-m)*.7)
V/=10
sk=json.load(open(D+'rigs/default.mhskel'));WT=json.load(open(D+'rigs/default_weights.mhw'))['weights']
J=lambda b,e='head':V[sk['joints'][sk['bones'][b][e]]].mean(0)
# ---- huesos simplificados
names=['hips','s1','s2','s3','neck','head']
src=['root','spine04','spine03','spine02','neck01','head']
for s in 'LR':
    for n,b in [('clav','clavicle'),('ua1','upperarm01'),('ua2','upperarm02'),('la1','lowerarm01'),('la2','lowerarm02'),('hand','wrist')]:
        names.append(n+s);src.append(b+'.'+s)
    for f in range(1,6):
        for k in range(1,4):names.append(f'f{f}{k}{s}');src.append(f'finger{f}-{k}.{s}')
    for n,b in [('th1','upperleg01'),('th2','upperleg02'),('shin','lowerleg01'),('foot','foot'),('toe','toe2-1')]:
        names.append(n+s);src.append(b+'.'+s)
idx={n:i for i,n in enumerate(names)};heads=np.array([J(b) for b in src])
def mp(b):
    s=b[-1] if b[-2:] in('.L','.R') else ''
    c=b[:-2] if s else b
    par=sk['bones'][b]['parent']
    if b in src:return names[src.index(b)]
    if c in('pelvis',) or b=='spine05':return 'hips'
    if c=='breast' or b=='spine01':return 's3'
    if b.startswith('neck'):return 'neck'
    if c=='shoulder01':return 'clav'+s
    if c=='lowerleg02':return 'shin'+s
    if c.startswith('toe'):return 'toe'+s
    if par is None:return 'hips'
    return mp(par)
W=np.zeros((len(V),len(names)))
for b,l in WT.items():
    if b not in sk['bones']:continue
    a=np.array(l);W[a[:,0].astype(int),idx[mp(b)]]+=a[:,1]
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
body=G=='body'
def normals(V,T):
    n=np.zeros_like(V);c=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
    for k in range(3):np.add.at(n,T[:,k],c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def tri(Q):
    T=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]);ok=(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2]);return T[ok],ok
BT,ok=tri(F[body]);BTT,_=tri(FT[body]);BTT=BTT if len(BTT)==len(BT) else np.concatenate([FT[body][:,[0,1,2]],FT[body][:,[0,2,3]]])[ok]
N=normals(V,BT)
floor=V[np.unique(F[body])][:,1].min()
V[:,1]-=floor;heads[:,1]-=floor
H=V[np.unique(F[body])][:,1].max();print('altura',H)
print({n:heads[idx[n]].round(3).tolist() for n in names if n[0]!='f' and not n.endswith('R')})
def smooth(P,T,it,fix=None,lam=.5):
    E=np.unique(np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),axis=1),axis=0);P=P.copy()
    deg=np.zeros(len(P));np.add.at(deg,E[:,0],1);np.add.at(deg,E[:,1],1);deg=np.maximum(deg,1)[:,None]
    for _ in range(it):
        S=np.zeros_like(P);np.add.at(S,E[:,0],P[E[:,1]]);np.add.at(S,E[:,1],P[E[:,0]]);Q=P+lam*(S/deg-P)
        if fix is not None:Q[fix]=P[fix]
        P=Q
    return P
def clip(T,field,arrs):
    """recorta triangulos dejando field>0, interpolando los atributos"""
    arrs=[a.copy() for a in arrs];new=[[] for _ in arrs];cache={};out=[];n=len(field)
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in cache:
            t=field[k[0]]/(field[k[0]]-field[k[1]])
            for x,l in zip(arrs,new):l.append(x[k[0]]*(1-t)+x[k[1]]*t)
            cache[k]=n+len(cache)
        return cache[k]
    for t in T:
        s=[field[i]>0 for i in t]
        if all(s):out.append(list(t));continue
        if not any(s):continue
        poly=[]
        for k in range(3):
            a,b=t[k],t[(k+1)%3]
            if s[k]:poly.append(a)
            if s[k]!=s[(k+1)%3]:poly.append(cut(a,b))
        for k in range(1,len(poly)-1):out.append([poly[0],poly[k],poly[k+1]])
    edge=np.arange(n,n+len(cache))
    return np.array(out),[np.concatenate([a,np.array(l).reshape((-1,)+a.shape[1:])]) for a,l in zip(arrs,new)],edge
def compact(T,arrs):
    u,inv=np.unique(T,return_inverse=True);return inv.reshape(T.shape),[a[u] for a in arrs]
smst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
h=lambda n:heads[idx[n]]
hipY=h('th1L')[1];shY=h('ua1L')[1]
arm=sum(W[:,idx[n+s]] for s in 'LR' for n in('ua1','ua2','la1','la2','hand'))+sum(W[:,i] for n,i in idx.items() if n[0]=='f' and n[1].isdigit())
leg=sum(W[:,idx[n+s]] for s in 'LR' for n in('th1','th2','shin','foot','toe'))
# coordenada a lo largo del brazo
def along(p,a,b):d=b-a;return ((p-a)@d)/(d@d)
tL=along(V,h('ua1L'),h('la1L'));tR=along(V,h('ua1R'),h('la1R'))
tarm=np.where(V[:,0]>0,tL,tR);isarm=np.abs(V[:,0])>abs(h('ua1L')[0])-.0
neckd=np.linalg.norm((V-(h('neck')+[0,.035,.0]))*[1,1.0,1],axis=1)
# campo de camiseta: cintura, cuello redondo, manga
waist=hipY+.045
# plano del cuello inclinado hacia delante
nk=h('neck');nkf=(nk[1]+.012)-(V[:,1]-(V[:,2]-nk[2])*-.62) # >0 por debajo del cuello
sh=np.minimum(V[:,1]-(waist-.05),nkf)
sh=np.where(isarm,np.minimum(sh,(.56-tarm)*.27),sh)
headw=W[:,idx['head']]
sh=np.where(headw>.3,-1,sh)
P=smooth(V,BT,3);N2=normals(smooth(V,BT,8),BT)
chest=(V[:,1]>shY-.42)
off=np.where(isarm,.013,.011)+.012*smst(shY-.22,shY-.45,V[:,1])*(1-smst(.6,1,arm))
P2=smooth(V,BT,14,lam=.5);torso=(1-smst(.02,.5,arm))[:,None]
PS=(P*(1-torso)+P2*torso)+N2*off[:,None]
pieces={}
Pc=smooth(V,BT,45);front=(smst(shY-.30,shY-.2,V[:,1])*(1-smst(.02,.4,arm))*(V[:,2]>0))[:,None]
PS=PS*(1-.75*front)+(Pc+N2*.024)*.75*front;PS=smooth(PS,BT,3)
for c in(8451,):
    for sg in(1,-1):
        cc=V[c]*[sg,1,1];near=np.linalg.norm(V-cc,axis=1)<.055;PS=smooth(PS,BT,600,fix=~near)
nkf=(nk[1]+.010)-(PS[:,1]-(PS[:,2]-nk[2])*-.62);tl=np.where(PS[:,0]>0,along(PS,h('ua1L'),h('la1L')),along(PS,h('ua1R'),h('la1R')))
sh2=np.minimum(PS[:,1]-(waist-.05),nkf);sh2=np.where(isarm,np.minimum(sh2,(.58-tl)*.27),sh2);sh2=np.where(headw>.3,-1,sh2)
T,(p,w),e=clip(BT,sh2,[PS,W]);T,(p,w)=compact(T,[p,w]);pieces['shirt']=(p,w,T)
# pantalon corto
knY=h('shinL')[1];hem=knY+.10
so=np.minimum(V[:,1]-hem,waist+.012-V[:,1]);so=np.where(arm>.5,-1,so)
P3=smooth(V,BT,8);pv=smst(hipY-.16,hipY-.06,V[:,1])[:,None];P3=P3*(1-pv)+smooth(V,BT,40)*pv;
d=.012+.016*smst(hipY-.02,hem,V[:,1])
PP=P3+N2*d[:,None]
# las perneras no se cruzan
sgn=np.sign(V[:,0]);lo=V[:,1]<hipY-.10;PP[:,0]=np.where(lo,sgn*np.maximum(np.abs(PP[:,0]),.004),PP[:,0])
PP=PP+N2*.008*pv;so2=np.where(arm>.5,-1,np.minimum(PP[:,1]-hem,waist+.012-PP[:,1]));T,(p,w),e=clip(BT,so2,[PP,W]);T,(p,w)=compact(T,[p,w]);pieces['shorts']=(p,w,T)
# piel: fuera lo que tapa la ropa (con margen)
hide=np.minimum(sh,9)>.03;hide|=so>.03
foot=sum(W[:,idx[n+s]] for s in 'LR' for n in('foot','toe'));hide|=(V[:,1]<.055)&(leg>.5)
keep=~(hide[BT].all(1));skT=BT[keep];skTT=BTT[keep]
# pelo corto
hd=h('head');hv=np.unique(F[body]);hm=hv[W[hv,idx['head']]>.6];top=V[hm][:,1].max();fr=V[hm][:,2].max();bk=V[hm][:,2].min()
eyeL=V[np.unique(F[G=='helper-l-eye'])].mean(0);eyeR=eyeL*[-1,1,1]
hc=np.array([0,eyeL[1]+.012,(fr+bk)/2-.004]);q=V-hc;az=np.degrees(np.arctan2(np.abs(q[:,0]),q[:,2]));r=np.linalg.norm(q,axis=1);el=np.degrees(np.arcsin(q[:,1]/np.maximum(r,1e-9)))
line=np.interp(az,[0,25,42,55,66,80,92,105,125,150,180],[36,36,33,24,4,-6,6,-6,-34,-40,-40])
wdt=np.abs(V[hm][np.abs(V[hm][:,1]-(hc[1]+.05))<.01][:,0]).max()
earf=lambda P:((P[...,2]-(eyeL[2]-.101))/.020)**2+((P[...,1]-(eyeL[1]-.015))/.034)**2
ear=earf(V)<1
hf=np.where((W[:,idx['head']]+W[:,idx['neck']]>.9)&(r<.2),(el-line)/57*.1,-1.);hf=np.where(V[:,1]<eyeL[1]+.06,np.minimum(hf,(np.sqrt(earf(V))-1)*.03),hf)
rng=np.random.default_rng(3)
up=smst(0,70,el);th=(.0015+.0065*smst(0,.02,hf)+.012*up*smst(0,.03,hf))
nz=np.sin(V@np.array([190,60,240])+2*np.sin(V@np.array([70,90,-160])))*.0011+np.sin(V@np.array([-310,120,170]))*.0007
HP=smooth(V,BT,2)+N2*(th+nz*smst(0,.02,hf))[:,None]
T,(p,w),e=clip(BT,hf,[HP,W]);T,(p,w)=compact(T,[p,w]);pieces['hair']=(p,w,T)
# zapatillas por secciones
def shoe(s):
    a=h('foot'+s);sel=hv[(W[hv,idx['foot'+s]]+W[hv,idx['toe'+s]]>.5)&(V[hv][:,1]<.10)];pt=V[sel]
    toe=h('f21'+s) if 0 else h('toe'+s);d=toe-a;d[1]=0;d/=np.linalg.norm(d);sd=np.array([d[2],0,-d[0]])
    u=(pt-a)@d;x=(pt-a)@sd;u0,u1=u.min()-.008,u.max()+.012;nS=26;nA=28;ball=(toe-a)@d
    pts=[];ws=[];cl=[];sole=-.022
    us=u0+(u1-u0)*(.5-.5*np.cos(np.linspace(.12,np.pi-.12,nS)))
    prof=[]
    for uu in us:
        m_=np.abs(u-np.clip(uu,u.min()+.012,u.max()-.012))<.014;lo,hi=x[m_].min(),x[m_].max();yt=pt[m_][:,1].max();prof.append([lo,hi,yt])
    prof=np.array(prof);k=np.ones(5)/5
    for c in range(3):prof[:,c]=np.convolve(np.pad(prof[:,c],2,mode='edge'),k,'valid')
    f=(us-u0)/(u1-u0);cap=np.sqrt(np.clip(1-np.clip((.10-f)/.13,0,1)**2,0,1))*np.sqrt(np.clip(1-np.clip((f-.80)/.225,0,1)**2,0,1))
    for i,uu in enumerate(us):
        lo,hi,yt=prof[i];c=(lo+hi)/2;hw=((hi-lo)/2+.006)*(.35+.65*cap[i]);ht=np.interp(f[i],[0,.12,.36,.5,.72,1],[.078,.086,.092,.078,.056,.040])
        rise=.010*max(0,(f[i]-.82)/.18)**2
        for j in range(nA):
            t=2*np.pi*j/nA;cx,cy=np.cos(t),np.sin(t);xx=np.sign(cx)*abs(cx)**.62*hw
            yy=(ht-.012)*max(cy,0)**.85 if cy>0 else 0
            if cy<=0: yy=0;y=sole+(.012-sole)*(1-abs(cy)**.5)+0
            else:
                y=.012+(ht-.012)*cy**.8;xx*=1-.28*cy**2
            y=y+rise
            pts.append(a*[1,0,1]+d*uu+sd*(c+xx)+[0,y,0]);b=smst(ball-.012,ball+.018,uu)
            r_=np.zeros(len(names));r_[idx['foot'+s]]=1-b;r_[idx['toe'+s]]=b;ws.append(r_)
            cl.append((.95,.96,.95) if y-rise<.013 else ((.16,.42,.38) if not(.30<f[i]<.62 and cy>.93) else (.93,.95,.94)))
    T=[]
    for i in range(nS-1):
        for j in range(nA):
            A,B,C,E_=i*nA+j,i*nA+(j+1)%nA,(i+1)*nA+(j+1)%nA,(i+1)*nA+j;T+=[[A,C,B],[A,E_,C]]
    for i,fl in((0,1),(nS-1,0)):
        o=i*nA
        for j in range(1,nA-1):T.append([o,o+j,o+j+1] if fl else [o,o+j+1,o+j])
    T=np.array(T);p=np.array(pts)
    n=normals(p,T);
    if (n*(p-p.mean(0))).sum()<0:T=T[:,::-1]
    return p,np.array(ws),T,np.array(cl)
shoes=[shoe('L'),shoe('R')]
SOLE=.022
# ---- textura de piel pintada segun la posicion 3D
S=1024;pos=np.zeros((S,S,3),np.float32);mask=np.zeros((S,S),bool);nrm=np.zeros((S,S,3),np.float32)
for t,tt in zip(skT,skTT):
    a=UV[tt]*[S,-S]+[0,S];x0,y0=np.floor(a.min(0)-1).astype(int);x1,y1=np.ceil(a.max(0)+1).astype(int)
    x0=max(x0,0);y0=max(y0,0);x1=min(x1,S-1);y1=min(y1,S-1)
    if x1<x0 or y1<y0:continue
    X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);d=(a[1,0]-a[0,0])*(a[2,1]-a[0,1])-(a[2,0]-a[0,0])*(a[1,1]-a[0,1])
    if abs(d)<1e-9:continue
    b=((X-a[0,0])*(a[2,1]-a[0,1])-(a[2,0]-a[0,0])*(Y-a[0,1]))/d;c=((a[1,0]-a[0,0])*(Y-a[0,1])-(X-a[0,0])*(a[1,1]-a[0,1]))/d;e_=.12
    k=(b>-e_)&(c>-e_)&(b+c<1+e_);k&=~mask[y0:y1+1,x0:x1+1]|((b>=0)&(c>=0)&(b+c<=1));w0=1-b-c
    for A,O in((V,pos),(N,nrm)):O[y0:y1+1,x0:x1+1][k]=(w0[...,None]*A[t[0]]+b[...,None]*A[t[1]]+c[...,None]*A[t[2]])[k]
    mask[y0:y1+1,x0:x1+1]|=k
p=pos.astype(float);n=nrm.astype(float)
col=np.ones((S,S,3))*np.array([.83,.61,.48])
def blend(c,w):
    global col;col=col*(1-w[...,None])+np.array(c)*w[...,None]
ns=(np.sin(p@np.array([90,130,70]))*np.sin(p@np.array([-60,85,140]))+1)/2;col*=(1+.035*(ns-.5))[...,None]
rel=p-np.array([0,eyeL[1],eyeL[2]]);ax=np.abs(rel[...,0]);ex=eyeL[0];face=(p[...,1]>eyeL[1]-.13)&(rel[...,2]>-.09)
gs=lambda x,s:np.exp(-(x/s)**2)
ch=gs(ax-ex-.008,.02)*gs(rel[...,1]+.036,.016)*face;blend([.80,.47,.38],.35*ch)
noseT=gs(ax,.014)*gs(rel[...,1]+.040,.011)*face;blend([.80,.48,.39],.35*noseT)
sock=gs(ax-ex,.018)*gs(rel[...,1]+.006,.012)*face;blend([.66,.43,.34],.35*sock)
np.save('face.npy',np.array([eyeL]))
MY=float(open('mouth.txt').read()) if __import__('os').path.exists('mouth.txt') else -.0685
MW=.0245;lip=np.clip(1-(ax/MW)**2,0,1);upd=.0065*lip**.7*(1-.18*gs(ax,.004));lod=.0085*lip**.8;ly=rel[...,1]-MY
lm=smst(-.0012,.0008,np.where(ly>0,upd-ly,lod+ly))*face*(ax<MW)*(rel[...,2]>-.03);blend([.70,.40,.35],.5*lm)
blend([.36,.17,.15],.8*gs(ly,.0011)*face*(ax<MW*.98)*(rel[...,2]>-.03))
# barba de tres dias
beard=smst(-.035,-.055,rel[...,1])*smst(-.150,-.128,rel[...,1])*smst(-.095,-.062,rel[...,2])*(1-lm)
beard*=1-smst(.0,.02,(rel[...,1]+.05)-(ax-.03)*1.0)*(ax>.03)
stip=rng.random((S,S));beard=np.clip(beard,0,1);blend([.36,.26,.21],beard*(.30+.22*stip))
# cejas
by=.0215+.004*np.clip((ax-.012)/.022,0,1)-.007*np.clip((ax-.036)/.014,0,1);bt=np.interp(ax,[.010,.016,.036,.052],[.0030,.0045,.0036,.0008])
bw=smst(1.35,.75,np.abs(rel[...,1]-by)/np.maximum(bt,1e-6))*(ax>.009)*(ax<.053)*face*smst(.009,.014,ax);blend([.20,.13,.10],.72*bw*(.8+.2*stip))
# pestañas / contorno del ojo
# cuero cabelludo
q=p-hc;az_=np.degrees(np.arctan2(np.abs(q[...,0]),q[...,2]));r_=np.linalg.norm(q,axis=-1);el_=np.degrees(np.arcsin(np.clip(q[...,1]/np.maximum(r_,1e-9),-1,1)))
ln=np.interp(az_,[0,25,42,55,66,80,92,105,125,150,180],[36,36,33,24,4,-6,6,-6,-34,-40,-40]);sc=smst(-5,2.5,el_-ln)*(r_<.17)*(p[...,1]>nk[1]+.03)
earT=earf(p)<1.0;blend([.13,.09,.07],np.where(earT,0,sc)*.92)
# calcetines, nudillos, codos y rodillas
legz=(p[...,1]<.55);sockm=smst(.158,.155,p[...,1])*(np.abs(p[...,0])<.35);blend([.95,.95,.94],sockm);blend([.80,.82,.82],sockm*.5*smst(.146,.149,p[...,1]))
col=np.where(mask[...,None],col,np.array([.80,.59,.46]))
im=Image.fromarray((np.clip(col,0,1)*255).astype(np.uint8));
bl=im
for _ in range(6):
    bl=Image.fromarray(np.where(mask[...,None],np.array(im),np.array(bl.filter(ImageFilter.BoxBlur(3)))).astype(np.uint8))
bl.save('skin.jpg',quality=86)
# ---- ojos
def eye(s):
    q_=F[G==f'helper-{s}-eye'];T,_=tri(q_);T,(p_,)=compact(T,[V]);return p_,T
parts=[]
def add(p,w,T,c,uv=None):parts.append((p,w,T,np.broadcast_to(np.array(c,float),(len(p),3)) if np.ndim(c)==1 else c))
for s in 'lr':
    p_,T=eye(s);c=(p_.max(0)+p_.min(0))/2;R=(p_.max(0)-p_.min(0)).max()/2
    # esfera nueva con iris nitido
    pts=[];cc=[];TT=[];nr=[0,.07,.16,.17,.30,.40,.42,.47,.7,1.1,1.6,2.2,2.8];na=20;R*=.99
    gz=np.array([0,-.03,1.]);gz/=np.linalg.norm(gz);bx=np.array([1,0,0.]);b_y=np.cross(gz,bx)
    for t in nr:
        for j in range(na):
            a_=2*np.pi*j/na;pts.append(c+R*(gz*np.cos(t)+np.sin(t)*(bx*np.cos(a_)+b_y*np.sin(a_))))
            cc.append((.02,.02,.02) if t<=.16 else (.34,.20,.11) if t<=.40 else (.10,.06,.04) if t<=.42 else (.86,.84,.82))
    for i in range(len(nr)-1):
        for j in range(na):
            A,B,C,E_=i*na+j,i*na+(j+1)%na,(i+1)*na+(j+1)%na,(i+1)*na+j;TT+=[[A,B,C],[A,C,E_]]
    pts=np.array(pts);TT=np.array(TT);n_=normals(pts,TT)
    if (n_*(pts-c)).sum()<0:TT=TT[:,::-1]
    w=np.zeros((len(pts),len(names)));w[:,idx['head']]=1;add(pts,w,TT,np.array(cc))
for g_ in ['helper-l-eyelashes-2','helper-r-eyelashes-2']:
    T,_=tri(F[G==g_]);T=np.concatenate([T,T[:,::-1]]);T,(p_,)=compact(T,[V]);w=np.zeros((len(p_),len(names)));w[:,idx['head']]=1;add(p_,w,T,(.07,.05,.04))
p_,w,T=pieces['shirt'];c=np.tile([.36,.68,.61],(len(p_),1));add(p_,w,T,c)
p_,w,T=pieces['shorts'];add(p_,w,T,(.17,.21,.24))
p_,w,T=pieces['hair'];sh_=.85+.3*rng.random(len(p_));add(p_,w,T,np.array([.15,.10,.075])*sh_[:,None])
for s in shoes:add(*s)
def pack(p,w,T,c=None,uv=None,nn=None,seam=None):
    o=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,o,1);ww/=ww.sum(1,keepdims=True);wi=np.round(ww*255).astype(int);wi[:,0]+=255-wi.sum(1)
    nn=normals(p,T) if nn is None else nn;assert len(p)<65536
    r={'n':len(p),'p':np.round(p*16000).astype('<i2'),'nr':np.round(nn*127).astype('i1'),'bi':o.astype('u1'),'bw':wi.astype('u1'),'ix':T.astype('<u2')}
    if c is not None:r['c']=np.round(np.clip(c,0,1)*255).astype('u1')
    if uv is not None:r['uv']=np.round(np.clip(uv,0,1)*65535).astype('<u2')
    return r
key=skT.reshape(-1)*100000+skTT.reshape(-1);u,first,inv=np.unique(key,return_index=True,return_inverse=True)
vi=skT.reshape(-1)[first];ti=skTT.reshape(-1)[first];skin=pack(V[vi],W[vi],inv.reshape(-1,3),uv=UV[ti],nn=N[vi])
o=0;PP=[];WW=[];TT=[];CC=[];NN=[]
for p_,w,T,c in parts:PP.append(p_);WW.append(w);TT.append(T+o);CC.append(c);NN.append(normals(p_,T));o+=len(p_)
cloth=pack(np.concatenate(PP),np.concatenate(WW),np.concatenate(TT),np.concatenate(CC),nn=np.concatenate(NN))
enc=lambda a:base64.b64encode(a.tobytes()).decode()
out={'bones':names,'heads':heads.round(5).tolist(),'sole':SOLE,'eye':eyeL.tolist(),
 'tips':{n:J(b,'tail').tolist() if 0 else (V[sk['joints'][sk['bones'][b]['tail']]].mean(0)).round(5).tolist() for n,b in [('hipsTop','spine05'),('head','head')]+[(f'f{f}3{s}',f'finger{f}-3.{s}') for f in range(1,6) for s in 'LR']}}
for k,m_ in(('skin',skin),('cloth',cloth)):out[k]={a:(b if a=='n' else enc(b)) for a,b in m_.items()}
out['tex']='data:image/jpeg;base64,'+base64.b64encode(open('skin.jpg','rb').read()).decode()
s='window.HUMANO='+json.dumps(out,separators=(',',':'))+';';open('modelo.js','w').write(s);print('modelo',len(s)//1024,'KB',skin['n'],cloth['n'],len(skin['ix']),len(cloth['ix']))
