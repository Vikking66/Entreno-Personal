import * as T from 'three';
import{Rig}from'./rig.js';
const dec=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
export function crearEscena(M,canvas){
  const re=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
  re.shadowMap.enabled=true;re.shadowMap.type=T.PCFSoftShadowMap;re.toneMapping=T.ACESFilmicToneMapping;re.toneMappingExposure=1.12;
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.1,30);
  sc.add(new T.HemisphereLight(0xffffff,0xb9c8c2,1.7));
  const key=new T.DirectionalLight(0xfff1e0,2.6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-1.5,right:1.5,top:1.6,bottom:-1.5,near:.5,far:9});key.shadow.bias=-.0006;key.shadow.normalBias=.012;key.shadow.radius=5;sc.add(key,key.target);
  const rim=new T.DirectionalLight(0xdff5ff,1.5);sc.add(rim,rim.target);
  const suelo=new T.Mesh(new T.PlaneGeometry(9,9),new T.ShadowMaterial({opacity:.2}));suelo.rotation.x=-Math.PI/2;suelo.receiveShadow=true;sc.add(suelo);
  const rig=new Rig(M),sk=new T.Skeleton(rig.bones,rig.inv),cuerpo=new T.Group();rig.bones.forEach(b=>cuerpo.add(b));
  const tx=new T.Texture();tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;const listo=new Promise(ok=>{const im=new Image();im.onload=()=>{tx.image=im;tx.needsUpdate=true;ok()};im.src=M.tex});
  const piel=new T.MeshPhysicalMaterial({map:tx,roughness:.62,sheen:.35,sheenRoughness:.6,sheenColor:new T.Color(.9,.45,.35)}),ropa=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,side:T.DoubleSide});
  for(const[k,mt]of[['skin',piel],['cloth',ropa]]){const m=M[k],g=new T.BufferGeometry(),p=dec(m.p,Int16Array),f=new Float32Array(p.length);for(let i=0;i<p.length;i++)f[i]=p[i]/16000;
    g.setAttribute('position',new T.BufferAttribute(f,3));g.setAttribute('normal',new T.BufferAttribute(dec(m.nr,Int8Array),3,true));
    g.setAttribute('skinIndex',new T.BufferAttribute(dec(m.bi,Uint8Array),4));g.setAttribute('skinWeight',new T.BufferAttribute(dec(m.bw,Uint8Array),4,true));
    if(m.uv)g.setAttribute('uv',new T.BufferAttribute(dec(m.uv,Uint16Array),2,true));
    if(m.c){const c=dec(m.c,Uint8Array),cf=new Float32Array(c.length),t=new T.Color();for(let i=0;i<c.length;i+=3){t.setRGB(c[i]/255,c[i+1]/255,c[i+2]/255,T.SRGBColorSpace);cf[i]=t.r;cf[i+1]=t.g;cf[i+2]=t.b}g.setAttribute('color',new T.BufferAttribute(cf,3))}
    g.setIndex(new T.BufferAttribute(dec(m.ix,Uint16Array),1));
    if(m.uv)tx.flipY=true;
    const o=new T.SkinnedMesh(g,mt);o.bind(sk,new T.Matrix4());o.frustumCulled=false;o.castShadow=o.receiveShadow=true;cuerpo.add(o)}
  sc.add(cuerpo);
  return{re,sc,cam,key,rim,rig,cuerpo,listo,T};
}
