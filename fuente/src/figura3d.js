import{crearEscena}from'./escena.js';
import{EJ}from'./ejercicios.js';
import{V,eul}from'./rig.js';
const A=2; // densidad máxima de píxeles
export function motor(M){
  const lienzo=document.createElement('canvas'),e=crearEscena(M,lienzo),T=e.T,rig=e.rig;
  // ---------- material de gimnasio
  const mt=(c,r,m)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}),acero=mt(0xb9c0c6,.32,.75),goma=mt(0x39434a,.72,.05),verde=mt(0x2f8f80,.5,.05),tela=mt(0x2f8f80,.75,0),tapiz=mt(0x4a565d,.6,.02),pata=mt(0xdfe5e4,.45,.25),est=mt(0x9fd6c9,.9,0);
  const cil=(r,l,m,x=0,s=28)=>{const g=new T.CylinderGeometry(r,r,l,s);g.rotateZ(Math.PI/2);g.translate(x,0,0);return new T.Mesh(g,m)};
  const redonda=(r,l,m,x)=>{const b=.012,p=[[.0004,-l/2],[r-b,-l/2],[r-.003,-l/2+.004],[r,-l/2+b],[r,l/2-b],[r-.003,l/2-.004],[r-b,l/2],[.0004,l/2]].map(a=>new T.Vector2(...a)),g=new T.LatheGeometry(p,40);g.rotateZ(Math.PI/2);g.translate(x,0,0);return new T.Mesh(g,m)};
  const G=(...c)=>{const g=new T.Group();g.add(...c);g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});e.sc.add(g);return g};
  const caja=(w,h,d,r,m)=>{const s=new T.Shape(),a=w/2-r,b=h/2-r;s.absarc(a,b,r,0,Math.PI/2);s.absarc(-a,b,r,Math.PI/2,Math.PI);s.absarc(-a,-b,r,Math.PI,1.5*Math.PI);s.absarc(a,-b,r,1.5*Math.PI,2*Math.PI);const g=new T.ExtrudeGeometry(s,{depth:d-2*.01,bevelEnabled:true,bevelSize:.008,bevelThickness:.01,bevelSegments:2,curveSegments:5});g.translate(0,0,-d/2+.01);return new T.Mesh(g,m)};
  const lado=(f)=>[...f(1),...f(-1)];
  const barra=G(cil(.0135,1.24,acero),...lado(s=>[cil(.024,.30,acero,s*.76),cil(.036,.02,acero,s*.61),redonda(.225,.045,verde,s*.648),redonda(.10,.05,goma,s*.648),redonda(.16,.035,goma,s*.69)]));
  const curva=new T.CatmullRomCurve3([[-.42,0],[-.26,0],[-.155,-.035],[-.05,.0],[.05,.0],[.155,-.035],[.26,0],[.42,0]].map(a=>new T.Vector3(a[0],a[1],0)),false,'catmullrom',.25);
  const ez=G(new T.Mesh(new T.TubeGeometry(curva,60,.0135,12),acero),...lado(s=>[cil(.022,.17,acero,s*.47),redonda(.145,.035,verde,s*.42),redonda(.10,.03,goma,s*.455)]));
  const manc=()=>G(cil(.015,.17,acero),...lado(s=>[redonda(.062,.055,goma,s*.092),redonda(.05,.02,verde,s*.128)]));
  const mL=manc(),mR=manc(),mV=manc();mV.scale.setScalar(1.15);
  const pat=(z)=>[-1,1].map(s=>{const m=caja(.04,.39,.04,.01,pata);m.position.set(s*.13,.195,z);return m});
  const bancos={};const mkB=(l,inc,w)=>{const k=[l,inc,w].join();if(bancos[k])return bancos[k];const L=[];
    if(inc){const a=caja(w,.07,.40,.02,tapiz);a.position.set(0,.395,.02);const b=caja(w,.07,.78,.02,tapiz);const r=inc*Math.PI/180;b.position.set(0,.395+Math.sin(r)*.40+.01,-.19-Math.cos(r)*.37);b.rotation.x=r;L.push(a,b,...pat(.12),...pat(-.28));const p=caja(.05,.50,.05,.01,pata);p.position.set(0,.27,-.62);L.push(p)}
    else{const a=caja(w,.07,l,.02,tapiz);a.position.set(0,.395,0);L.push(a,...pat(l/2-.12),...pat(-l/2+.12))}
    return bancos[k]=G(...L)};
  const colch=G((()=>{const m=caja(.84,.012,1.85,.005,est);m.position.y=.004;return m})());
  const disco=G((()=>{const g=redonda(.17,.05,goma,0);g.rotation.z=Math.PI/2;g.position.y=.025;return g})());
  const todos=()=>[barra,ez,mL,mR,mV,colch,disco,...Object.values(bancos)];
  const q={at:(n,p)=>rig.at(n,V(...p)),sh:s=>rig.at('clav'+s,rig.h[rig.i['ua1'+s]])};
  const ejeX=V(1,0,0);
  const mano=(o,s,h)=>{const r=rig.R[s],b=rig.bones[rig.i['hand'+s]];o.position.copy(rig.at('hand'+s,rig.H('hand'+s).clone().add(r.grip)));o.quaternion.setFromUnitVectors(ejeX,V(...h.g).normalize());o.visible=true};
  function colocar(id,t){
    const P=EJ[id].f(t),hp=V(.0,.003,.053).applyQuaternion(eul(...P.rot));P.pel=[P.hip[0]-hp.x,P.hip[1]-hp.y,P.hip[2]-hp.z];
    // primero el tronco, para saber dónde quedan los hombros
    const z={p:[0,0,.3],g:[-1,0,0]};rig.err=0;rig.pose({...P,hL:{...z,p:[.3,1,.3]},hR:{...z,p:[-.3,1,.3]},eL:[1,0,0],eR:[-1,0,0]});
    const a=P.arms(q);rig.err=0;rig.pose({...P,...a});
    todos().forEach(o=>o.visible=false);
    for(const g of a.gear){
      if(g.k==='bar'||g.k==='ez'){const o=g.k==='bar'?barra:ez;o.position.set(...g.p);o.visible=true}
      else if(g.k==='db')mano(g.s==='L'?mL:mR,g.s,a['h'+g.s]);
      else if(g.k==='dbv'){mV.position.set(...g.p);mV.quaternion.setFromUnitVectors(ejeX,V(...g.d).normalize());mV.visible=true}
      else{const o=g.k==='banco'?mkB(g.l||1.1,g.inc||0,g.w||.30):g.k==='colch'?colch:disco;o.position.set(...g.p);o.rotation.set(0,(g.yaw||0)*Math.PI/180,0);o.visible=true}
    }
    return rig.err;
  }
  // encuadre: la figura entera cabe siempre, en todas las fases del movimiento
  const cajas={};
  function puntos(id){if(cajas[id])return cajas[id];const L=[];for(const t of[0,.5,1]){colocar(id,t);rig.bones.forEach(b=>L.push(b.position.clone()));const h=rig.bones[rig.i.head];L.push(V(0,.15,.02).applyQuaternion(h.quaternion).add(h.position));for(const s of['L','R']){const f=rig.at('toe'+s,rig.h[rig.i['toe'+s]].clone().add(V(0,-.05,.08)));L.push(f)}
      todos().forEach(o=>{if(!o.visible)return;const b=new T.Box3().setFromObject(o);for(const x of[b.min.x,b.max.x])for(const y of[b.min.y,b.max.y])for(const z of[b.min.z,b.max.z])L.push(V(x*(o===barra?.93:o===colch?.9:1),y,o===colch?z*.93:z))})}
    return cajas[id]=L}
  function camara(id,az,el,asp,mirror){
    const c=e.cam,L=puntos(id),a=az*Math.PI/180,b=el*Math.PI/180,d=V(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)),r=V(Math.cos(a),0,-Math.sin(a)),u=d.clone().cross(r);
    let k=[1e9,-1e9,1e9,-1e9];for(const p of L)for(const m of mirror?[1,-1]:[1]){const x=p.x*m*r.x+p.z*r.z,y=p.x*m*u.x+p.y*u.y+p.z*u.z;k=[Math.min(k[0],x),Math.max(k[1],x),Math.min(k[2],y),Math.max(k[3],y)]}
    const cx=(k[0]+k[1])/2,cy=(k[2]+k[3])/2,h=Math.max((k[3]-k[2])+.16,((k[1]-k[0])+.18)/asp);
    c.fov=22;c.aspect=asp;let D=h/2/Math.tan(11*Math.PI/180)+.35;const o=r.clone().multiplyScalar(cx).addScaledVector(u,cy);
    // ajuste fino con la perspectiva real
    const ty=Math.tan(11*Math.PI/180),tx=ty*asp;for(let n=0;n<5;n++){let a0=9,a1=-9,b0=9,b1=-9;for(const p of L)for(const m of mirror?[1,-1]:[1]){const w=V(p.x*m,p.y,p.z).sub(o),z=D-w.dot(d),x=w.dot(r)/z/tx,y=w.dot(u)/z/ty;a0=Math.min(a0,x);a1=Math.max(a1,x);b0=Math.min(b0,y);b1=Math.max(b1,y)}
      o.addScaledVector(r,(a0+a1)/2*D*tx).addScaledVector(u,(b0+b1)/2*D*ty);D*=Math.max((a1-a0)/2/.91,(b1-b0)/2/.90)}
    c.position.copy(o).addScaledVector(d,D);c.lookAt(o);c.updateProjectionMatrix();
    const m=V(0,.6,0);e.key.target.position.copy(m);e.key.position.copy(m).add(r.clone().multiplyScalar(-1.2)).add(V(0,4.2,0)).addScaledVector(d,1.9);e.rim.target.position.copy(m);e.rim.position.copy(m).addScaledVector(r,2).addScaledVector(d,-3).add(V(0,2,0));
  }
  // ritmo: baja controlado, pausa corta y sube con fuerza
  const su=x=>x*x*x*(x*(x*6-15)+10);
  const CONC=new Set(['muerto','remobarra','remosupino','pendlay','remo1','remo1b','militar','arnold','curlz','martillo','menton','laterales','pajaros','hipthrust','puente1','stepup','gemelos','elevpiernas']);
  function fase(id,ms){const x=EJ[id];let s=ms/1000*(x.vel||1);if(x.hold){return{t:.5-.5*Math.cos(s*1.5),m:0}}
    if(x.vel){const c=1.5,n=Math.floor(s/c),k=s/c-n;return{t:.5-.5*Math.cos(2*Math.PI*k),m:n%2}}
    const con=CONC.has(id),a=con?1.05:1.9,p=.35,b=con?1.9:1.05,f=.45,c=a+p+b+f,n=Math.floor(s/c);let k=s-n*c,t=k<a?su(k/a):k<a+p?1:k<a+p+b?1-su((k-a-p)/b):0;return{t,m:n%2}}
  function render(dest,id,t,m,az){const w=dest.width,h=dest.height;if(lienzo.width!==w||lienzo.height!==h)e.re.setSize(w,h,false);
    const x=EJ[id],mir=x.mirror&&m;const c=x.cam;camara(id,c[0]+(az||0),c[1],w/h,!!x.mirror);const er=colocar(id,t);
    // al cambiar de lado se refleja la figura
    e.cam.updateMatrixWorld();if(mir){e.sc.scale.x=-1}else e.sc.scale.x=1;
    e.re.render(e.sc,e.cam);const g=dest.getContext('2d');g.clearRect(0,0,w,h);g.drawImage(lienzo,0,0);return er}
  return{listo:e.listo,render,fase,EJ,rig,e,colocar};
}
if(typeof window!=='undefined')window.Figura3D=motor;
