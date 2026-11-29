/* tet-scene.js: the small isometric drawing (two owners sign one record; a machine works; the log is checked; agents).
   No library. One look in both themes: it is drawn as ink on a sheet of paper, so every colour here is literal on purpose.
   TETScene.mount(svg, {still:true})  -> one still frame of the first stage, no caption inside the drawing
   TETScene.mount(svg, {caps:[...]})  -> the four stages in a loop; returns {setCaps(list)} */
(function(){
  var NS = "http://www.w3.org/2000/svg";
  function mount(svg, opts){
    opts = opts || {};
    var world = document.createElementNS(NS, "g"); svg.appendChild(world);
    var A = Math.PI/6, CX = Math.cos(A), SX = Math.sin(A), U = 44, CUR = world, GROW = 1;
    function iso(x,y,z){ return [ (x-y)*CX*U, (x+y)*SX*U - z*GROW*U ]; }
    function el(t,a){ var e = document.createElementNS(NS,t); for (var k in a) e.setAttribute(k,a[k]); return e; }
    function add(e){ CUR.appendChild(e); return e; }
    function poly(pts,fill,op){ var o = {points:pts.map(function(p){return p[0].toFixed(1)+","+p[1].toFixed(1);}).join(" "),fill:fill}; if(op!=null)o.opacity=op; add(el("polygon",o)); }
    function shade(rgb,f){ f=f<0?0:f; return "rgb("+Math.min(255,Math.round(rgb[0]*f))+","+Math.min(255,Math.round(rgb[1]*f))+","+Math.min(255,Math.round(rgb[2]*f))+")"; }
    function box(x,y,z,w,d,h,rgb){ var p=function(a,b,c){return iso(x+a,y+b,z+c);};
      var tTL=p(0,0,h),tTR=p(w,0,h),tBR=p(w,d,h),tBL=p(0,d,h),bBL=p(0,d,0),bBR=p(w,d,0),bTR=p(w,0,0);
      poly([tBL,tBR,bBR,bBL],shade(rgb,0.80)); poly([tTR,tBR,bBR,bTR],shade(rgb,0.62)); poly([tTL,tTR,tBR,tBL],shade(rgb,1.0)); }
    function disc(x,y,z,r,top,side){ var c=iso(x,y,z), cb=iso(x,y,z-0.12);
      add(el("ellipse",{cx:cb[0],cy:cb[1],rx:r,ry:r*0.52,fill:side}));
      add(el("rect",{x:(c[0]-r).toFixed(1),y:c[1].toFixed(1),width:(2*r).toFixed(1),height:(cb[1]-c[1]).toFixed(1),fill:side}));
      add(el("ellipse",{cx:c[0],cy:c[1],rx:r,ry:r*0.52,fill:top})); }
    function flat(x,y,z,r,fill,op){ var c=iso(x,y,z); add(el("ellipse",{cx:c[0],cy:c[1],rx:r,ry:r*0.52,fill:fill,opacity:(op==null?1:op)})); }
    function ringAt(x,y,z,r,op,col){ var c=iso(x,y,z); add(el("ellipse",{cx:c[0],cy:c[1],rx:r.toFixed(1),ry:(r*0.52).toFixed(1),fill:"none",stroke:col,"stroke-width":"2",opacity:op.toFixed(2)})); }
    function seg(x,y,z,x2,y2,z2,col,sw,dash,op){ var a=iso(x,y,z),b=iso(x2,y2,z2);
      var o={x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:col,"stroke-width":sw,"stroke-linecap":"round"}; if(dash)o["stroke-dasharray"]=dash; if(op!=null)o.opacity=op; add(el("line",o)); }
    function token(P,Q,t,col){ var q=[P[0]+(Q[0]-P[0])*t,P[1]+(Q[1]-P[1])*t,P[2]+(Q[2]-P[2])*t], s=iso(q[0],q[1],q[2]);
      add(el("circle",{cx:s[0],cy:s[1],r:"8",fill:col,opacity:"0.22"})); add(el("circle",{cx:s[0],cy:s[1],r:"3.6",fill:col})); }
    function sm(t){ t=t<0?0:t>1?1:t; return t*t*(3-2*t); }
    function sg(p,a,b){ return (p-a)/(b-a); }
    var BLUE=[27,63,168], BLUE2=[46,87,214], SLATE=[94,116,160], PAPER=[252,250,245], GREEN=[30,127,79];
    function groundTile(cx,cy,rad,fill){ poly([iso(cx-rad,cy-rad,0),iso(cx+rad,cy-rad,0),iso(cx+rad,cy+rad,0),iso(cx-rad,cy+rad,0)],fill); }
    var capIdx = 0;

    function stSign(t){
      groundTile(2.2,2.2,2.6,"#E9E7DD");
      flat(0.75,3.55,0,0.6,"#B6B3A6",0.22); flat(3.95,1.15,0,0.6,"#B6B3A6",0.22); flat(2.3,2.0,0,0.8,"#B6B3A6",0.20);
      box(0.3,3.05,0, 0.9,0.9,0.82, BLUE); box(0.5,3.25,0.82, 0.5,0.5,0.3, BLUE2);
      disc(0.75,3.5,1.14,6,"#FFE25A","#E6C845");
      box(3.4,0.6,0, 0.95,0.95,1.1, SLATE);
      var lift=(t>=0.72&&t<0.92)?Math.sin(sg(t,0.72,0.92)*Math.PI)*0.14:0;
      box(0.25,4.3,lift, 0.85,0.48,0.1, PAPER); box(4.35,0.62,lift, 0.85,0.48,0.1, PAPER);
      box(1.35,1.3,0.95, 1.9,1.35,0.15, PAPER);
      for(var i=0;i<3;i++){ seg(1.65,1.62+i*0.3,1.11,2.4,1.62+i*0.3,1.11,"#CBC6B8","1.4",null,1); }
      disc(1.9,1.68,1.11,12,"#2E57D6","#1B3FA8"); disc(2.6,2.25,1.11,12,"#D7493A","#C8321E");
      seg(0.72,3.2,0.9,1.9,1.68,1.2,"#1B3FA8","2","2 5",0.4); seg(3.9,1.05,1.1,2.6,2.25,1.2,"#C8321E","2","2 5",0.4);
      var mTop=[0.72,3.2,1.0], site=[3.9,1.05,1.1], bS=[1.9,1.68,1.17], rS=[2.6,2.25,1.17];
      if(t>=0.12&&t<0.36) token(mTop,bS,sm(sg(t,0.12,0.34)),"#2E57D6");
      if(t>=0.33&&t<0.47){ var a=sg(t,0.33,0.47); ringAt(1.9,1.68,1.17,13+sm(a)*16,(1-a)*0.8,"#1B3FA8"); }
      if(t>=0.40&&t<0.64) token(site,rS,sm(sg(t,0.40,0.62)),"#C8321E");
      if(t>=0.61&&t<0.75){ var b=sg(t,0.61,0.75); ringAt(2.6,2.25,1.17,13+sm(b)*16,(1-b)*0.8,"#C8321E"); }
      if(t>=0.72&&t<0.93){ var o=Math.sin(sg(t,0.72,0.93)*Math.PI)*0.7,rr=10+sg(t,0.72,0.93)*8;
        ringAt(0.68,4.54,0.1,rr,o,"#1E7F4F"); ringAt(4.78,0.86,0.1,rr,o,"#1E7F4F"); }
      capIdx = 0;
    }
    function stWork(t){
      groundTile(2.2,2.2,2.7,"#E7E3D6");
      for(var r=0;r<4;r++){ for(var c=0;c<5;c++){ var x=0.7+c*0.72, y=0.9+r*0.62;
        flat(x,y,0,3.2,"#D9CDB4",0.5);
        var gh=0.14+0.10*Math.sin((x+y)*2+t*6); box(x-0.06,y-0.06,0,0.12,0.12,gh,GREEN); } }
      var rx=0.5+sm(Math.min(1,t/0.86))*3.0, ry=3.15;
      flat(rx+0.4,ry+0.45,0,0.55,"#B6B3A6",0.22);
      box(rx,ry,0, 0.8,0.8,0.62, BLUE); box(rx+0.18,ry+0.18,0.62, 0.44,0.44,0.26, BLUE2);
      disc(rx+0.4,ry+0.4,0.92,5.5,"#FFE25A","#E6C845");
      var work=0.5+0.5*Math.sin(t*22); ringAt(rx+0.4,ry-0.1,0.02,5+work*5,0.45,"#1B3FA8");
      if(t>0.82){ var rt=sg(t,0.82,1.0); token([rx+0.4,ry,0.7],[rx+0.4,ry-0.3,1.7],sm(rt),"#1B3FA8"); }
      capIdx = 1;
    }
    function stLog(t){
      groundTile(2.2,2.2,2.5,"#E9E7DD");
      flat(2.2,2.0,0,1.0,"#B6B3A6",0.20);
      var n=4; for(var i=0;i<n;i++){ box(1.45,1.75,i*0.14, 1.6,1.1,0.12, PAPER); }
      var drop = t<0.45 ? (1.9 - sm(sg(t,0,0.45))*(1.9-n*0.14)) : n*0.14;
      box(1.45,1.75,drop, 1.6,1.1,0.12, [245,243,236]);
      if(t>0.46){ var v=sg(t,0.46,0.72), vv=sm(v);
        flat(2.25,2.3,n*0.14+0.14,34*vv,"#1E7F4F", (1-v)*0.16);
        var cxp=iso(2.25,2.3,n*0.14+0.6); var s=0.6+0.6*vv;
        add(el("path",{d:"M "+(cxp[0]-14*s)+" "+(cxp[1])+" l "+(8*s)+" "+(9*s)+" l "+(17*s)+" "+(-20*s),
          fill:"none",stroke:"#1E7F4F","stroke-width":(5*s).toFixed(1),"stroke-linecap":"round","stroke-linejoin":"round",opacity:Math.min(1,v*1.6).toFixed(2)})); }
      if(t>0.52&&t<0.78){ var rr=sg(t,0.52,0.78); ringAt(2.25,2.3,n*0.14,16+sm(rr)*26,(1-rr)*0.7,"#1E7F4F"); }
      capIdx = t>0.5 ? 3 : 2;
    }
    function stAgent(t){
      groundTile(2.2,2.2,2.5,"#E9E7DD");
      flat(1.0,2.4,0,0.6,"#B6B3A6",0.22); flat(3.5,2.4,0,0.6,"#B6B3A6",0.22);
      box(0.7,2.1,0, 0.6,0.6,1.3, BLUE2); box(3.3,2.1,0, 0.6,0.6,1.3, SLATE);
      disc(1.0,2.4,1.42,7,"#FFE25A","#E6C845"); disc(3.6,2.4,1.42,7,"#FFE25A","#E6C845");
      var aTop=[1.0,2.4,1.5], bTop=[3.6,2.4,1.5], mid=[2.3,2.4,1.9];
      seg(1.0,2.4,1.5,3.6,2.4,1.5,"#1B3FA8","2","2 5",0.35);
      if(t>=0.15&&t<0.58){ var tt=sm(sg(t,0.15,0.56));
        var via = tt<0.5 ? [aTop[0]+(mid[0]-aTop[0])*(tt*2),aTop[1],aTop[2]+(mid[2]-aTop[2])*(tt*2)]
                         : [mid[0]+(bTop[0]-mid[0])*((tt-0.5)*2),bTop[1],mid[2]+(bTop[2]-mid[2])*((tt-0.5)*2)];
        token(via,via,0,"#2E57D6"); }
      if(t>0.58){ var v=sg(t,0.58,0.8);
        ringAt(1.0,2.4,1.5,8+sm(v)*10,(1-v)*0.8,"#1E7F4F"); ringAt(3.6,2.4,1.5,8+sm(v)*10,(1-v)*0.8,"#1E7F4F"); }
      capIdx = 4;
    }
    var stages=[stSign,stWork,stLog,stAgent];

    var minx=1e9,miny=1e9,maxx=-1e9,maxy=-1e9;
    [[-0.4,-0.4,0],[4.9,-0.4,0],[4.9,4.9,0],[-0.4,4.9,0],[2.25,2.3,1.9]].forEach(function(s){ var p=iso(s[0],s[1],s[2]);
      if(p[0]<minx)minx=p[0]; if(p[0]>maxx)maxx=p[0]; if(p[1]<miny)miny=p[1]; if(p[1]>maxy)maxy=p[1]; });
    var VH = (opts.still || opts.capEl) ? 380 : 420, pad=18, vw=560-pad*2, vh=((opts.still || opts.capEl)?380:392)-pad*2, w=maxx-minx, h=maxy-miny;
    svg.setAttribute("viewBox","0 0 560 "+VH);
    var S=Math.min(vw/w, vh/h), TX=pad+(vw-w*S)/2-minx*S, TY=pad+(vh-h*S)/2-miny*S;
    world.setAttribute("transform","translate("+TX.toFixed(1)+","+TY.toFixed(1)+") scale("+S.toFixed(3)+")");
    var slideU = 560/S;
    function drawStage(idx,t,dx,grow){ GROW=(grow==null?1:grow); CUR=el("g",{transform:"translate("+dx.toFixed(1)+",0)"}); world.appendChild(CUR); stages[idx](t); GROW=1; }

    if (opts.still){ drawStage(0, 0.86, 0, 1); return { setCaps:function(){} }; }

    var caps = opts.caps || ["","","","",""];
    var capText = opts.capEl ? { set textContent(v){ if (opts.capEl.textContent !== v) opts.capEl.textContent = v; }, setAttribute: function(_, v){ opts.capEl.style.opacity = v; } }
                  : svg.appendChild(el("text",{x:"280",y:"406","text-anchor":"middle","font-family":"Inter, 'IBM Plex Sans JP', 'Hiragino Sans', sans-serif","font-size":"14","fill":"#56606E"}));
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var HOLD=5200, TRANS=1500, CYC=stages.length*(HOLD+TRANS), lastMs = 2600;
    function render(ms){
      lastMs = ms; world.textContent="";
      var p=((ms%CYC)+CYC)%CYC, slot=HOLD+TRANS, idx=Math.floor(p/slot), inSlot=p-idx*slot;
      if(inSlot<HOLD){ svg.style.transform=""; drawStage(idx, inSlot/HOLD, 0, 1); capText.textContent=caps[capIdx]; capText.setAttribute("opacity","1"); }
      else{ var pr=sm((inSlot-HOLD)/TRANS), nx=(idx+1)%stages.length;
        drawStage(idx, 1, -slideU*pr, 1); var prev=capIdx;
        drawStage(nx, 0, slideU*(1-pr), sm(pr));
        capText.textContent = caps[pr<0.5?prev:capIdx];
        capText.setAttribute("opacity", (Math.abs(pr-0.5)*2).toFixed(2)); }
    }
    var running = false, t0 = null;
    function loop(ts){ if(!running) return; if(t0===null) t0=ts; render(ts-t0); requestAnimationFrame(loop); }
    if (reduce) render(4700);
    else if ("IntersectionObserver" in window){
      var inView = false;
      var sync = function(){ var on = inView && !document.hidden;
        if (on && !running){ running = true; requestAnimationFrame(loop); } else if (!on) running = false; };
      new IntersectionObserver(function(es){ inView = es[0].isIntersecting; sync(); }).observe(svg);
      document.addEventListener("visibilitychange", sync);
    } else { running = true; requestAnimationFrame(loop); }
    return { setCaps:function(list){ caps = list; if (reduce || !running) render(lastMs); } };
  }
  window.TETScene = { mount: mount };
})();
