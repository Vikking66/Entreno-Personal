# Calcula cómo se cierra la mano izquierda alrededor de una barra. Se añade a crear_modelo.py; escribe manos.json
import numpy as np,json,base64,re
M=json.loads(open('modelo.js').read()[len('window.HUMANO='):-1]);nm=M['bones'];I={n:i for i,n in enumerate(nm)};Hd=np.array(M['heads']);H=lambda n:Hd[I[n]]
s=M['skin'];dec=lambda k,t,c:np.frombuffer(base64.b64decode(s[k]),t).reshape(-1,c)
P=dec('p','<i2',3)/16000;BI=dec('bi','u1',4);BW=dec('bw','u1',4)/255
def nz(v):return v/np.linalg.norm(v)
w=H('handL');hd=nz(H('f31L')-w);g=H('f21L')-H('f51L');g=nz(g-hd*(g@hd));pal=np.cross(hd,g)
hb=np.isin(BI[:,0],[i for n,i in I.items() if n.endswith('L') and (n=='handL' or re.match(r'f\d',n))])
V=P[hb];bi=BI[hb];bw=BW[hb]
# comprobación: la palma es el lado hacia el que se doblan los dedos
if (np.array(M['tips']['f33L'])-H('f31L'))@pal<0:pal=-pal
B=np.stack([hd,g,pal]) # coordenadas (a lo largo, pulgar, palma)
loc=lambda p:(p-w)@B.T
J={f:[loc(H(f'f{f}{k}L')) for k in(1,2,3)]+[loc(np.array(M['tips'][f'f{f}3L']))] for f in range(1,6)}
VL=loc(V)
for f in J:
    for k in range(3):
        m=(bi[:,0]==I[f'f{f}{k+1}L']);a,b=J[f][k],J[f][k+1];d=nz(b-a);q=VL[m]-a;r=np.linalg.norm(q-np.outer(q@d,d),axis=1);print(f,k,'largo %.3f radio %.4f'%(np.linalg.norm(b-a),np.median(r)),J[f][k].round(3))
def rv(v):
    a=np.linalg.norm(v)
    if a<1e-9:return np.eye(3)
    x,y,z=v/a;K=np.array([[0,-z,y],[z,0,-x],[-y,x,0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
# flexión: gira de +largo hacia +palma => eje = largo×palma
ax=np.cross([1,0,0],[0,0,1.])
def fk(f,rots):
    p=[J[f][0]];R=np.eye(3)
    for k in range(3):R=R@rv(rots[k]);p.append(p[-1]+R@(J[f][k+1]-J[f][k]))
    return np.array(p)
def recto(f): # quita la apertura y la curva de reposo: dedo recto en el plano de la palma
    out=[];R=np.eye(3)
    for k in range(3):
        d=nz(J[f][k+1]-J[f][k]);t=nz(np.array([1,(.35 if k==0 else .35)*J[f][1][1]*0+ {2:.06,3:0,4:-.05,5:-.12}[f],.0]))
        c=np.cross(R@d,t);an=np.arccos(np.clip((R@d)@t,-1,1));G=rv(nz(c)*an if np.linalg.norm(c)>1e-9 else c);Rn=G@R;L=R.T@Rn;out.append(L);R=Rn
    return out
def log(R):
    a=np.arccos(np.clip((np.trace(R)-1)/2,-1,1));return np.zeros(3) if a<1e-9 else a/(2*np.sin(a))*np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]])
plana={f:[log(x) for x in recto(f)] for f in range(2,6)}
def dedo(f,c): # recto y luego flexión
    out=[];
    for k in range(3):out.append(log(rv(plana[f][0])@rv(ax_loc(f,0)*c[0]) if k==0 else rv(plana[f][k])@rv(ax_loc(f,k)*c[k])))
    return out
def ax_loc(f,k):
    R=np.eye(3)
    for j in range(k+1):R=R@rv(plana[f][j])
    return R.T@ax
rad=.0143;rng=np.random.default_rng(1)
pr={f:np.array([.0095,.0085,.0075])*(1 if f<5 else .88) for f in range(2,6)}
def pts(p,n=6):return np.concatenate([p[k]+(p[k+1]-p[k])*np.linspace(.1 if k else .35,1,n)[:,None] for k in range(3)])
palmV=VL[bi[:,0]==I['handL']]
def dist(p,u,v,k):
    a=nz(np.array([k,1,0.]));q=p-np.array([u,0,v]);return np.linalg.norm(q-np.outer(q@a,a),axis=1)
def coste_d(f,c,u,v,k):
    p=pts(fk(f,dedo(f,c)));d=dist(p,u,v,k)-rad-np.repeat(pr[f],6)
    w_=np.r_[np.full(6,.05),np.ones(12)];return (np.where(d<0,8,w_)*d**2).sum()*1e4+.35*((c-np.radians([68,80,48]))**2).sum()
def ajusta(fn,x,s,n,lo=None,hi=None):
    from scipy.optimize import minimize
    o=minimize(fn,x,method='L-BFGS-B',bounds=None if lo is None else list(zip(lo,hi)),options={'eps':1e-4} );
    o=minimize(fn,o.x,method='Nelder-Mead',bounds=None if lo is None else list(zip(lo,hi)),options={'maxiter':n});return o.x,o.fun
def _viejo(fn,x,s,n,lo=None,hi=None):
    b=fn(x)
    for i in range(n):
        y=x+rng.normal(size=len(x))*s*(.03+(1-i/n)**2)
        if lo is not None:y=np.clip(y,lo,hi)
        c=fn(y)
        if c<b:x,b=y,c
    return x,b
best=None
for K in(.22,):
  for u in(.092,.098,.104):
    for v in(.031,.035):
        r=[ajusta(lambda c:coste_d(f,c,u,v,K),np.radians([70.,80,48]),.35,400,np.radians([20,30,15]),np.radians([98,108,72])) for f in range(2,6)]
        t=sum(x[1] for x in r)
        if best is None or t<best[0]:best=(t,u,v,K,[x[0] for x in r]);print('K %.2f u %.3f v %.3f coste %.2f'%(K,u,v,t),[np.degrees(x[0]).round().tolist() for x in r],[round(x[1],2) for x in r])
_,u,v,K,cs=best
puno={f:dedo(f,cs[f-2]) for f in range(2,6)}
ind=fk(2,puno[2])
# pulgar: rodea la barra por el otro lado y se apoya sobre el índice
def cp(x):
    p=fk(1,[x[:3],np.r_[x[3:6]],x[6:9]]);q=pts(p,5);d=dist(q,u,v,K)-rad-.0095
    c=(np.where(d<0,8,.6)*d**2)[4:].sum()*1e4
    # yema junto a la falange media del índice, por fuera
    m=(ind[1]+ind[2])/2;o=nz(np.array([m[0]-u-K*m[1],0,m[2]-v]));ob=np.array([u+K*m[1],0,v])+o*(rad+.017+.009);ob[1]=m[1]+.006
    c+=1.2e4*((p[3]-ob)**2).sum()*.5
    for s_ in ind[:-1],:
        for a,b in zip(ind[:-1],ind[1:]):
            t_=np.clip(((q-a)@(b-a))/((b-a)@(b-a)),0,1);dd=np.linalg.norm(q-a-t_[:,None]*(b-a),axis=1)-.0175;c+=(np.minimum(dd,0)**2).sum()*4e4
    return c+.9*(x[:3]**2).sum()+.5*(x[3:]**2).sum()
R=[ajusta(cp,rng.normal(size=9)*.25,.4,6000) for _ in range(6)];x,c=min(R,key=lambda a:a[1]);print('pulgar',c,np.degrees(x).round())
puno[1]=[x[:3],x[3:6],x[6:9]]
# pulgar de la mano plana: al costado, casi en el plano de la palma
def cpl(x):
    p=fk(1,[x[:3],x[3:6],x[6:9]]);return 3e4*((p[1:,2]-np.array([.012,.010,.008]))**2).sum()+3e3*((p[3]-np.array([.092,.082,.008]))**2).sum()+.6*(x**2).sum()
x2,c2=ajusta(cpl,np.zeros(9),.4,5000);plana[1]=[x2[:3],x2[3:6],x2[6:9]];print('pulgar plano',c2,np.degrees(x2).round())
# pulgar de mano plana: pegado al plano de la palma
def piel(pose):
    o=np.zeros_like(VL);
    T={I['handL']:(np.eye(3),np.zeros(3))}
    for f in range(1,6):
        R=np.eye(3);p=J[f][0]
        for k in range(3):
            R=R@rv(pose[f][k]);T[I[f'f{f}{k+1}L']]=(R,p-R@J[f][k]);p=p+R@(J[f][k+1]-J[f][k])
    for j in range(4):
        for b in np.unique(bi[:,j]):
            A,t=T.get(b,(np.eye(3),np.zeros(3)));m=bi[:,j]==b;o[m]+=bw[m,j:j+1]*(VL[m]@A.T+t)
    return o
q=piel(plana);far=q[:,0]>.05;print('plana: palma máx',np.percentile(q[far][:,2],[50,90,98,100]).round(4))
a_=nz(np.array([K,1,0.]));W3=lambda x:(np.array(x)@B).round(4).tolist()
mano={'bar':W3([u,0,v]),'eje':W3(a_),'suelo':W3([.10,0,float(np.percentile(q[far][:,2],97))]),'largo':W3([1,0,0]),'pulgar':W3([0,1,0]),
 'puno':{f:[W3(a) for a in puno[f]] for f in puno},'plana':{f:[W3(a) for a in plana[f]] for f in plana}}
M['mano']=mano;open('modelo.js','w').write('window.HUMANO='+json.dumps(M,separators=(',',':'))+';')
