/* v3.7b: the place made visible. Row 2 of "What we build" (asking a nearby robot to do a job, planned).
   Two candidates; ?pic=a or ?pic=b picks one, the default is the stage's data-pic.
     'a'  a night map: San Francisco's shape drawn by hand for this page (no map tiles, no map data), free robots as lights,
          a ring around the asker, a request line to the nearest free robot, two marks once both sides have signed
     'b'  a few city blocks in 3D (three.js r160, global THREE, y up like duo3d.js): robots move on the streets, one company's
          building asks another company's building, the request is a beam, each building gets its mark when both have signed
   Made-up examples. Illustrations, not recordings. Motion only while the stage is in view; reduced motion gives one still
   frame; without WebGL, 'b' falls back to the still of 'a'. Labels are HTML chips placed inside the stage and kept apart. */
(function(){
'use strict';
var NS = 'http://www.w3.org/2000/svg';
var clamp = function(t){ return Math.max(0, Math.min(1, t)); };
var ease = function(t){ t = clamp(t); return t * t * (3 - 2 * t); };
var seg = function(t, a, b){ return ease((t - a) / (b - a)); };

/* ---------- labels: placed by size, inside the stage, never closer than 6 px ---------- */
function Chips(stage){
  var list = [];
  function add(key, cls, pri){
    var el = document.createElement('div'); el.className = 'pl-chip ' + cls; el.setAttribute('data-k', key);
    el.innerHTML = '<span></span>'; stage.appendChild(el);
    var c = { key: key, el: el, pri: pri, x: 0, y: 0, show: 0 }; list.push(c); return c;
  }
  function text(c, s){ c.el.firstChild.textContent = s; }
  function layout(W, H){
    var M = 5, G = 7, placed = [];
    var hit = function(r){ for (var i = 0; i < placed.length; i++){ var p = placed[i]; if (r.x < p.x + p.w + G && p.x < r.x + r.w + G && r.y < p.y + p.h + G && p.y < r.y + r.h + G) return true; } return false; };
    var fit = function(r){ r.x = Math.max(M, Math.min(W - M - r.w, r.x)); r.y = Math.max(M, Math.min(H - M - r.h, r.y)); return r; };
    list.slice().sort(function(a, b){ return a.pri - b.pri; }).forEach(function(c){
      var el = c.el;
      if (c.show < 0.05){ el.style.visibility = 'hidden'; el.style.opacity = '0'; return; }
      el.style.visibility = 'visible'; el.style.maxWidth = Math.max(90, Math.min(190, W * 0.46)) + 'px';
      var w = el.offsetWidth, h = el.offsetHeight, x = c.x, y = c.y, cand = [], k;
      cand.push({ x: x - w / 2, y: y - h - 9 }, { x: x - w / 2, y: y + 9 }, { x: x + 10, y: y - h / 2 }, { x: x - w - 10, y: y - h / 2 });
      for (k = 1; k <= 5; k++){ cand.push({ x: x - w / 2, y: y - h - 9 - k * (h + G) }, { x: x - w / 2, y: y + 9 + k * (h + G) }); }
      for (k = 1; k <= 3; k++){ [-1, 1].forEach(function(s){ cand.push({ x: x - w / 2 + s * k * (w / 2 + G), y: y - h - 9 }, { x: x - w / 2 + s * k * (w / 2 + G), y: y + 9 }); }); }   /* then sideways, still near its object */
      var got = null;
      for (k = 0; k < cand.length && !got; k++){ var r = fit({ x: cand[k].x, y: cand[k].y, w: w, h: h }); if (!hit(r)) got = r; }
      if (!got && c.pri >= 5){ el.style.visibility = 'hidden'; el.style.opacity = '0'; return; }   /* a place name may give way; a step of the story may not */
      got = got || fit({ x: cand[0].x, y: cand[0].y, w: w, h: h });
      placed.push(got);
      el.style.transform = 'translate(' + got.x.toFixed(1) + 'px,' + got.y.toFixed(1) + 'px)';
      el.style.opacity = String(Math.min(1, c.show));
    });
  }
  return { add: add, text: text, layout: layout, list: list };
}

/* ---------- A: the night map ---------- */
/* San Francisco, drawn by hand in a 600 x 440 box, north up. A schematic made for this page, not traced from a map service. */
var LAND = 'M70 440L68 300L66 200L70 142L96 104L160 96L232 88L300 86L352 79L402 71L452 82L482 108L500 156L520 202L534 252L546 310L566 352L598 392L592 440Z';
var PARK = 'M71 250H300V275H71Z M300 255H346V264H300Z';
var SOMA = 'M498 158L566 150L620 300L572 440L380 440L330 330Z';
var MARKET = 'M498 158L330 330';
function el(n, a, p){ var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
function grid(g, x0, y0, x1, y1, step, cls){
  var d = '';
  for (var x = x0; x <= x1; x += step) d += 'M' + x + ' ' + y0 + 'V' + y1;
  for (var y = y0; y <= y1; y += step) d += 'M' + x0 + ' ' + y + 'H' + x1;
  el('path', { d: d, 'class': cls }, g);
}
/* the street grid south of Market Street runs at an angle: each line is turned and then cut to the 600 x 440 box before it is
   drawn, so nothing of the picture reaches outside its stage (a clip alone would leave the lines' boxes outside it) */
function tiltGrid(deg, cx, cy, step){
  var r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), d = '';
  var turn = function(x, y){ x -= cx; y -= cy; return [cx + x * c - y * s, cy + x * s + y * c]; };
  var cut = function(a, b){                              /* Liang-Barsky against 0..600 x 0..440 */
    var t0 = 0, t1 = 1, dx = b[0] - a[0], dy = b[1] - a[1], P = [-dx, dx, -dy, dy], Q = [a[0], 600 - a[0], a[1], 440 - a[1]];
    for (var i = 0; i < 4; i++){ if (P[i] === 0){ if (Q[i] < 0) return null; continue; } var u = Q[i] / P[i]; if (P[i] < 0){ if (u > t1) return null; if (u > t0) t0 = u; } else { if (u < t0) return null; if (u < t1) t1 = u; } }
    return [[a[0] + t0 * dx, a[1] + t0 * dy], [a[0] + t1 * dx, a[1] + t1 * dy]];
  };
  var add = function(a, b){ var k = cut(turn(a[0], a[1]), turn(b[0], b[1])); if (k) d += 'M' + k[0][0].toFixed(1) + ' ' + k[0][1].toFixed(1) + 'L' + k[1][0].toFixed(1) + ' ' + k[1][1].toFixed(1); };
  for (var x = 200; x <= 760; x += step) add([x, 100], [x, 560]);
  for (var y = 100; y <= 560; y += step) add([200, y], [760, y]);
  return d;
}
/* the robots: each drifts back and forth along one street; R-12 is the nearest free one to the asker */
var ASK = [446, 214], RING = 64;
var BOTS = [ [474, 252, 474, 236], [380, 120, 420, 120], [250, 160, 250, 200], [150, 330, 190, 330], [300, 380, 300, 410], [520, 320, 500, 300],
             [200, 120, 230, 120], [110, 200, 110, 230], [420, 360, 450, 330], [350, 230, 380, 230], [560, 380, 540, 360], [140, 400, 180, 400], [290, 300, 320, 300] ];
function mountMap(stage, svg, o){
  svg.setAttribute('viewBox', '0 0 600 440'); svg.setAttribute('preserveAspectRatio', 'xMidYMid meet'); svg.innerHTML = '';
  var defs = el('defs', {}, svg);
  var cp = el('clipPath', { id: 'pl-land' }, defs); el('path', { d: LAND }, cp);
  var mk = el('mask', { id: 'pl-nw', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 600, height: 440 }, defs);
  el('rect', { x: 0, y: 0, width: 600, height: 440, fill: '#fff' }, mk); el('path', { d: SOMA, fill: '#000' }, mk);
  var cs = el('clipPath', { id: 'pl-se' }, defs); el('path', { d: SOMA }, cs);
  var gl = el('radialGradient', { id: 'pl-glow' }, defs);
  el('stop', { offset: '0', 'stop-color': '#9DB7FF', 'stop-opacity': '.85' }, gl); el('stop', { offset: '1', 'stop-color': '#9DB7FF', 'stop-opacity': '0' }, gl);
  el('rect', { x: 0, y: 0, width: 600, height: 440, 'class': 'pl-water' }, svg);
  el('path', { d: LAND, 'class': 'pl-land' }, svg);
  var city = el('g', { 'clip-path': 'url(#pl-land)' }, svg);
  var nw = el('g', { mask: 'url(#pl-nw)' }, city); grid(nw, 60, 60, 600, 440, 14, 'pl-st');
  var se = el('g', { 'clip-path': 'url(#pl-se)' }, city); el('path', { d: tiltGrid(-44, 498, 158, 16), 'class': 'pl-st' }, se);
  el('path', { d: PARK, 'class': 'pl-park' }, city);
  el('path', { d: MARKET, 'class': 'pl-mk' }, city);
  el('path', { d: LAND, 'class': 'pl-coast' }, svg);
  var ring = el('circle', { cx: ASK[0], cy: ASK[1], r: RING, 'class': 'pl-ring' }, svg);
  var line = el('line', { x1: ASK[0], y1: ASK[1], x2: ASK[0], y2: ASK[1], 'class': 'pl-req' }, svg);
  var bots = BOTS.map(function(b, i){
    var g = el('g', { 'class': 'pl-bot' + (i === 0 ? ' near' : '') }, svg);
    el('circle', { r: 9, fill: 'url(#pl-glow)' }, g); el('circle', { r: 2.6, 'class': 'pl-core' }, g); return g;
  });
  var asker = el('g', { transform: 'translate(' + ASK[0] + ' ' + ASK[1] + ')' }, svg);
  el('circle', { r: 5.5, 'class': 'pl-asker' }, asker);
  var mA = el('circle', { cx: ASK[0] - 7, cy: ASK[1] + 15, r: 4.6, 'class': 'pl-mark a' }, svg), mB = el('circle', { cx: ASK[0] + 7, cy: ASK[1] + 15, r: 4.6, 'class': 'pl-mark b' }, svg);

  var ch = Chips(stage), L = o.labels || {};
  var c = { ask: ch.add('pl_ask', 'ask', 0), take: ch.add('pl_take', 'take', 1), sign: ch.add('pl_sign', 'sign', 2), near: ch.add('pl_near', 'near', 3),
            free: ch.add('pl_free', 'free', 4), g1: ch.add('pl_g1', 'geo', 5), g2: ch.add('pl_g2', 'geo', 6), g3: ch.add('pl_g3', 'geo', 7) };
  function fill(){ for (var k in c) ch.text(c[k], L[c[k].key] || c[k].key); }
  var W = 1, H = 1, s = 1, ox = 0, oy = 0;
  function size(){ var r = stage.getBoundingClientRect(); W = r.width || 1; H = r.height || 1; s = Math.min(W / 600, H / 440); ox = (W - 600 * s) / 2; oy = (H - 440 * s) / 2; }
  function P(x, y){ return [ox + x * s, oy + y * s]; }
  function botAt(i, t){ var b = BOTS[i], u = 0.5 - 0.5 * Math.cos((t / (5 + i % 4)) * Math.PI * 2 + i); return [b[0] + (b[2] - b[0]) * u, b[1] + (b[3] - b[1]) * u]; }
  var DUR = 10, STILL = 6.4;
  function frame(t){
    var out = 1 - seg(t, 9.2, 9.9), rg = seg(t, 0.3, 1.2) * out, rq = seg(t, 1.4, 2.8), go = seg(t, 5.6, 8.6);
    var b0 = botAt(0, 0), nb = [b0[0] + (ASK[0] - b0[0]) * go, b0[1] + (ASK[1] + 8 - b0[1]) * go];
    bots.forEach(function(g, i){ var q = i === 0 ? nb : botAt(i, t); g.setAttribute('transform', 'translate(' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ')'); g.style.opacity = i === 0 ? String(1 - 0.6 * seg(t, 9, 9.8)) : ''; });
    ring.setAttribute('r', (RING * (0.7 + 0.3 * rg)).toFixed(1)); ring.style.opacity = String(rg);
    line.setAttribute('x2', (ASK[0] + (b0[0] - ASK[0]) * rq).toFixed(1)); line.setAttribute('y2', (ASK[1] + (b0[1] - ASK[1]) * rq).toFixed(1)); line.style.opacity = String(rq * out * (1 - 0.7 * go));
    var sg = seg(t, 4.0, 4.6) * out; mA.style.opacity = mB.style.opacity = String(sg); mA.setAttribute('r', (4.6 * (0.4 + 0.6 * sg)).toFixed(2)); mB.setAttribute('r', (4.6 * (0.4 + 0.6 * seg(t, 4.3, 4.9) * out)).toFixed(2));
    var A = P(ASK[0], ASK[1]), B = P(b0[0], b0[1]);
    c.ask.x = A[0]; c.ask.y = A[1] - 6; c.ask.show = 1;
    c.near.x = P(ASK[0] - RING * 0.72, 0)[0]; c.near.y = P(0, ASK[1] - RING * 0.72)[1]; c.near.show = rg;
    c.take.x = B[0]; c.take.y = B[1] + 4; c.take.show = seg(t, 2.8, 3.3) * out * (1 - go);
    var S = P(ASK[0], ASK[1] + 18); c.sign.x = S[0]; c.sign.y = S[1]; c.sign.show = sg;
    var F = P(250, 165); c.free.x = F[0]; c.free.y = F[1]; c.free.show = 1;
    var g1 = P(520, 44), g2 = P(160, 262), g3 = P(392, 268); c.g1.x = g1[0]; c.g1.y = g1[1] + 10; c.g2.x = g2[0]; c.g2.y = g2[1]; c.g3.x = g3[0]; c.g3.y = g3[1];
    c.g1.show = c.g2.show = c.g3.show = 1;
    ch.layout(W, H);
  }
  return { frame: frame, size: size, fill: fill, setLabels: function(o2){ for (var k in o2) L[k] = o2[k]; fill(); }, DUR: DUR, STILL: STILL, setTheme: function(){}, chips: ch };
}

/* ---------- B: a few city blocks in 3D ---------- */
function mountBlock(stage, canvas, o){
  var THREE = window.THREE; if (!THREE) return null;
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setClearColor(0x000000, 0);
  var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.5, 200);
  var hemi = new THREE.HemisphereLight(0xffffff, 0xc4cedd, 0.9); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfff7ec, 2.4); sun.position.set(8, 14, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  var sc = sun.shadow.camera; sc.left = -10; sc.right = 10; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 50; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun);
  function M(c, r){ return new THREE.MeshStandardMaterial({ color: c, roughness: r == null ? 0.88 : r, metalness: 0 }); }
  var mPad = M(0xf6f8fa, 0.96), mRoad = M(0xe1e5eb, 0.98), mCard = M(0xe9edf2, 0.92), mInk = M(0x232a36, 0.6), mTan = M(0xd9c3a0, 0.9),
      mBlue = new THREE.MeshPhysicalMaterial({ color: 0x1b3fa8, roughness: 0.4, clearcoat: 0.6 }),
      mBot = new THREE.MeshStandardMaterial({ color: 0x9db7ff, emissive: 0x3f68dc, emissiveIntensity: 0.9, roughness: 0.4 }),
      mBeam = new THREE.MeshBasicMaterial({ color: 0x2f5be0, transparent: true, opacity: 0.95 });
  function box(w, h, d, m, x, z){ var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, h / 2, z); b.castShadow = true; b.receiveShadow = true; scene.add(b); return b; }
  /* the ground: 4 x 3 blocks of 2.2, streets of 0.7 */
  var BL = 2.2, ST = 0.7, NX = 4, NZ = 3, PX = NX * BL + (NX + 1) * ST, PZ = NZ * BL + (NZ + 1) * ST;
  var ground = new THREE.Mesh(new THREE.BoxGeometry(PX, 0.12, PZ), mRoad); ground.position.y = -0.06; ground.receiveShadow = true; scene.add(ground);
  var bx = function(i){ return -PX / 2 + ST + BL / 2 + i * (BL + ST); }, bz = function(j){ return -PZ / 2 + ST + BL / 2 + j * (BL + ST); };
  var seed = 7, rnd = function(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  var FA = [0, 1], FB = [2, 1], tops = {};
  for (var i = 0; i < NX; i++) for (var j = 0; j < NZ; j++){
    var pad = box(BL, 0.06, BL, mPad, bx(i), bz(j)); pad.castShadow = false;
    if (i === FA[0] && j === FA[1]){                    /* the factory: low and wide, a saw-tooth roof */
      box(1.9, 0.75, 1.6, mBlue, bx(i), bz(j));
      for (var k = 0; k < 3; k++){ var r = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.5, 3, 1), mBlue); r.rotation.x = Math.PI / 2; r.rotation.z = Math.PI / 2; r.position.set(bx(i) - 0.6 + k * 0.6, 0.86, bz(j)); r.castShadow = true; scene.add(r); }
      tops.A = [bx(i), 1.1, bz(j)];
    } else if (i === FB[0] && j === FB[1]){             /* the neighbour: a workshop with its idle machine on the yard */
      box(1.5, 1.05, 1.3, mTan, bx(i) - 0.25, bz(j) - 0.3);
      var arm = box(0.32, 0.5, 0.32, mInk, bx(i) + 0.62, bz(j) + 0.6); var arm2 = box(0.14, 0.14, 0.6, mInk, bx(i) + 0.62, bz(j) + 0.42); arm2.position.y = 0.6;
      tops.B = [bx(i) - 0.25, 1.1, bz(j) - 0.3];
    } else {
      var n = 1 + Math.floor(rnd() * 3);
      for (var q = 0; q < n; q++){ var w = 0.7 + rnd() * 0.5, h = 0.5 + rnd() * 1.8; box(w, h, w, mCard, bx(i) + (q - (n - 1) / 2) * 0.72, bz(j) + (rnd() - 0.5) * 0.9); }
    }
  }
  /* robots: each runs a loop around one block, on the street */
  var bots = [];
  for (var b = 0; b < 9; b++){
    var g = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 10), mBot); g.castShadow = true; scene.add(g);
    bots.push({ m: g, i: b % NX, j: b % NZ, ph: b * 0.37, sp: 0.06 + (b % 3) * 0.015 });
  }
  function botPos(o2, t){
    var hx = (BL + ST) / 2, cx = bx(o2.i), cz = bz(o2.j), u = ((t * o2.sp + o2.ph) % 1 + 1) % 1, side = Math.floor(u * 4), f = u * 4 - side;
    var c4 = [[cx - hx, cz - hx], [cx + hx, cz - hx], [cx + hx, cz + hx], [cx - hx, cz + hx]], a = c4[side], z = c4[(side + 1) % 4];
    return [a[0] + (z[0] - a[0]) * f, 0.14, a[1] + (z[1] - a[1]) * f];
  }
  /* the request: a beam from the factory's roof to the neighbour's, drawn as it grows */
  var A3 = new THREE.Vector3().fromArray(tops.A), B3 = new THREE.Vector3().fromArray(tops.B), MID = A3.clone().add(B3).multiplyScalar(0.5); MID.y += 2.1;
  var curve = new THREE.QuadraticBezierCurve3(A3, MID, B3), TS = 64, tube = new THREE.TubeGeometry(curve, TS, 0.085, 8, false);
  var beam = new THREE.Mesh(tube, mBeam); scene.add(beam); var IDX = tube.index.count;
  var markA = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 12), mBlue), markB = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 12), mInk);
  markA.position.copy(A3).add(new THREE.Vector3(0, 0.35, 0)); markB.position.copy(B3).add(new THREE.Vector3(0, 0.35, 0)); scene.add(markA); scene.add(markB);
  var V = new THREE.Vector3();
  var ch = Chips(stage), L = o.labels || {};
  var c = { fa: ch.add('pl_fa', 'ask', 0), fb: ch.add('pl_fb', 'take', 1), sign: ch.add('pl_sign', 'sign', 2), job: ch.add('pl_job', 'near', 3), free: ch.add('pl_free', 'free', 4) };
  function fill(){ for (var k in c) ch.text(c[k], L[c[k].key] || c[k].key); }
  var W = 1, H = 1;
  var CORN = []; [-1, 1].forEach(function(sx){ [-1, 1].forEach(function(sz){ [0, 2.2].forEach(function(y){ CORN.push(new THREE.Vector3(sx * PX / 2, y, sz * PZ / 2)); }); }); });
  CORN.push(MID.clone());
  function size(){
    var r = stage.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    /* fit: the whole block and the top of the beam inside the stage, with room above for the labels */
    var az = 0.62, el2 = 0.74, dir = new THREE.Vector3(Math.sin(az) * Math.cos(el2), Math.sin(el2), Math.cos(az) * Math.cos(el2)), look = new THREE.Vector3(0, 0.5, 0), d = 20;
    var put = function(){ cam.position.copy(look).addScaledVector(dir, d); cam.lookAt(look); cam.updateMatrixWorld(); };
    var bnd = function(){ var b = { x0: 9, x1: -9, y0: 9, y1: -9 }; CORN.forEach(function(v){ var q = v.clone().project(cam); b.x0 = Math.min(b.x0, q.x); b.x1 = Math.max(b.x1, q.x); b.y0 = Math.min(b.y0, q.y); b.y1 = Math.max(b.y1, q.y); }); return b; };
    var right = new THREE.Vector3(), up = new THREE.Vector3();
    for (var pass = 0; pass < 4; pass++){
      var lo = 3, hi = 120;
      for (var it = 0; it < 22; it++){ d = (lo + hi) / 2; put(); var b = bnd(); if (b.x1 - b.x0 <= 1.86 && b.y1 - b.y0 <= 1.62) hi = d; else lo = d; }
      d = hi; put(); var b2 = bnd(), hh = d * Math.tan(cam.fov * Math.PI / 360), hw = hh * cam.aspect;
      right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1);
      look.addScaledVector(right, (b2.x0 + b2.x1) / 2 * hw).addScaledVector(up, ((b2.y0 + b2.y1) / 2 + 0.12) * hh);
    }
    put();
  }
  function px(p){ V.set(p[0], p[1], p[2]).project(cam); return [(V.x * 0.5 + 0.5) * W, (-V.y * 0.5 + 0.5) * H]; }
  var DUR = 10, STILL = 6.4;
  function frame(t){
    var out = 1 - seg(t, 9.2, 9.9), grow = seg(t, 1.2, 3.4), sg = seg(t, 4.0, 4.6) * out;
    bots.forEach(function(o2){ var p = botPos(o2, t); o2.m.position.set(p[0], p[1], p[2]); });
    var n = Math.floor(grow * TS) * 8 * 6; tube.setDrawRange(0, Math.min(IDX, n)); beam.visible = n > 0 && out > 0.02; mBeam.opacity = 0.9 * out;
    markA.scale.setScalar(0.01 + sg); markB.scale.setScalar(0.01 + seg(t, 4.3, 4.9) * out);
    renderer.render(scene, cam);
    var a = px([A3.x, A3.y + 0.6, A3.z]), bb = px([B3.x, B3.y + 0.6, B3.z]), m = px([MID.x, MID.y * 0.78, MID.z]), f0 = botPos(bots[4], t), fr = px(f0);
    c.fa.x = a[0]; c.fa.y = a[1]; c.fa.show = 1;
    c.fb.x = bb[0]; c.fb.y = bb[1]; c.fb.show = 1;
    c.job.x = m[0]; c.job.y = m[1]; c.job.show = seg(t, 2.6, 3.2) * out;
    var s = px([MID.x, 0.2, MID.z + 1.2]); c.sign.x = s[0]; c.sign.y = s[1] + 30; c.sign.show = sg;
    c.free.x = fr[0]; c.free.y = fr[1]; c.free.show = 1;
    ch.layout(W, H);
  }
  function setTheme(dk){
    mPad.color.set(dk ? 0x262c35 : 0xf6f8fa); mRoad.color.set(dk ? 0x1b2028 : 0xe1e5eb); mCard.color.set(dk ? 0x3a424f : 0xe9edf2);
    mInk.color.set(dk ? 0xa3adbb : 0x232a36); mTan.color.set(dk ? 0x9c8a6c : 0xd9c3a0); mBlue.color.set(dk ? 0x3f68dc : 0x1b3fa8);
    mBeam.color.set(dk ? 0x9db7ff : 0x2f5be0); hemi.intensity = dk ? 0.5 : 0.9; renderer.toneMappingExposure = dk ? 0.9 : 0.98;
  }
  return { frame: frame, size: size, fill: fill, setLabels: function(o2){ for (var k in o2) L[k] = o2[k]; fill(); }, DUR: DUR, STILL: STILL, setTheme: setTheme, chips: ch };
}

function mountPlace37(stage, opts){
  opts = opts || {};
  if (!stage) return null;
  var m = (location.search.match(/[?&]pic=([ab])\b/) || [])[1], pic = m || stage.getAttribute('data-pic') || 'a', fell = false;
  var svg = stage.querySelector('svg'), canvas = stage.querySelector('canvas'), S = null;
  if (pic === 'b'){ try { S = mountBlock(stage, canvas, opts); } catch (e) { S = null; } if (!S){ pic = 'a'; fell = true; } }
  if (!S) S = mountMap(stage, svg, opts);
  stage.setAttribute('data-pic', pic); stage.classList.toggle('pl-fell', fell);
  var reduced = !!opts.reduced || fell, t0 = performance.now(), hold = 0, running = false, raf = 0;
  function still(t){ t = t == null ? S.STILL : t; S.size(); S.frame(t); S.frame(t); }      /* measure first: after a width change the observer may not have fired yet */
  function loop(now){ if (!running) return; S.frame(((now - t0) / 1000 + hold) % S.DUR); raf = requestAnimationFrame(loop); }
  function start(){ if (reduced || running) return; running = true; t0 = performance.now(); raf = requestAnimationFrame(loop); }
  function stop(){ if (!running) return; hold = ((performance.now() - t0) / 1000 + hold) % S.DUR; running = false; cancelAnimationFrame(raf); }
  function redraw(){ if (!running) still(); }
  S.fill(); S.size(); still();
  if ('ResizeObserver' in window) new ResizeObserver(function(){ S.size(); redraw(); }).observe(stage); else window.addEventListener('resize', function(){ S.size(); redraw(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) start(); else stop(); }); }, { threshold: 0.2 }).observe(stage);
  else start();
  document.addEventListener('visibilitychange', function(){ if (document.hidden) stop(); else if (!reduced) start(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ S.size(); redraw(); });
  return { pic: pic, fell: fell, still: still, start: start, stop: stop, duration: S.DUR,
           setLabels: function(o2){ S.setLabels(o2); redraw(); }, setTheme: function(dk){ S.setTheme(dk); redraw(); } };
}
window.mountPlace37 = mountPlace37;
})();
