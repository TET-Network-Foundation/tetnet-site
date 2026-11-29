/* A small card model for one made-up example: a helper robot stocks shelves in a shop that belongs to someone else.
   The record both sides signed says: aisle 2, shelves only. The robot signs two log lines, then leaves its aisle and
   knocks a person over. Its own safety system stops it. The model shows what the record can answer afterwards
   (what was agreed, which lines were signed) and that it could not stop anything.
   three.js r160 (global THREE), y up. An illustration, not a recording. */
(function(){
'use strict';
function mountIncident(stage, opts){
  var THREE = window.THREE; opts = opts || {};
  if (!THREE || !stage) return null;
  var canvas = stage.querySelector('canvas'); if (!canvas) return null;
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); }
  catch (e) { return null; }
  var reduced = !!opts.reduced;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  var scene = new THREE.Scene();

  (function(){
    var pm = new THREE.PMREMGenerator(renderer), env = new THREE.Scene();
    env.background = new THREE.Color(0xd9e0e9);
    var panel = function(w, h, x, y, z, rx, ry, c){
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.rotation.set(rx, ry, 0); env.add(m);
    };
    panel(30, 30, 0, 14, 0, Math.PI / 2, 0, 0xffffff);
    panel(18, 10, -14, 5, 6, 0, Math.PI / 2.6, 0xf2f6ff);
    panel(18, 10, 14, 6, -4, 0, -Math.PI / 2.4, 0xfff6ea);
    scene.environment = pm.fromScene(env, 0.05).texture;
    pm.dispose();
  })();
  var hemi = new THREE.HemisphereLight(0xffffff, 0xc4cedd, 0.34); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfff7ec, 2.9);
  sun.position.set(7, 13, 9); sun.castShadow = true;
  var SM = (window.innerWidth || 1200) < 700 ? 1024 : 2048; sun.shadow.mapSize.set(SM, SM);
  var sc = sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 8; sc.bottom = -8; sc.near = 1; sc.far = 50;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 6;
  scene.add(sun);

  function M(color, rough, extra){ var o = { color: color, roughness: rough == null ? 0.85 : rough, metalness: 0, envMapIntensity: 0.45 }; if (extra) for (var k in extra) o[k] = extra[k]; return new THREE.MeshStandardMaterial(o); }
  var mCard = M(0xe9edf2, 0.93), mPad = M(0xf6f8fa, 0.96), mRug = M(0xdfe5ee, 0.98), mInk = M(0x232a36, 0.55),
      mTan = M(0xd9c3a0, 0.9), mCoat = M(0x5d6a7e, 0.9), mSkin = M(0xe2cdb6, 0.85),
      mBlue = new THREE.MeshPhysicalMaterial({ color: 0x1b3fa8, roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.3, envMapIntensity: 0.9 });
  function shapeRR(w, h, r){
    var x = -w / 2, y = -h / 2, s = new THREE.Shape(); r = Math.min(r, w / 2, h / 2);
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function rbox(w, h, d, mat, r, b){
    r = r == null ? 0.06 : r; b = b == null ? 0.025 : b;
    var g = new THREE.ExtrudeGeometry(shapeRR(w - 2 * b, h - 2 * b, r), { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 8 });
    g.translate(0, 0, -(d - 2 * b) / 2);
    var m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
  }
  function slab(w, d, h, mat, r, b){
    b = b == null ? 0.012 : b;
    var g = new THREE.ExtrudeGeometry(shapeRR(w - 2 * b, d - 2 * b, r), { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 10 });
    g.translate(0, 0, -(h - 2 * b) / 2); g.rotateX(-Math.PI / 2);
    var m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
  }
  function box(w, h, d, mat, cast){ var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = cast !== false; m.receiveShadow = true; return m; }
  function cyl(r, h, mat, seg){ var m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg || 24), mat); m.castShadow = true; m.receiveShadow = true; return m; }
  function at(m, x, y, z){ m.position.set(x, y, z); return m; }
  function add(m){ scene.add(m); return m; }

  var F = 0.06;                                                   /* floor height */
  var shadowMat = new THREE.ShadowMaterial({ opacity: 0.17 });
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), shadowMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; add(ground);
  add(at(slab(7.8, 5.0, F, mPad, 0.3), 0, F / 2, -0.3));
  /* back wall */
  add(at(rbox(7.8, 2.4, 0.2, mCard, 0.04, 0.02), 0, F + 1.2, -2.7));
  /* the shelf along the back wall: uprights, three boards, goods */
  var SH = { x0: -3.55, x1: 0.55, z: -2.32 };
  [SH.x0, -1.5, SH.x1].forEach(function(x){ add(at(box(0.07, 1.9, 0.5, mInk), x, F + 0.95, SH.z)); });
  [0.42, 1.02, 1.62].forEach(function(y){ add(at(box(SH.x1 - SH.x0, 0.05, 0.5, mCard), (SH.x0 + SH.x1) / 2, F + y, SH.z)); });
  [[-3.2, 0.42, 0.36], [-2.75, 0.42, 0.3], [-1.0, 0.42, 0.34], [0.0, 0.42, 0.3], [-3.1, 1.62, 0.3], [-0.7, 1.62, 0.34], [0.15, 1.02, 0.3]].forEach(function(b){
    add(at(rbox(b[2], b[2] * 0.82, b[2] * 0.9, mTan, 0.03, 0.012), b[0], F + b[1] + 0.03 + b[2] * 0.41, SH.z));
  });
  /* the two boxes this job puts on the middle board */
  var BX = [{ x: -2.45 }, { x: -1.05 }];
  BX.forEach(function(b){ b.m = add(at(rbox(0.38, 0.3, 0.34, mTan, 0.03, 0.012), b.x, F + 1.02 + 0.03 + 0.15, SH.z + 0.02)); b.m.visible = false; });
  /* aisle 2: the part of the floor the job allows, outlined on the floor */
  var Z = { x0: -3.6, x1: 0.6, z0: -2.02, z1: -0.55 };
  var zoneMat = new THREE.LineBasicMaterial({ color: 0x1b3fa8, transparent: true, opacity: 0.85 });
  var zonePts = [Z.x0, 0, Z.z0, Z.x1, 0, Z.z0, Z.x1, 0, Z.z1, Z.x0, 0, Z.z1];
  var zoneGeo = new THREE.BufferGeometry(); zoneGeo.setAttribute('position', new THREE.Float32BufferAttribute(zonePts, 3));
  var zone = new THREE.LineLoop(zoneGeo, zoneMat); zone.position.y = F + 0.012; add(zone);
  var zoneFill = new THREE.Mesh(new THREE.PlaneGeometry(Z.x1 - Z.x0, Z.z1 - Z.z0), new THREE.MeshBasicMaterial({ color: 0x1b3fa8, transparent: true, opacity: 0.06, depthWrite: false }));
  zoneFill.rotation.x = -Math.PI / 2; zoneFill.position.set((Z.x0 + Z.x1) / 2, F + 0.008, (Z.z0 + Z.z1) / 2); add(zoneFill);
  /* the site's counter with its screen */
  var DK = { x: 2.75, z: -1.5 };
  add(at(rbox(1.5, 0.98, 0.8, mCard, 0.08, 0.03), DK.x, F + 0.49, DK.z));
  add(at(rbox(1.62, 0.06, 0.92, mInk, 0.02, 0.012), DK.x, F + 1.0, DK.z));
  add(at(box(0.06, 0.2, 0.06, mInk), DK.x + 0.3, F + 1.13, DK.z - 0.1));
  var screenMat = new THREE.MeshStandardMaterial({ color: 0x0f141c, emissive: 0x5a6472, emissiveIntensity: 0.6, roughness: 0.4 });
  add(at(box(0.56, 0.36, 0.04, screenMat), DK.x + 0.3, F + 1.38, DK.z - 0.1));
  /* a low display table on the shop floor */
  add(at(rbox(1.4, 0.5, 0.85, mCard, 0.1, 0.03), -2.5, F + 0.25, 1.35));

  /* the helper robot: a simple figure that walks. Its front is +x. */
  var bot = new THREE.Group(); bot.scale.setScalar(1.18); add(bot);
  var legL = new THREE.Group(), legR = new THREE.Group(), armL = new THREE.Group(), armR = new THREE.Group();
  legL.position.set(0, 0.66, -0.11); legR.position.set(0, 0.66, 0.11);
  legL.add(at(rbox(0.17, 0.66, 0.17, mInk, 0.05, 0.015), 0, -0.33, 0)); legR.add(at(rbox(0.17, 0.66, 0.17, mInk, 0.05, 0.015), 0, -0.33, 0));
  bot.add(legL); bot.add(legR);
  bot.add(at(rbox(0.3, 0.62, 0.46, mBlue, 0.09, 0.03), 0, 0.98, 0));
  bot.add(at(rbox(0.26, 0.24, 0.3, mInk, 0.07, 0.02), 0.01, 1.45, 0));
  var visor = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.2 });
  bot.add(at(box(0.02, 0.05, 0.2, visor, false), 0.145, 1.46, 0));
  armL.position.set(0, 1.22, -0.3); armR.position.set(0, 1.22, 0.3);
  armL.add(at(rbox(0.12, 0.56, 0.12, mBlue, 0.04, 0.015), 0, -0.26, 0)); armR.add(at(rbox(0.12, 0.56, 0.12, mBlue, 0.04, 0.015), 0, -0.26, 0));
  bot.add(armL); bot.add(armR);
  var held = at(rbox(0.38, 0.3, 0.34, mTan, 0.03, 0.012), 0.42, 1.1, 0); bot.add(held); held.visible = false;
  /* the ring its own safety system lights when it stops */
  var ringMat = new THREE.MeshBasicMaterial({ color: 0xc8372d, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  var ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.58, 48), ringMat); ring.rotation.x = -Math.PI / 2; add(ring);

  /* a person, as plain as the robot */
  var per = new THREE.Group(); per.scale.setScalar(1.18); add(per);
  var coat = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.72, 24), mCoat); coat.castShadow = true; per.add(at(coat, 0, 0.82, 0));
  per.add(at(cyl(0.085, 0.48, mInk, 16), 0, 0.24, -0.08)); per.add(at(cyl(0.085, 0.48, mInk, 16), 0, 0.24, 0.08));
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 16), mSkin); head.castShadow = true; per.add(at(head, 0, 1.27, 0));
  var PER = { x: 1.72, z: 0.72 };

  /* the robot's way: along the shelf, then out of its aisle */
  var WP = [[-3.1, -1.28], [-2.45, -1.28], [-1.05, -1.28], [-0.45, -1.0], [1.12, 0.36]];
  function lerp(a, b, k){ return a + (b - a) * k; }
  var clamp = function(t){ return Math.max(0, Math.min(1, t)); };
  var ease = function(t){ t = clamp(t); return t * t * (3 - 2 * t); };
  var seg = function(t, a, b){ return ease((t - a) / (b - a)); };

  /* the record and the log, as page elements over the model */
  var L = { chip: 'Record S-0207', agreed: 'agreed: aisle 2, shelves only', l1: 'box 1 on the shelf', l2: 'box 2 on the shelf', end: 'last signed line', same: 'the same lines', out: 'left aisle 2', stop: 'stopped by its own safety system' };
  var layer = document.createElement('div'); layer.className = 'bay-layer'; layer.setAttribute('aria-hidden', 'true');
  var chipHtml = function(c){ return '<div class="bay-chip ' + c + '"><div class="ch"><b data-l="chip"></b><i class="d1"></i><i class="d2"></i></div><div class="ag" data-l="agreed"></div><ol><li data-l="l1"></li><li data-l="l2"></li></ol><div class="ls" data-l="' + (c === 'cs' ? 'same' : 'end') + '"></div></div>'; };
  layer.innerHTML = '<svg class="bay-leads"><line class="la"/><line class="lb"/></svg>' + chipHtml('cr') + chipHtml('cs') + '<div class="mini-tag warn t1"><i></i><span><b data-l="out"></b><small data-l="warn"></small></span></div><div class="mini-tag t2"><i></i><span data-l="stop"></span></div>';
  stage.appendChild(layer);
  var chipR = layer.querySelector('.cr'), chipS = layer.querySelector('.cs'), tag1 = layer.querySelector('.t1'), tag2 = layer.querySelector('.t2'), leadA = layer.querySelector('.la'), leadB = layer.querySelector('.lb');
  var state = {};
  function lead(el, key, x1, y1, x2, y2, o){
    var v = o < 0.01 ? 'h' : [x1, y1, x2, y2].map(Math.round).join(',') + ',' + o.toFixed(2);
    if (state[key] === v) return; state[key] = v;
    if (o < 0.01){ el.style.opacity = 0; return; }
    el.setAttribute('x1', x1); el.setAttribute('y1', y1); el.setAttribute('x2', x2); el.setAttribute('y2', y2); el.style.opacity = o;
  }
  function fill(){ Array.prototype.forEach.call(layer.querySelectorAll('[data-l]'), function(n){ n.textContent = L[n.getAttribute('data-l')] || ''; }); }
  function cls(el, key, name, on){ if (state[key] !== on){ state[key] = on; el.classList.toggle(name, on); } }
  function place(el, key, x, y, s, o, ax){
    /* keep the whole label inside the stage, whatever its anchor. Unscaled, the box starts f*w left of x; it scales about a point
       ox*w from its left edge (chips: the middle, tags: the left edge, see transform-origin), so its left edge is x - f*w + ox*w*(1-s) */
    var w = el.offsetWidth || 120, f = ax ? -parseFloat(ax) / 100 : 0.5, ox = el.classList.contains('mini-tag') ? 0 : 0.5;
    var lo = 6 + f * w - ox * w * (1 - s), hi = W - 6 - w * s + f * w - ox * w * (1 - s);
    if (hi >= lo) x = Math.max(lo, Math.min(hi, x));
    y = Math.max(y, 6 + (el.offsetHeight || 0) * s);
    var v = o < 0.01 ? 'h' : Math.round(x) + ',' + Math.round(y) + ',' + s.toFixed(2) + ',' + o.toFixed(2);
    if (state[key] === v) return; state[key] = v;
    if (o < 0.01){ el.style.opacity = 0; el.style.visibility = 'hidden'; return; }
    el.style.visibility = 'visible'; el.style.opacity = o;
    el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(' + (ax || '-50%') + ',-100%) scale(' + s.toFixed(3) + ')';
  }

  /* camera fitted to the stage */
  var cam = new THREE.PerspectiveCamera(28, 1, 0.1, 120), W = 2, H = 2, narrow = false, band = 0, look = new THREE.Vector3(), dir = new THREE.Vector3(), vR = new THREE.Vector3(), vU = new THREE.Vector3(), V = new THREE.Vector3();
  var PTS = [[-3.9, 0, 2.2], [3.9, 0, 2.2], [3.9, 0, -2.8], [-3.9, 2.4, -2.8], [3.9, 2.4, -2.8], [-3.9, 0, -2.8], [DK.x, 2.9, DK.z], [-2.2, 3.0, SH.z]];
  var PTS_S = PTS.slice(0, 6);
  function setCam(d){ cam.position.copy(look).addScaledVector(dir, d); cam.lookAt(look); cam.updateMatrixWorld(); }
  function bounds(){
    var o = { x0: 9, x1: -9, y0: 9, y1: -9 };
    (narrow ? PTS_S : PTS).forEach(function(p){ V.set(p[0], p[1], p[2]).project(cam); o.x0 = Math.min(o.x0, V.x); o.x1 = Math.max(o.x1, V.x); o.y0 = Math.min(o.y0, V.y); o.y1 = Math.max(o.y1, V.y); });
    return o;
  }
  function size(){
    W = stage.clientWidth || 2; H = stage.clientHeight || 2;
    renderer.setSize(W, H, false);
    fitCam(W < 470);
    /* above that width the two chips sit at their own places in the room. Where they would touch there (a stage only a little
       wider, or a language with longer lines) they are moved apart sideways; if there is no room for that either, they go into
       the band at the top, where they are sized to fit side by side */
    if (!narrow && !spread()) fitCam(true);
  }
  var shR = 0, shS = 0;                              /* how far each chip is moved sideways in the wide layout */
  function spread(){
    shR = shS = 0;
    var m = fullest(), wa = m.wa, ha = m.ha, wb = m.wb, hb = m.hb;
    if (!wa || !wb) return true;
    var A = px(-2.2, F + 2.25, SH.z), B = px(DK.x, F + 1.8, DK.z);                                   /* the same two points as in frame() */
    var cl = function(x, w){ return Math.max(6 + w / 2, Math.min(W - 6 - w / 2, x)); };
    var ya = Math.max(A[1], 6 + ha), yb = Math.max(B[1], 6 + hb);
    if (Math.max(ya - ha, yb - hb) - Math.min(ya, yb) >= 6) return true;                             /* one is clear above the other */
    var xa = cl(A[0], wa), xb = cl(B[0], wb), room = function(){ return Math.abs(xb - xa) - (wa + wb) / 2; };
    if (room() >= 6) return true;
    var dir = xa <= xb ? 1 : -1, need = 8 - room();
    xa = cl(xa - dir * need / 2, wa); xb = cl(xb + dir * need / 2, wb);
    if (room() < 8) xa = cl(xa - dir * (8 - room()), wa);                                             /* what one could not move (the stage's edge), the other moves */
    if (room() < 8) xb = cl(xb + dir * (8 - room()), wb);
    if (room() < 4) return false;                                                                     /* no room side by side */
    shR = xa - A[0]; shS = xb - B[0];
    return true;
  }
  /* both chips with every line showing: the size they reach at the end of the story */
  function fullest(){
    var kr = chipR.className, ks = chipS.className;
    chipR.className = kr + ' n1 n2 signed'; chipS.className = ks + ' n1 n2 signed';
    var m = { wa: chipR.offsetWidth, ha: chipR.offsetHeight, wb: chipS.offsetWidth, hb: chipS.offsetHeight };
    chipR.className = kr; chipS.className = ks;
    return m;
  }
  function fitCam(nar){
    narrow = nar; stage.classList.toggle('mini-s', narrow);
    band = narrow ? Math.min(158, H * 0.4) : 0;
    if (narrow){                                   /* the band is as tall as the taller chip needs (a language with longer lines wraps more), up to half the stage */
      var m = fullest();
      if (m.wa && m.wb) band = Math.min(H * 0.5, Math.max(band, Math.ceil(Math.max(m.ha, m.hb) * Math.min(0.92, (W - 20) / (m.wa + m.wb))) + 10));
    }
    var it = band / H, asp = W / H, az = 37 * Math.PI / 180, el = 31 * Math.PI / 180, fov = 27, d = 20, b;
    cam.fov = fov; cam.aspect = asp; cam.updateProjectionMatrix();
    dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); look.set(0, 1.0, 0);
    for (var pass = 0; pass < 5; pass++){
      var lo = 4, hi = 120;
      for (var j = 0; j < 24; j++){ d = (lo + hi) / 2; setCam(d); b = bounds(); if ((b.x1 - b.x0) <= 1.9 && (b.y1 - b.y0) <= 1.86 * (1 - it)) hi = d; else lo = d; }
      d = hi; setCam(d); b = bounds();
      var hh = d * Math.tan(fov * Math.PI / 360), hw = hh * asp;
      vR.setFromMatrixColumn(cam.matrixWorld, 0); vU.setFromMatrixColumn(cam.matrixWorld, 1);
      look.addScaledVector(vR, (b.x0 + b.x1) / 2 * hw).addScaledVector(vU, ((b.y0 + b.y1) / 2 + it) * hh);
    }
    setCam(d);
  }
  function px(x, y, z){ V.set(x, y, z).project(cam); return [(V.x * 0.5 + 0.5) * W, (-V.y * 0.5 + 0.5) * H]; }

  /* one frame of the story. t in seconds:
     0.3 the record is signed · 1.0 to 2.9 first box · 3.2 to 5.2 second box · 5.6 it turns · 6.0 to 8.1 it walks out of its aisle
     8.1 it reaches the person, who falls · 8.5 its safety system stops it · 9.4 both sides hold the same two lines · 14.6 fade */
  var DUR = 16, STILL = 12.5, cool = { zone: 0x1b3fa8, warn: 0xd08a1e };
  function frame(t){
    var out = 1 - seg(t, 14.6, 15.4);
    /* where the robot is, and which way it faces */
    var x, z, yaw, walk = 0, raise = 0, swing = 0;
    if (t < 1.0){ x = lerp(WP[0][0], WP[1][0], seg(t, 0.2, 1.0)); z = WP[0][1]; yaw = 0; walk = t > 0.2 ? 1 : 0; }
    else if (t < 2.9){ x = WP[1][0]; z = WP[1][1]; yaw = lerp(0, Math.PI / 2, seg(t, 1.0, 1.4)) - lerp(0, Math.PI / 2, seg(t, 2.5, 2.9)); raise = seg(t, 1.4, 1.9) * (1 - seg(t, 2.3, 2.6)); }
    else if (t < 3.9){ x = lerp(WP[1][0], WP[2][0], seg(t, 2.9, 3.9)); z = WP[1][1]; yaw = 0; walk = 1; }
    else if (t < 5.6){ x = WP[2][0]; z = WP[2][1]; yaw = lerp(0, Math.PI / 2, seg(t, 3.9, 4.3)) - lerp(0, Math.PI / 2, seg(t, 5.2, 5.6)); raise = seg(t, 4.3, 4.8) * (1 - seg(t, 5.0, 5.3)); }
    else if (t < 6.3){ var k0 = seg(t, 5.6, 6.3); x = lerp(WP[2][0], WP[3][0], k0); z = lerp(WP[2][1], WP[3][1], k0); yaw = lerp(0, -0.714, k0); walk = 1; }
    else if (t < 8.1){ var k1 = clamp((t - 6.3) / 1.8); x = lerp(WP[3][0], WP[4][0], k1); z = lerp(WP[3][1], WP[4][1], k1); yaw = -0.714; walk = 1; }
    else { x = WP[4][0]; z = WP[4][1]; yaw = -0.714; swing = seg(t, 8.1, 8.35) * (1 - seg(t, 8.5, 9.2) * 0.75); }
    var ph = t * 9.5, sw = walk ? Math.sin(ph) * 0.55 : 0;
    bot.position.set(x, F, z); bot.rotation.y = yaw;
    legL.rotation.z = sw; legR.rotation.z = -sw;
    armL.rotation.z = -sw * 0.7 + raise * 1.35; armR.rotation.z = sw * 0.7 + raise * 1.35 + swing * 1.5;
    held.visible = (t >= 1.0 && t < 2.3) || (t >= 3.2 && t < 5.0);
    held.position.set(0.42, 0.98 + raise * 0.3, 0);
    BX[0].m.visible = t >= 2.3 && t < 15.0; BX[1].m.visible = t >= 5.0 && t < 15.0;
    /* the person: standing, then on the floor */
    var fall = seg(t, 8.22, 8.9);
    per.position.set(PER.x + fall * 0.3, F, PER.z + fall * 0.12); per.rotation.set(0, -0.714, -fall * 1.42);
    /* the aisle outline turns when the robot is outside it; the ring is the robot's own stop */
    var outside = t >= 6.25 && t < 15.0;
    zoneMat.color.setHex(outside ? cool.warn : cool.zone); zoneMat.opacity = 0.85 * out; zoneFill.material.opacity = 0.06 * out;
    var stopped = seg(t, 8.5, 8.8) * out;
    ring.position.set(x, F + 0.014, z); ringMat.opacity = stopped * (0.55 + 0.35 * Math.sin(t * 5));
    visor.emissive.setHex(t >= 8.5 && t < 15.0 ? 0xc8372d : 0xffffff);
    var signed = t >= 0.3 && t < 14.6;
    screenMat.emissive.setHex(signed ? 0x2fa866 : 0x5a6472); screenMat.emissiveIntensity = signed ? 1.5 : 0.6;
    renderer.render(scene, cam);

    var A = px(-2.2, F + 2.25, SH.z), B = px(DK.x, F + 1.8, DK.z), show = seg(t, 0.3, 0.8) * out;
    if (narrow){
      /* two chips side by side in the band: never wider than the stage together, never on top of each other */
      var wa = chipR.offsetWidth || 160, wb = chipS.offsetWidth || 160, sc = Math.min(0.82 + 0.1 * show, (W - 20) / (wa + wb)), ha = wa * sc / 2, hb = wb * sc / 2;
      var xa = Math.max(6 + ha, W * 0.27), xb = Math.min(W - 6 - hb, W * 0.735), yb = band - 4, ra = px(-2.2, F + 1.7, SH.z), rb = px(DK.x, F + 1.05, DK.z);
      if ((xb - hb) - (xa + ha) < 8){ xa = 6 + ha; xb = W - 6 - hb; }          /* too close: one chip to each side of the stage */
      place(chipR, 'cr', xa, yb, sc, show); place(chipS, 'cs', xb, yb, sc, show);
      lead(leadA, 'la', xa, yb + 2, ra[0], ra[1], show * 0.9); lead(leadB, 'lb', xb, yb + 2, rb[0], rb[1], show * 0.9);
    } else {
      place(chipR, 'cr', A[0] + shR, A[1], 0.85 + 0.15 * show, show);
      place(chipS, 'cs', B[0] + shS, B[1], 0.85 + 0.15 * show, show);
      lead(leadA, 'la', 0, 0, 0, 0, 0); lead(leadB, 'lb', 0, 0, 0, 0, 0);
    }
    cls(chipR, 'r1', 'n1', t >= 2.4); cls(chipR, 'r2', 'n2', t >= 5.1); cls(chipR, 'rs', 'signed', t >= 9.4);
    var copy = t >= 9.4;
    cls(chipS, 's1', 'n1', copy); cls(chipS, 's2', 'n2', copy); cls(chipS, 'ss', 'signed', copy);
    cls(chipR, 'rh', 'hold', t >= 9.8 && t < 14.6); cls(chipS, 'sh', 'hold', t >= 9.8 && t < 14.6);
    var T1 = narrow ? px(Z.x0 + 0.5, F + 0.05, Z.z1) : px(-1.9, F + 0.05, Z.z1), T2 = px(x - 0.45, F + 0.1, z + 0.35);
    place(tag1, 't1', T1[0], T1[1] + (narrow ? 26 : 32), narrow ? 0.92 : 1, seg(t, 6.3, 6.7) * out, narrow ? '-70%' : '-50%');
    place(tag2, 't2', T2[0], T2[1] + (narrow ? 46 : 46), narrow ? 0.92 : 1, seg(t, 8.7, 9.1) * out, '-100%');
  }

  var t0 = performance.now(), running = false, raf = 0, hold = 0;
  function loop(now){ if (!running) return; frame(((now - t0) / 1000 + hold) % DUR); raf = requestAnimationFrame(loop); }
  function start(){ if (reduced || running) return; running = true; t0 = performance.now(); raf = requestAnimationFrame(loop); }
  function stop(){ if (!running) return; hold = ((performance.now() - t0) / 1000 + hold) % DUR; running = false; cancelAnimationFrame(raf); }
  function still(t){ t = t == null ? STILL : t; frame(t); frame(t); }      /* twice: a label is placed by the size it had in the frame before */
  function redraw(){ if (!running) still(STILL); }

  fill(); size(); still(STILL);
  if ('ResizeObserver' in window) new ResizeObserver(function(){ size(); redraw(); }).observe(stage);
  else window.addEventListener('resize', function(){ size(); redraw(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) start(); else stop(); }); }, { threshold: 0.2 }).observe(stage);
  else start();
  document.addEventListener('visibilitychange', function(){ if (document.hidden) stop(); else if (!reduced) start(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ size(); redraw(); });

  return {
    setLabels: function(o){ for (var k in o) L[k] = o[k]; fill(); size(); redraw(); },      /* longer lines can move the chips into the band */
    setTheme: function(o){
      if (o.pad != null) mPad.color.set(o.pad); if (o.road != null) mRug.color.set(o.road);
      if (o.dark != null){
        var dk = !!o.dark;
        renderer.toneMappingExposure = dk ? 0.9 : 0.98; shadowMat.opacity = dk ? 0.5 : 0.17; hemi.intensity = dk ? 0.26 : 0.34;
        mCard.color.set(dk ? 0x3a424f : 0xe9edf2); mInk.color.set(dk ? 0xa3adbb : 0x232a36); mTan.color.set(dk ? 0x9c8a6c : 0xd9c3a0);
        mBlue.color.set(dk ? 0x3f68dc : 0x1b3fa8); mCoat.color.set(dk ? 0x6f7b8f : 0x8b96a8);
        cool.zone = dk ? 0x9db7ff : 0x1b3fa8; cool.warn = dk ? 0xf0b455 : 0xd08a1e; zoneFill.material.color.set(dk ? 0x9db7ff : 0x1b3fa8);
      }
      redraw();
    },
    still: still, start: start, stop: stop, duration: DUR
  };
}
window.mountIncident = mountIncident;
})();
