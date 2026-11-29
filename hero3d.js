/* A tabletop model of one job, drawn live with three.js r160 (global THREE), y up.
   A robot arrives at another firm's bay, both sides sign one record, each keeps a copy,
   the site lets it in, the robot signs a log of what it did.
   An illustration of the idea, not a recording of the simulation. */
(function(){
'use strict';
function mountBay(stage, opts){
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
  var LANE = 1.05, GATE = -1.4, STOP = 3.0, PAD = 0.06, WAIT = -3.0;

  /* soft studio surround for reflections */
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

  var hemi = new THREE.HemisphereLight(0xffffff, 0xc4cedd, 0.3); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfff7ec, 3.1);
  sun.position.set(-9, 15, 11); sun.castShadow = true;
  var SM = (window.innerWidth || 1200) < 700 ? 1024 : 2048; sun.shadow.mapSize.set(SM, SM);
  var sc = sun.shadow.camera; sc.left = -15; sc.right = 15; sc.top = 11; sc.bottom = -11; sc.near = 1; sc.far = 60;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 6;
  scene.add(sun);

  function M(color, rough, extra){ var o = { color: color, roughness: rough == null ? 0.85 : rough, metalness: 0, envMapIntensity: 0.45 }; if (extra) for (var k in extra) o[k] = extra[k]; return new THREE.MeshStandardMaterial(o); }
  var mCard = M(0xe9edf2, 0.93), mPad = M(0xf6f8fa, 0.96), mInk = M(0x232a36, 0.55), mRubber = M(0x14171d, 0.75),
      mKraft = M(0xc9a36a, 0.88), mStrap = M(0x8e6f43, 0.8), mTray = M(0xd3d9e2, 0.45, { metalness: 0.25 }),
      mWhite = M(0xffffff, 0.6), mSage = M(0xd9e4dc, 0.95, { flatShading: true }), mBlueFlat = M(0x1b3fa8, 0.6),
      mSlat = M(0x38455a, 0.6),
      mBlue = new THREE.MeshPhysicalMaterial({ color: 0x1b3fa8, roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.3, envMapIntensity: 0.9 });

  function shapeRR(w, h, r){
    var x = -w / 2, y = -h / 2, s = new THREE.Shape(); r = Math.min(r, w / 2, h / 2);
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  /* soft-edged box: w along x, h along y, d along z; the rounding shows from the front */
  function rbox(w, h, d, mat, r, b){
    r = r == null ? 0.06 : r; b = b == null ? 0.025 : b;
    var g = new THREE.ExtrudeGeometry(shapeRR(w - 2 * b, h - 2 * b, r), { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 8 });
    g.translate(0, 0, -(d - 2 * b) / 2);
    var m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
  }
  /* soft-edged slab: w along x, d along z, h thick; the rounding shows from above */
  function slab(w, d, h, mat, r, b){
    b = b == null ? 0.012 : b;
    var g = new THREE.ExtrudeGeometry(shapeRR(w - 2 * b, d - 2 * b, r), { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 10 });
    g.translate(0, 0, -(h - 2 * b) / 2); g.rotateX(-Math.PI / 2);
    var m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
  }
  function box(w, h, d, mat, cast){ var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = cast !== false; m.receiveShadow = true; return m; }
  function cyl(r, h, mat, seg){ var m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg || 20), mat); m.castShadow = true; m.receiveShadow = true; return m; }
  function at(m, x, y, z){ m.position.set(x, y, z); return m; }
  function add(m){ scene.add(m); return m; }
  function label(text, w, h, fg, bg, round){
    var c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); var g = c.getContext('2d');
    if (round){ g.fillStyle = bg; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill(); g.strokeStyle = fg; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke(); }
    g.fillStyle = fg; g.font = '700 ' + Math.round(c.height * (round ? 0.58 : 0.74)) + 'px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 128, c.height / 2 + c.height * 0.04);
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
  }

  /* the ground: the page itself shows through; only shadows, a road and the site's pad are drawn */
  var shadowMat = new THREE.ShadowMaterial({ opacity: 0.17 });
  var floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), shadowMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.renderOrder = 0; add(floor);
  var fade = (function(){
    var c = document.createElement('canvas'); c.width = 256; c.height = 4; var g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 256, 0);
    gr.addColorStop(0, '#000'); gr.addColorStop(0.2, '#fff'); gr.addColorStop(0.8, '#fff'); gr.addColorStop(1, '#000');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 4); return new THREE.CanvasTexture(c);
  })();
  var mRoad = new THREE.MeshStandardMaterial({ color: 0xe1e5eb, roughness: 0.96, alphaMap: fade, transparent: true, depthWrite: false, envMapIntensity: 0.25 });
  var road = new THREE.Mesh(new THREE.PlaneGeometry(46, 2.3), mRoad); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.004, LANE); road.receiveShadow = true; road.renderOrder = 1; add(road);
  var mEdge = new THREE.MeshBasicMaterial({ color: 0xc2cad6, alphaMap: fade, transparent: true, depthWrite: false });
  [LANE - 1.15, LANE + 1.15].forEach(function(z){ var e = new THREE.Mesh(new THREE.PlaneGeometry(46, 0.045), mEdge); e.rotation.x = -Math.PI / 2; e.position.set(0, 0.007, z); e.renderOrder = 2; add(e); });
  add(at(box(0.09, 0.012, 1.5, mBlueFlat, false), GATE - 0.72, 0.012, LANE));          /* stop line outside */

  /* the site: its own ground, a boundary, a gate and a controller */
  add(at(slab(9.4, 7.15, PAD, mPad, 0.4), 3.3, PAD / 2, -0.825));
  add(at(box(9.3, 0.008, 0.055, mBlueFlat, false), 3.3, PAD + 0.004, LANE));          /* guide tape */
  [[2.1, 0.05, STOP, LANE - 0.66], [2.1, 0.05, STOP, LANE + 0.66], [0.05, 1.32, STOP - 1.05, LANE], [0.05, 1.32, STOP + 1.05, LANE]]
    .forEach(function(q){ add(at(box(q[0], 0.008, q[1], mBlueFlat, false), q[2], PAD + 0.004, q[3])); });
  for (var i = 0; i < 6; i++) add(at(rbox(0.09, 0.82, 0.09, mCard, 0.02, 0.01), GATE, PAD + 0.41, -4.25 + i * 0.7));
  add(at(box(0.04, 0.05, 3.55, mCard), GATE, PAD + 0.72, -2.5)); add(at(box(0.04, 0.05, 3.55, mCard), GATE, PAD + 0.4, -2.5));
  add(at(rbox(0.24, 1.08, 0.24, mInk, 0.04, 0.02), GATE, PAD + 0.54, -0.42));
  add(at(rbox(0.1, 0.92, 0.1, mInk, 0.02, 0.01), GATE, PAD + 0.46, 2.42));
  var arm = new THREE.Group(); arm.position.set(GATE, PAD + 0.98, -0.42); add(arm);
  var bar = box(0.085, 0.085, 2.84, mWhite); bar.geometry.translate(0, 0, 1.42); arm.add(bar);
  [0.6, 1.35, 2.1].forEach(function(z){ arm.add(at(box(0.09, 0.09, 0.3, mBlueFlat, false), 0, 0, z)); });
  var CT = { x: -0.5, z: -0.62 };
  add(at(rbox(0.42, 1.38, 0.3, mInk, 0.06, 0.02), CT.x, PAD + 0.69, CT.z));
  var screenMat = new THREE.MeshStandardMaterial({ color: 0x0f141c, emissive: 0x5a6472, emissiveIntensity: 0.6, roughness: 0.4 });
  add(at(box(0.28, 0.2, 0.02, screenMat, false), CT.x, PAD + 1.12, CT.z + 0.155));
  add(at(box(0.28, 0.03, 0.02, M(0x3a4558, 0.5), false), CT.x, PAD + 0.92, CT.z + 0.155));

  /* dock and wall */
  var DH = 0.615, DT = PAD + DH;
  add(at(rbox(5.7, DH, 4.7, mCard, 0.05, 0.03), 3.75, PAD + DH / 2, -1.9));
  add(at(box(5.7, 0.13, 0.04, mInk, false), 3.75, DT - 0.14, 0.455));
  [1.75, 5.75].forEach(function(x){ add(at(rbox(0.3, 0.34, 0.1, mRubber, 0.04, 0.015), x, PAD + 0.3, 0.49)); });
  for (i = 0; i < 6; i++) add(at(box(1.0, 0.016, 0.07, mTray, false), STOP, DT + 0.008, 0.3 - i * 0.2));   /* roller bed */
  [[1.5, 0.05, STOP, -0.95], [1.5, 0.05, STOP, -2.15], [0.05, 1.2, STOP - 0.725, -1.55], [0.05, 1.2, STOP + 0.725, -1.55]]
    .forEach(function(q){ add(at(box(q[0], 0.01, q[1], mBlueFlat, false), q[2], DT + 0.005, q[3])); });
  add(at(rbox(6.3, 3.3, 0.3, mCard, 0.04, 0.02), 3.75, PAD + 1.65, -4.2));
  add(at(box(2.8, 2.05, 0.06, mInk), 3.75, DT + 1.025, -4.03));
  for (i = 0; i < 8; i++) add(at(box(2.7, 0.018, 0.02, mSlat, false), 3.75, DT + 0.2 + i * 0.24, -3.99));
  add(at(rbox(3.5, 0.09, 1.0, mCard, 0.02, 0.012), 3.75, DT + 2.26, -3.6));
  add(at(label('2', 0.8, 0.8, '#1b3fa8', '#ffffff', true), 6.28, DT + 2.22, -4.03));
  var st1 = new THREE.Group(); st1.add(rbox(0.9, 0.6, 0.8, mKraft, 0.03, 0.015)); add(at(st1, 5.6, DT + 0.3, -2.9));
  var st2 = new THREE.Group(); st2.add(rbox(0.7, 0.46, 0.62, mKraft, 0.03, 0.015)); st2.rotation.y = 0.18; add(at(st2, 5.55, DT + 0.83, -2.92));
  var st3 = new THREE.Group(); st3.add(rbox(0.78, 0.52, 0.7, mKraft, 0.03, 0.015)); st3.rotation.y = -0.1; add(at(st3, 4.62, DT + 0.26, -3.25));

  /* trees, as on a card model */
  [[7.45, -3.65, 0.9], [7.62, -2.3, 0.6]].forEach(function(t){
    add(at(cyl(0.055 * t[2], 1.0 * t[2], mCard, 10), t[0], 0.5 * t[2], t[1]));
    var c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72 * t[2], 1), mSage); c.castShadow = true; c.receiveShadow = true; c.rotation.set(t[0], t[1], 0);
    add(at(c, t[0], 1.35 * t[2], t[1]));
  });

  /* the robot */
  var robot = new THREE.Group(); add(robot);
  robot.add(at(rbox(1.62, 0.36, 0.98, mBlue, 0.12, 0.03), 0, 0.37, 0));
  robot.add(at(rbox(1.46, 0.06, 0.9, mTray, 0.02, 0.012), 0, 0.585, 0));
  var wheels = [];
  [[-0.52, 0.5], [0.52, 0.5], [-0.52, -0.5], [0.52, -0.5]].forEach(function(p){
    var w = cyl(0.19, 0.13, mRubber, 28); w.rotation.x = Math.PI / 2; robot.add(at(w, p[0], 0.19, p[1])); wheels.push(w);
    var hub = cyl(0.08, 0.135, mTray, 20); hub.rotation.x = Math.PI / 2; hub.castShadow = false; robot.add(at(hub, p[0], 0.19, p[1]));
  });
  robot.add(at(box(0.03, 0.07, 0.62, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.4 }), false), 0.82, 0.4, 0));
  robot.add(at(cyl(0.1, 0.08, mInk, 20), 0.6, 0.655, 0.3));
  robot.add(at(cyl(0.022, 0.5, mInk, 12), -0.66, 0.86, -0.36));
  var beaconMat = new THREE.MeshStandardMaterial({ color: 0xe2a33b, emissive: 0xe2a33b, emissiveIntensity: 0.9, roughness: 0.4 });
  robot.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), beaconMat), -0.66, 1.13, -0.36));
  robot.add(at(label('T-7', 0.5, 0.2, '#ffffff', '', false), -0.3, 0.38, 0.493));

  var crate = new THREE.Group(); add(crate);
  crate.add(rbox(0.82, 0.56, 0.72, mKraft, 0.03, 0.015));
  crate.add(at(box(0.07, 0.565, 0.725, mStrap, false), -0.2, 0, 0)); crate.add(at(box(0.07, 0.565, 0.725, mStrap, false), 0.2, 0, 0));

  /* ---- the record, drawn as page elements over the model so the type stays sharp ---- */
  var L = { title: 'Record of what was agreed', id: 'J-0412, no. 7', k1: 'Request', v1: 'Unload one crate at bay 2', k2: 'Permit', v2: 'P-118, one use',
            a: 'Robot T-7', b: 'Bay 2', wait: 'signing', ok: 'VALID', chip: 'Record J-0412', l1: 'arrived at bay 2', l2: 'unloaded one crate', l3: 'left the site', ls: 'log signed by T-7', chipS: 'J-0412' };
  var layer = document.createElement('div'); layer.className = 'bay-layer'; layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML =
    '<svg class="bay-leads"><line class="la"/><line class="lb"/><circle class="ta" r="5.5"/><circle class="tb" r="5.5"/></svg>' +
    '<div class="bay-card"><div class="bc-h"><b data-l="title"></b><span class="bc-s"></span></div><div class="bc-id" data-l="id"></div>' +
      '<dl><div><dt data-l="k1"></dt><dd data-l="v1"></dd></div><div><dt data-l="k2"></dt><dd data-l="v2"></dd></div></dl>' +
      '<div class="bc-f"><span class="sl sa"><i></i><em data-l="a"></em></span><span class="sl sb"><i></i><em data-l="b"></em></span></div></div>' +
    '<div class="bay-chip ca"><div class="ch"><b data-l="chip"></b><i class="d1"></i><i class="d2"></i></div><ol><li data-l="l1"></li><li data-l="l2"></li><li data-l="l3"></li></ol><div class="ls" data-l="ls"></div></div>' +
    '<div class="bay-chip cb"><div class="ch"><b data-l="chip"></b><i class="d1"></i><i class="d2"></i></div></div>';
  stage.appendChild(layer);
  var q = function(s){ return layer.querySelector(s); };
  var card = q('.bay-card'), stamp = q('.bc-s'), chipA = q('.ca'), chipB = q('.cb'), la = q('.la'), lb = q('.lb'), ta = q('.ta'), tb = q('.tb');
  var dims = { cw: 236, ch: 150, aw: 150, ah: 30, bw: 150, bh: 30 };
  function measure(){ dims.cw = card.offsetWidth || dims.cw; dims.ch = card.offsetHeight || dims.ch; dims.aw = chipA.offsetWidth || dims.aw; dims.bw = chipB.offsetWidth || dims.bw; }
  function fill(){
    Array.prototype.forEach.call(layer.querySelectorAll('[data-l]'), function(n){ var key = n.getAttribute('data-l'); n.textContent = (key === 'chip' && narrow && n.parentNode.parentNode === chipB) ? L.chipS : L[key]; });
    measure();
  }
  var state = {};
  function cls(el, key, name, on){ if (state[key] !== on){ state[key] = on; el.classList.toggle(name, on); } }
  function place(el, key, x, y, s, o, w){
    if (w){ var half = w * s / 2 + 8, left = (narrow ? 0 : inset.l * W * 0.82); if (W - left > 2 * half) x = Math.max(left + half, Math.min(W - half, x)); }
    y = Math.max(y, 8 + (el.offsetHeight || 0) * s);
    var v = o < 0.01 ? 'h' : (Math.round(x * 2) / 2) + ',' + (Math.round(y * 2) / 2) + ',' + s.toFixed(3) + ',' + o.toFixed(2);
    if (state[key] === v) return; state[key] = v;
    if (o < 0.01){ el.style.opacity = 0; el.style.visibility = 'hidden'; return; }
    el.style.visibility = 'visible'; el.style.opacity = o;
    el.style.transform = 'translate(' + (Math.round(x * 2) / 2) + 'px,' + (Math.round(y * 2) / 2) + 'px) translate(-50%,-100%) scale(' + s.toFixed(3) + ')';
  }
  function line(el, x1, y1, x2, y2, o){ el.setAttribute('x1', x1.toFixed(1)); el.setAttribute('y1', y1.toFixed(1)); el.setAttribute('x2', x2.toFixed(1)); el.setAttribute('y2', y2.toFixed(1)); el.style.opacity = o; }
  function dot(el, x, y, o){ el.setAttribute('cx', x.toFixed(1)); el.setAttribute('cy', y.toFixed(1)); el.style.opacity = o; }

  /* camera: fitted to the stage, so the model fills it at any shape */
  var cam = new THREE.PerspectiveCamera(22, 1, 0.1, 160), W = 2, H = 2, narrow = false, anchor = new THREE.Vector3(), xIn = -11, xOut = 13;
  var look = new THREE.Vector3(), dir = new THREE.Vector3(), vR = new THREE.Vector3(), vU = new THREE.Vector3(), V = new THREE.Vector3();
  var P_WIDE = [[-4.1, 0, 0.5], [-4.1, 1.3, 0.5], [-1.4, 0, 2.5], [8.0, 0, 2.75], [8.0, 0, -4.4], [0.6, 3.6, -4.3], [6.9, 3.6, -4.3], [8.1, 2.1, -3.65], [-1.4, 0.9, -4.3]];
  var P_NARROW = [[-4.1, 0, 0.5], [-4.1, 1.3, 0.5], [-1.4, 0, 2.5], [3.0, 0, 2.75], [6.8, 0, 0.5], [0.6, 3.6, -4.3], [6.9, 3.6, -4.3], [-1.4, 0.9, -4.3]];
  var inset = { l: 0, r: 0, t: 0, b: 0 };
  function mix(a, b, k){ return a + (b - a) * k; }
  function setCam(d){ cam.position.copy(look).addScaledVector(dir, d); cam.lookAt(look); cam.updateMatrixWorld(); }
  function bounds(pts){
    var o = { x0: 9, x1: -9, y0: 9, y1: -9 };
    pts.forEach(function(p){ V.set(p[0], p[1], p[2]).project(cam); o.x0 = Math.min(o.x0, V.x); o.x1 = Math.max(o.x1, V.x); o.y0 = Math.min(o.y0, V.y); o.y1 = Math.max(o.y1, V.y); });
    return o;
  }
  function size(){
    W = stage.clientWidth || 2; H = stage.clientHeight || 2;
    renderer.setSize(W, H, false);
    /* the page says, in CSS, which part of the stage the model may use */
    var cs = getComputedStyle(stage), f = function(n){ var v = parseFloat(cs.getPropertyValue(n)); return isFinite(v) ? v : 0; };
    inset.l = f('--bay-l'); inset.r = f('--bay-r'); inset.t = f('--bay-t'); inset.b = f('--bay-b');
    var uw = W * (1 - inset.l - inset.r), uh = H * (1 - inset.t - inset.b), asp = W / H, ua = uw / uh;
    var k = Math.max(0, Math.min(1, (ua - 1.15) / 0.75));                    /* 0 narrow .. 1 wide */
    var was = narrow; narrow = uw < 620; stage.classList.toggle('bay-s', narrow); if (was !== narrow) fill(); else measure();
    var az = mix(-34, -27, k) * Math.PI / 180, el = mix(27, 19, k) * Math.PI / 180, fov = mix(31, 22, k);
    cam.fov = fov; cam.aspect = asp; cam.updateProjectionMatrix();
    dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    look.set(1.2, 1.3, -0.4);
    anchor.set(narrow ? -2.4 : -2.8, narrow ? 2.2 : 2.3, narrow ? 0.7 : LANE);
    var pts = narrow ? P_NARROW : P_WIDE, top = (dims.ch + 12) / H, d = 20, b, y1;
    var ax = 2 * (1 - inset.l - inset.r) * (narrow ? 0.97 : 0.93), ay = 2 * (1 - inset.t - inset.b) * 0.94, tx = inset.l - inset.r, ty = inset.b - inset.t;
    for (var pass = 0; pass < 5; pass++){
      var lo = 4, hi = 140;
      for (var i = 0; i < 24; i++){
        d = (lo + hi) / 2; setCam(d);
        b = bounds(pts); V.copy(anchor).project(cam); y1 = Math.max(b.y1, V.y + 2 * top);
        if ((b.x1 - b.x0) <= ax && (y1 - b.y0) <= ay) hi = d; else lo = d;
      }
      d = hi; setCam(d);
      b = bounds(pts); V.copy(anchor).project(cam); y1 = Math.max(b.y1, V.y + 2 * top);
      var hh = d * Math.tan(fov * Math.PI / 360), hw = hh * asp;
      vR.setFromMatrixColumn(cam.matrixWorld, 0); vU.setFromMatrixColumn(cam.matrixWorld, 1);
      look.addScaledVector(vR, ((b.x0 + b.x1) / 2 - tx) * hw).addScaledVector(vU, ((b.y0 + y1) / 2 - ty) * hh);
    }
    setCam(d);
    /* where the robot is out of sight on each side */
    var gone = function(x){ var q = px(x, 0.5, LANE); return q[0] < -130 || q[0] > W + 130 || q[1] > H + 110 || q[1] < -110; };
    xIn = -5; while (xIn > -70 && !gone(xIn)) xIn -= 0.5;
    xOut = 9; while (xOut < 80 && !gone(xOut)) xOut += 0.5;
  }
  function px(x, y, z){ V.set(x, y, z).project(cam); return [(V.x * 0.5 + 0.5) * W, (-V.y * 0.5 + 0.5) * H]; }

  var clamp = function(t){ return Math.max(0, Math.min(1, t)); };
  var ease = function(t){ t = clamp(t); return t * t * (3 - 2 * t); };
  var seg = function(t, a, b){ return ease((t - a) / (b - a)); };
  var out = function(t, a, b){ var u = clamp((t - a) / (b - a)); return 1 - Math.pow(1 - u, 3); };
  var DUR = 16, step = -1, lastX = null;
  function emit(n){ if (n !== step){ step = n; stage.dispatchEvent(new CustomEvent('tetscene', { bubbles: true, detail: { step: n } })); } }

  function frame(t){
    /* the robot along the lane */
    var u = clamp((t - 11.0) / 2.9), x = t < 6.5 ? mix(xIn, WAIT, out(t, 0, 3.0)) : t < 11.0 ? mix(WAIT, STOP, seg(t, 6.5, 9.0)) : mix(STOP, xOut, u * u * (1.6 - 0.6 * u));
    var lift = PAD * (seg(x, -2.0, -0.8) - seg(x, 7.5, 8.7));
    robot.position.set(x, lift, LANE);
    if (lastX != null){ var dx = x - lastX; wheels.forEach(function(w){ w.rotation.y -= dx / 0.19; }); } lastX = x;
    beaconMat.emissiveIntensity = 0.55 + 0.45 * Math.sin(t * 6);

    var sa = t >= 4.2 && t < 15, sb = t >= 5.0 && t < 15, ok = sa && sb && t >= 5.05;
    screenMat.emissive.setHex(ok && t < 9.1 ? 0x2fa866 : 0x5a6472); screenMat.emissiveIntensity = ok && t < 9.1 ? 1.6 : 0.6;
    arm.rotation.x = -1.36 * (seg(t, 5.9, 6.7) - seg(t, 8.3, 9.1));

    var k = seg(t, 9.3, 10.3), gone = seg(t, 14.3, 14.9);
    crate.position.set(mix(x + 0.02, STOP, k), mix(0.895 + lift, DT + 0.28, k), mix(LANE, -1.55, k));
    crate.scale.setScalar(Math.max(0.001, 1 - gone)); crate.visible = gone < 0.99;

    renderer.render(scene, cam);

    /* overlays */
    var A = px(x, 1.42 + lift, LANE), B = px(CT.x, PAD + 1.52, CT.z), C = px(anchor.x, anchor.y, anchor.z);
    var show = seg(t, 3.0, 3.45), split = seg(t, 5.7, 6.25), cs = (0.9 + 0.1 * show) * (1 - 0.25 * split), co = show * (1 - split);
    var cl = (narrow ? 0 : inset.l * W * 0.82), cx = Math.max(cl + dims.cw * cs / 2 + 8, Math.min(W - dims.cw * cs / 2 - 8, C[0]));
    place(card, 'card', cx, C[1], cs, co, dims.cw);
    cls(card, 'sa', 'is-a', sa); cls(card, 'sb', 'is-b', sb); cls(card, 'ok', 'is-ok', ok);
    var txt = ok ? L.ok : L.wait; if (state.stamp !== txt){ state.stamp = txt; stamp.textContent = txt; }
    var ax = cx - dims.cw * 0.25 * cs, bx = cx + dims.cw * 0.25 * cs, lo = co * seg(t, 3.3, 3.7) * 0.9;
    line(la, ax, C[1], A[0], A[1], lo); line(lb, bx, C[1], B[0], B[1], lo);
    var pa = (t - 3.7) / 0.5, pb = (t - 4.5) / 0.5;
    dot(ta, mix(A[0], ax, ease(pa)), mix(A[1], C[1] - 16, ease(pa)), pa > 0 && pa < 1 ? 1 : 0);
    dot(tb, mix(B[0], bx, ease(pb)), mix(B[1], C[1] - 16, ease(pb)), pb > 0 && pb < 1 ? 1 : 0);
    /* each side keeps a copy */
    var fa = clamp((W - A[0] + 40) / 120) * (1 - seg(t, 14.0, 14.5)), fb = 1 - seg(t, 14.0, 14.5);
    place(chipA, 'ca', mix(ax, A[0], split), mix(C[1] - 20, A[1], split), 0.8 + 0.2 * split, split * fa, chipA.offsetWidth);
    place(chipB, 'cb', mix(bx, B[0], split), mix(C[1] - 20, B[1], split), 0.8 + 0.2 * split, split * fb, chipB.offsetWidth);
    cls(chipA, 'n1', 'n1', t >= 9.15); cls(chipA, 'n2', 'n2', t >= 10.3); cls(chipA, 'n3', 'n3', t >= 11.15); cls(chipA, 'sg', 'signed', t >= 11.8);

    emit(t < 3.0 ? 1 : t < 5.7 ? 2 : t < 9.15 ? 3 : t < 14.4 ? 4 : 0);
  }

  var t0 = performance.now(), running = false, raf = 0, hold = 2.1, STILL = 5.35;   /* the loop opens just before the robot stops at the gate */
  function loop(now){ if (!running) return; frame(((now - t0) / 1000 + hold) % DUR); raf = requestAnimationFrame(loop); }
  function start(){ if (reduced || running) return; running = true; t0 = performance.now(); raf = requestAnimationFrame(loop); }
  function stop(){ if (!running) return; hold = ((performance.now() - t0) / 1000 + hold) % DUR; running = false; cancelAnimationFrame(raf); }
  function still(t){ lastX = null; frame(t == null ? STILL : t); }
  function redraw(){ if (!running) still(STILL); }

  fill(); size(); still(STILL);
  if ('ResizeObserver' in window) new ResizeObserver(function(){ size(); redraw(); }).observe(stage);
  else window.addEventListener('resize', function(){ size(); redraw(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) start(); else stop(); }); }, { threshold: 0.12 }).observe(stage);
  else start();
  document.addEventListener('visibilitychange', function(){ if (document.hidden) stop(); else if (!reduced) start(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ measure(); redraw(); });

  return {
    setLabels: function(o){ for (var k in o) L[k] = o[k]; state.stamp = null; fill(); redraw(); },
    setTheme: function(o){
      if (o.road != null) mRoad.color.set(o.road); if (o.pad != null) mPad.color.set(o.pad); if (o.edge != null) mEdge.color.set(o.edge);
      if (o.dark != null){ renderer.toneMappingExposure = o.dark ? 0.86 : 0.98; shadowMat.opacity = o.dark ? 0.5 : 0.17; hemi.intensity = o.dark ? 0.22 : 0.3; }
      redraw();
    },
    resize: function(){ size(); redraw(); },
    still: still, start: start, stop: stop, duration: DUR
  };
}
window.mountBay = mountBay;
})();
