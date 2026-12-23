// Esqueleto: coloca el cuerpo resolviendo brazos y piernas hacia las manos y los pies (cinemática inversa).
import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),rad=Math.PI/180;
const eul=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x*rad,y*rad,z*rad,'YXZ'));
function basis(d,h){const a=d.clone().normalize(),b=h.clone().addScaledVector(a,-h.dot(a)).normalize(),c=a.clone().cross(b);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(a,b,c))}
export class Rig{
  constructor(M){
    this.names=M.bones;this.i={};M.bones.forEach((n,i)=>this.i[n]=i);
    this.h=M.heads.map(a=>V(...a));this.sole=M.sole;this.tips={};for(const k in M.tips)this.tips[k]=V(...M.tips[k]);
    this.bones=M.bones.map((n,i)=>{const b=new T.Bone();b.name=n;b.position.copy(this.h[i]);return b});
    this.inv=this.h.map(p=>new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z));
    const H=n=>this.h[this.i[n]];this.H=H;this.R={};
    for(const s of['L','R']){const sg=s==='L'?1:-1,r=this.R[s]={};
      r.ua=H('la1'+s).clone().sub(H('ua1'+s));r.fa=H('hand'+s).clone().sub(H('la1'+s));
      r.uaL=r.ua.length();r.faL=r.fa.length();
      const hinge=r.ua.clone().cross(r.fa).normalize();r.hu=hinge.clone();
      const mid=H('f31'+s).clone(),idx=H('f21'+s),pin=H('f51'+s);r.hd=mid.clone().sub(H('hand'+s));r.hg=idx.clone().sub(pin).normalize();
      r.handB=basis(r.hd,r.hg);r.palm=r.hd.clone().normalize().cross(r.hg).multiplyScalar(-sg).normalize();
      // punto de agarre: bajo los nudillos, por el lado de la palma
      r.grip=mid.clone().sub(H('hand'+s)).multiplyScalar(1.02).addScaledVector(r.palm,.030);
      r.th=H('shin'+s).clone().sub(H('th1'+s));r.sh=H('foot'+s).clone().sub(H('shin'+s));r.thL=r.th.length();r.shL=r.sh.length();
      const fd=H('toe'+s).clone().sub(H('foot'+s));fd.y=0;r.footYaw=Math.atan2(fd.x,fd.z);
      r.ball=H('toe'+s).clone();r.ball.y=-this.sole;r.ankle=H('foot'+s).clone();
      r.bThigh=basis(r.th,X);r.bShin=basis(r.sh,X);
      r.bUa=basis(r.ua,hinge);r.bFa=basis(r.fa,hinge);
    }
  }
  set(n,p,q){const b=this.bones[this.i[n]];b.position.copy(p);b.quaternion.copy(q)}
  // punto de reposo x del hueso n llevado al mundo
  at(n,x){const b=this.bones[this.i[n]];return x.clone().sub(this.h[this.i[n]]).applyQuaternion(b.quaternion).add(b.position)}
  pose(P){
    const H=this.H;
    // tronco. P.pel posición de la cadera, P.rot [inclinación, giro, ladeo], P.sp [flexión, giro, ladeo] de la columna
    let q=eul(...P.rot);this.set('hips',V(...P.pel),q);let prev='hips';
    const sp=P.sp||[0,0,0],ch=[['s1',.3],['s2',.3],['s3',.4]];
    for(const[n,k]of ch){const p=this.at(prev,H(n));q=q.clone().multiply(eul(sp[0]*k,sp[1]*k,sp[2]*k));this.set(n,p,q);prev=n}
    const nk=P.nk||[0,0,0];
    for(const[n,k]of[['neck',.5],['head',.5]]){const p=this.at(prev,H(n));q=q.clone().multiply(eul(nk[0]*k,nk[1]*k,nk[2]*k));this.set(n,p,q);prev=n}
    for(const s of['L','R']){this.leg(s,P['f'+s],P['k'+s],P);this.arm(s,P['h'+s],P['e'+s],P)}
  }
  ik(a,t,l1,l2,pole){
    const d=t.clone().sub(a);let L=d.length();const m=(l1+l2)*.9995;let tt=t.clone();if(L>m){tt=a.clone().addScaledVector(d,m/L);L=m}
    this.err=Math.max(this.err||0,tt.distanceTo(t));
    const n=d.clone().normalize(),x=(l1*l1-l2*l2+L*L)/(2*L),y=Math.sqrt(Math.max(0,l1*l1-x*x));
    const p=pole.clone().addScaledVector(n,-pole.dot(n)).normalize();
    return{mid:a.clone().addScaledVector(n,x).addScaledVector(p,y),end:tt,hinge:p.clone().cross(n).normalize()};
  }
  // f: {p:[x,y,z] punto bajo la bola del pie, yaw, pitch (talón arriba +), flat: los dedos siguen planos}
  leg(s,f,k){
    const r=this.R[s],sg=s==='L'?1:-1,hip=this.at('hips',H_(this,'th1'+s));
    const yaw=Q().setFromAxisAngle(Y,f.yaw*rad*sg-r.footYaw),pit=Q().setFromAxisAngle(V(Math.cos(f.yaw*rad*sg),0,-Math.sin(f.yaw*rad*sg)),(f.pitch||0)*rad),rol=f.roll?Q().setFromAxisAngle(V(Math.sin(f.yaw*rad*sg),0,Math.cos(f.yaw*rad*sg)),f.roll*rad*sg):Q();
    const fq=rol.multiply(pit).multiply(yaw),ball=V(...f.p),ank=r.ankle.clone().sub(r.ball).applyQuaternion(fq).add(ball);
    const o=this.ik(hip,ank,r.thL,r.shL,V(...k)),d1=o.mid.clone().sub(hip),d2=o.end.clone().sub(o.mid);
    const qt=basis(d1,o.hinge).multiply(r.bThigh.clone().invert()),qs=basis(d2,o.hinge).multiply(r.bShin.clone().invert());
    const hq=this.bones[0].quaternion;
    const swing=Q().setFromUnitVectors(r.th.clone().normalize().applyQuaternion(hq),d1.clone().normalize()).multiply(hq);
    const q1=swing.clone().slerp(qt,.55);
    this.set('th1'+s,hip,q1);this.set('th2'+s,this.at('th1'+s,H_(this,'th2'+s)),qt);
    // mantiene el muslo recto aunque se reparta el giro
    this.set('shin'+s,o.mid,qs);this.set('foot'+s,o.end,fq);
    const tq=f.flat?yaw.clone():fq;this.set('toe'+s,this.at('foot'+s,H_(this,'toe'+s)),tq);
  }
  // h: {p punto de agarre, g eje del agarre (hacia el pulgar), open: 0 puño 1 abierta, d: dirección fija de la mano, w: muñeca}
  arm(s,h,e){
    const r=this.R[s],c=h.cl||[0,0],sg=s==='L'?1:-1;
    const cq=this.bones[this.i.s3].quaternion.clone().multiply(eul(0,c[1]*-sg,c[0]*sg));
    this.set('clav'+s,this.at('s3',H_(this,'clav'+s)),cq);
    const sh=this.at('clav'+s,H_(this,'ua1'+s)),g=V(...h.g).normalize(),tgt=V(...h.p),pole=V(...e);
    let hd=h.d?V(...h.d).normalize():tgt.clone().sub(sh).normalize(),hq,o;
    for(let k=0;k<6;k++){
      const gg=h.d?g:g; // el eje de agarre manda; la mano sigue al antebrazo
      const dd=hd.clone().addScaledVector(gg,-hd.dot(gg)).normalize();
      hq=basis(dd,gg).multiply(r.handB.clone().invert());
      const wr=tgt.clone().sub((h.flat?r.flat||(r.flat=r.hd.clone().multiplyScalar(.9).addScaledVector(r.palm,.022)):r.grip).clone().applyQuaternion(hq));
      o=this.ik(sh,wr,r.uaL,r.faL,pole);
      if(!h.d){hd=o.end.clone().sub(o.mid).normalize();if(h.w)hd.applyAxisAngle(g,h.w*rad*sg)}
    }
    const d1=o.mid.clone().sub(sh),d2=o.end.clone().sub(o.mid);
    const qu=basis(d1,o.hinge).multiply(r.bUa.clone().invert()),qf=basis(d2,o.hinge).multiply(r.bFa.clone().invert());
    const swing=Q().setFromUnitVectors(r.ua.clone().normalize().applyQuaternion(cq),d1.clone().normalize()).multiply(cq);
    this.set('ua1'+s,sh,swing.clone().slerp(qu,.45));
    this.set('ua2'+s,sh.clone().addScaledVector(d1.clone().normalize(),H_(this,'ua2'+s).distanceTo(H_(this,'ua1'+s))),qu);
    // giro de la muñeca repartido por el antebrazo
    const ax=d2.clone().normalize(),rel=hq.clone().multiply(qf.clone().invert());
    let tw=2*Math.atan2(V(rel.x,rel.y,rel.z).dot(ax),rel.w);if(tw>Math.PI)tw-=2*Math.PI;if(tw<-Math.PI)tw+=2*Math.PI;
    (this.tw||(this.tw={}))[s]=tw/rad;
    const T1=a=>Q().setFromAxisAngle(ax,tw*a).multiply(qf);
    this.set('la1'+s,o.mid,T1(.22));this.set('la2'+s,o.mid.clone().addScaledVector(ax,H_(this,'la2'+s).distanceTo(H_(this,'la1'+s))),T1(.72));
    this.set('hand'+s,o.end,hq);
    const cu=1-(h.open||0),C=[0,[8,22,20],[62,82,45],[66,86,48],[70,88,50],[74,90,50]];
    for(let f=1;f<=5;f++){let par='hand'+s,q2=hq.clone();
      for(let k=1;k<=3;k++){const n='f'+f+k+s,p=this.at(par,H_(this,n));
        const axl=f===1?r.hd.clone().normalize():r.hg; // el pulgar cierra sobre los dedos
        const an=(f===1?C[1][k-1]*1.4:C[f][k-1])*rad*cu*(f===1?-1:1)*sg;
        q2=q2.clone().multiply(Q().setFromAxisAngle(axl,an));this.set(n,p,q2);par=n}}
  }
}
const H_=(R,n)=>R.h[R.i[n]];
export{V,Q,eul,rad,basis};
