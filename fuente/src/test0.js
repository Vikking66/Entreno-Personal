import{crearEscena}from'./escena.js';
window.T0=async(w,h)=>{const c=document.createElement('canvas');document.body.append(c);const e=crearEscena(HUMANO,c);await e.listo;e.re.setSize(w,h);window.E=e;e.sc.background=new e.T.Color(0xeef5f2);
 window.shot=(cx,cy,cz,tx,ty,tz,fov=26)=>{e.cam.fov=fov;e.cam.aspect=w/h;e.cam.updateProjectionMatrix();e.cam.position.set(cx,cy,cz);e.cam.lookAt(tx,ty,tz);e.key.position.set(1.5,3.5,3);e.rim.position.set(-2,2.5,-3);e.re.render(e.sc,e.cam)}};
