// Plũme — 3D ring library (switched off by the owner). Loaded only when window.RING_ON is true.
// Holds the ring's CSS and JS (DOM ring, Cover Flow, WebGL renderer). index.html still builds the
// ring markup in render() when RING_ON is on, and calls window.ringInit() after each change.
(()=>{ const st=document.createElement("style"); st.id="ringcss"; st.textContent="body.ringon #grid,body.ringon #feat{display:none}\n#ring{position:relative;height:max(460px,calc(100svh - 300px));margin:0 -16px 8px;touch-action:none;contain:layout paint;user-select:none;-webkit-user-select:none;overflow:hidden}\n#ring .rst{position:absolute;inset:0 0 60px;perspective:1000px;perspective-origin:50% 20%}\n#ring .rg{position:absolute;left:50%;top:50%;margin-top:-140px;width:0;height:0;transform-style:preserve-3d;will-change:transform}\n#ring .ri{position:absolute;left:-88px;top:0;width:176px;height:250px;cursor:pointer}\n#ring .rf{width:100%;height:100%;border-radius:14px;overflow:hidden;background:#140d1f;box-shadow:0 0 0 .5px rgba(220,200,255,.28);animation:rFloat 5s ease-in-out infinite;backface-visibility:hidden;-webkit-backface-visibility:hidden}\n#ring.moving .rf{animation-play-state:paused}\n#ring .rf img{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;-webkit-user-drag:none}\n#ring.off .rf,#ring.off .rgl,#ring.off .rgl *,#ring.off .rgcap,#ring.off .rgcap *{animation-play-state:paused!important}\n#ring canvas.r3{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:1}\n#ring.gl .rg{visibility:hidden}\n@keyframes rFloat{0%,100%{transform:translate3d(0,0,0)}50%{transform:translate3d(0,-13px,0)}}\n#ring .rgl{position:absolute;left:50%;bottom:118px;width:300px;height:40px;margin-left:-150px;border-radius:50%;background:radial-gradient(closest-side,rgba(155,107,214,.45),transparent);pointer-events:none}\n#ring .rgcap{position:absolute;left:0;right:0;bottom:44px;text-align:center;pointer-events:none}\n#ring .rgcap h4{all:unset;display:block;width:100%;text-align:center;font-family:var(--display);font-weight:700;font-size:28px;line-height:1.3;color:#f3eaff;text-shadow:0 0 16px rgba(155,107,214,.55)}\n#ring .rhint{position:absolute;left:0;right:0;bottom:12px;text-align:center;font-size:11px;color:rgba(220,205,245,.4);pointer-events:none}\nbody.ringon .scrim{align-items:center!important;padding:16px!important}\nbody.ringon .modal{border-radius:30px!important;margin:0!important;max-height:84vh}\nbody.ringon .modal::before{display:none}\nbody.ringon .scrim.on{animation:scrIn .25s ease-out both}\nbody.ringon .scrim.on .modal{animation:popIn .42s cubic-bezier(.2,.9,.25,1.12) both;transform-origin:50% 40%}\n@keyframes popIn{from{opacity:0;transform:scale(.55) translate3d(0,20px,0)}to{opacity:1;transform:none}}\n#ring .rf{position:relative}\n#ring .rnew .rf{animation-name:rFloatN;box-shadow:0 0 0 2px #efe6ff,0 0 0 5px rgba(155,107,214,.55),0 0 50px 8px rgba(170,130,255,.45),0 24px 44px rgba(0,0,0,.7)}\n@keyframes rFloatN{0%,100%{transform:translate3d(0,0,0) scale(1.08)}50%{transform:translate3d(0,-13px,0) scale(1.08)}}\n#ring .rnew .rf::before{content:\"\";position:absolute;z-index:3;top:0;right:16px;width:24px;height:54px;background:linear-gradient(#f3f0ff,#c9c2dc);clip-path:polygon(0 0,100% 0,100% 100%,50% 78%,0 100%);box-shadow:0 2px 6px rgba(0,0,0,.4)}\n#ring .rnew .rf::after{content:\"\";position:absolute;z-index:2;top:0;bottom:0;left:-60%;width:60%;background:linear-gradient(105deg,transparent 20%,rgba(255,255,255,.42) 50%,transparent 80%);animation:rShine 4.5s ease-in-out infinite;will-change:transform}\n@keyframes rShine{0%,55%{transform:translate3d(0,0,0)}85%,100%{transform:translate3d(270%,0,0)}}\n#ring .rgnew{display:none;margin:4px 0 0;font:500 13px \"IBM Plex Sans Arabic\",sans-serif;color:#d8c4f7}\n#ring.fnew .rgnew{display:block}\n#ring.land .rnew .rf{animation:rFloatN 5s ease-in-out infinite,rLand .9s cubic-bezier(.2,.9,.25,1.2)}\n@keyframes rLand{0%{filter:brightness(1)}35%{filter:brightness(1.35)}100%{filter:brightness(1)}}\n#ring.flow .rst{perspective:900px;perspective-origin:50% 45%}\n#ring.flow .rf{animation:none!important;border-radius:6px 12px 12px 6px}\n#ring.flow .rst::after{content:\"\";position:absolute;left:-10px;right:-10px;top:calc(50% + 111px);height:14px;background:linear-gradient(#3a2a4e,#1d1428 60%,#0d0914);box-shadow:0 10px 24px rgba(0,0,0,.6),inset 0 1px 0 rgba(220,200,255,.35)}\n#ring.flow .rgl{display:none}\n#ring.flow .ri{transition:none}\n#ring.flow .rgl{opacity:.6}"; document.head.appendChild(st); })();
// ---- floating ring of covers  ----
(()=>{ const el=document.getElementById("ring"); let ang=0, vel=0, drag=null, raf=0, items=[], step=0, R=0, cap=null, front=-1;
  const norm=a=>((a%360)+360)%360, isFlow=()=>el.classList.contains("flow");
  // Cover Flow layout: pos = ang/step (continuous index of the centred cover)
  const drawFlow=rg=>{ rg.style.transform="none"; const pos=ang/step; let f=Math.max(0,Math.min(items.length-1,Math.round(pos)));
    items.forEach((it,i)=>{ const o=i-pos, a=Math.abs(o), s=Math.sign(o);
      const x = a<=1 ? -o*112 : -s*(112+(a-1)*24), z = a<=1 ? 70-a*70 : -(a-1)*4, ry = a<=1 ? o*82 : s*82;
      it.style.transform=`translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg)`;
      it.style.zIndex=String(1000-Math.round(a*10)); it.style.opacity = a>8 ? "0" : "1"; it.firstChild.style.opacity="1"; });
    if(f!==front && cap){ front=f; cap.textContent=items[f].dataset.t; el.classList.toggle("fnew",items[f].classList.contains("rnew")); } };
  // WebGL ring (owner preview): one canvas, GPU draws all covers; DOM ring hidden
  const GL={on:false};
  GL.init=()=>{ GL.on=false; el.classList.remove("gl"); if(GL.raf){cancelAnimationFrame(GL.raf);GL.raf=0;}
    const want=!/[?&]gl=0/.test(location.search); if(!want||isFlow()||!items.length) return;
    const rst=el.querySelector(".rst"); if(!rst) return;
    let cv=rst.querySelector("canvas.r3"); if(!cv){ cv=document.createElement("canvas"); cv.className="r3"; rst.appendChild(cv); }
    const g=GL.g&&GL.cv===cv?GL.g:cv.getContext("webgl",{antialias:true,alpha:true,premultipliedAlpha:true});
    if(!g){ cv.remove(); return; }
    if(GL.cv!==cv){ GL.cv=cv; GL.g=g; GL.tex={};
      const sh=(ty,src)=>{ const s=g.createShader(ty); g.shaderSource(s,src); g.compileShader(s); return s; };
      const pr=g.createProgram();
      g.attachShader(pr,sh(g.VERTEX_SHADER,"attribute vec4 p;attribute vec2 u;uniform vec2 S;varying vec2 v;void main(){v=u;gl_Position=vec4((p.x/S.x*2.-1.)*p.w,(1.-p.y/S.y*2.)*p.w,p.z*p.w,p.w);}"));
      g.attachShader(pr,sh(g.FRAGMENT_SHADER,"precision mediump float;varying vec2 v;uniform sampler2D T;uniform vec4 C;uniform float H;void main(){vec2 q=v*vec2(176.,250.);vec2 d=abs(q-vec2(88.,125.))-vec2(74.,111.);float r=length(max(d,0.))+min(max(d.x,d.y),0.)-14.;float a=clamp(.5-r,0.,1.);vec4 c=H>.5?texture2D(T,C.xy+v*C.zw):vec4(.078,.051,.122,1.);float e=clamp(1.-abs(r+.6),0.,1.)*.28;c.rgb=mix(c.rgb,vec3(.86,.78,1.),e);gl_FragColor=vec4(c.rgb*a,a);}"));
      g.linkProgram(pr); g.useProgram(pr); GL.pr=pr;
      GL.lp=g.getAttribLocation(pr,"p"); GL.lu=g.getAttribLocation(pr,"u");
      GL.uS=g.getUniformLocation(pr,"S"); GL.uC=g.getUniformLocation(pr,"C"); GL.uH=g.getUniformLocation(pr,"H");
      GL.bp=g.createBuffer(); GL.bu=g.createBuffer();
      g.bindBuffer(g.ARRAY_BUFFER,GL.bu); g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,1,0,1,1,0,0,1,1,0,1]),g.STATIC_DRAW);
      g.enableVertexAttribArray(GL.lu); g.vertexAttribPointer(GL.lu,2,g.FLOAT,false,0,0);
      g.enableVertexAttribArray(GL.lp);
      g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.enable(g.BLEND); g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
    }
    // textures
    items.forEach(it=>{ const id=it.dataset.id; if(GL.tex[id]) return; const im=new Image(); const T=GL.tex[id]={t:null,c:[0,0,1,1]};
      const up=()=>{ const g=GL.g; const tx=g.createTexture(); g.bindTexture(g.TEXTURE_2D,tx);
        g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);
        g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR); g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
        g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
        const ar=im.naturalWidth/im.naturalHeight, tr=176/250; T.c = ar>tr ? [(1-tr/ar)/2,0,tr/ar,1] : [0,(1-ar/tr)/2,1,ar/tr]; T.t=tx; };
      im.onload=up; im.onerror=()=>{ im.onerror=null; im.src="stories/"+id+".jpg"; };
      im.src="stories/t/"+id+".jpg"; });
    GL.size=()=>{ const r=GL.cv.getBoundingClientRect(), dpr=Math.min(2,window.devicePixelRatio||1); GL.W=r.width; GL.H=r.height;
      const w=Math.round(r.width*dpr), h=Math.round(r.height*dpr); if(GL.cv.width!==w||GL.cv.height!==h){ GL.cv.width=w; GL.cv.height=h; } GL.g.viewport(0,0,w,h); };
    GL.size(); GL.on=true; el.classList.add("gl"); GL.t0=performance.now(); GL.ph=0; GL.lt=GL.t0;
    const fr=now=>{ GL.raf=requestAnimationFrame(fr); if(!GL.on||document.hidden||el.classList.contains("off")) return; GL.render(now); };
    GL.raf=requestAnimationFrame(fr); };
  GL.render=now=>{ const g=GL.g, W=GL.W, H=GL.H; if(!W) return;
    const dt=Math.min(50,now-GL.lt); GL.lt=now; if(!el.classList.contains("moving")) GL.ph+=dt;
    g.clearColor(0,0,0,0); g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT); g.uniform2f(GL.uS,W,H);
    const ox=W/2, oy=H*0.2, D=1000, gx=W/2, gy=H/2-140, cx=Math.cos(-9*Math.PI/180), sx=Math.sin(-9*Math.PI/180);
    items.forEach((it,i)=>{ const T=GL.tex[it.dataset.id]; const ph=((GL.ph/1000+(i*0.71)%5)/5)*2*Math.PI;
      const bob=-13*(0.5-0.5*Math.cos(ph)); const th=(ang-i*step)*Math.PI/180, ct=Math.cos(th), st=Math.sin(th);
      const cn=[[-88,0],[88,0],[88,250],[-88,250]];
      // build two triangles (u order 00,10,11,00,11,01)
      const V=[]; for(let k=0;k<4;k++){ const lx=cn[k][0], ly=cn[k][1]+bob, lz=R;
        let x=lx*ct+lz*st, z=-lx*st+lz*ct, y=ly; const y2=y*cx-z*sx, z2=y*sx+z*cx; z=z2-R; y=y2;
        const X=gx+x, Y=gy+y, w=(D-z)/D; V.push([ox*w+(X-ox), oy*w+(Y-oy), -z/4000, w]); }
      const ord=[0,1,2,0,2,3], arr=new Float32Array(24); ord.forEach((k,j)=>{ const q=V[k]; arr[j*4]=q[0]/q[3]; arr[j*4+1]=q[1]/q[3]; arr[j*4+2]=q[2]; arr[j*4+3]=q[3]; });
      g.bindBuffer(g.ARRAY_BUFFER,GL.bp); g.bufferData(g.ARRAY_BUFFER,arr,g.DYNAMIC_DRAW); g.vertexAttribPointer(GL.lp,4,g.FLOAT,false,0,0);
      if(T&&T.t){ g.bindTexture(g.TEXTURE_2D,T.t); g.uniform4f(GL.uC,T.c[0],T.c[1],T.c[2],T.c[3]); g.uniform1f(GL.uH,1); } else g.uniform1f(GL.uH,0);
      g.drawArrays(g.TRIANGLES,0,6); }); };
  window.addEventListener("resize",()=>{ if(GL.on) GL.size(); });
  // pause everything in the ring while it is off screen or covered (reader, story card, Thoughts)
  const cov=()=>{ const r=document.getElementById("reader"), tw=document.getElementById("tw");
    return (r&&r.classList.contains("on"))||(tw&&tw.classList.contains("on")); };
  let vis=true; const upOff=()=>{ const off=!vis||cov(); if(off!==el.classList.contains("off")) el.classList.toggle("off",off); };
  if("IntersectionObserver" in window) new IntersectionObserver(es=>{ vis=es[0].isIntersecting; upOff(); }).observe(el);
  new MutationObserver(upOff).observe(document.body,{subtree:true,attributes:true,attributeFilter:["class"]});
  const draw=()=>{ const rg=el.querySelector(".rg"); if(!rg||!items.length) return; if(isFlow()) return drawFlow(rg); if(!GL.on) rg.style.transform=`translate3d(0,0,${-R}px) rotateX(-9deg) rotateY(${ang}deg)`;
    let f=0,best=1e9;
    items.forEach((it,i)=>{ const a=norm(ang-i*step), c=Math.cos(a*Math.PI/180), d=Math.min(a,360-a);
      if(d<best){best=d;f=i;} });
    if(f!==front && cap){ front=f; cap.textContent=items[f].dataset.t; el.classList.toggle("fnew",items[f].classList.contains("rnew")); } };
  const loop=()=>{ raf=0; if(drag){ draw(); return; }
    if(Math.abs(vel)>0.3 && !(isFlow() && (ang<0||ang>(items.length-1)*step))){ vel=Math.max(-9,Math.min(9,vel)); ang+=vel; vel*=0.92; draw(); raf=requestAnimationFrame(loop); return; }
    const mx=(items.length-1)*step, tg=isFlow()?Math.max(0,Math.min(mx,Math.round(ang/step)*step)):Math.round(ang/step)*step, d=tg-ang; if(Math.abs(d)>0.03){ ang+=d*0.15; draw(); raf=requestAnimationFrame(loop); } else { ang=tg; draw(); } };
  let mvT=0; const kick=()=>{ if(!el.classList.contains("moving")) el.classList.add("moving"); clearTimeout(mvT); mvT=setTimeout(()=>{ if(!raf&&!drag) el.classList.remove("moving"); },400); if(!raf) raf=requestAnimationFrame(loop); };
  window.ringInit=()=>{ items=[...el.querySelectorAll(".ri")]; cap=el.querySelector(".rgcap h4"); front=-1; if(!items.length) return;
    step=360/items.length; R=Math.round(88/Math.tan(Math.PI/items.length))+50;
    items.forEach((it,i)=>{ if(!isFlow()) it.style.transform=`rotateY(${-i*step}deg) translate3d(0,0,${R}px)`; it.firstChild.style.animationDelay=(-(i*0.71)%5).toFixed(2)+"s"; });
    ang=Math.round(ang/step)*step; if(isFlow()) ang=Math.max(0,Math.min((items.length-1)*step,ang)); draw(); try{ GL.init(); }catch(_){ GL.on=false; el.classList.remove("gl"); }
    if(!isFlow() && !window.__ringIntro && items[0] && items[0].classList.contains("rnew")){ window.__ringIntro=1; intro(); } };
  // intro: the ring spins in once and lands on the new story
  let tw0=0;
  const intro=()=>{ const from=-360, dur=1700, t0=performance.now(); ang=from; draw(); tw0=1;
    const ease=x=>1-Math.pow(1-x,4);
    const f=now=>{ if(!tw0) return; const k=Math.min(1,(now-t0)/dur); ang=from*(1-ease(k)); draw(); if(k<1) requestAnimationFrame(f); else { tw0=0; ang=0; draw(); el.classList.add("land"); setTimeout(()=>el.classList.remove("land"),900); } };
    setTimeout(()=>requestAnimationFrame(f),350); };
  el.addEventListener("pointerdown",e=>{ if(!items.length) return; tw0=0; drag={x:e.clientX,y:e.clientY,a:ang,lx:e.clientX,lt:performance.now(),moved:false,v:false,hist:[[performance.now(),e.clientX]]}; vel=0; try{ el.setPointerCapture(e.pointerId); }catch(_){} },{passive:true});
  el.addEventListener("pointermove",e=>{ if(!drag) return; const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if(!drag.moved){ if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){ drag=null; return; } if(Math.abs(dx)<6) return; drag.moved=true; }
    const k=isFlow()?step/100:0.28, now=performance.now(); drag.hist.push([now,e.clientX]); while(drag.hist.length>2 && now-drag.hist[0][0]>80) drag.hist.shift(); const h0=drag.hist[0]; vel=(e.clientX-h0[1])*k/Math.max(1,(now-h0[0])/16); drag.lx=e.clientX; drag.lt=now; ang=drag.a+dx*k;
    if(isFlow()){ const mx=(items.length-1)*step; if(ang<0) ang*=0.35; else if(ang>mx) ang=mx+(ang-mx)*0.35; } kick(); },{passive:true});
  el.addEventListener("pointerup",e=>{ if(!drag) return; const d=drag; drag=null;
    if(!d.moved && front>=0){ const r=el.getBoundingClientRect(), x=e.clientX-(r.left+r.width/2), y=e.clientY-r.top;
      if(y>30 && y<r.height-90){ if(Math.abs(x)<90){ const id=items[front].dataset.id; window.__ringTap=performance.now(); setTimeout(()=>{ try{ openBook(id); }catch(_){} },0); } else { vel=0; ang+= (x<0?1:-1)*step; } } }
    kick(); });
  el.addEventListener("pointercancel",()=>{ drag=null; kick(); });
  // the tap that opens the card must not also "click" the button that pops up under the finger (e.g. Read)
  document.addEventListener("click",e=>{ if(window.__ringTap && performance.now()-window.__ringTap<600 && !el.contains(e.target)){ e.stopPropagation(); e.preventDefault(); } },true);
})();
try{ render(); }catch(e){}
