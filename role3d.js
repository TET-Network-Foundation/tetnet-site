/* 'Who are you today?' as a small scene (v3.7a). One stage, four places, one per role of the console's role play:
     co     a delivery company's transport robot unloads at another company's bay
     fab    a factory's loading robot loads a customer's truck
     clean  a cleaning company's robot cleans a bank's lobby
     home   a care company's helper fetches something in a flat
   The scene has no clock of its own for what it shows. The page calls update(state) whenever the console changes
   (its log list, its record, its stamp), and the scene draws exactly that: one tick per log line the console has written,
   the two marks on the record only once the page has signed it, and a broken mark only where the page's own check fails.
   Between two updates it only eases the machine toward the place the last update named.
   Made-up examples; a drawing, not a recording. three.js r160 (global THREE), y up, as in duo3d.js. */
(function(){
'use strict';
function mountRole(stage, opts){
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
  sun.position.set(6, 13, 9); sun.castShadow = true;
  var SM = (window.innerWidth || 1200) < 700 ? 1024 : 2048; sun.shadow.mapSize.set(SM, SM);
  var sc0 = sun.shadow.camera; sc0.left = -10; sc0.right = 10; sc0.top = 9; sc0.bottom = -9; sc0.near = 1; sc0.far = 50;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 6;
  scene.add(sun);

  /* the palette of duo3d.js */
  function M(color, rough, extra){ var o = { color: color, roughness: rough == null ? 0.85 : rough, metalness: 0, envMapIntensity: 0.45 }; if (extra) for (var k in extra) o[k] = extra[k]; return new THREE.MeshStandardMaterial(o); }
  var mCard = M(0xe9edf2, 0.93), mPad = M(0xf6f8fa, 0.96), mRug = M(0xdfe5ee, 0.98), mInk = M(0x232a36, 0.55),
      mTan = M(0xd9c3a0, 0.9), mCoat = M(0x5d6a7e, 0.9), mLeaf = M(0x7c9f88, 0.92),
      mGlass = M(0xc7d8ec, 0.12, { envMapIntensity: 1.1, transparent: true, opacity: 0.55 }), mDoor = M(0x6c7789, 0.7),
      mBlue = new THREE.MeshPhysicalMaterial({ color: 0x1b3fa8, roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.3, envMapIntensity: 0.9 }),
      mClean = M(0xcfe3d8, 0.4), mTileOff = M(0xd3d9e2, 0.9), mTileOn = M(0x232a36, 0.6);
  var cool = { one: 0x1b3fa8, two: 0x232a36, bad: 0xb3261e };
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
  function cyl(r, h, mat, seg, r2){ var m = new THREE.Mesh(new THREE.CylinderGeometry(r2 == null ? r : r2, r, h, seg || 24), mat); m.castShadow = true; m.receiveShadow = true; return m; }
  function ball(r, mat){ var m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), mat); m.castShadow = true; return m; }
  function at(m, x, y, z){ m.position.set(x, y, z); return m; }
  function lerp(a, b, k){ return a + (b - a) * k; }
  var clamp = function(t){ return Math.max(0, Math.min(1, t)); };

  var F = 0.06;
  var shadowMat = new THREE.ShadowMaterial({ opacity: 0.17 });
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), shadowMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  /* ---------- the shared parts: the record above the two sides, the log's tiles along the front edge ---------- */
  var common = new THREE.Group(); scene.add(common);
  var sheet = new THREE.Group(); common.add(sheet);
  sheet.scale.setScalar(1.7);
  var paperMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.6 });
  sheet.add(box(0.62, 0.025, 0.44, paperMat));
  [-0.09, -0.02, 0.05].forEach(function(z){ sheet.add(at(box(0.4, 0.004, 0.025, mTileOff, false), -0.04, 0.015, z)); });
  function markMesh(color){ return new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 24), new THREE.MeshBasicMaterial({ color: color })); }
  var markYou = at(markMesh(cool.one), -0.14, 0.02, 0.14), markOth = at(markMesh(cool.two), 0.08, 0.02, 0.14);
  var crossMat = new THREE.MeshBasicMaterial({ color: cool.bad });
  function cross(){ var g = new THREE.Group(); [-1, 1].forEach(function(s){ var b = box(0.2, 0.012, 0.03, crossMat, false); b.rotation.y = s * Math.PI / 4; g.add(b); }); g.position.y = 0.04; return g; }
  var crossYou = cross(), crossOth = cross(); markYou.add(crossYou); markOth.add(crossOth);
  sheet.add(markYou); sheet.add(markOth);
  /* each side's copy at the end: the same sheet, twice */
  var copies = [0, 1].map(function(){
    var g = new THREE.Group(); g.add(box(0.42, 0.02, 0.3, paperMat));
    var a = at(markMesh(cool.one), -0.09, 0.016, 0.07), b = at(markMesh(cool.two), 0.07, 0.016, 0.07); a.scale.setScalar(0.7); b.scale.setScalar(0.7);
    g.add(a); g.add(b); g.userData = { a: a, b: b }; common.add(g); return g;
  });
  var tiles = [], TILE_MAX = 16;
  for (var ti = 0; ti < TILE_MAX; ti++){ var tm = box(0.3, 0.04, 0.16, mTileOff, false); tm.visible = false; common.add(tm); tiles.push(tm); }

  /* ---------- the machines ---------- */
  function cart(stripe){                                   /* a low transport robot with a tray; its front is +x */
    var g = new THREE.Group();
    g.add(at(rbox(0.95, 0.26, 0.64, mCard, 0.06, 0.02), 0, 0.2, 0));
    g.add(at(box(0.96, 0.05, 0.65, stripe), 0, 0.16, 0));
    g.add(at(rbox(0.82, 0.05, 0.56, mInk, 0.03, 0.01), 0, 0.36, 0));
    [[-0.32, 0.3], [-0.32, -0.3], [0.32, 0.3], [0.32, -0.3]].forEach(function(w){ var c = cyl(0.09, 0.07, mInk, 18); c.rotation.x = Math.PI / 2; g.add(at(c, w[0], 0.09, w[1])); });
    g.add(at(cyl(0.05, 0.22, mInk, 12), -0.36, 0.5, 0)); g.add(at(ball(0.06, stripe), -0.36, 0.63, 0));
    g.userData.top = 0.39; return g;
  }
  function lifter(stripe){                                 /* a loading robot with two forks */
    var g = new THREE.Group();
    g.add(at(rbox(0.8, 0.42, 0.7, mCard, 0.06, 0.02), -0.12, 0.28, 0));
    g.add(at(box(0.81, 0.06, 0.71, stripe), -0.12, 0.2, 0));
    g.add(at(box(0.06, 1.1, 0.5, mInk), 0.3, 0.6, 0));
    [-0.16, 0.16].forEach(function(z){ g.add(at(box(0.55, 0.04, 0.08, mInk), 0.58, 0.12, z)); });
    [[-0.38, 0.32], [-0.38, -0.32], [0.14, 0.32], [0.14, -0.32]].forEach(function(w){ var c = cyl(0.09, 0.07, mInk, 18); c.rotation.x = Math.PI / 2; g.add(at(c, w[0], 0.09, w[1])); });
    g.userData.top = 0.16; g.userData.fx = 0.58; return g;
  }
  function disc(stripe){                                   /* a round cleaning robot */
    var g = new THREE.Group();
    g.add(at(cyl(0.36, 0.16, mCard, 40), 0, 0.12, 0)); g.add(at(cyl(0.37, 0.04, stripe, 40), 0, 0.07, 0));
    g.add(at(cyl(0.1, 0.05, mInk, 24), 0.14, 0.22, 0));
    g.userData.top = 0.2; return g;
  }
  function helper(stripe){                                 /* a small home helper with one arm */
    var g = new THREE.Group();
    g.add(at(cyl(0.26, 0.2, mInk, 32), 0, 0.12, 0));
    g.add(at(cyl(0.2, 0.62, mCard, 32, 0.17), 0, 0.53, 0)); g.add(at(cyl(0.205, 0.05, stripe, 32), 0, 0.42, 0));
    g.add(at(ball(0.16, mCard), 0, 0.95, 0)); g.add(at(box(0.04, 0.06, 0.2, mInk, false), 0.15, 0.97, 0));
    var arm = new THREE.Group(); arm.position.set(0.12, 0.74, 0.16); arm.add(at(box(0.36, 0.05, 0.05, mCoat), 0.18, 0, 0)); g.add(arm);
    g.userData.top = 0.74; g.userData.arm = arm; g.userData.fx = 0.42; return g;
  }
  function tablet(){ var g = new THREE.Group(); g.add(at(box(0.07, 1.0, 0.07, mInk), 0, 0.5, 0)); var s = rbox(0.34, 0.24, 0.04, mInk, 0.03, 0.01); s.rotation.x = -0.3; g.add(at(s, 0, 1.08, 0)); var sc = box(0.28, 0.18, 0.01, new THREE.MeshStandardMaterial({ color: 0x0f141c, emissive: 0x2fa866, emissiveIntensity: 0.9 }), false); sc.rotation.x = -0.3; g.add(at(sc, 0, 1.085, 0.025)); return g; }
  function crate(w, h, d, mat){ return rbox(w, h, d, mat || mTan, 0.03, 0.012); }

  /* ---------- the four places ---------- */
  /* Each place gives: the points the camera keeps in view (PTS), where the record floats (SH), the two sides' anchors for their
     names (YOU, OTH) and copies (CY, CO), the machine's way as stations (path), and how the place looks at a given step (look). */
  function buildCo(){
    var g = new THREE.Group(), S = { g: g, az: 24, el: 32 };
    g.add(at(slab(8.6, 5.0, F, mPad, 0.3), 0, F / 2, -0.2));
    g.add(at(slab(3.6, 4.4, 0.02, mRug, 0.2, 0.006), 2.35, F + 0.012, -0.4));                 /* the site's bay */
    g.add(at(rbox(3.9, 2.5, 0.2, mCard, 0.04, 0.02), 2.35, F + 1.25, -2.6));                   /* its wall, with a roller door */
    g.add(at(box(1.7, 1.75, 0.05, mDoor), 2.6, F + 0.88, -2.48)); [0.3, 0.6, 0.9, 1.2, 1.5].forEach(function(y){ g.add(at(box(1.66, 0.02, 0.06, mInk, false), 2.6, F + y, -2.45)); });
    g.add(at(box(0.9, 0.36, 0.05, mBlue, false), 1.0, F + 2.15, -2.48));
    var pusher = at(rbox(0.9, 0.5, 0.8, mCoat, 0.05, 0.02), 3.55, F + 0.25, -0.75); g.add(pusher);
    [0.45, -1.7].forEach(function(z){ g.add(at(box(0.12, 1.0, 0.12, mInk), 0.55, F + 0.5, z)); });      /* the barrier */
    var arm = new THREE.Group(); arm.position.set(0.55, F + 0.92, 0.45); g.add(arm);
    var bar = box(0.07, 0.07, 2.2, mBlue); bar.position.z = -1.1; arm.add(bar); [ -0.4, -1.1, -1.8 ].forEach(function(z){ arm.add(at(box(0.075, 0.075, 0.18, mPad, false), 0, 0, z)); });
    g.add(at(slab(2.2, 1.6, 0.02, mRug, 0.2, 0.006), -2.9, F + 0.012, 0.9));                  /* your depot's pad */
    g.add(at(rbox(1.2, 1.4, 0.8, mCard, 0.06, 0.02), -3.6, F + 0.7, -1.8)); g.add(at(box(1.22, 0.1, 0.82, mBlue), -3.6, F + 1.05, -1.8));
    var bot = cart(mBlue); g.add(bot); var load = crate(0.5, 0.42, 0.44); g.add(load);
    S.bot = bot; S.loads = [load];
    S.PTS = [[-4.3, 0, 2.3], [4.3, 0, 2.3], [4.3, 0, -2.7], [-4.3, 0, -2.7], [-4.3, 1.5, -2.6], [4.3, 2.6, -2.7], [0.4, 3.0, -0.4]];
    S.SH = [0.4, 2.75, -0.4]; S.YOU = [-3.0, F + 0.7, 0.9]; S.OTH = [2.6, F + 2.0, -2.45]; S.CY = [-3.6, F + 1.12, -1.8]; S.CO = [3.55, F + 0.52, -0.75]; S.MACH = 0.75;
    S.path = { start: [-3.0, 0.9, 0], gate: [-0.4, 0.2, 0], work: [2.4, -0.75, 0], back: [-3.0, 0.9, Math.PI] };
    S.look = function(st, p){
      arm.rotation.x = lerp(arm.rotation.x, st.open ? Math.PI / 2.3 : 0, p);
      /* the crate rides on the tray until the work is half done, then sits on the site's pusher; an empty pallet the other way round */
      var onBot = st.kind === 0 ? st.w < 0.5 : st.w >= 0.5;
      load.scale.set(1, st.kind === 0 ? 1 : 0.22, 1);
      if (onBot) placeOn(load, bot, st.kind === 0 ? 0.21 : 0.05); else { load.position.set(3.55, F + 0.5 + (st.kind === 0 ? 0.21 : 0.05), -0.75); load.rotation.y = 0; }
    };
    return S;
  }
  function buildFab(){
    var g = new THREE.Group(), S = { g: g, az: 26, el: 32 };
    g.add(at(slab(8.6, 5.0, F, mPad, 0.3), 0, F / 2, -0.2));
    g.add(at(rbox(4.6, 2.5, 0.2, mCard, 0.04, 0.02), -2.0, F + 1.25, -2.6));                 /* your factory's wall and shelves */
    var SHX = [-3.9, -2.6, -1.3];
    SHX.forEach(function(x){ g.add(at(box(0.07, 1.6, 0.6, mInk), x, F + 0.8, -2.15)); });
    [0.45, 1.05, 1.6].forEach(function(y){ g.add(at(box(2.7, 0.05, 0.6, mCard), -2.6, F + y, -2.15)); });
    [[-3.5, 0.45], [-3.0, 0.45], [-2.2, 1.05], [-1.7, 1.05], [-3.3, 1.05], [-2.0, 1.6], [-3.4, 1.6]].forEach(function(b){ g.add(at(crate(0.34, 0.3, 0.34), b[0], F + b[1] + 0.18, -2.15)); });
    g.add(at(slab(1.6, 4.4, 0.02, mRug, 0.1, 0.006), 0.6, F + 0.012, -0.3));                  /* dock 1 */
    var truck = new THREE.Group(); truck.position.set(2.9, F, -0.5); g.add(truck);               /* the customer's truck, its back to the dock */
    truck.add(at(rbox(2.4, 1.6, 1.5, mCard, 0.06, 0.03), 0.3, 1.15, 0)); truck.add(at(box(2.42, 0.12, 1.52, mCoat), 0.3, 0.38, 0));
    truck.add(at(rbox(0.9, 1.1, 1.46, mCoat, 0.1, 0.03), 1.95, 0.9, 0)); truck.add(at(box(0.04, 0.4, 1.1, mGlass, false), 2.41, 1.2, 0));
    [[-0.5, 0.7], [-0.5, -0.7], [1.8, 0.7], [1.8, -0.7]].forEach(function(w){ var c = cyl(0.26, 0.18, mInk, 24); c.rotation.x = Math.PI / 2; truck.add(at(c, w[0], 0.26, w[1])); });
    var door = new THREE.Group(); door.position.set(-0.9, 0.35, 0); truck.add(door); door.add(at(box(0.05, 1.6, 1.46, mDoor), 0, 0.8, 0));
    var inside = []; for (var i = 0; i < 4; i++){ var c = crate(0.34, 0.3, 0.34); c.visible = false; truck.add(at(c, -0.4 + (i % 2) * 0.4, 0.62 + Math.floor(i / 2) * 0.32, (i % 2 ? 0.3 : -0.3))); inside.push(c); }
    var tab = tablet(); tab.position.set(1.6, F, 0.75); g.add(tab);
    var bot = lifter(mBlue); g.add(bot); var load = new THREE.Group(); g.add(load);
    [[0, 0, 0], [0.34, 0, 0], [0, 0, 0.34], [0.17, 0.3, 0.17]].forEach(function(p){ load.add(at(crate(0.3, 0.28, 0.3), p[0] - 0.17, p[1] + 0.14, p[2] - 0.17)); });
    var pal = at(slab(0.9, 0.7, 0.12, mTan, 0.02, 0.01), 0, 0.06, 0); pal.visible = false; load.add(pal);
    S.bot = bot; S.loads = [load];
    S.PTS = [[-4.3, 0, 2.3], [4.3, 0, 2.3], [4.3, 0, -2.7], [-4.3, 0, -2.7], [-4.3, 2.5, -2.6], [4.3, 1.9, -1.3], [0.5, 3.0, -0.4]];
    S.SH = [0.4, 2.75, -0.4]; S.YOU = [-2.6, F + 2.1, -2.15]; S.OTH = [3.4, F + 2.0, -0.5]; S.CY = [-1.1, F + 0.9, -1.7]; S.CO = [1.6, F + 1.3, 0.75]; S.MACH = 1.2;
    S.path = { start: [-2.5, -1.2, Math.PI / 2], gate: [-1.4, 0.4, 0], work: [0.9, -0.5, 0], back: [-2.5, -1.2, Math.PI] };
    S.look = function(st, p){
      door.rotation.y = lerp(door.rotation.y, st.open ? -1.9 : 0, p);
      load.children.forEach(function(c, i){ c.visible = st.kind === 0 ? i < 4 : i === 4; });
      var n = st.w >= 0.5 ? 4 : 0;
      inside.forEach(function(c, i){ c.visible = i < n; c.scale.set(1, st.kind === 0 ? 1 : 0.4, 1); });
      load.visible = st.w < 0.5;
      placeOn(load, bot, 0.02, true);
    };
    return S;
  }
  function buildClean(){
    var g = new THREE.Group(), S = { g: g, az: 22, el: 34 };
    g.add(at(slab(8.6, 5.0, F, mPad, 0.3), 0, F / 2, -0.2));
    g.add(at(slab(5.2, 4.4, 0.02, mRug, 0.2, 0.006), 1.6, F + 0.012, -0.3));                  /* the bank's lobby */
    var zA = at(slab(1.9, 2.2, 0.02, mTileOff, 0.1, 0.006), 0.85, F + 0.03, -0.6), zB = at(slab(1.9, 2.2, 0.02, mTileOff, 0.1, 0.006), 2.95, F + 0.03, -0.6);
    zA.material = mTileOff.clone(); zB.material = mTileOff.clone(); g.add(zA); g.add(zB);
    g.add(at(rbox(5.2, 2.5, 0.2, mCard, 0.04, 0.02), 1.6, F + 1.25, -2.6));
    g.add(at(box(0.9, 0.36, 0.05, mBlue, false), 2.9, F + 2.15, -2.48));
    g.add(at(rbox(1.6, 0.9, 0.6, mCard, 0.05, 0.02), 3.3, F + 0.45, -2.1));                     /* a counter */
    /* a glass front with a door that slides */
    [[-1.0, 1.0], [-1.0, -2.5]].forEach(function(p){ g.add(at(box(0.08, 2.2, 0.08, mInk), p[0], F + 1.1, p[1])); });
    g.add(at(box(0.04, 2.1, 1.4, mGlass, false), -1.0, F + 1.05, -1.75)); g.add(at(box(0.1, 0.1, 3.5, mInk), -1.0, F + 2.2, -0.75));
    var door = at(box(0.05, 2.0, 1.0, mGlass, false), -1.0, F + 1.0, 0.0); g.add(door);
    var ctl = at(rbox(0.12, 0.3, 0.2, mInk, 0.02, 0.008), -0.92, F + 1.2, 0.7); g.add(ctl);
    var bins = []; [[1.4, 1.2], [2.4, 1.2], [3.4, 1.2], [3.9, -0.6]].forEach(function(b){ var c = cyl(0.17, 0.42, mCoat, 20, 0.15); g.add(at(c, b[0], F + 0.21, b[1])); var top = cyl(0.13, 0.03, mTan, 20); g.add(at(top, b[0], F + 0.43, b[1])); bins.push(top); });
    g.add(at(rbox(0.6, 0.12, 0.5, mInk, 0.03, 0.01), -3.4, F + 0.06, -1.6)); g.add(at(rbox(0.12, 0.5, 0.5, mInk, 0.03, 0.01), -3.7, F + 0.25, -1.6));   /* your robot's charger */
    g.add(at(cyl(0.2, 0.36, mCard, 24, 0.24), -3.7, F + 0.18, 1.5)); g.add(at(ball(0.34, mLeaf), -3.7, F + 0.64, 1.5));
    var bot = disc(mBlue); g.add(bot);
    S.bot = bot; S.loads = [];
    S.PTS = [[-4.3, 0, 2.3], [4.3, 0, 2.3], [4.3, 0, -2.7], [-4.3, 0, -2.7], [-1.0, 2.3, -2.5], [4.3, 2.6, -2.7], [0.2, 3.0, -0.4]];
    S.SH = [0.2, 2.75, -0.4]; S.YOU = [-3.3, F + 0.55, -1.6]; S.OTH = [2.9, F + 2.0, -2.45]; S.CY = [-3.3, F + 0.7, -0.8]; S.CO = [3.3, F + 0.92, -2.1]; S.MACH = 0.5;
    S.path = { start: [-3.2, -1.0, 0], gate: [-1.7, 0.0, 0], work: [2.0, -0.6, 0], back: [-3.2, -1.6, Math.PI] };
    S.sweep = function(w){                                  /* back and forth over zone A, then zone B */
      var k = clamp((w - 0.15) / 0.45), x = lerp(0.2, 3.6, k), row = Math.floor(k * 6), f = (k * 6) % 1;
      return [x, -1.4 + (row % 2 ? 1 - f : f) * 1.6];
    };
    S.look = function(st, p){
      door.position.z = lerp(door.position.z, st.open ? 1.1 : 0.0, p);
      var c = st.kind === 0 ? clamp((st.w - 0.15) / 0.45) : 0;
      zA.material.color.copy(mTileOff.color).lerp(mClean.color, clamp(c * 2)); zB.material.color.copy(mTileOff.color).lerp(mClean.color, clamp(c * 2 - 1));
      bins.forEach(function(b, i){ b.material = st.kind === 1 && st.w >= 0.2 + i * 0.1 ? mClean : mTan; });
    };
    return S;
  }
  function buildHome(){
    var g = new THREE.Group(), S = { g: g, az: 30, el: 33 };
    g.add(at(slab(8.0, 5.0, F, mPad, 0.3), 0, F / 2, -0.2));
    g.add(at(slab(3.4, 2.4, 0.02, mRug, 0.3, 0.006), -0.6, F + 0.012, 0.3));
    g.add(at(rbox(8.0, 2.5, 0.2, mCard, 0.04, 0.02), 0, F + 1.25, -2.6));
    /* the shelf with its boards; board 2 holds the box */
    [1.3, 2.9].forEach(function(x){ g.add(at(box(0.07, 1.8, 0.5, mInk), x, F + 0.9, -2.2)); });
    [0.4, 0.95, 1.5].forEach(function(y){ g.add(at(box(1.6, 0.05, 0.5, mCard), 2.1, F + y, -2.2)); });
    g.add(at(ball(0.16, mLeaf), 2.6, F + 1.5 + 0.18, -2.2));
    /* the kitchen counter for the cup */
    g.add(at(rbox(2.2, 0.9, 0.7, mCard, 0.05, 0.02), -2.3, F + 0.45, -2.15)); g.add(at(box(2.26, 0.05, 0.74, mInk), -2.3, F + 0.92, -2.15));
    /* the stand */
    g.add(at(cyl(0.35, 0.05, mTan, 32), -0.4, F + 0.72, 0.9)); g.add(at(cyl(0.04, 0.7, mInk, 12), -0.4, F + 0.36, 0.9));
    var tab = new THREE.Group(); tab.position.set(-3.5, F, -0.4); g.add(tab); var t1 = tablet(); tab.add(t1);    /* your care tablet */
    /* the helper's own dock by the door it came in through */
    g.add(at(box(1.0, 2.1, 0.05, mDoor), 3.4, F + 1.05, -2.48)); g.add(at(rbox(0.7, 0.08, 0.6, mInk, 0.03, 0.01), 3.4, F + 0.04, -1.4));
    var bot = helper(mCoat); g.add(bot);
    var item = new THREE.Group(); g.add(item); item.add(crate(0.3, 0.26, 0.3, mTan)); var cup = cyl(0.08, 0.16, mBlue, 20, 0.07); item.add(cup);
    S.bot = bot; S.loads = [item];
    S.PTS = [[-4.0, 0, 2.3], [4.0, 0, 2.3], [4.0, 0, -2.7], [-4.0, 0, -2.7], [-4.0, 2.5, -2.6], [4.0, 2.5, -2.6], [0, 3.0, -0.4]];
    S.SH = [0, 2.75, -0.4]; S.YOU = [-3.5, F + 1.45, -0.4]; S.OTH = [3.4, F + 2.25, -2.45]; S.CY = [-3.5, F + 1.5, 0.3]; S.CO = [3.4, F + 0.3, -1.4]; S.MACH = 1.25;
    S.path = { start: [3.3, -1.4, Math.PI], gate: [3.0, -0.6, Math.PI], work: [1.6, -1.5, Math.PI / 2], back: [0.1, 0.9, Math.PI] };
    S.look = function(st, p){
      var kind = st.kind, src = kind === 0 ? [1.6, F + 0.4 + 0.13 + 0.03, -2.2] : [-2.0, F + 0.95 + 0.08, -2.15];
      S.path.work = kind === 0 ? [1.6, -1.5, Math.PI / 2] : [-2.0, -1.4, Math.PI / 2];
      item.children[0].visible = kind === 0; item.children[1].visible = kind === 1;
      var held = st.w >= 0.35 && st.w < 0.8, placed = st.w >= 0.8;
      bot.userData.arm.rotation.z = lerp(bot.userData.arm.rotation.z, held ? 0 : -0.5, p);
      if (held) placeOn(item, bot, 0.0, true, 0.74);
      else if (placed){ item.position.set(-0.4, F + 0.75 + (kind === 0 ? 0.13 : 0.08), 0.9); item.rotation.y = 0; }
      else { item.position.set(src[0], src[1] - (kind === 0 ? 0.0 : 0.0), src[2]); item.rotation.y = 0; }
    };
    return S;
  }
  /* carry a load on the machine: on its top, or on its forks/hand when front is set */
  function placeOn(load, bot, dy, front, y){
    var fx = front ? (bot.userData.fx || 0) : 0, c = Math.cos(bot.rotation.y), s = Math.sin(bot.rotation.y);
    load.position.set(bot.position.x + c * fx, F + (y != null ? y : bot.userData.top) + dy, bot.position.z - s * fx);
    load.rotation.y = bot.rotation.y;
  }

  var PLACES = { co: buildCo, fab: buildFab, clean: buildClean, home: buildHome }, BUILT = {}, S = null, role = '';
  function useRole(r){
    if (!PLACES[r]) r = 'co';
    if (role === r) return;
    if (S) S.g.visible = false;
    if (!BUILT[r]){ BUILT[r] = PLACES[r](); scene.add(BUILT[r].g); }
    S = BUILT[r]; S.g.visible = true; role = r;
    sheet.position.set(S.SH[0], S.SH[1], S.SH[2]);
    copies[0].position.set(S.CY[0], S.CY[1], S.CY[2]); copies[1].position.set(S.CO[0], S.CO[1], S.CO[2]);
    size();
  }

  /* ---------- labels, as page elements over the scene ---------- */
  var L = { rec: '', you: '', wait: '', signed: '', broken: '', same: '', log: '', tagYou: '', tagOth: '', mach: '' };
  var layer = document.createElement('div'); layer.className = 'bay-layer r3-layer'; layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = '<div class="r3-rec"><b class="r3-t"></b><div class="r3-m r3-my"><i></i><span class="r3-who"></span><span class="r3-st"></span></div>' +
    '<div class="r3-m r3-mo"><i></i><span class="r3-who"></span><span class="r3-st"></span></div><div class="r3-same"></div></div>' +
    '<div class="r3-log"><span class="r3-lt"></span><span class="r3-ticks"></span></div>' +
    '<div class="r3-tag r3-ty"></div><div class="r3-tag r3-to"></div><div class="r3-tag r3-tm"></div>';
  stage.appendChild(layer);
  var elRec = layer.querySelector('.r3-rec'), elLog = layer.querySelector('.r3-log'), elTicks = layer.querySelector('.r3-ticks'),
      tagY = layer.querySelector('.r3-ty'), tagO = layer.querySelector('.r3-to'), tagM = layer.querySelector('.r3-tm');

  /* the state the page last reported; nothing in the scene runs ahead of it */
  var st = { role: 'co', job: '', kind: 0, total: 0, n: 0, signed: false, done: false, bad: { you: false, oth: false }, names: {} };
  var cur = { x: 0, z: 0, yaw: 0 }, snap = true, shown = { n: -1, marks: -1 };
  function stationOf(s){
    var P = S.path, first = 4, last = Math.max(first + 1, s.total - 1);
    s.w = s.n <= first ? 0 : clamp((s.n - first) / (last - first));
    if (s.done) s.w = 1;
    s.open = role === 'fab' ? (s.n >= 1 && s.n < s.total - 1 && !s.done) : (s.n > first && s.n < s.total - 1 && !s.done);
    if (role === 'home') s.open = false;
    if (s.n < 1) return P.start;
    if (s.n <= first) return P.gate;
    if (S.sweep && s.kind === 0 && s.w >= 0.15 && s.w < 0.6){ var q = S.sweep(s.w); return [q[0], q[1], 0]; }
    if (s.w < 0.15) return [lerp(P.gate[0], P.work[0], s.w / 0.15), lerp(P.gate[1], P.work[1], s.w / 0.15), P.work[2]];
    if (s.w < 0.6) return P.work;
    return [lerp(P.work[0], P.back[0], clamp((s.w - 0.6) / 0.35)), lerp(P.work[1], P.back[1], clamp((s.w - 0.6) / 0.35)), P.back[2]];
  }
  function fillText(){
    var nm = st.names || {};
    elRec.querySelector('.r3-t').textContent = L.rec;
    var my = elRec.querySelector('.r3-my'), mo = elRec.querySelector('.r3-mo');
    my.querySelector('.r3-who').textContent = L.you; mo.querySelector('.r3-who').textContent = nm.oth || '';
    var s1 = !st.signed ? L.wait : st.bad.you ? L.broken : L.signed, s2 = !st.signed ? L.wait : st.bad.oth ? L.broken : L.signed;
    my.querySelector('.r3-st').textContent = s1; mo.querySelector('.r3-st').textContent = s2;
    my.className = 'r3-m r3-my' + (st.signed ? (st.bad.you ? ' bad' : ' on') : '');
    mo.className = 'r3-m r3-mo' + (st.signed ? (st.bad.oth ? ' bad' : ' on') : '');
    var same = elRec.querySelector('.r3-same'); same.textContent = L.same; same.hidden = !(st.signed && st.done && !st.bad.you && !st.bad.oth);
    elLog.querySelector('.r3-lt').textContent = L.log.split('{n}').join(String(st.n)).split('{m}').join(String(st.total));
    tagY.textContent = L.tagYou; tagO.textContent = nm.othOrg || ''; tagM.textContent = nm.mach || '';
    /* one tick per line in the console's log, no more and no fewer */
    if (elTicks.childNodes.length !== st.total){ var h = ''; for (var i = 0; i < st.total; i++) h += '<i></i>'; elTicks.innerHTML = h; }
    Array.prototype.forEach.call(elTicks.childNodes, function(n, i){ n.className = i < st.n ? 'on' : ''; });
    stage.setAttribute('data-ticks', String(st.n)); stage.setAttribute('data-total', String(st.total));
    stage.setAttribute('data-marks', String(st.signed ? 2 : 0));
    stage.setAttribute('data-bad', (st.signed && st.bad.you ? 'you' : '') + (st.signed && st.bad.oth ? (st.bad.you ? ',' : '') + 'oth' : ''));
  }
  function apply3d(){
    markYou.visible = st.signed; markOth.visible = st.signed;
    crossYou.visible = st.signed && st.bad.you; crossOth.visible = st.signed && st.bad.oth;
    markYou.material.color.setHex(st.bad.you ? cool.bad : cool.one); markOth.material.color.setHex(st.bad.oth ? cool.bad : cool.two);
    var both = st.signed && st.done;
    copies.forEach(function(c){ c.visible = both; c.userData.a.material.color.setHex(st.bad.you ? cool.bad : cool.one); c.userData.b.material.color.setHex(st.bad.oth ? cool.bad : cool.two); });
    var n = Math.min(st.total, TILE_MAX), x0 = -(n - 1) * 0.36 / 2;
    for (var i = 0; i < TILE_MAX; i++){
      var tl = tiles[i]; tl.visible = i < n;
      if (i < n){ tl.position.set(x0 + i * 0.36, F + 0.03, 2.25); tl.material = i < st.n ? mTileOn : mTileOff; }
    }
  }

  /* ---------- camera fitted to the stage, with room above for the record and below for the log ---------- */
  var cam = new THREE.PerspectiveCamera(27, 1, 0.1, 120), W = 2, H = 2, narrow = false, topB = 0, botB = 0, look = new THREE.Vector3(), dir = new THREE.Vector3(), vR = new THREE.Vector3(), vU = new THREE.Vector3(), V = new THREE.Vector3();
  function setCam(d){ cam.position.copy(look).addScaledVector(dir, d); cam.lookAt(look); cam.updateMatrixWorld(); }
  function bounds(){
    var o = { x0: 9, x1: -9, y0: 9, y1: -9 };
    S.PTS.forEach(function(p){ V.set(p[0], p[1], p[2]).project(cam); o.x0 = Math.min(o.x0, V.x); o.x1 = Math.max(o.x1, V.x); o.y0 = Math.min(o.y0, V.y); o.y1 = Math.max(o.y1, V.y); });
    return o;
  }
  function fullRec(){                                       /* the record's label at its largest: both marks and the last line */
    var k = elRec.className, sm = elRec.querySelector('.r3-same'), hid = sm.hidden; sm.hidden = false;
    var m = { w: elRec.offsetWidth, h: elRec.offsetHeight }; sm.hidden = hid; elRec.className = k; return m;
  }
  function size(){
    if (!S) return;
    W = stage.clientWidth || 2; H = stage.clientHeight || 2;
    renderer.setSize(W, H, false);
    narrow = W < 620; stage.classList.toggle('r3-s', narrow);
    var rec = fullRec();
    topB = Math.min(H * 0.42, rec.h + 14); botB = Math.min(H * 0.25, (elLog.offsetHeight || 24) + 12);
    var free = 1 - (topB + botB) / H, asp = W / H, az = S.az * Math.PI / 180, el = S.el * Math.PI / 180, fov = 27, d = 20, b;
    cam.fov = fov; cam.aspect = asp; cam.updateProjectionMatrix();
    dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); look.set(0, 0.9, -0.3);
    var cy = (botB - topB) / H;                             /* the middle of the free band, in the camera's -1..1 */
    for (var pass = 0; pass < 5; pass++){
      var lo = 4, hi = 120;
      for (var j = 0; j < 24; j++){ d = (lo + hi) / 2; setCam(d); b = bounds(); if ((b.x1 - b.x0) <= 1.9 && (b.y1 - b.y0) <= 1.9 * free) hi = d; else lo = d; }
      d = hi; setCam(d); b = bounds();
      var hh = d * Math.tan(fov * Math.PI / 360), hw = hh * asp;
      vR.setFromMatrixColumn(cam.matrixWorld, 0); vU.setFromMatrixColumn(cam.matrixWorld, 1);
      look.addScaledVector(vR, (b.x0 + b.x1) / 2 * hw).addScaledVector(vU, ((b.y0 + b.y1) / 2 - cy) * hh);
    }
    setCam(d);
  }
  function px(p){ V.set(p[0], p[1], p[2]).project(cam); return [(V.x * 0.5 + 0.5) * W, (-V.y * 0.5 + 0.5) * H]; }
  function boxAt(el, x, y){ var r = el.getBoundingClientRect(); return { x0: x, y0: y, x1: x + (r.width || el.offsetWidth), y1: y + (r.height || el.offsetHeight) }; }
  function hit(a, b){ return !(a.x1 + 6 <= b.x0 || b.x1 + 6 <= a.x0 || a.y1 + 6 <= b.y0 || b.y1 + 6 <= a.y0); }      /* 6 px: sizes and places are rounded */
  function put(el, r){ if (!r){ el.style.visibility = 'hidden'; return; } el.style.visibility = 'visible'; el.style.transform = 'translate(' + Math.round(r.x0) + 'px,' + Math.round(r.y0) + 'px)'; }
  function placeLabels(){
    /* the record above the scene, over the point where it floats, inside the stage */
    var sp = px(S.SH), rw = elRec.offsetWidth, rh = elRec.offsetHeight;
    var rx = Math.max(6, Math.min(W - 6 - rw, sp[0] - rw / 2)), ry = Math.max(6, Math.min(topB - rh - 6, sp[1] - rh - 18));
    var R = boxAt(elRec, rx, Math.max(6, ry)); put(elRec, R);
    var lw = elLog.offsetWidth, lh = elLog.offsetHeight, G = boxAt(elLog, Math.max(6, Math.min(W - 6 - lw, (W - lw) / 2)), H - lh - 6); put(elLog, G);
    /* the names, each over its own place; one that would touch another label moves up once, else it is left out */
    var taken = [R, G];
    [[tagY, S.YOU], [tagO, S.OTH], [tagM, [cur.x, F + S.MACH, cur.z]]].forEach(function(p){
      var el = p[0]; if (!el.textContent){ put(el, null); return; }
      var q = px(p[1]), w = el.offsetWidth, h = el.offsetHeight;
      var x = Math.max(6, Math.min(W - 6 - w, q[0] - w / 2)), y = Math.max(6, Math.min(H - 6 - h, q[1] - h - 6));
      var r = boxAt(el, x, y), ok = !taken.some(function(t){ return hit(r, t); });
      if (!ok){ r = boxAt(el, x, Math.max(6, Math.min(H - 6 - h, q[1] + 8))); ok = !taken.some(function(t){ return hit(r, t); }); }
      if (ok){ put(el, r); taken.push(r); } else put(el, null);
    });
  }

  function frame(dt){
    if (!S) return;
    var target = stationOf(st), k = snap || reduced ? 1 : Math.min(1, dt * 3.2);
    cur.x = lerp(cur.x, target[0], k); cur.z = lerp(cur.z, target[1], k);
    var dy = target[2] - cur.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; cur.yaw += dy * k;
    S.bot.position.set(cur.x, F, cur.z); S.bot.rotation.y = cur.yaw;
    S.look(st, k); snap = false;
    sheet.rotation.set(0.35, -0.35, 0);
    renderer.render(scene, cam);
    placeLabels();
  }

  var running = false, raf = 0, last = 0;
  function loop(now){ if (!running) return; frame(Math.min(0.1, (now - last) / 1000)); last = now; raf = requestAnimationFrame(loop); }
  function start(){ if (reduced || running) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
  function stop(){ if (!running) return; running = false; cancelAnimationFrame(raf); }
  function redraw(){ if (!running){ frame(1); frame(1); } }     /* twice: a label is placed by the size it had in the frame before */

  useRole(st.role); size(); redraw();
  if ('ResizeObserver' in window) new ResizeObserver(function(){ size(); redraw(); }).observe(stage);
  if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) start(); else stop(); }); }, { threshold: 0.05 }).observe(stage);
  else start();
  document.addEventListener('visibilitychange', function(){ if (document.hidden) stop(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ size(); redraw(); });

  return {
    /* the console's state, as the page reads it: s.role, s.job, s.kind, s.total, s.n, s.signed, s.done, s.bad, s.names */
    update: function(s){
      var reset = s.role !== st.role || s.job !== st.job || !!s.reset;
      st = { role: s.role, job: s.job, kind: s.kind, total: s.total, n: s.n, signed: !!s.signed, done: !!s.done, bad: { you: !!(s.bad && s.bad.you), oth: !!(s.bad && s.bad.oth) }, names: s.names || {} };
      useRole(st.role);
      if (reset){ var p = stationOf(st); cur.x = p[0]; cur.z = p[1]; cur.yaw = p[2]; snap = true; }
      fillText(); apply3d(); size(); redraw();
    },
    setLabels: function(o){ for (var k in o) L[k] = o[k]; fillText(); size(); redraw(); },
    setTheme: function(o){
      if (o.pad != null) mPad.color.set(o.pad); if (o.road != null) mRug.color.set(o.road);
      if (o.dark != null){
        var dk = !!o.dark;
        renderer.toneMappingExposure = dk ? 0.9 : 0.98; shadowMat.opacity = dk ? 0.5 : 0.17; hemi.intensity = dk ? 0.26 : 0.34;
        mCard.color.set(dk ? 0x3a424f : 0xe9edf2); mInk.color.set(dk ? 0xa3adbb : 0x232a36); mTan.color.set(dk ? 0x9c8a6c : 0xd9c3a0);
        mBlue.color.set(dk ? 0x3f68dc : 0x1b3fa8); mCoat.color.set(dk ? 0x6f7b8f : 0x5d6a7e);
        mGlass.color.set(dk ? 0x4b5a70 : 0xc7d8ec); mDoor.color.set(dk ? 0x566173 : 0x6c7789); mLeaf.color.set(dk ? 0x5d7f69 : 0x7c9f88);
        mTileOff.color.set(dk ? 0x4a5363 : 0xd3d9e2); mTileOn.color.set(dk ? 0xe6e9ef : 0x232a36); mClean.color.set(dk ? 0x3f7d62 : 0xcfe3d8);
        cool.one = dk ? 0x9db7ff : 0x1b3fa8; cool.two = dk ? 0xe6e9ef : 0x232a36; cool.bad = dk ? 0xff8e80 : 0xb3261e; crossMat.color.setHex(cool.bad);
        apply3d();
      }
      redraw();
    },
    redraw: redraw, start: start, stop: stop,
    /* what the scene shows right now, for the page's tests: counted from the drawing itself, not from the last update */
    shows: function(){
      var lit = 0; for (var i = 0; i < TILE_MAX; i++) if (tiles[i].visible && tiles[i].material === mTileOn) lit++;
      return { ticks: elTicks.querySelectorAll('i.on').length, tiles: lit, marks: (markYou.visible ? 1 : 0) + (markOth.visible ? 1 : 0),
               labelMarks: elRec.querySelectorAll('.r3-m.on, .r3-m.bad').length, role: role };
    },
    dispose: function(){ stop(); renderer.dispose(); }
  };
}
window.mountRole = mountRole;
})();
