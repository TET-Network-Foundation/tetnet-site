/* A small card model for one made-up example: a cleaning company's robot cleans another firm's lobby at night.
   Both sides sign one record first; the robot signs its log; each side ends up holding the same lines.
   Next morning a glass panel is cracked. The model shows what the record can settle, and no more.
   three.js r160 (global THREE), y up. An illustration, not a recording. */
(function(){
'use strict';
function mountLobby(stage, opts){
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
      mSage = M(0xd9e4dc, 0.95, { flatShading: true }), mBlueFlat = M(0x1b3fa8, 0.6), mPane = M(0xc9daea, 0.25, { metalness: 0.1 }),
      mGlass = new THREE.MeshStandardMaterial({ color: 0xbfd4e8, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.3, envMapIntensity: 0.9, depthWrite: false }),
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
  add(at(slab(8.6, 6.0, F, mPad, 0.3), 0, F / 2, 0));
  add(at(slab(3.4, 2.0, 0.02, mRug, 0.12, 0.006), -0.9, F + 0.011, 0.7));
  /* back wall with the entrance */
  add(at(rbox(8.6, 2.8, 0.2, mCard, 0.04, 0.02), 0, F + 1.4, -2.9));
  add(at(box(2.3, 2.25, 0.05, mInk), -1.9, F + 1.125, -2.78));
  [-2.44, -1.36].forEach(function(x){ add(at(box(1.0, 2.05, 0.02, mPane, false), x, F + 1.07, -2.75)); });
  add(at(rbox(2.6, 0.07, 0.6, mCard, 0.02, 0.01), -1.9, F + 2.42, -2.55));
  /* the glass side wall: four panes */
  var GX = -4.2;
  add(at(box(0.08, 0.08, 5.8, mInk), GX, F + 2.62, 0)); add(at(box(0.1, 0.1, 5.8, mInk), GX, F + 0.05, 0));
  for (var i = 0; i <= 4; i++) add(at(box(0.07, 2.6, 0.07, mInk), GX, F + 1.32, -2.85 + i * 1.425));
  for (i = 0; i < 4; i++){ var g = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.5, 1.33), mGlass); g.position.set(GX, F + 1.32, -2.14 + i * 1.425); g.renderOrder = 3; add(g); }
  /* the crack: on the second pane from the back, low down */
  var CR = { y: F + 0.72, z: -0.72 }, crackPts = [];
  [[0, 0.52, 0.2], [0.9, 0.46, -0.16], [1.9, 0.34, 0.12], [2.7, 0.5, -0.1], [3.6, 0.3, 0.18], [4.5, 0.44, -0.14], [5.4, 0.36, 0.1]].forEach(function(r){
    var a = r[0], L = r[1], k = r[2], mx = Math.cos(a) * L * 0.55 - Math.sin(a) * k, my = Math.sin(a) * L * 0.55 + Math.cos(a) * k;
    crackPts.push(0, 0, 0, 0, my, mx, 0, my, mx, 0, Math.sin(a) * L, Math.cos(a) * L);
  });
  var crackGeo = new THREE.BufferGeometry(); crackGeo.setAttribute('position', new THREE.Float32BufferAttribute(crackPts, 3));
  var crackMat = new THREE.LineBasicMaterial({ color: 0x232a36, transparent: true, opacity: 0 });
  var crack = new THREE.LineSegments(crackGeo, crackMat); crack.position.set(GX + 0.03, CR.y, CR.z); crack.renderOrder = 4; add(crack);
  /* reception desk: the site's side */
  var DK = { x: 2.0, z: -1.45 };
  add(at(rbox(2.3, 0.98, 0.85, mCard, 0.08, 0.03), DK.x, F + 0.49, DK.z));
  add(at(rbox(2.42, 0.06, 0.97, mInk, 0.02, 0.012), DK.x, F + 1.0, DK.z));
  add(at(box(0.06, 0.2, 0.06, mInk), DK.x + 0.5, F + 1.13, DK.z - 0.1));
  var screenMat = new THREE.MeshStandardMaterial({ color: 0x0f141c, emissive: 0x5a6472, emissiveIntensity: 0.6, roughness: 0.4 });
  add(at(box(0.56, 0.36, 0.04, screenMat), DK.x + 0.5, F + 1.38, DK.z - 0.1));
  /* bench, plants, the robot's dock */
  add(at(rbox(1.9, 0.38, 0.62, mCard, 0.12, 0.03), 0.6, F + 0.19, -2.35));
  [[-3.5, 2.3, 1.0], [3.7, -2.3, 0.8]].forEach(function(p){
    add(at(cyl(0.24 * p[2], 0.42 * p[2], mInk, 20), p[0], F + 0.21 * p[2], p[1]));
    var c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.56 * p[2], 1), mSage); c.castShadow = true; c.rotation.set(p[0], p[1], 0); add(at(c, p[0], F + 0.86 * p[2], p[1]));
  });
  var DOCK = { x: 3.45, z: 2.25 };
  add(at(rbox(0.5, 0.34, 0.7, mInk, 0.06, 0.02), DOCK.x + 0.45, F + 0.17, DOCK.z));
  add(at(box(0.02, 0.05, 0.4, new THREE.MeshStandardMaterial({ color: 0x9db7ff, emissive: 0x3a63d6, emissiveIntensity: 1.2 }), false), DOCK.x + 0.19, F + 0.2, DOCK.z));

  /* the cleaning robot: a low blue disc */
  var robot = new THREE.Group(); add(robot);
  robot.add(at(cyl(0.42, 0.2, mBlue, 48), 0, 0.13, 0));
  robot.add(at(cyl(0.3, 0.02, mInk, 40), 0, 0.24, 0));
  robot.add(at(cyl(0.1, 0.07, mInk, 24), 0.12, 0.28, 0));
  robot.add(at(box(0.03, 0.05, 0.3, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.3 }), false), 0.41, 0.14, 0));

  /* its path: lanes across the floor, then back to the dock */
  var WP = [[DOCK.x, DOCK.z], [3.0, 1.75], [-3.4, 1.75], [-3.4, 1.05], [3.0, 1.05], [3.0, 0.35], [-3.4, 0.35], [-3.4, -0.4], [0.45, -0.4], [0.45, -1.15], [-3.4, -1.15], [-3.4, -1.9], [-0.6, -1.9], [-0.6, 2.4], [DOCK.x, 2.4], [DOCK.x, DOCK.z]];
  var segLen = [], total = 0;
  for (i = 1; i < WP.length; i++){ var dx = WP[i][0] - WP[i - 1][0], dz = WP[i][1] - WP[i - 1][1], l = Math.sqrt(dx * dx + dz * dz); segLen.push(l); total += l; }
  function along(u){
    var d = Math.max(0, Math.min(1, u)) * total;
    for (var j = 0; j < segLen.length; j++){ if (d <= segLen[j] || j === segLen.length - 1){ var k = segLen[j] ? Math.min(1, d / segLen[j]) : 0; return [WP[j][0] + (WP[j + 1][0] - WP[j][0]) * k, WP[j][1] + (WP[j + 1][1] - WP[j][1]) * k, Math.atan2(-(WP[j + 1][1] - WP[j][1]), WP[j + 1][0] - WP[j][0])]; } d -= segLen[j]; }
    return [WP[0][0], WP[0][1], 0];
  }
  var N = 240, trailPts = [];
  for (i = 0; i <= N; i++){ var q = along(i / N); trailPts.push(q[0], F + 0.014, q[1]); }
  var trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute('position', new THREE.Float32BufferAttribute(trailPts, 3));
  var trailMat = new THREE.LineBasicMaterial({ color: 0x1b3fa8, transparent: true, opacity: 0.5 });
  var trailBase = 0.5;
  var trail = new THREE.Line(trailGeo, trailMat); add(trail);

  /* the record and the log, as page elements over the model */
  var L = { chip: 'Record C-0932', l1: 'zone A done', l2: 'zone B done', l3: 'back at the dock', ls: 'log signed', same: 'the same lines', crack: 'next morning: a cracked panel' };
  var layer = document.createElement('div'); layer.className = 'bay-layer'; layer.setAttribute('aria-hidden', 'true');
  var chipHtml = function(c){ return '<div class="bay-chip ' + c + '"><div class="ch"><b data-l="chip"></b><i class="d1"></i><i class="d2"></i></div><ol><li data-l="l1"></li><li data-l="l2"></li><li data-l="l3"></li></ol><div class="ls" data-l="' + (c === 'cs' ? 'same' : 'ls') + '"></div></div>'; };
  layer.innerHTML = '<svg class="bay-leads"><line class="la"/><line class="lb"/></svg>' + chipHtml('cr') + chipHtml('cs') + '<div class="mini-tag"><i></i><span data-l="crack"></span></div>';
  stage.appendChild(layer);
  var chipR = layer.querySelector('.cr'), chipS = layer.querySelector('.cs'), tag = layer.querySelector('.mini-tag'), leadA = layer.querySelector('.la'), leadB = layer.querySelector('.lb');
  function lead(el, key, x1, y1, x2, y2, o){
    var v = o < 0.01 ? 'h' : [x1, y1, x2, y2].map(Math.round).join(',') + ',' + o.toFixed(2);
    if (state[key] === v) return; state[key] = v;
    if (o < 0.01){ el.style.opacity = 0; return; }
    el.setAttribute('x1', x1); el.setAttribute('y1', y1); el.setAttribute('x2', x2); el.setAttribute('y2', y2); el.style.opacity = o;
  }
  function fill(){ Array.prototype.forEach.call(layer.querySelectorAll('[data-l]'), function(n){ n.textContent = L[n.getAttribute('data-l')]; }); }
  var state = {};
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
  var PTS = [[-4.3, 0, 3.0], [4.3, 0, 3.0], [4.3, 0, -3.0], [-4.3, 2.8, -3.0], [-4.3, 2.8, 3.0], [4.3, 2.8, -3.0], [DK.x, 3.5, DK.z], [DOCK.x, 1.9, DOCK.z]];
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
    /* above that width the robot's chip travels with the robot and the site's chip stays at the door. Where the first would cover
       the second it steps aside (dodge). If the stage has no room for the two side by side, both go into the band at the top */
    if (!narrow && chipsTouch()) fitCam(true);
  }
  /* the x for the robot's chip (bottom middle at ax, ay) so that it does not cover the site's chip (bottom middle at bx, by):
     nothing while it is 22 px clear above or below, the full step aside from 6 px on */
  function dodge(ax, ay, bx, by, wa, ha, wb, hb){
    var oy = Math.min(ay, by) - Math.max(ay - ha, by - hb), k = Math.max(0, Math.min(1, (oy + 22) / 16));
    if (k <= 0) return ax;
    var need = (wa + wb) / 2 + 8 - Math.abs(ax - bx);
    return need > 0 ? ax + (ax < bx ? -1 : 1) * need * k : ax;
  }
  function chipsTouch(){
    var m = fullest(), wa = m.wa, ha = m.ha, wb = m.wb, hb = m.hb;
    if (!wa || !wb) return false;
    var cl = function(x, w){ return Math.max(6 + w / 2, Math.min(W - 6 - w / 2, x)); };
    var B = px(DK.x, F + 1.75, DK.z), bx = cl(B[0], wb), by = Math.max(B[1], 6 + hb);               /* the same points as in frame() */
    for (var i = 0; i <= 48; i++){
      var q = along(i / 48), A = px(q[0], F + 0.75, q[1]), ay = Math.max(A[1], 6 + ha), ax = cl(dodge(A[0], ay, bx, by, wa, ha, wb, hb), wa);
      if (Math.max(Math.abs(ax - bx) - (wa + wb) / 2, Math.max(ay - ha, by - hb) - Math.min(ay, by)) < 4) return true;
    }
    /* the label at the cracked panel appears at the end, when the robot is back on its charger: it must not lie on either chip */
    var tw = tag.offsetWidth, th = tag.offsetHeight;
    if (tw){
      var C = px(GX, CR.y + 0.55, CR.z), tx = Math.max(6 + 0.12 * tw, Math.min(W - 6 - 0.88 * tw, C[0])) - 0.12 * tw, ty = Math.max(C[1], 6 + th);
      var e = along(1), E = px(e[0], F + 0.75, e[1]), ex = cl(E[0], wa), ey = Math.max(E[1], 6 + ha);
      var hit = function(cx, cy, w, h){ return Math.max(Math.max(tx, cx - w / 2) - Math.min(tx + tw, cx + w / 2), Math.max(ty - th, cy - h) - Math.min(ty, cy)) < 4; };
      if (hit(bx, by, wb, hb) || hit(ex, ey, wa, ha)) return true;
    }
    return false;
  }
  /* both chips with every line showing: the size they reach at the end of the story */
  function fullest(){
    var kr = chipR.className, ks = chipS.className;
    chipR.className = kr + ' n1 n2 n3 signed'; chipS.className = ks + ' n1 n2 n3 signed';
    var m = { wa: chipR.offsetWidth, ha: chipR.offsetHeight, wb: chipS.offsetWidth, hb: chipS.offsetHeight };
    chipR.className = kr; chipS.className = ks;
    return m;
  }
  function fitCam(nar){
    narrow = nar; stage.classList.toggle('mini-s', narrow);
    band = narrow ? Math.min(118, H * 0.34) : 0;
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

  var clamp = function(t){ return Math.max(0, Math.min(1, t)); };
  var ease = function(t){ t = clamp(t); return t * t * (3 - 2 * t); };
  var seg = function(t, a, b){ return ease((t - a) / (b - a)); };
  var DUR = 15, STILL = 12;
  function frame(t){
    var u = clamp((t - 1.5) / 7.6), p = along(u * u * (3 - 2 * u) * 0.25 + u * 0.75);
    robot.position.set(p[0], F, p[1]); robot.rotation.y = p[2];
    trailGeo.setDrawRange(0, Math.max(2, Math.round((u * u * (3 - 2 * u) * 0.25 + u * 0.75) * N) + 1));
    var out = 1 - seg(t, 14.0, 14.8);
    trailMat.opacity = trailBase * out;
    var signed = t >= 0.9;
    screenMat.emissive.setHex(signed && t < 14 ? 0x2fa866 : 0x5a6472); screenMat.emissiveIntensity = signed && t < 14 ? 1.5 : 0.6;
    crackMat.opacity = seg(t, 10.4, 10.9) * out;
    renderer.render(scene, cam);

    var A = px(p[0], F + 0.75, p[1]), B = px(DK.x, F + 1.75, DK.z), C = px(GX, CR.y + 0.55, CR.z);
    var show = seg(t, 0.3, 0.8) * out;
    if (narrow){
      /* two chips side by side in the band: never wider than the stage together, never on top of each other */
      var wa = chipR.offsetWidth || 160, wb = chipS.offsetWidth || 160, sc = Math.min(0.82 + 0.1 * show, (W - 20) / (wa + wb)), ha = wa * sc / 2, hb = wb * sc / 2;
      var xa = Math.max(6 + ha, W * 0.27), xb = Math.min(W - 6 - hb, W * 0.735), yb = band - 4, ra = px(p[0], F + 0.3, p[1]), rb = px(DK.x, F + 1.05, DK.z);
      if ((xb - hb) - (xa + ha) < 8){ xa = 6 + ha; xb = W - 6 - hb; }          /* too close: one chip to each side of the stage */
      place(chipR, 'cr', xa, yb, sc, show); place(chipS, 'cs', xb, yb, sc, show);
      lead(leadA, 'la', xa, yb + 2, ra[0], ra[1], show * 0.9); lead(leadB, 'lb', xb, yb + 2, rb[0], rb[1], show * 0.9);
    } else {
      var sR = 0.85 + 0.15 * show, cw = (chipR.offsetWidth || 0) * sR, chh = (chipR.offsetHeight || 0) * sR, sw = (chipS.offsetWidth || 0) * sR, shh = (chipS.offsetHeight || 0) * sR;
      place(chipR, 'cr', dodge(A[0], Math.max(A[1], 6 + chh), B[0], Math.max(B[1], 6 + shh), cw, chh, sw, shh), A[1], sR, show);
      place(chipS, 'cs', B[0], B[1], sR, show);
      lead(leadA, 'la', 0, 0, 0, 0, 0); lead(leadB, 'lb', 0, 0, 0, 0, 0);
    }
    cls(chipR, 'r1', 'n1', t >= 4.2); cls(chipR, 'r2', 'n2', t >= 6.8); cls(chipR, 'r3', 'n3', t >= 9.1); cls(chipR, 'rs', 'signed', t >= 9.5);
    var copy = t >= 9.9;
    cls(chipS, 's1', 'n1', copy); cls(chipS, 's2', 'n2', copy); cls(chipS, 's3', 'n3', copy); cls(chipS, 'ss', 'signed', copy);
    cls(chipR, 'rh', 'hold', t >= 10.9 && t < 14); cls(chipS, 'sh', 'hold', t >= 10.9 && t < 14);
    place(tag, 'tag', C[0], narrow ? Math.max(C[1], band + 4 + (tag.offsetHeight || 0)) : C[1], 1, seg(t, 10.5, 11.0) * out, '-12%');      /* in the band layout the label stays under the band */
  }

  var t0 = performance.now(), running = false, raf = 0, hold = 0;
  function loop(now){ if (!running) return; frame(((now - t0) / 1000 + hold) % DUR); raf = requestAnimationFrame(loop); }
  function start(){ if (reduced || running) return; running = true; t0 = performance.now(); raf = requestAnimationFrame(loop); }
  function stop(){ if (!running) return; hold = ((performance.now() - t0) / 1000 + hold) % DUR; running = false; cancelAnimationFrame(raf); }
  function still(t){ frame(t == null ? STILL : t); }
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
        /* on a dark page the card turns to slate and the dark trim turns light, so the room keeps its outlines */
        mCard.color.set(dk ? 0x3a424f : 0xe9edf2); mSage.color.set(dk ? 0x56655c : 0xd9e4dc); mInk.color.set(dk ? 0xa3adbb : 0x232a36);
        mPane.color.set(dk ? 0x56667c : 0xc9daea); mGlass.color.set(dk ? 0x93a9c2 : 0xbfd4e8); mGlass.opacity = dk ? 0.2 : 0.3;
        mBlue.color.set(dk ? 0x3f68dc : 0x1b3fa8); trailMat.color.set(dk ? 0x9db7ff : 0x1b3fa8); crackMat.color.set(dk ? 0xe8ebf0 : 0x232a36);
        trailBase = dk ? 0.7 : 0.5;
      }
      redraw();
    },
    still: still, start: start, stop: stop, duration: DUR
  };
}
window.mountLobby = mountLobby;
})();
