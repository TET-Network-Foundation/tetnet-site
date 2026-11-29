/* Two small card models on one engine. Each shows two sides who sign one record and keep a copy each, and what
   the record answers when one of them remembers it differently later.
     'office'    a clinic's agent orders 40 filters from a supplier's agent; later someone says 400
     'handover'  a courier hands a parcel to a shop, no robot anywhere; later someone says it never arrived
   Both are made-up examples. three.js r160 (global THREE), y up. Illustrations, not recordings. */
(function(){
'use strict';
function mountDuo(stage, kind, opts){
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
  var sc0 = sun.shadow.camera; sc0.left = -10; sc0.right = 10; sc0.top = 9; sc0.bottom = -9; sc0.near = 1; sc0.far = 50;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 6;
  scene.add(sun);

  function M(color, rough, extra){ var o = { color: color, roughness: rough == null ? 0.85 : rough, metalness: 0, envMapIntensity: 0.45 }; if (extra) for (var k in extra) o[k] = extra[k]; return new THREE.MeshStandardMaterial(o); }
  var mCard = M(0xe9edf2, 0.93), mPad = M(0xf6f8fa, 0.96), mRug = M(0xdfe5ee, 0.98), mInk = M(0x232a36, 0.55),
      mTan = M(0xd9c3a0, 0.9), mCoat = M(0x5d6a7e, 0.9), mSkin = M(0xe2cdb6, 0.85), mLeaf = M(0x7c9f88, 0.92),
      mGlass = M(0xc7d8ec, 0.12, { envMapIntensity: 1.1 }), mDoor = M(0x6c7789, 0.7),
      mBlue = new THREE.MeshPhysicalMaterial({ color: 0x1b3fa8, roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.3, envMapIntensity: 0.9 }),
      mBlueCoat = M(0x2a4fb8, 0.8);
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
  function add(m){ scene.add(m); return m; }
  function lerp(a, b, k){ return a + (b - a) * k; }
  var clamp = function(t){ return Math.max(0, Math.min(1, t)); };
  var ease = function(t){ t = clamp(t); return t * t * (3 - 2 * t); };
  var seg = function(t, a, b){ return ease((t - a) / (b - a)); };
  var bump = function(t, a, w){ var k = (t - a) / w; return k < 0 || k > 1 ? 0 : Math.sin(k * Math.PI); };      /* a short rise and fall that starts at a */

  var F = 0.06;                                                   /* floor height */
  var shadowMat = new THREE.ShadowMaterial({ opacity: 0.17 });
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), shadowMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; add(ground);

  /* a person, as plain as the robots in the other models. Its front is +x; legs and arms swing about z */
  function person(coat){
    var g = new THREE.Group(), p = { g: g, legL: new THREE.Group(), legR: new THREE.Group(), armL: new THREE.Group(), armR: new THREE.Group() };
    g.scale.setScalar(1.18);
    p.legL.position.set(0, 0.5, -0.08); p.legR.position.set(0, 0.5, 0.08);
    p.legL.add(at(cyl(0.075, 0.5, mInk, 16), 0, -0.25, 0)); p.legR.add(at(cyl(0.075, 0.5, mInk, 16), 0, -0.25, 0));
    g.add(p.legL); g.add(p.legR);
    g.add(at(cyl(0.2, 0.62, coat, 24, 0.15), 0, 0.81, 0));
    g.add(at(ball(0.15, mSkin), 0, 1.28, 0));
    p.armL.position.set(0, 1.06, -0.215); p.armR.position.set(0, 1.06, 0.215);
    p.armL.add(at(cyl(0.05, 0.5, coat, 12), 0, -0.25, 0)); p.armR.add(at(cyl(0.05, 0.5, coat, 12), 0, -0.25, 0));
    g.add(p.armL); g.add(p.armR);
    add(g); return p;
  }
  /* the ring that lights under a side when it signs */
  function signRing(color, r){
    var mat = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
    var m = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.07, 48), mat); m.rotation.x = -Math.PI / 2; add(m); return m;
  }
  var cool = { one: 0x1b3fa8, two: 0x232a36 };                   /* the two signers' colours, as on the chips */

  /* ---------- the two offices ---------- */
  function buildOffice(){
    var S = { DUR: 16, STILL: 12.2, az: 30, el: 31, look: [0, 1.0, -0.4] }, CX = 2.25;
    [-CX, CX].forEach(function(cx){
      add(at(slab(3.9, 4.6, F, mPad, 0.3), cx, F / 2, -0.5));
      add(at(rbox(3.9, 2.4, 0.2, mCard, 0.04, 0.02), cx, F + 1.2, -2.7));
    });
    var scrMat = [0, 1].map(function(){ return new THREE.MeshStandardMaterial({ color: 0x0f141c, emissive: 0x5a6472, emissiveIntensity: 0.6, roughness: 0.4 }); });
    var orbMat = [0, 1].map(function(){ return new THREE.MeshStandardMaterial({ color: 0xe2a33b, emissive: 0xe2a33b, emissiveIntensity: 1.1, roughness: 0.3 }); });
    function desk(x, z, mx, ox, i){
      add(at(rbox(1.8, 0.72, 0.8, mCard, 0.08, 0.03), x, F + 0.36, z));
      add(at(rbox(1.92, 0.06, 0.92, mInk, 0.02, 0.012), x, F + 0.75, z));
      add(at(box(0.06, 0.2, 0.06, mInk), mx, F + 0.88, z - 0.2));
      add(at(box(0.66, 0.4, 0.04, scrMat[i]), mx, F + 1.16, z - 0.2));
      add(at(cyl(0.17, 0.05, mInk, 32), ox, F + 0.805, z + 0.08));
      return at(add(ball(0.14, orbMat[i])), ox, F + 0.975, z + 0.08);
    }
    /* left: a clinic's front office */
    var orbA = desk(-2.05, -1.15, -2.3, -1.45, 0);
    add(at(slab(2.9, 1.9, 0.02, mRug, 0.2, 0.006), -2.1, F + 0.012, -0.75));
    add(at(box(1.5, 1.0, 0.04, mInk), -3.0, F + 1.5, -2.59)); add(at(box(1.38, 0.88, 0.05, mGlass, false), -3.0, F + 1.5, -2.578));
    add(at(box(0.04, 0.88, 0.06, mInk), -3.0, F + 1.5, -2.572));
    add(at(box(0.9, 0.6, 0.04, mTan), -1.2, F + 1.62, -2.585)); add(at(box(0.22, 0.28, 0.02, mPad, false), -1.42, F + 1.66, -2.56)); add(at(box(0.22, 0.2, 0.02, mBlue, false), -1.08, F + 1.7, -2.56)); add(at(box(0.3, 0.18, 0.02, mPad, false), -1.1, F + 1.46, -2.56));
    add(at(rbox(1.15, 0.62, 0.45, mCard, 0.05, 0.02), -1.2, F + 0.31, -2.34));
    add(at(rbox(0.3, 0.22, 0.24, mTan, 0.03, 0.012), -1.45, F + 0.73, -2.34)); add(at(rbox(0.26, 0.3, 0.2, mBlue, 0.03, 0.012), -0.95, F + 0.77, -2.34));
    add(at(cyl(0.2, 0.36, mCard, 24, 0.24), -3.7, F + 0.18, 1.25)); add(at(ball(0.34, mLeaf), -3.7, F + 0.64, 1.25)); add(at(ball(0.22, mLeaf), -3.52, F + 0.92, 1.18));
    [-0.95, -0.35].forEach(function(z){ add(at(rbox(0.46, 0.08, 0.46, mCoat, 0.05, 0.02), -0.72, F + 0.44, z + 1.2)); add(at(rbox(0.07, 0.46, 0.46, mCoat, 0.03, 0.02), -0.5, F + 0.7, z + 1.2)); add(at(cyl(0.035, 0.4, mInk, 12), -0.72, F + 0.2, z + 1.2)); });
    add(at(rbox(0.5, 0.08, 0.5, mInk, 0.05, 0.02), -2.2, F + 0.47, -0.4)); add(at(rbox(0.5, 0.5, 0.07, mInk, 0.05, 0.02), -2.2, F + 0.74, -0.16)); add(at(cyl(0.04, 0.43, mInk, 12), -2.2, F + 0.215, -0.4));
    var pA = person(mCoat); pA.g.position.set(-3.3, F, -0.95); pA.g.rotation.y = 0.25;
    /* right: a supplier's office, with its stock on the shelf */
    var orbB = desk(2.05, -0.85, 2.3, 1.45, 1);
    var SH = { x0: 0.75, x1: 3.75, z: -2.32 };
    [SH.x0, 2.25, SH.x1].forEach(function(x){ add(at(box(0.07, 1.9, 0.5, mInk), x, F + 0.95, SH.z)); });
    [0.42, 1.02, 1.62].forEach(function(y){ add(at(box(SH.x1 - SH.x0, 0.05, 0.5, mCard), (SH.x0 + SH.x1) / 2, F + y, SH.z)); });
    [[1.05, 0.42, 0.34], [1.5, 0.42, 0.3], [2.75, 0.42, 0.34], [3.3, 0.42, 0.3], [1.1, 1.02, 0.3], [1.55, 1.02, 0.34], [2.7, 1.02, 0.3], [3.25, 1.62, 0.32], [1.2, 1.62, 0.3], [2.85, 1.62, 0.28]].forEach(function(b){
      add(at(rbox(b[2], b[2] * 0.82, b[2] * 0.9, mTan, 0.03, 0.012), b[0], F + b[1] + 0.03 + b[2] * 0.41, SH.z));
    });
    add(at(slab(1.15, 0.85, 0.1, mCoat, 0.03, 0.01), 3.35, F + 0.05, 0.75));
    [[3.1, 0.6], [3.6, 0.6], [3.1, 0.95], [3.6, 0.95]].forEach(function(b){ add(at(rbox(0.42, 0.34, 0.3, mTan, 0.03, 0.012), b[0], F + 0.1 + 0.17, b[1])); });
    add(at(rbox(0.42, 0.34, 0.3, mTan, 0.03, 0.012), 3.35, F + 0.1 + 0.51, 0.78));
    var pB = person(mBlueCoat); pB.g.position.set(3.35, F, -1.0); pB.g.rotation.y = Math.PI - 0.2;
    /* the record on its way: a sheet that carries one dot, then two */
    var PA = orbA.position.clone(), PB = orbB.position.clone();
    var sheet = new THREE.Group(); add(sheet);
    var paper = box(0.5, 0.02, 0.36, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.6 })); sheet.add(paper);
    var dot1Mat = new THREE.MeshBasicMaterial({ color: cool.one }), dot2Mat = new THREE.MeshBasicMaterial({ color: cool.two });
    var dot1 = at(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 20), dot1Mat), -0.1, 0.012, 0.07), dot2 = at(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 20), dot2Mat), 0.08, 0.012, 0.07);
    sheet.add(dot1); sheet.add(dot2);
    /* its path, drawn faintly so the two rooms read as connected */
    var arcPts = []; for (var i = 0; i <= 40; i++){ var k = i / 40; arcPts.push(new THREE.Vector3(lerp(PA.x, PB.x, k), PA.y + 0.2 + Math.sin(Math.PI * k) * 1.25, lerp(PA.z, PB.z, k))); }
    var arcMat = new THREE.LineDashedMaterial({ color: cool.one, dashSize: 0.12, gapSize: 0.1, transparent: true, opacity: 0.5 });
    var arc = new THREE.Line(new THREE.BufferGeometry().setFromPoints(arcPts), arcMat); arc.computeLineDistances(); add(arc);
    var ringA = signRing(cool.one, 0.2), ringB = signRing(cool.two, 0.2);
    ringA.position.set(PA.x, F + 0.79, PA.z); ringB.position.set(PB.x, F + 0.79, PB.z);
    S.PTS = [[-4.2, 0, 1.8], [4.2, 0, 1.8], [4.2, 0, -2.8], [-4.2, 0, -2.8], [-4.2, 2.4, -2.8], [4.2, 2.4, -2.8], [-CX, 4.2, -2.6], [CX, 4.2, -2.6]];      /* the last two leave room above the walls for the two copies */
    S.PTS_S = S.PTS.slice(0, 6);
    S.A = [-CX, F + 3.1, -2.6]; S.B = [CX, F + 3.1, -2.6]; S.ra = [PA.x, PA.y + 0.15, PA.z]; S.rb = [PB.x, PB.y + 0.15, PB.z];
    S.T1 = [-3.55, F + 0.05, 1.55]; S.T2 = [3.0, F + 0.1, 1.25]; S.t1ax = '0%'; S.t1dy = 2; S.t2dy = 44;
    S.tick = function(t, out){
      var fly1 = t >= 1.0 && t < 2.8, fly2 = t >= 3.8 && t < 5.4, k = fly1 ? seg(t, 1.0, 2.8) : 1 - seg(t, 3.8, 5.4);
      sheet.visible = fly1 || fly2; dot2.visible = fly2;
      sheet.position.set(lerp(PA.x, PB.x, k), PA.y + 0.2 + Math.sin(Math.PI * k) * 1.25, lerp(PA.z, PB.z, k));
      sheet.rotation.set(0.5, -0.5, Math.sin(Math.PI * k) * (fly1 ? -0.25 : 0.25));
      var a1 = t >= 0.9 && t < 15.0, b2 = t >= 3.6 && t < 15.0, both = t >= 5.4 && t < 14.6, breathe = 0.12 * Math.sin(t * 2.6);
      orbMat[0].emissiveIntensity = 1.05 + breathe + 1.4 * bump(t, 0.9, 0.6) + 1.2 * bump(t, 5.4, 0.6);
      orbMat[1].emissiveIntensity = 1.05 - breathe + 1.2 * bump(t, 2.8, 0.6) + 1.4 * bump(t, 3.6, 0.6);
      ringA.material.color.setHex(cool.one); ringB.material.color.setHex(cool.two); dot1Mat.color.setHex(cool.one); dot2Mat.color.setHex(cool.two); arcMat.color.setHex(cool.one);
      ringA.material.opacity = (a1 ? 0.6 + 0.35 * bump(t, 0.9, 0.7) : 0) * out; ringB.material.opacity = (b2 ? 0.6 + 0.35 * bump(t, 3.6, 0.7) : 0) * out;
      ringA.scale.setScalar(1 + 0.5 * bump(t, 0.9, 0.7)); ringB.scale.setScalar(1 + 0.5 * bump(t, 3.6, 0.7));
      arcMat.opacity = 0.5 * out;
      scrMat.forEach(function(m){ m.emissive.setHex(both ? 0x2fa866 : 0x5a6472); m.emissiveIntensity = both ? 1.5 : 0.6; });
      /* the person at the clinic looks up when the question comes */
      pA.armR.rotation.z = seg(t, 7.8, 8.3) * (1 - seg(t, 14.6, 15.2)) * 1.1;
      return { a: seg(t, 0.5, 1.0), b: seg(t, 2.8, 3.3), L1: a1, L2: t >= 5.4 && t < 15.0, R1: t >= 2.8 && t < 15.0, R2: b2,
               done: t >= 5.8 && t < 14.6, hold: t >= 6.2 && t < 14.6, tag1: seg(t, 8.0, 8.4), tag2: seg(t, 9.6, 10.0) };
    };
    S.theme = function(dk){ scrMat.forEach(function(m){ m.color.set(dk ? 0x0b0f15 : 0x0f141c); }); };
    return S;
  }

  /* ---------- a hand-over at a shop door ---------- */
  function buildHandover(){
    var S = { DUR: 16, STILL: 12.2, az: 37, el: 31, look: [0, 1.0, 0] };
    add(at(slab(7.8, 5.0, F, mPad, 0.3), 0, F / 2, -0.3));
    add(at(slab(7.4, 1.05, 0.02, mRug, 0.2, 0.006), 0, F + 0.012, 1.45));                          /* the road side */
    add(at(rbox(7.8, 2.4, 0.2, mCard, 0.04, 0.02), 0, F + 1.2, -2.7));
    /* the shop front: a door, a window, an awning over both */
    var DR = { x: -1.95 };
    add(at(box(1.12, 2.1, 0.05, mInk), DR.x, F + 1.05, -2.59)); add(at(box(0.96, 1.98, 0.05, mDoor), DR.x, F + 1.0, -2.575));
    add(at(box(0.05, 0.22, 0.05, mCard), DR.x + 0.34, F + 1.0, -2.53));
    add(at(box(2.45, 1.2, 0.05, mInk), 0.45, F + 1.42, -2.59)); add(at(box(2.3, 1.06, 0.05, mGlass, false), 0.45, F + 1.42, -2.575));
    var awn = box(4.5, 0.07, 0.8, mBlue); awn.rotation.x = 0.24; add(at(awn, -0.7, F + 2.28, -2.26));
    add(at(slab(1.2, 0.6, 0.025, mRug, 0.08, 0.006), DR.x, F + 0.014, -2.2));
    add(at(rbox(0.56, 0.42, 0.42, mCard, 0.05, 0.02), -3.3, F + 0.21, -2.32)); add(at(ball(0.34, mLeaf), -3.3, F + 0.66, -2.32));
    add(at(rbox(1.5, 0.08, 0.46, mTan, 0.03, 0.015), -2.55, F + 0.45, 0.85)); add(at(rbox(1.5, 0.34, 0.06, mTan, 0.03, 0.015), -2.55, F + 0.72, 1.07));
    [-3.15, -1.95].forEach(function(x){ add(at(box(0.07, 0.42, 0.4, mInk), x, F + 0.21, 0.87)); });
    add(at(cyl(0.07, 1.5, mInk, 12, 0.05), -3.45, F + 0.75, 0.2)); add(at(ball(0.52, mLeaf), -3.45, F + 1.8, 0.2)); add(at(ball(0.36, mLeaf), -3.2, F + 2.15, 0.05));
    add(at(rbox(0.36, 0.5, 0.26, mBlue, 0.05, 0.02), -0.95, F + 0.95, -2.5)); add(at(box(0.06, 0.7, 0.06, mInk), -0.95, F + 0.35, -2.5));
    /* the courier's van, parked by the wall */
    var van = new THREE.Group(); van.position.set(2.65, F, -1.35); add(van);
    van.add(at(rbox(1.5, 1.0, 1.06, mCard, 0.08, 0.03), 0.38, 0.78, 0)); van.add(at(rbox(0.8, 0.78, 1.04, mBlue, 0.1, 0.03), -0.78, 0.67, 0));
    van.add(at(box(0.04, 0.3, 0.8, mGlass, false), -1.185, 0.84, 0)); van.add(at(box(1.5, 0.1, 1.07, mBlue), 0.38, 0.5, 0));
    [[-0.75, 0.46], [-0.75, -0.46], [0.7, 0.46], [0.7, -0.46]].forEach(function(w){ var c = cyl(0.22, 0.16, mInk, 24); c.rotation.x = Math.PI / 2; van.add(at(c, w[0], 0.22, w[1])); });
    /* the two people and the parcel */
    var rec = person(mCoat); rec.g.position.set(DR.x, F, -1.72); rec.g.rotation.y = -0.02;
    var cou = person(mBlueCoat);
    var parcel = new THREE.Group(); add(parcel);
    parcel.add(rbox(0.4, 0.3, 0.34, mTan, 0.03, 0.012)); parcel.add(at(box(0.41, 0.02, 0.07, mBlue, false), 0, 0.152, 0));
    var P0 = [1.1, -0.5], P1 = [-0.98, -1.68], YAW_IN = Math.atan2(-(P1[1] - P0[1]), P1[0] - P0[0]);      /* front (+x) turned toward the door */
    var ring1 = signRing(cool.one, 0.34), ring2 = signRing(cool.two, 0.34);
    S.PTS = [[-3.9, 0, 2.2], [3.9, 0, 2.2], [3.9, 0, -2.8], [-3.9, 2.4, -2.8], [3.9, 2.4, -2.8], [-3.9, 0, -2.8], [DR.x, 4.3, -2.6], [2.5, 4.3, -2.6]];
    S.PTS_S = S.PTS.slice(0, 6);
    S.A = [DR.x, F + 3.25, -2.6]; S.B = [2.5, F + 3.25, -2.6]; S.ra = [DR.x, F + 1.62, -1.72]; S.rb = [2.2, F + 1.5, -1.35];
    S.T1 = [-3.0, F + 0.05, 0.1]; S.T2 = [1.9, F + 0.1, -0.35]; S.t1ax = '0%'; S.t1dy = 2; S.t2dy = 44;
    S.tick = function(t, out){
      /* the courier: to the door with the parcel, the hand-over, both sign, back to the van */
      var x, z, yaw, walk = 0, give = seg(t, 3.2, 4.0);
      if (t < 3.2){ var k = clamp((t - 0.3) / 2.9); x = lerp(P0[0], P1[0], k); z = lerp(P0[1], P1[1], k); yaw = YAW_IN; walk = t > 0.3 ? 1 : 0; }
      else if (t < 6.2){ x = P1[0]; z = P1[1]; yaw = lerp(YAW_IN, Math.PI, seg(t, 3.2, 3.6)); }
      else if (t < 6.7){ x = P1[0]; z = P1[1]; yaw = lerp(Math.PI, YAW_IN + Math.PI, seg(t, 6.2, 6.7)); }
      else if (t < 9.0){ var k2 = clamp((t - 6.7) / 2.3); x = lerp(P1[0], P0[0], k2); z = lerp(P1[1], P0[1], k2); yaw = YAW_IN + Math.PI; walk = 1; }
      else { x = P0[0]; z = P0[1]; yaw = YAW_IN + Math.PI + seg(t, 9.0, 9.5); }
      var sw = walk ? Math.sin(t * 9.5) * 0.5 : 0, carry = t < 3.2 ? 1 : 1 - give;
      cou.g.position.set(x, F, z); cou.g.rotation.y = yaw;
      cou.legL.rotation.z = sw; cou.legR.rotation.z = -sw;
      cou.armL.rotation.z = carry * 1.15 + (1 - carry) * -sw * 0.7; cou.armR.rotation.z = carry * 1.15 + (1 - carry) * sw * 0.7 + bump(t, 4.2, 0.9) * 1.2;
      rec.armL.rotation.z = give * 1.15; rec.armR.rotation.z = give * 1.15;      /* the shop's side takes it and keeps it */
      /* the parcel: in the courier's hands, then in the shop's */
      var cy = Math.cos(yaw), sy = Math.sin(yaw), hx = x + cy * 0.5, hz = z - sy * 0.5, rx = DR.x + 0.5, rz = -1.72;
      parcel.position.set(lerp(hx, rx, give), F + 1.1, lerp(hz, rz, give)); parcel.rotation.y = lerp(yaw, 0, give);
      var s1 = t >= 4.3 && t < 15.0, s2 = t >= 5.1 && t < 15.0;
      ring1.material.color.setHex(cool.one); ring2.material.color.setHex(cool.two);
      ring1.position.set(x, F + 0.016, z); ring2.position.set(DR.x, F + 0.03, -1.72);
      ring1.material.opacity = (s1 ? (t < 6.2 ? 0.55 : 0.55 * (1 - seg(t, 6.2, 6.6))) + 0.35 * bump(t, 4.3, 0.7) : 0) * out;
      ring2.material.opacity = (s2 ? 0.55 + 0.35 * bump(t, 5.1, 0.7) : 0) * out;
      ring1.scale.setScalar(1 + 0.45 * bump(t, 4.3, 0.7)); ring2.scale.setScalar(1 + 0.45 * bump(t, 5.1, 0.7));
      return { a: seg(t, 4.8, 5.3), b: seg(t, 3.9, 4.4), L1: s1, L2: s2, R1: s1, R2: s2,
               done: t >= 5.5 && t < 14.6, hold: t >= 5.9 && t < 14.6, tag1: seg(t, 9.6, 10.0), tag2: seg(t, 11.0, 11.4) };
    };
    S.theme = function(){};
    return S;
  }

  var S = kind === 'handover' ? buildHandover() : buildOffice();

  /* each side's copy of the record, as page elements over the model */
  var L = { ca: '', cb: '', agreed: '', l1: '', l2: '', same: '', out: '', warn: '', stop: '' };
  var layer = document.createElement('div'); layer.className = 'bay-layer'; layer.setAttribute('aria-hidden', 'true');
  var chipHtml = function(c, key){ return '<div class="bay-chip ' + c + '"><div class="ch"><b data-l="' + key + '"></b><i class="d1"></i><i class="d2"></i></div><div class="ag" data-l="agreed"></div><ol><li class="p1" data-l="l1"></li><li class="p2" data-l="l2"></li></ol><div class="ls" data-l="same"></div></div>'; };
  layer.innerHTML = '<svg class="bay-leads"><line class="la"/><line class="lb"/></svg>' + chipHtml('cr', 'ca') + chipHtml('cs', 'cb') + '<div class="mini-tag warn t1"><i></i><span><b data-l="out"></b><small data-l="warn"></small></span></div><div class="mini-tag t2"><i></i><span data-l="stop"></span></div>';
  stage.appendChild(layer);
  var chipL = layer.querySelector('.cr'), chipR = layer.querySelector('.cs'), tag1 = layer.querySelector('.t1'), tag2 = layer.querySelector('.t2'), leadA = layer.querySelector('.la'), leadB = layer.querySelector('.lb');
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
    /* keep the whole label inside the stage, whatever its anchor (see the same function in inc3d.js) */
    var w = el.offsetWidth || 120, f = ax ? -parseFloat(ax) / 100 : 0.5, ox = el.classList.contains('mini-tag') ? 0 : 0.5;
    var lo = 6 + f * w - ox * w * (1 - s), hi = W - 6 - w * s + f * w - ox * w * (1 - s);
    if (hi >= lo) x = Math.max(lo, Math.min(hi, x));
    y = Math.min(Math.max(y, 6 + (el.offsetHeight || 0) * s), Math.max(H - 4, 6 + (el.offsetHeight || 0) * s));      /* and above the stage's lower edge */
    var v = o < 0.01 ? 'h' : Math.round(x) + ',' + Math.round(y) + ',' + s.toFixed(2) + ',' + o.toFixed(2);
    if (state[key] === v) return; state[key] = v;
    if (o < 0.01){ el.style.opacity = 0; el.style.visibility = 'hidden'; return; }
    el.style.visibility = 'visible'; el.style.opacity = o;
    el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(' + (ax || '-50%') + ',-100%) scale(' + s.toFixed(3) + ')';
  }

  /* camera fitted to the stage */
  var cam = new THREE.PerspectiveCamera(28, 1, 0.1, 120), W = 2, H = 2, narrow = false, band = 0, look = new THREE.Vector3(), dir = new THREE.Vector3(), vR = new THREE.Vector3(), vU = new THREE.Vector3(), V = new THREE.Vector3();
  function setCam(d){ cam.position.copy(look).addScaledVector(dir, d); cam.lookAt(look); cam.updateMatrixWorld(); }
  function bounds(){
    var o = { x0: 9, x1: -9, y0: 9, y1: -9 };
    (narrow ? S.PTS_S : S.PTS).forEach(function(p){ V.set(p[0], p[1], p[2]).project(cam); o.x0 = Math.min(o.x0, V.x); o.x1 = Math.max(o.x1, V.x); o.y0 = Math.min(o.y0, V.y); o.y1 = Math.max(o.y1, V.y); });
    return o;
  }
  function size(){
    W = stage.clientWidth || 2; H = stage.clientHeight || 2;
    renderer.setSize(W, H, false);
    fitCam(W < 470);
    if (!narrow && !spread()) fitCam(true);            /* no room for the two copies at their own places: both go into the band at the top */
  }
  var shL = 0, shR = 0;                                 /* how far each copy is moved sideways in the wide layout */
  function spread(){
    shL = shR = 0;
    var m = fullest(), wa = m.wa, ha = m.ha, wb = m.wb, hb = m.hb;
    if (!wa || !wb) return true;
    var A = px(S.A), B = px(S.B);
    var cl = function(x, w){ return Math.max(6 + w / 2, Math.min(W - 6 - w / 2, x)); };
    var ya = Math.max(A[1], 6 + ha), yb = Math.max(B[1], 6 + hb);
    if (Math.max(ya - ha, yb - hb) - Math.min(ya, yb) >= 6) return true;
    var xa = cl(A[0], wa), xb = cl(B[0], wb), room = function(){ return Math.abs(xb - xa) - (wa + wb) / 2; };
    if (room() >= 6) return true;
    var dr = xa <= xb ? 1 : -1, need = 8 - room();
    xa = cl(xa - dr * need / 2, wa); xb = cl(xb + dr * need / 2, wb);
    if (room() < 8) xa = cl(xa - dr * (8 - room()), wa);
    if (room() < 8) xb = cl(xb + dr * (8 - room()), wb);
    if (room() < 4) return false;
    shL = xa - A[0]; shR = xb - B[0];
    return true;
  }
  function fullest(){                                   /* both copies with every line showing: the size they reach at the end */
    var kl = chipL.className, kr = chipR.className;
    chipL.className = kl + ' n1 n2 signed'; chipR.className = kr + ' n1 n2 signed';
    var m = { wa: chipL.offsetWidth, ha: chipL.offsetHeight, wb: chipR.offsetWidth, hb: chipR.offsetHeight };
    chipL.className = kl; chipR.className = kr;
    return m;
  }
  function fitCam(nar){
    narrow = nar; stage.classList.toggle('mini-s', narrow);
    band = narrow ? Math.min(158, H * 0.4) : 0;
    if (narrow){
      var m = fullest();
      if (m.wa && m.wb) band = Math.min(H * 0.5, Math.max(band, Math.ceil(Math.max(m.ha, m.hb) * Math.min(0.92, (W - 20) / (m.wa + m.wb))) + 10));
    }
    var it = band / H, asp = W / H, az = S.az * Math.PI / 180, el = S.el * Math.PI / 180, fov = 27, d = 20, b;
    cam.fov = fov; cam.aspect = asp; cam.updateProjectionMatrix();
    dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); look.set(S.look[0], S.look[1], S.look[2]);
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
  function px(p){ V.set(p[0], p[1], p[2]).project(cam); return [(V.x * 0.5 + 0.5) * W, (-V.y * 0.5 + 0.5) * H]; }

  function frame(t){
    var out = 1 - seg(t, 14.6, 15.4), st = S.tick(t, out);
    renderer.render(scene, cam);
    var A = px(S.A), B = px(S.B), sa = st.a * out, sb = st.b * out, sh = Math.max(sa, sb);
    if (narrow){
      /* the two copies side by side in the band: never wider than the stage together, never on top of each other */
      var wa = chipL.offsetWidth || 160, wb = chipR.offsetWidth || 160, sc = Math.min(0.82 + 0.1 * sh, (W - 20) / (wa + wb)), ha = wa * sc / 2, hb = wb * sc / 2;
      var xa = Math.max(6 + ha, W * 0.27), xb = Math.min(W - 6 - hb, W * 0.735), yb = band - 4, ra = px(S.ra), rb = px(S.rb);
      if ((xb - hb) - (xa + ha) < 8){ xa = 6 + ha; xb = W - 6 - hb; }
      place(chipL, 'cr', xa, yb, sc, sa); place(chipR, 'cs', xb, yb, sc, sb);
      lead(leadA, 'la', xa, yb + 2, ra[0], ra[1], sa * 0.9); lead(leadB, 'lb', xb, yb + 2, rb[0], rb[1], sb * 0.9);
    } else {
      place(chipL, 'cr', A[0] + shL, A[1], 0.85 + 0.15 * sa, sa);
      place(chipR, 'cs', B[0] + shR, B[1], 0.85 + 0.15 * sb, sb);
      lead(leadA, 'la', 0, 0, 0, 0, 0); lead(leadB, 'lb', 0, 0, 0, 0, 0);
    }
    cls(chipL, 'l1', 's1', st.L1); cls(chipL, 'l1n', 'n1', st.L1); cls(chipL, 'l2', 's2', st.L2); cls(chipL, 'l2n', 'n2', st.L2);
    cls(chipR, 'r1', 's1', st.R1); cls(chipR, 'r1n', 'n1', st.R1); cls(chipR, 'r2', 's2', st.R2); cls(chipR, 'r2n', 'n2', st.R2);
    cls(chipL, 'ld', 'signed', st.done); cls(chipR, 'rd', 'signed', st.done);
    cls(chipL, 'lh', 'hold', st.hold); cls(chipR, 'rh', 'hold', st.hold);
    var T1 = px(S.T1), T2 = px(S.T2);
    place(tag1, 't1', T1[0], T1[1] + S.t1dy, narrow ? 0.92 : 1, st.tag1 * out, S.t1ax);
    place(tag2, 't2', T2[0], T2[1] + S.t2dy, narrow ? 0.92 : 1, st.tag2 * out, '-100%');
  }

  var DUR = S.DUR, STILL = S.STILL, t0 = performance.now(), running = false, raf = 0, hold = 0;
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
    setLabels: function(o){ for (var k in o) L[k] = o[k]; fill(); size(); redraw(); },      /* longer lines can move the copies into the band */
    setTheme: function(o){
      if (o.pad != null) mPad.color.set(o.pad); if (o.road != null) mRug.color.set(o.road);
      if (o.dark != null){
        var dk = !!o.dark;
        renderer.toneMappingExposure = dk ? 0.9 : 0.98; shadowMat.opacity = dk ? 0.5 : 0.17; hemi.intensity = dk ? 0.26 : 0.34;
        mCard.color.set(dk ? 0x3a424f : 0xe9edf2); mInk.color.set(dk ? 0xa3adbb : 0x232a36); mTan.color.set(dk ? 0x9c8a6c : 0xd9c3a0);
        mBlue.color.set(dk ? 0x3f68dc : 0x1b3fa8); mBlueCoat.color.set(dk ? 0x4a70dd : 0x2a4fb8); mCoat.color.set(dk ? 0x6f7b8f : 0x5d6a7e);
        mGlass.color.set(dk ? 0x4b5a70 : 0xc7d8ec); mDoor.color.set(dk ? 0x566173 : 0x6c7789); mLeaf.color.set(dk ? 0x5d7f69 : 0x7c9f88);
        cool.one = dk ? 0x9db7ff : 0x1b3fa8; cool.two = dk ? 0xe6e9ef : 0x232a36;
        S.theme(dk);
      }
      redraw();
    },
    still: still, start: start, stop: stop, duration: DUR, kind: kind
  };
}
window.mountDuo = mountDuo;
})();
