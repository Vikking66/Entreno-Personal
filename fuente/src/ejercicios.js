// Cada ejercicio es una función de t (0 = posición inicial, 1 = final) que devuelve la postura del cuerpo y el material.
import{V,eul}from'./rig.js';
const L=(a,b,t)=>a+(b-a)*t,L3=(a,b,t)=>a.map((v,i)=>L(v,b[i],t));
const BH=.43; // altura del banco
const L2=(a,m,b,t)=>a*(1-t)*(1-2*t)+m*4*t*(1-t)+b*t*(2*t-1); // curva por tres puntos
const mir=v=>[-v[0],v[1],v[2]];
const PRON=[-1,0,0],SUP=[1,0,0],NEU=[0,0,1];
// manos simétricas
const H2=(p,g,e,x={})=>({hL:{p,g,...x},hR:{p:mir(p),g:mir(g),...x},eL:e,eR:mir(e)});
const F2=(x,z,yaw,k,o={})=>({fL:{p:[x,0,z],yaw,...o},fR:{p:[-x,0,z],yaw,...o},kL:k,kR:mir(k)});
// mancuerna vertical sujeta por un extremo: una palma a cada lado del disco. c = centro del disco, d = hacia dónde apuntan los dedos, w = hacia dónde cuelga
const COPA=(c,d,w,e)=>({...H2([.073,c[1],c[2]],[0,d[2],-d[1]],e,{open:.86,flat:1,d}),gear:[{k:'dbv',p:c.map((v,i)=>v+w[i]*.122),d:w}]});
const HIP=[0,.003,.053];
// cadera colocada para que el punto del tronco "pt" (respecto a la cadera) quede en "w"
const anchor=(w,pt,rot)=>{const o=V(...pt).applyQuaternion(eul(...rot));return[w[0]-o.x,w[1]-o.y,w[2]-o.z]};
const col=(q,z,x=.24,r=.587)=>{const s=q.sh('L');const zz=z??s.z,dy=Math.sqrt(Math.max(.01,r*r-(s.x-x)**2-(s.z-zz)**2));return[x,s.y-dy,zz]};
const bar=(p,k='bar')=>({k,p:[0,p[1],p[2]]});
const DB=(q,s,g)=>({k:'db',s});
const banco=(o={})=>({k:'banco',p:[0,0,0],yaw:0,...o});
const st=(t=0)=>({hip:[0,.952,0],rot:[2,0,0],...F2(.13,.12,10,[.12,0,1])});
const sent=(k)=>({hip:[0,L(.955,.50,k),L(0,-.24,k)],rot:[L(3,k.l||36,k),0,0],sp:[L(0,4,k),0,0],nk:[L(0,-18,k),0,0],...F2(.19,.12,20,[.42,0,1])});
const bis=(q,t,z,x,g,e,r=.345)=>{ // curl: la mano gira alrededor del codo
  const s=q.sh('L'),el=[s.x+.03,s.y-.25,s.z-.015],a=L(24,138,t)*Math.PI/180;return[x,el[1]-Math.cos(a)*r,el[2]+Math.sin(a)*r]};
const supino=(h=BH+.10,z=.22)=>({hip:[0,h,z],rot:[-90,0,0],sp:[-7,0,0],nk:[6,0,0],...F2(.30,z+.50,22,[.25,1,.35])});
const cicloPaso=(d)=>(t)=>({ // d=+1 paso adelante, -1 atrás
  hip:[0,L(.95,.555,t),d*.30*t],rot:[L(2,7,t),0,0],nk:[-4,0,0],
  fL:{p:[.11,0,L(.12,.12+(d>0?.62:0),t)],yaw:4},fR:{p:[-.11,0,L(.12,d>0?.0:-.60,t)],yaw:2,pitch:L(0,d>0?52:52,t),flat:1},kL:[.08,0,1],kR:[-.08,0,1],
  arms:q=>{const p=col(q,null,.27);return{...H2(p,NEU,[.3,0,-1]),gear:[DB(q,'L'),DB(q,'R')]}}});
export const EJ={
 sentadilla:{cam:[52,10],f:t=>({...sent(t),arms:q=>{const b=q.at('s3',[0,1.468,-.093]);return{...H2([.36,b.y-.01,b.z+.0],PRON,[.25,-1,-.55],{w:0}),gear:[bar([0,b.y,b.z])]}}})},
 buenosdias:{cam:[68,8],f:t=>({hip:[0,L(.95,.90,t),L(0,-.25,t)],rot:[L(3,72,t),0,0],nk:[L(0,-24,t),0,0],...F2(.15,.12,10,[.14,0,1]),arms:q=>{const b=q.at('s3',[0,1.468,-.093]);const d=V(.25,-1,-.55).applyQuaternion(eul(L(0,60,t),0,0));return{...H2([.36,b.y,b.z],PRON,[d.x,d.y,d.z]),gear:[bar([0,b.y,b.z])]}}})},
 rdl:{cam:[66,8],f:t=>({hip:[0,L(.95,.875,t),L2(0,-.18,-.26,t)],rot:[L(2,66,t),0,0],nk:[L(0,-22,t),0,0],...F2(.12,.12,8,[.12,0,1]),arms:q=>{const p=col(q,L2(.13,.135,.115,t),.25);return{...H2(p,PRON,[.6,0,-1]),gear:[bar(p)]}}})},
 muerto:{cam:[58,9],f:t=>({hip:[0,L2(.60,.845,.95,t),L2(-.27,-.25,0,t)],rot:[L2(56,48,0,t),0,0],nk:[L(-20,0,t),0,0],...F2(.13,.12,10,[.3,0,1]),arms:q=>{const p=col(q,L2(.09,.105,.13,t),.27);return{...H2(p,PRON,[.6,0,-1]),gear:[bar(p)]}}})},
 bulgara:{cam:[64,9],mirror:1,f:t=>({hip:[0,L(.90,.60,t),L(.02,-.03,t)],rot:[L(5,16,t),0,0],nk:[-8,0,0],fL:{p:[.11,0,.34],yaw:4},fR:{p:[-.11,BH+.045,-.66],yaw:0,pitch:158},kL:[.1,0,1],kR:[-.08,-.8,1],arms:q=>({...H2(col(q,null,.27),NEU,[.3,0,-1]),gear:[DB(q,'L'),DB(q,'R'),banco({p:[0,0,-.72],yaw:90})]})})},
 stepup:{cam:[60,9],mirror:1,f:t=>{const u=Math.max(0,Math.min(1,(t-.0)/.85)),v=Math.sin(Math.PI*Math.min(1,t));return{hip:[L(.02,0,t),L(.92,BH+.95,u),L(-.16,.36,Math.min(1,t*1.15))],rot:[L(14,3,t),0,0],nk:[-6,0,0],fL:{p:[.10,BH,.46],yaw:4},fR:{p:[-.11,L(0,BH,Math.min(1,t*1.12))+.13*v*(t>.0?1:0),L(-.10,.46,t*t)],yaw:4,pitch:L(0,0,t)+30*v,flat:0},kL:[.08,0,1],kR:[-.08,0,1],arms:q=>({...H2(col(q,null,.27),NEU,[.3,0,-1]),gear:[DB(q,'L'),DB(q,'R'),banco({p:[0,0,.46],yaw:90,w:.36})]})}}},
 hipthrust:{cam:[68,9],f:t=>{const rot=[L(-52,-90,t),0,0];const h=anchor([0,BH+.015,-.36],[0,.37,-.13],rot);return{hip:h,rot,sp:[L(6,0,t),0,0],nk:[L(18,38,t),0,0],...F2(.17,.62,10,[.12,1,.6]),arms:q=>{const b=V(0,.0,.16).applyQuaternion(eul(...rot)).add(V(...h));return{...H2([.36,b.y,b.z],PRON,[1,.0,-.6]),gear:[bar([0,b.y,b.z]),banco({p:[0,0,-.50],yaw:90})]}}}}},
 puente1:{cam:[66,12],mirror:1,f:t=>{const rot=[L(-90,-116,t),0,0];const h=anchor([0,.012,-.45],[0,.40,-.115],rot);return{hip:h,rot,nk:[L(4,26,t),0,0],fL:{p:[.12,0,.50],yaw:4},fR:{p:[-.11,L(.46,.86,t),L(1.10,1.10,t)],yaw:0,pitch:-62},kL:[.06,1,.3],kR:[-.05,1,.2],arms:q=>({...H2([.33,.012,-.02],[-1,0,-.05],[1,.15,0],{open:1,flat:1,d:[.1,0,1]}),gear:[COLCH()]})}}},
 plancha:{cam:[62,12],hold:1,f:t=>{const h=[0,.335+.008*t,-.10];return{hip:h,rot:[86,0,0],sp:[2-2*t,0,0],nk:[-14,0,0],...F2(.10,-.98,0,[0,-1,.1],{pitch:68,flat:1}),arms:q=>{const s=q.sh('L');return{...H2([.17,.058,s.z+.33],[-.25,1,0],[.05,-1,-.35],{d:[-.12,0,1]}),gear:[COLCH()]}}}}},
 planchalat:{cam:[8,10],hold:1,f:t=>{const a=L(-66,-73,t),h=[-.02,L(.22,.335,t),0];return{hip:h,rot:[0,0,a],sp:[0,0,L(6,-2,t)],nk:[0,0,L(8,4,t)],fL:{p:[-1.0,.075,.06],yaw:0,roll:-68},fR:{p:[-1.0,.175,.05],yaw:0,roll:68},kL:[0,0,1],kR:[0,0,1],arms:q=>{const s=q.sh('L');return{hL:{p:[s.x+.02,.058,s.z+.33],g:[0,1,0],d:[0,0,1],},eL:[.0,-1,-.3],hR:{p:[h[0]-.06,h[1]+.17,.09],g:[1,0,.6],open:.9,flat:1,d:[-.55,-.3,.8]},eR:[.2,1,-.5],gear:[COLCH({yaw:90})]}}}}},
 banca:{cam:[56,20],f:t=>({...supino(),arms:q=>{const s=q.sh('L'),p=[.37,L(s.y+.52,s.y+.215,t),L(s.z+.02,s.z+.17,t)];return{...H2(p,PRON,[1,-.55,.55]),gear:[bar(p),banco({p:[0,0,-.08],l:1.25})]}}})},
 planomanc:{cam:[54,20],f:t=>({...supino(),arms:q=>{const s=q.sh('L'),p=[L(.20,.40,t),L(s.y+.53,s.y+.19,t),L(s.z+.02,s.z+.12,t)];return{...H2(p,[-1,0,L(.1,.45,t)],[1,-.6,.45]),gear:[DB(q,'L'),DB(q,'R'),banco({p:[0,0,-.08],l:1.25})]}}})},
 inclinado:{cam:[58,12],f:t=>{const rot=[-56,0,0];return{hip:[0,BH+.115,.10],rot,sp:[-5,0,0],nk:[8,0,0],...F2(.28,.56,20,[.25,1,.4]),arms:q=>{const s=q.sh('L'),p=[L(.19,.40,t),L(s.y+.53,s.y+.16,t),L(s.z+.05,s.z+.17,t)];return{...H2(p,[-1,0,L(.1,.35,t)],[1,-.8,.1]),gear:[DB(q,'L'),DB(q,'R'),banco({p:[0,0,.10],inc:34})]}}}}},
 frances:{cam:[66,16],f:t=>({...supino(),arms:q=>{const s=q.sh('L'),a=L(6,100,t)*Math.PI/180,el=[s.x-.02,s.y+.245,s.z-.05],p=[.13,el[1]+Math.cos(a)*.345,el[2]-Math.sin(a)*.345];return{...H2(p,[-1,.25,0],[.12,.35,-1].map((v,i)=>i==1?1:v)),eL:[.15,.9,L(.9,.5,t)],eR:[-.15,.9,L(.9,.5,t)],gear:[bar(p,'ez'),banco({p:[0,0,-.08],l:1.25})]}}})},
 pullover:{cam:[70,14],f:t=>{const rot=[-88,0,0],h=anchor([0,BH+.01,-.42],[0,.40,-.125],rot);h[1]-=.02;return{hip:h,rot:[-82,0,0],nk:[10,0,0],...F2(.19,.42,12,[.15,1,.5]),arms:q=>{const s=q.sh('L'),a=L(-4,96,t)*Math.PI/180,r=.52,c=[0,s.y+Math.cos(a)*r,s.z-Math.sin(a)*r];const d=[0,Math.cos(a),-Math.sin(a)];const o=COPA(c,d,d,[1,.1,.4]);o.gear.push(banco({p:[0,0,-.50],yaw:90}));return o}}}},
 remobarra:{cam:[62,9],f:t=>({...inclin(52),arms:q=>{const a=col(q,null,.29),b=q.at('s1',[0,1.04,.17]),p=L3(a,[.29,b.y,b.z],t);return{...H2(p,PRON,[.55,.45,-1]),gear:[bar(p)]}}})},
 remosupino:{cam:[62,9],f:t=>({...inclin(46),arms:q=>{const a=col(q,null,.24),b=q.at('s1',[0,1.02,.17]),p=L3(a,[.24,b.y,b.z],t);return{...H2(p,SUP,[.15,.45,-1]),gear:[bar(p)]}}})},
 pendlay:{cam:[60,9],f:t=>({hip:[0,.80,-.30],rot:[79,0,0],nk:[-22,0,0],...F2(.15,.12,12,[.3,0,1]),arms:q=>{const s=q.sh('L'),b=q.at('s3',[0,1.20,.165]),p=L3([.31,.232,s.z-.02],[.31,b.y,b.z],t);return{...H2(p,PRON,[.7,.4,-.8]),gear:[bar(p)]}}})},
 remo1:{cam:[-58,12],f:t=>remoUna(t)},remo1b:{cam:[-58,12],f:t=>remoUna(t)},
 militar:{cam:[36,6],f:t=>({...st(),rot:[L(-4,0,t),0,0],nk:[L(-6,2,t),0,0],arms:q=>{const s=q.sh('L'),p=[.29,L(s.y+.055,s.y+.56,t),L(s.z+.155,s.z+.0,t)];return{...H2(p,PRON,[.5,-1,.35],{cl:[L(0,16,t),0]}),gear:[bar(p)]}}})},
 arnold:{cam:[34,8],f:t=>({hip:[0,BH+.105,0],rot:[-2,0,0],...F2(.22,.44,18,[.3,.3,1]),arms:q=>{const s=q.sh('L'),u=Math.min(1,t*1.5),p=[L(L(.13,.36,u),.24,Math.max(0,t*2-1)),L(s.y+.06,s.y+.56,t*t*.4+t*.6),L(s.z+.27,s.z+.03,u)],an=L(0,180,u)*Math.PI/180;return{...H2(p,[Math.cos(an),0,Math.sin(an)*.8],[L(.15,.9,u),-1,L(.5,.05,u)],{cl:[L(0,16,t),0]}),gear:[DB(q,'L'),DB(q,'R'),banco({p:[0,0,-.02],yaw:90})]}}})},
 curlz:{cam:[42,7],f:t=>({...st(),arms:q=>{const p=bis(q,t,0,.20);return{...H2(p,[.93,-.36,0],[.08,L(-.1,-1,t),L(-1,-.25,t)]),gear:[bar(p,'ez')]}}})},
 martillo:{cam:[42,7],f:t=>({...st(),arms:q=>{const p=bis(q,t,0,.25),a=L(12,138,t)*Math.PI/180;return{...H2(p,[0,Math.sin(a),Math.cos(a)],[.08,L(-.1,-1,t),L(-1,-.25,t)]),gear:[DB(q,'L'),DB(q,'R')]}}})},
 menton:{cam:[30,7],f:t=>({...st(),arms:q=>{const s=q.sh('L'),a=col(q,.17,.19,.575),p=L3(a,[.21,s.y-.10,s.z+.17],t);return{...H2(p,PRON,[1,L(0,.9,t),L(-.6,-.1,t)],{cl:[L(0,9,t),0]}),gear:[bar(p,'ez')]}}})},
 laterales:{cam:[22,7],f:t=>({...st(),rot:[5,0,0],arms:q=>{const s=q.sh('L'),a=L(9,86,t)*Math.PI/180,p=[s.x+Math.sin(a)*.565,s.y-Math.cos(a)*.565,s.z+.08];return{...H2(p,[0,0,1],[.2*(1-t),L(0,.15,t),-1],{cl:[L(0,7,t),0]}),gear:[DB(q,'L'),DB(q,'R')]}}})},
 pajaros:{cam:[34,10],f:t=>({...inclin(68),arms:q=>{const s=q.sh('L'),a=L(4,84,t)*Math.PI/180,p=[s.x*.85+Math.sin(a)*.55,s.y-Math.cos(a)*.55,s.z+.05];return{...H2(p,[-.2,0,1],[.4,.8,-.6]),gear:[DB(q,'L'),DB(q,'R')]}}})},
 fondos:{cam:[60,10],f:t=>({hip:[0,L(.465,.26,t),L(.15,.18,t)],rot:[L(-4,3,t),0,0],nk:[0,0,0],...F2(.11,.93,6,[.05,1,.2],{pitch:-28}),arms:q=>({...H2([.23,BH+.008,.0],[-1,0,.0],[.12,.2,-1],{open:.82,flat:1,d:[.03,0,1]}),gear:[banco({p:[0,0,-.12],yaw:90})]})})},
 goblet:{cam:[44,9],f:t=>({...sent(t),rot:[L(1,22,t),0,0],nk:[L(0,-8,t),0,0],arms:q=>{const b=q.at('s3',[0,1.41,.23]);return COPA([0,b.y,b.z],[0,1,.12],[0,-1,0],[0,-1,-.1])}})},
 frontal:{cam:[48,9],f:t=>({...sent(t),rot:[L(0,20,t),0,0],nk:[L(0,-8,t),0,0],arms:q=>{const b=q.at('s3',[0,1.462,.135]),l=L(0,20,t);return{...H2([.285,b.y+.0,b.z],PRON,[-.25,-.45,1],{open:.12,d:[.12,.75,-1]}),gear:[bar([0,b.y,b.z])]}}})},
 zancadas:{cam:[62,9],mirror:1,f:cicloPaso(1)},inversa:{cam:[62,9],mirror:1,f:cicloPaso(-1)},
 rdl1:{cam:[64,8],mirror:1,f:t=>({hip:[L(.0,.05,t),L(.95,.915,t),L(0,-.12,t)],rot:[L(2,76,t),0,0],nk:[L(0,-22,t),0,0],fL:{p:[.08,0,.12],yaw:4},fR:{p:[-.11,L(.0,1.06,t),L(.10,-1.35,t)],yaw:0,pitch:L(0,86,t)},kL:[.08,0,1],kR:[-.05,L(0,-1,t),L(1,.1,t)],arms:q=>{const p=col(q,null,.24),r=mir(p);return{...H2(p,PRON,[.6,0,-1]),hL:{p:[L(.27,.40,t),q.sh('L').y-L(.55,.35,t),q.sh('L').z+.02],g:[0,0,1],open:.55},hR:{p:[-L(.26,.17,t),r[1],r[2]],g:[L(0,1,t),0,L(1,.25,t)]},gear:[DB(q,'R')]}}})},
 gemelos:{cam:[58,7],f:t=>({hip:[0,L(.975,1.075,t),L(.03,.075,t)],rot:[2,0,0],...F2(.11,.12,6,[.1,0,1],{pitch:L(-7,40,t),flat:1}),fL:{p:[.11,.05,.12],yaw:6,pitch:L(-12,40,t),flat:1},fR:{p:[-.11,.05,.12],yaw:6,pitch:L(-12,40,t),flat:1},arms:q=>{const b=q.at('s3',[0,1.468,-.093]);return{...H2([.36,b.y-.01,b.z],PRON,[.25,-1,-.55]),gear:[bar([0,b.y,b.z]),{k:'disco',p:[0,0,.17]}]}}})},
 deadbug:{cam:[62,18],mirror:1,f:t=>({hip:[0,.125,.10],rot:[-90,0,0],nk:[8,0,0],fL:{p:[.11,.50,.62],yaw:0,pitch:-10},fR:{p:[-.11,L(.50,.20,t),L(.62,1.03,t)],yaw:0,pitch:L(-10,-62,t)},kL:[.02,1,.1],kR:[-.02,1,.1],arms:q=>{const s=q.sh('L'),a=L(0,82,t)*Math.PI/180;return{hL:{p:[.19,s.y+Math.cos(a)*.57,s.z-Math.sin(a)*.57],g:[-1,0,0],open:.9},eL:[1,0,.3],hR:{p:[-.19,s.y+.57,s.z],g:[1,0,0],open:.9},eR:[-1,0,.3],gear:[COLCH()]}}})},
 elevpiernas:{cam:[66,14],f:t=>{const a=L(5,86,t)*Math.PI/180,h=[0,.125,.05],r=1.25;return{hip:h,rot:[-90,0,0],nk:[10,0,0],...F2(.07,0,0,[.02,Math.cos(a),-Math.sin(a)]),fL:{p:[.07,h[1]+Math.sin(a)*r-Math.cos(a)*.0,h[2]+Math.cos(a)*r],yaw:0,pitch:L(-55,-140,t)},fR:{p:[-.07,h[1]+Math.sin(a)*r,h[2]+Math.cos(a)*r],yaw:0,pitch:L(-55,-140,t)},arms:q=>({...H2([.24,.012,.03],[-1,0,0],[1,.1,0],{open:1,flat:1,d:[0,0,1]}),gear:[COLCH()]})}}},
 // --- cardio y peso corporal
 flexiones:{cam:[60,11],f:t=>{const a=L(71,85,t);const rot=[a,0,0],h=anchor([0,0,-1.02],[0,-.95,-.0],rot);return{hip:[0,h[1]+.045,h[2]],rot,nk:[-12,0,0],...F2(.10,-.985,0,[0,-1,.1],{pitch:L(58,70,t),flat:1}),arms:q=>({...H2([.29,.012,.40],[-1,0,.12],[1,.3,-1],{open:1,flat:1,d:[.05,0,1]}),gear:[COLCH({p:[0,0,-.2]})]})}}},
 escaladores:{cam:[62,10],mirror:1,vel:3,f:t=>{const rot=[72,0,0],h=[0,.50,-.14];return{hip:h,rot,sp:[8*t,0,0],nk:[-14,0,0],fL:{p:[.10,L(0,.06,t)+.07*Math.sin(Math.PI*t),L(-.95,-.02,t)],yaw:0,pitch:L(60,50,t),flat:1},fR:{p:[-.10,0,-.95],yaw:0,pitch:60,flat:1},kL:[.12,-.6,1],kR:[-.02,-1,.1],arms:q=>({...H2([.23,.012,.37],[-1,0,.1],[1,.2,-.8],{open:1,flat:1,d:[.03,0,1]}),gear:[COLCH({p:[0,0,-.2]})]})}}},
 swing:{cam:[64,8],vel:1.7,f:t=>({hip:[0,L(.84,.95,t),L(-.24,.02,t)],rot:[L(56,-3,t),0,0],nk:[L(-20,0,t),0,0],...F2(.22,.12,16,[.3,0,1]),arms:q=>{const s=q.sh('L'),a=L(-34,86,t)*Math.PI/180,d=[0,-Math.cos(a),Math.sin(a)],c=[0,s.y+d[1]*.55,s.z+d[2]*.55];return COPA(c,d,d,[.8,-.2,-.6])}})},
 saltos:{cam:[14,7],vel:2.4,f:t=>{const j=Math.sin(Math.PI*t)*.07;return{hip:[0,L(.95,.915,t)+j,0],rot:[2,0,0],fL:{p:[L(.09,.36,t),j,.12],yaw:L(5,16,t),pitch:20*Math.sin(Math.PI*t),flat:1},fR:{p:[-L(.09,.36,t),j,.12],yaw:L(5,16,t),pitch:20*Math.sin(Math.PI*t),flat:1},kL:[.3,0,1],kR:[-.3,0,1],arms:q=>{const s=q.sh('L'),a=L(12,166,t)*Math.PI/180;return{...H2([s.x+Math.sin(a)*.56,s.y-Math.cos(a)*.56,s.z+.05],[0,L(0,.2,t),1],[.1,0,-1],{open:.85,cl:[L(0,20,t),0]}),gear:[]}}}}},
 rodillas:{cam:[56,7],mirror:1,vel:3,f:t=>{const j=.03*Math.sin(Math.PI*t);return{hip:[0,.95+j,0],rot:[4,L(4,-4,t),0],fL:{p:[.10,L(.0,.52,t),L(.10,.24,t)],yaw:2,pitch:L(0,22,t)},fR:{p:[-.09,0,.12],yaw:2,pitch:L(4,22,t),flat:1},kL:[.05,.3,1],kR:[-.05,0,1],arms:q=>{const l=q.sh('L'),r=q.sh('R');const m=(s,u,sg)=>({p:[sg*.24,s.y+L(-.27,-.12,u),s.z+L(.06,.30,u)],g:[-sg*.2,L(.75,1,u),L(.65,-.4,u)],open:.15});return{hL:m(l,L(.75,0,t),1),hR:m(r,L(0,1,t),-1),eL:[.25,-.5,-1],eR:[-.25,-.5,-1],gear:[]}}}}},
};
function COLCH(o={}){return{k:'colch',p:[0,0,0],yaw:0,...o}}
function inclin(a){return{hip:[0,.875,-.22],rot:[a,0,0],nk:[-22,0,0],...F2(.15,.12,10,[.25,0,1])}}
function remoUna(t){return{hip:[.06,.90,-.30],rot:[80,0,0],sp:[0,L(5,-7,t),0],nk:[-20,0,0],
 fL:{p:[.12,BH+.06,-.83],yaw:0,pitch:112},fR:{p:[-.24,0,-.16],yaw:12},kL:[.02,-1,.5],kR:[-.12,0,1],
 arms:q=>{const l=q.sh('L'),r=q.sh('R'),w=q.at('hips',[-.17,1.0,.02]);const a=[r.x-.03,r.y-.535,r.z],b=[-.235,w.y+.02,w.z+.16];return{hL:{p:[.14,BH+.008,l.z+.07],g:[-1,0,.15],open:.95,flat:1,d:[.1,0,1]},eL:[1,0,-.5],hR:{p:L3(a,b,t),g:[0,0,1]},eR:[-.2,1,-.6],gear:[DB(q,'R'),banco({p:[.10,0,-.18],l:1.25})]}}}}
