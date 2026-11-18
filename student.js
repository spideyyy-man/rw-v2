/* ============================================================================
   student.js — Rightway "Journey Window" signature move.
   A hand-rigged student who grows up from LKG to Class X while walking a
   miniature, non-flat world built from the page's [data-journey] sections.
   Vanilla JS, no dependencies. Only global: window.RWStudent.
   ========================================================================== */
(function () {
  'use strict';
  if (window.RWStudent) return;

  var doc = document, root = doc.documentElement, win = window;
  var NS = 'http://www.w3.org/2000/svg';
  var SEG = 1000;                      // world units per section
  var LS_AV = 'rw-avatar', LS_COL = 'rw-journey-collapsed';
  var DEFAULT_AVATAR = 'girl';
  var SCHOOL_TEL = (win.RW_SCHOOL || {}).telText || '';   // set in index.html <head>; shown on the admissions sign
  var mqReduce = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  /* ------------------------------------------------------------- utilities */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sstep(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function ease(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function damp(k, dt) { return 1 - Math.exp(-k * dt); }
  function n(v) { return Math.round(v * 100) / 100; }
  var D2R = Math.PI / 180;
  function hex2rgb(h) { var v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }
  function rgb2hex(c) { return '#' + ((1 << 24) | (Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2])).toString(16).slice(1); }
  function mix(a, b, t) { if (a === b) return a; var x = hex2rgb(a), y = hex2rgb(b); return rgb2hex([lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)]); }
  function shade(h, k) { return mix(h, k < 0 ? '#000000' : '#ffffff', Math.abs(k)); }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function el(tag, attrs, parent) { var e = doc.createElementNS(NS, tag); if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function calmNow() { return !!(mqReduce.matches || root.classList.contains('calm')); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* --------------------------------------------------------------- palette */
  var C = {
    navy: '#101D35', navyM: '#1D2C4D', navyL: '#2C3F66', emerald: '#176B50', emL: '#22875F', emD: '#0F4C39',
    gold: '#C8A45D', goldL: '#E4C887', goldD: '#9A7A3A', ivory: '#FAF9F5', ivoryD: '#E6E0D1', ivoryDD: '#CFC6B2',
    red: '#E50914', blue: '#1515D9', wood: '#9A6A43', woodD: '#74492B', woodL: '#B98559',
    stone: '#D8CFBD', stoneD: '#B9AD96', stoneL: '#EAE3D5', grass: '#6FA45A', grassD: '#4F8443', grassL: '#8DBB6C',
    soil: '#7A5537', soilD: '#5E3F28', water: '#6BB7D3', waterD: '#3F8FB4', leaf: '#3F7D4E', leafD: '#2D5F3C', leafL: '#5C9A5E'
  };

  /* Sky palettes per segment type: [top, horizon] */
  var SKY = {
    gate: ['#33406B', '#F3B98F'], campus: ['#6EA6D6', '#E3EEF2'], classroom: ['#77AEDA', '#EAF1F0'],
    day: ['#4F98D6', '#E6F1F6'], garden: ['#86BBB0', '#F0F2E2'], field: ['#4C97D8', '#DDF0F7'],
    podium: ['#D99A55', '#FBE5BD'], courtyard: ['#8AA8CE', '#F5E4CF'], stage: ['#43457A', '#EBA283'],
    office: ['#9DB4D6', '#F6E8D3'], arch: ['#F2CB7E', '#FFF7E4'], generic: ['#7FB0D8', '#EEF2EA']
  };
  var SCENE = {
    gate: 'The School Gate', campus: 'Campus', classroom: 'Classroom', day: 'A Day at Rightway', garden: 'Values Garden',
    field: 'The Peak', podium: 'Winners’ Podium', courtyard: 'Parents’ Courtyard', stage: 'Events Stage',
    office: 'Admissions Office', arch: 'Graduation', generic: 'The Path'
  };
  var DEFAULT_ACTIONS = {
    classroom: ['read'], field: ['silambam', 'karate', 'gymnastics', 'arts', 'badminton', 'volleyball'],
    podium: ['trophy'], arch: ['cap']
  };
  var LIFT = { trophy: 0.25, cap: 0.3, wave: 0.22, gymnastics: 0.22, badminton: 0.25, volleyball: 0.3 };
  var CLASSES = ['LKG', 'UKG', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  function classLabel(i) { return i < 2 ? CLASSES[i] : 'Class ' + CLASSES[i]; }
  function ageOf(i, grad) { return grad ? 'graduate' : i < 2 ? 'lkg' : i < 6 ? 'primary' : i < 9 ? 'middle' : 'secondary'; }

  /* ===================================================== CHARACTER PARAMS
     Proportions are keyed to class index (0..11) and interpolated, so the
     child grows a little at every flag and changes outfit at stage borders. */
  var DIMS = [ // [classIdx, headR, torso, thigh, shin, upperArm, foreArm, bodyW, legW, armW, footL, neck, belly, jaw]
    [0, 11.6, 19.5, 12.5, 12.0, 10.6, 9.6, 17.5, 8.2, 6.6, 9.0, 2.6, 1.0, 0.0],
    [3, 12.0, 24.0, 16.5, 16.0, 13.2, 12.0, 18.0, 8.4, 6.6, 10.4, 3.4, 0.55, 0.3],
    [6, 12.4, 28.5, 20.5, 20.0, 15.8, 14.6, 18.8, 8.8, 6.8, 11.8, 4.6, 0.25, 0.6],
    [11, 12.9, 33.0, 24.0, 23.5, 18.4, 17.0, 20.0, 9.4, 7.2, 13.2, 5.8, 0.1, 1.0]
  ];
  function dimsAt(ci) {
    for (var i = 0; i < DIMS.length - 1; i++) {
      var a = DIMS[i], b = DIMS[i + 1];
      if (ci <= b[0]) { var t = clamp((ci - a[0]) / (b[0] - a[0]), 0, 1); return a.map(function (v, k) { return lerp(v, b[k], t); }); }
    }
    return DIMS[DIMS.length - 1].slice();
  }
  var NUMKEYS = ['headR', 'torso', 'th', 'sh', 'ua', 'fa', 'w', 'legW', 'armW', 'foot', 'neck', 'belly', 'jaw',
    'sleeveUp', 'sleeveFore', 'shorts', 'shinFab', 'sock', 'waist', 'kurta', 'kurtaLen', 'pina', 'gown', 'tie', 'bp', 'bpSize',
    'hijab', 'hair', 'drape', 'cap', 'collarEm'];
  var COLKEYS = ['shirt', 'shirtD', 'fab', 'fabD', 'legFab', 'legFabD', 'skin', 'skinD', 'skinL', 'hij', 'hijD'];

  function makeParams(avatar, ci, grad) {
    var d = dimsAt(ci), girl = avatar === 'girl';
    var stage = ageOf(ci, grad);
    var P = {
      headR: d[1], torso: d[2], th: d[3], sh: d[4], ua: d[5], fa: d[6], w: d[7], legW: d[8], armW: d[9], foot: d[10], neck: d[11], belly: d[12], jaw: d[13],
      skin: '#9C6545', skinD: '#7C4D32', skinL: '#B47A57',
      shirt: '#F8F7F2', shirtD: '#DCD7CA', fab: C.navyM, fabD: C.navy, legFab: C.navyM, legFabD: C.navy,
      sleeveUp: 0.62, sleeveFore: 0, shorts: 1, shinFab: 1, sock: 0.32, waist: 1, kurta: 0, kurtaLen: 0, pina: 0, gown: 0, tie: 0,
      bp: 1, bpSize: 1, hijab: 0, hair: 1, drape: 0, cap: 0, collarEm: 1, hij: '#F7F5EE', hijD: '#DCD6C8'
    };
    if (girl) {
      P.hair = 0; P.hijab = 1; P.sleeveUp = 1; P.shirt = '#F3EFE5'; P.shirtD = '#D6CFBF'; P.hij = '#FCFBF8'; P.hijD = '#E1DCD1';
      if (stage === 'middle' || stage === 'secondary') { P.hij = C.navyM; P.hijD = C.navy; } P.sleeveFore = 0.94; P.waist = 0; P.drape = 0.9 + (ci / 11) * 0.5;
      if (stage === 'lkg') { P.pina = 1; P.kurtaLen = 0.95; P.legFab = '#EDEBE3'; P.legFabD = '#CFCABD'; P.shinFab = 1; }
      else { P.kurta = 1; P.kurtaLen = stage === 'primary' ? 0.62 : stage === 'middle' ? 0.8 : 0.98; }
    } else {
      if (stage === 'lkg') { P.shorts = 0.72; P.shinFab = 0; P.sock = 0.58; }
      if (stage === 'secondary' || stage === 'graduate') P.tie = 1;
      if (stage === 'middle' || stage === 'secondary') P.sleeveUp = 0.66;
    }
    if (stage === 'lkg') P.bpSize = 0.82;
    if (stage === 'graduate') { P.gown = 1; P.bp = 0; P.cap = 1; }
    P.stage = stage;
    return P;
  }
  function mixParams(A, B, t) {
    var P = {}, i;
    for (i = 0; i < NUMKEYS.length; i++) P[NUMKEYS[i]] = lerp(A[NUMKEYS[i]], B[NUMKEYS[i]], t);
    for (i = 0; i < COLKEYS.length; i++) P[COLKEYS[i]] = mix(A[COLKEYS[i]], B[COLKEYS[i]], t);
    P.stage = t < 0.5 ? A.stage : B.stage;
    return P;
  }
  function hipH(P) { return P.th + P.sh + P.foot * 0.3; }
  function bodyH(P) { return hipH(P) + P.torso + P.neck + P.headR * 1.95; }

  /* ===================================================== SHAPE GENERATORS */
  // tapered capsule along +y from 0..len; optional sub-range s0..s1 (fractions)
  function capsule(len, w0, w1, s0, s1, pad, roundTop, roundBot) {
    s0 = s0 || 0; s1 = s1 === undefined ? 1 : s1; pad = pad || 0;
    var y0 = len * s0, y1 = len * s1;
    var a = (lerp(w0, w1, s0) / 2) + pad, b = (lerp(w0, w1, s1) / 2) + pad;
    if (y1 - y0 < 0.05) return 'M0 0';
    var d = 'M' + n(-a) + ' ' + n(y0);
    d += roundTop !== false ? ' A' + n(a) + ' ' + n(a) + ' 0 0 1 ' + n(a) + ' ' + n(y0) : ' L' + n(a) + ' ' + n(y0);
    d += ' L' + n(b) + ' ' + n(y1);
    d += roundBot !== false ? ' A' + n(b) + ' ' + n(b) + ' 0 0 1 ' + n(-b) + ' ' + n(y1) : ' L' + n(-b) + ' ' + n(y1 + pad * 0.6);
    return d + 'Z';
  }
  function P2(x, y) { return n(x) + ' ' + n(y); }

  /* ============================================================ THE RIG */
  var R = {};      // element refs
  function buildRig(svgWorld) {
    var g = el('g', { 'class': 'rwj-char' }, svgWorld);
    R.char = g;
    // ---- far side (behind)
    R.farLeg = limbLeg(g, 'far');
    R.torsoBack = el('g', {}, g);
    R.farArm = limbArm(R.torsoBack, 'far');
    R.bp = el('g', {}, R.torsoBack);
    R.bpBody = el('path', {}, R.bp); R.bpSide = el('path', {}, R.bp); R.bpFlap = el('path', {}, R.bp);
    R.bpZip = el('circle', { fill: C.gold }, R.bp); R.bpLoop = el('path', { fill: C.emD }, R.bp);
    // ---- near leg
    R.nearLeg = limbLeg(g, 'near');
    // ---- torso (front)
    R.torso = el('g', {}, g);
    R.breath = el('g', { 'class': 'rwj-breath' }, R.torso);
    var B = R.breath;
    R.gownBack = el('path', { fill: C.navy }, B);
    R.kurtaSkirt = el('path', {}, B); R.kurtaSide = el('path', {}, B); R.kurtaHem = el('path', { fill: C.emerald }, B);
    R.pinaSkirt = el('path', { fill: C.navyM }, B);
    R.body = el('path', {}, B); R.bodyShade = el('path', {}, B);
    R.waistband = el('path', {}, B); R.belt = el('path', { fill: '#1A1A22' }, B);
    R.pinaBib = el('path', { fill: C.navyM }, B);
    R.gown = el('path', { fill: C.navyM }, B); R.gownTrim = el('path', { fill: C.gold }, B); R.stole = el('path', { fill: C.emerald }, B); R.stoleEnd = el('path', { fill: C.gold }, B);
    R.collar = el('path', {}, B); R.kurtaPlk = el('path', { fill: C.emerald }, B); R.tie = el('path', { fill: C.emerald }, B); R.tieStripe = el('path', { fill: C.gold }, B);
    R.badge = el('circle', { fill: C.gold }, B); R.badgeIn = el('circle', { fill: C.navy }, B);
    R.strap = el('path', { fill: C.emD }, B);
    R.drape = el('path', {}, B); R.drapeShade = el('path', {}, B);
    R.neck = el('path', {}, B);
    // head
    R.head = el('g', {}, B);
    R.hood = el('path', {}, R.head);
    R.hoodBack = el('path', {}, R.head);
    R.face = el('path', {}, R.head);
    R.ear = el('ellipse', {}, R.head); R.earIn = el('ellipse', {}, R.head);
    R.hair = el('path', { fill: '#1D1715' }, R.head); R.hairHi = el('path', { fill: '#3B2E29' }, R.head);
    R.hoodFront = el('path', {}, R.head); R.hoodRim = el('path', {}, R.head); R.pin = el('circle', { fill: C.emerald }, R.head);
    R.blush = el('ellipse', { fill: '#D0705A', opacity: '0.32' }, R.head);
    R.brow = el('path', { fill: '#1D1715' }, R.head);
    R.eyeG = el('g', { 'class': 'rwj-eye' }, R.head);
    R.eye = el('ellipse', { fill: '#1B1311' }, R.eyeG); R.eyeHi = el('circle', { fill: '#FFFFFF' }, R.eyeG);
    R.mouth = el('path', { fill: '#5B2A22' }, R.head);
    R.capG = el('g', {}, R.head);
    R.capSkull = el('path', { fill: C.navy }, R.capG); R.capBoard = el('path', { fill: C.navyM }, R.capG);
    R.capTassel = el('path', { fill: C.gold }, R.capG); R.capBtn = el('circle', { fill: C.gold }, R.capG);
    // near arm (on top)
    R.nearArm = limbArm(B, 'near');
    // props in hands
    R.props = {};
    buildProps();
    // free props (relative to char root)
    R.flyCap = el('g', { opacity: 0 }, g);
    el('path', { d: 'M-16 -3 L0 -9 L16 -3 L0 3Z', fill: C.navyM }, R.flyCap);
    el('path', { d: 'M-8 -1 L8 -1 L7 6 L-7 6Z', fill: C.navy }, R.flyCap);
    el('path', { d: 'M0 -3 L13 2 L13 12 L11 12 L11 3Z', fill: C.gold }, R.flyCap);
    R.ball = el('g', { opacity: 0 }, g);
    el('circle', { r: 7.5, fill: '#F4F1E6' }, R.ball);
    el('path', { d: 'M-7 -2 Q0 -8 7 -2 Q0 -4 -7 -2Z', fill: C.blue, opacity: '0.85' }, R.ball);
    el('path', { d: 'M-6 3 Q0 8 6 3 Q0 5.5 -6 3Z', fill: C.gold }, R.ball);
    R.spark = el('g', { opacity: 0 }, g);
    R.sparks = [];
    for (var i = 0; i < 9; i++) R.sparks.push(el('path', { d: 'M0 -5 Q0.9 -0.9 5 0 Q0.9 0.9 0 5 Q-0.9 0.9 -5 0 Q-0.9 -0.9 0 -5Z', fill: i % 3 ? C.goldL : '#FFFFFF' }, R.spark));
  }
  function limbLeg(parent, side) {
    var L = { side: side };
    L.thigh = el('g', {}, parent);
    L.thSkin = el('path', {}, L.thigh); L.thFab = el('path', {}, L.thigh);
    L.knee = el('g', {}, L.thigh);
    L.shSkin = el('path', {}, L.knee); L.sock = el('path', {}, L.knee); L.shFab = el('path', {}, L.knee);
    L.ankle = el('g', {}, L.knee);
    L.shoe = el('path', {}, L.ankle); L.sole = el('path', {}, L.ankle); L.shoeHi = el('path', {}, L.ankle);
    return L;
  }
  function limbArm(parent, side) {
    var A = { side: side };
    A.g = el('g', {}, parent);
    A.upShadow = el('path', { fill: '#0b1426', opacity: side === 'near' ? 0.13 : 0, transform: 'translate(-1.4 0.8)' }, A.g);
    A.upSkin = el('path', {}, A.g); A.upSleeve = el('path', {}, A.g); A.upGown = el('path', { fill: C.navyM }, A.g);
    A.elbow = el('g', {}, A.g);
    A.foShadow = el('path', { fill: '#0b1426', opacity: side === 'near' ? 0.13 : 0, transform: 'translate(-1.4 0.8)' }, A.elbow);
    A.foSkin = el('path', {}, A.elbow); A.foSleeve = el('path', {}, A.elbow); A.cuff = el('path', { fill: C.emerald }, A.elbow); A.foGown = el('path', { fill: C.navyM }, A.elbow);
    A.hand = el('g', {}, A.elbow);
    A.palm = el('path', {}, A.hand); A.thumb = el('ellipse', {}, A.hand);
    A.prop = el('g', {}, A.hand);
    return A;
  }
  function buildProps() {
    var h = R.nearArm.prop, f = R.farArm.prop, p = R.props;
    // book (open, held up)
    p.book = el('g', { opacity: 0 }, h);
    el('path', { d: 'M-2 2 L14 -6 L16 -4 L1 5Z', fill: C.emerald }, p.book);
    el('path', { d: 'M0 0 Q8 -9 18 -7 L17 -4 Q9 -6 1 3Z', fill: '#FFFDF6' }, p.book);
    el('path', { d: 'M0 0 Q-6 -10 -15 -10 L-15 -7 Q-7 -7 1 3Z', fill: '#F1EBDC' }, p.book);
    el('path', { d: 'M4 -4 L13 -6.5 M4 -1.6 L12 -3.8', stroke: '#B9B09A', 'stroke-width': '0.7', fill: 'none' }, p.book);
    // silambam staff (spins)
    p.staff = el('g', { opacity: 0 }, h);
    R.staffSpin = el('g', {}, p.staff);
    el('rect', { x: -1.6, y: -62, width: 3.2, height: 124, rx: 1.6, fill: C.woodL }, R.staffSpin);
    el('rect', { x: -1.8, y: -62, width: 3.6, height: 9, rx: 1.6, fill: C.red }, R.staffSpin);
    el('rect', { x: -1.8, y: 53, width: 3.6, height: 9, rx: 1.6, fill: C.red }, R.staffSpin);
    el('path', { d: 'M-40 -40 A57 57 0 0 1 40 -40', stroke: '#FFFFFF', 'stroke-opacity': '0.45', 'stroke-width': '2', fill: 'none', 'stroke-linecap': 'round' }, R.staffSpin);
    el('path', { d: 'M40 40 A57 57 0 0 1 -40 40', stroke: '#FFFFFF', 'stroke-opacity': '0.45', 'stroke-width': '2', fill: 'none', 'stroke-linecap': 'round' }, R.staffSpin);
    // badminton racket
    p.racket = el('g', { opacity: 0 }, h);
    el('rect', { x: -1.2, y: -4, width: 2.4, height: 16, rx: 1, fill: C.navy }, p.racket);
    el('rect', { x: -0.7, y: -20, width: 1.4, height: 17, fill: '#9AA3B5' }, p.racket);
    el('ellipse', { cx: 0, cy: -30, rx: 8, ry: 11, fill: 'none', stroke: C.red, 'stroke-width': '2.2' }, p.racket);
    el('ellipse', { cx: 0, cy: -30, rx: 6.5, ry: 9.5, fill: '#FFFFFF', opacity: '0.35' }, p.racket);
    // paint brush
    p.brush = el('g', { opacity: 0 }, h);
    el('rect', { x: -1, y: -18, width: 2, height: 22, rx: 1, fill: C.woodD }, p.brush);
    el('path', { d: 'M-1.6 -18 L1.6 -18 L0.8 -25 L-0.8 -25Z', fill: C.red }, p.brush);
    // trophy (overhead)
    p.trophy = el('g', { opacity: 0 }, h);
    el('path', { d: 'M-12 -30 L12 -30 Q12 -12 0 -9 Q-12 -12 -12 -30Z', fill: C.gold }, p.trophy);
    el('path', { d: 'M-12 -28 Q-19 -26 -15 -18 Q-12 -15 -9 -15', stroke: C.goldD, 'stroke-width': '2.2', fill: 'none' }, p.trophy);
    el('path', { d: 'M12 -28 Q19 -26 15 -18 Q12 -15 9 -15', stroke: C.goldD, 'stroke-width': '2.2', fill: 'none' }, p.trophy);
    el('rect', { x: -2.2, y: -10, width: 4.4, height: 6, fill: C.goldD }, p.trophy);
    el('rect', { x: -7, y: -4, width: 14, height: 5, rx: 1.4, fill: C.navy }, p.trophy);
    el('path', { d: 'M-6 -27 Q-6 -16 -1 -12 Q-8 -14 -8 -27Z', fill: '#FFF3C9', opacity: '0.7' }, p.trophy);
    // palette in far hand
    p.palette = el('g', { opacity: 0 }, f);
    el('ellipse', { cx: 3, cy: 1, rx: 10, ry: 6, fill: '#E8D6B5' }, p.palette);
    el('circle', { cx: 0, cy: -1, r: 1.8, fill: C.red }, p.palette);
    el('circle', { cx: 5, cy: -2, r: 1.8, fill: C.blue }, p.palette);
    el('circle', { cx: 8, cy: 2, r: 1.8, fill: C.gold }, p.palette);
    el('circle', { cx: 3, cy: 3, r: 1.8, fill: C.emerald }, p.palette);
  }

  /* Rebuild every shape for a parameter set (called on age/avatar morph only) */
  function A(e, attrs) { for (var k in attrs) e.setAttribute(k, attrs[k]); }
  function rebuild(P) {
    var T = P.torso, w = P.w, r = P.headR, th = P.th, sh = P.sh;
    var farK = -0.16;
    // ---- legs
    [R.farLeg, R.nearLeg].forEach(function (L) {
      var far = L.side === 'far';
      var sk = far ? shade(P.skin, farK) : P.skin, fb = far ? shade(P.legFab, farK) : P.legFab;
      var tfb = far ? shade(P.fab, farK) : P.fab;
      var lw = P.legW;
      A(L.thSkin, { d: capsule(th, lw, lw * 0.8), fill: sk });
      // thigh fabric: shorts (fab) or trousers/salwar (legFab when girl)
      var thighCol = P.waist > 0.5 ? tfb : fb;
      A(L.thFab, { d: capsule(th, lw, lw * 0.8, 0, P.shorts, 0.9, true, P.shorts > 0.95), fill: thighCol });
      L.knee.setAttribute('data-len', th);
      A(L.shSkin, { d: capsule(sh, lw * 0.78, lw * 0.58), fill: sk });
      A(L.sock, { d: capsule(sh, lw * 0.78, lw * 0.58, 1 - P.sock, 1, 0.3, false, false), fill: far ? '#D9D5CA' : '#F3F1EA' });
      A(L.shFab, { d: capsule(sh, lw * 0.8, lw * (0.62 + 0.12 * P.kurta), 0, P.shinFab * 0.97, 0.9, true, false), fill: P.waist > 0.5 ? tfb : fb });
      var f = P.foot;
      A(L.shoe, { d: 'M' + P2(-0.3 * f, -0.18 * f) + ' C' + P2(-0.05 * f, -0.3 * f) + ' ' + P2(0.3 * f, -0.12 * f) + ' ' + P2(0.58 * f, -0.02 * f) +
        ' C' + P2(0.96 * f, 0.04 * f) + ' ' + P2(1.02 * f, 0.3 * f) + ' ' + P2(0.88 * f, 0.31 * f) + ' L' + P2(-0.3 * f, 0.31 * f) +
        ' C' + P2(-0.4 * f, 0.31 * f) + ' ' + P2(-0.42 * f, -0.06 * f) + ' ' + P2(-0.3 * f, -0.18 * f) + 'Z', fill: far ? '#15151B' : '#22222C' });
      A(L.sole, { d: 'M' + P2(-0.36 * f, 0.22 * f) + ' L' + P2(0.95 * f, 0.22 * f) + ' Q' + P2(0.96 * f, 0.32 * f) + ' ' + P2(0.86 * f, 0.33 * f) + ' L' + P2(-0.32 * f, 0.33 * f) + ' Q' + P2(-0.4 * f, 0.3 * f) + ' ' + P2(-0.36 * f, 0.22 * f) + 'Z', fill: far ? '#0B0B0F' : '#101016' });
      A(L.shoeHi, { d: 'M' + P2(0.3 * f, -0.05 * f) + ' Q' + P2(0.62 * f, -0.02 * f) + ' ' + P2(0.78 * f, 0.08 * f) + ' Q' + P2(0.55 * f, 0.03 * f) + ' ' + P2(0.3 * f, -0.05 * f) + 'Z', fill: '#FFFFFF', opacity: far ? 0.08 : 0.22 });
      L.ankle.setAttribute('data-len', sh);
    });
    // ---- torso
    var bl = P.belly;
    var bodyD = 'M' + P2(-0.47 * w, 0.14 * T) + ' C' + P2(-0.56 * w, -0.3 * T) + ' ' + P2(-0.6 * w, -0.74 * T) + ' ' + P2(-0.44 * w, -0.97 * T) +
      ' C' + P2(-0.3 * w, -1.07 * T) + ' ' + P2(0.24 * w, -1.08 * T) + ' ' + P2(0.4 * w, -0.96 * T) +
      ' C' + P2(0.6 * w, -0.8 * T) + ' ' + P2((0.6 + 0.08 * bl) * w, -0.45 * T) + ' ' + P2((0.52 + 0.1 * bl) * w, -0.22 * T) +
      ' C' + P2((0.48 + 0.06 * bl) * w, -0.02 * T) + ' ' + P2(0.5 * w, 0.1 * T) + ' ' + P2(0.44 * w, 0.15 * T) + 'Z';
    A(R.body, { d: bodyD, fill: P.shirt });
    A(R.bodyShade, { d: 'M' + P2(-0.47 * w, 0.14 * T) + ' C' + P2(-0.56 * w, -0.3 * T) + ' ' + P2(-0.6 * w, -0.74 * T) + ' ' + P2(-0.44 * w, -0.97 * T) +
      ' C' + P2(-0.38 * w, -1.01 * T) + ' ' + P2(-0.3 * w, -1.03 * T) + ' ' + P2(-0.22 * w, -1.04 * T) + ' C' + P2(-0.36 * w, -0.7 * T) + ' ' + P2(-0.3 * w, -0.2 * T) + ' ' + P2(-0.18 * w, 0.15 * T) + 'Z', fill: P.shirtD });
    A(R.waistband, { d: 'M' + P2(-0.52 * w, -0.12 * T) + ' L' + P2((0.5 + 0.06 * bl) * w, -0.12 * T) + ' Q' + P2(0.56 * w, 0.06 * T) + ' ' + P2(0.46 * w, 0.2 * T) + ' L' + P2(-0.5 * w, 0.2 * T) + ' Q' + P2(-0.58 * w, 0.04 * T) + ' ' + P2(-0.52 * w, -0.12 * T) + 'Z', fill: P.fab, opacity: n(P.waist) });
    A(R.belt, { d: 'M' + P2(-0.53 * w, -0.12 * T) + ' L' + P2((0.5 + 0.06 * bl) * w, -0.12 * T) + ' L' + P2((0.51 + 0.06 * bl) * w, -0.04 * T) + ' L' + P2(-0.55 * w, -0.04 * T) + 'Z', opacity: n(P.waist * (1 - P.belly * 0.6)) });
    // kurta (girl) / pinafore skirt
    var K = P.kurtaLen * th, fl = 0.08 * w + K * 0.12;
    var kurtaD = 'M' + P2(-0.5 * w, -0.4 * T) + ' C' + P2(-0.56 * w, 0) + ' ' + P2(-0.58 * w - fl, K * 0.6) + ' ' + P2(-0.6 * w - fl, K) +
      ' Q' + P2(0, K + 2.2) + ' ' + P2(0.62 * w + fl, K) + ' C' + P2(0.6 * w + fl * 0.6, K * 0.5) + ' ' + P2(0.55 * w, 0) + ' ' + P2(0.52 * w, -0.3 * T) + 'Z';
    A(R.kurtaSkirt, { d: kurtaD, fill: P.shirt, opacity: n(P.kurta) });
    A(R.kurtaPlk, { d: 'M' + P2(0.5 * w, -0.86 * T) + ' C' + P2(0.6 * w, -0.5 * T) + ' ' + P2(0.56 * w, -0.1 * T) + ' ' + P2(0.5 * w, 0.05 * T) + ' L' + P2(0.44 * w, 0.05 * T) + ' C' + P2(0.5 * w, -0.1 * T) + ' ' + P2(0.53 * w, -0.5 * T) + ' ' + P2(0.44 * w, -0.86 * T) + 'Z', opacity: n(P.kurta) });
    A(R.kurtaSide, { d: 'M' + P2(-0.56 * w, 0.1 * T) + ' C' + P2(-0.58 * w - fl, K * 0.6) + ' ' + P2(-0.6 * w - fl, K * 0.9) + ' ' + P2(-0.6 * w - fl, K) + ' L' + P2(-0.3 * w, K + 1) + ' C' + P2(-0.32 * w, K * 0.5) + ' ' + P2(-0.36 * w, 0.2 * T) + ' ' + P2(-0.4 * w, 0.1 * T) + 'Z', fill: P.shirtD, opacity: n(P.kurta * 0.8) });
    A(R.kurtaHem, { d: 'M' + P2(-0.6 * w - fl, K - 2.2) + ' Q' + P2(0, K) + ' ' + P2(0.62 * w + fl, K - 2.2) + ' L' + P2(0.62 * w + fl, K) + ' Q' + P2(0, K + 2.2) + ' ' + P2(-0.6 * w - fl, K) + 'Z', opacity: n(P.kurta) });
    var PK = 0.95 * th, pf = 0.18 * w + 2;
    A(R.pinaSkirt, { d: 'M' + P2(-0.52 * w, -0.25 * T) + ' C' + P2(-0.6 * w, 0.1 * T) + ' ' + P2(-0.6 * w - pf, PK * 0.6) + ' ' + P2(-0.64 * w - pf, PK) + ' Q' + P2(0, PK + 3) + ' ' + P2(0.66 * w + pf, PK) + ' C' + P2(0.62 * w + pf, PK * 0.5) + ' ' + P2((0.56 + 0.08 * bl) * w, 0) + ' ' + P2((0.52 + 0.08 * bl) * w, -0.25 * T) + 'Z', opacity: n(P.pina) });
    A(R.pinaBib, { d: 'M' + P2(-0.1 * w, -0.66 * T) + ' L' + P2(0.56 * w, -0.66 * T) + ' C' + P2((0.6 + 0.08 * bl) * w, -0.45 * T) + ' ' + P2((0.56 + 0.08 * bl) * w, -0.3 * T) + ' ' + P2((0.52 + 0.08 * bl) * w, -0.2 * T) + ' L' + P2(-0.52 * w, -0.2 * T) + ' C' + P2(-0.58 * w, -0.45 * T) + ' ' + P2(-0.5 * w, -0.66 * T) + ' ' + P2(-0.36 * w, -0.66 * T) + ' L' + P2(-0.3 * w, -1.0 * T) + ' L' + P2(-0.16 * w, -1.02 * T) + 'Z', opacity: n(P.pina) });
    // gown
    var G = th + sh * 0.62, gf = 0.35 * w;
    A(R.gownBack, { d: 'M' + P2(-0.5 * w, -0.95 * T) + ' C' + P2(-0.75 * w, -0.2 * T) + ' ' + P2(-0.7 * w - gf, G * 0.5) + ' ' + P2(-0.72 * w - gf, G) + ' L' + P2(0.2 * w, G) + ' L' + P2(0, -0.9 * T) + 'Z', opacity: n(P.gown), fill: C.navy });
    A(R.gown, { d: 'M' + P2(-0.46 * w, -1.0 * T) + ' C' + P2(-0.62 * w, -0.3 * T) + ' ' + P2(-0.62 * w - gf * 0.8, G * 0.5) + ' ' + P2(-0.66 * w - gf, G) + ' Q' + P2(0, G + 3) + ' ' + P2(0.7 * w + gf, G) + ' C' + P2(0.66 * w + gf * 0.5, G * 0.4) + ' ' + P2(0.62 * w, -0.4 * T) + ' ' + P2(0.42 * w, -0.98 * T) + 'Z', opacity: n(P.gown) });
    A(R.gownTrim, { d: 'M' + P2(0.42 * w, -0.98 * T) + ' C' + P2(0.62 * w, -0.4 * T) + ' ' + P2(0.66 * w + gf * 0.5, G * 0.4) + ' ' + P2(0.7 * w + gf, G) + ' L' + P2(0.62 * w + gf, G + 0.4) + ' C' + P2(0.56 * w + gf * 0.5, G * 0.4) + ' ' + P2(0.52 * w, -0.4 * T) + ' ' + P2(0.34 * w, -0.98 * T) + 'Z', opacity: n(P.gown) });
    A(R.stole, { d: 'M' + P2(0.05 * w, -1.03 * T) + ' L' + P2(0.38 * w, -0.98 * T) + ' L' + P2(0.58 * w, 0.2 * T) + ' L' + P2(0.34 * w, 0.24 * T) + 'Z', opacity: n(P.gown) });
    A(R.stoleEnd, { d: 'M' + P2(0.34 * w, 0.24 * T) + ' L' + P2(0.58 * w, 0.2 * T) + ' L' + P2(0.6 * w, 0.32 * T) + ' L' + P2(0.36 * w, 0.36 * T) + 'Z', opacity: n(P.gown) });
    // collar / tie / badge / strap
    A(R.collar, { d: 'M' + P2(0.02 * w, -1.06 * T) + ' L' + P2(0.44 * w, -0.98 * T) + ' L' + P2(0.34 * w, -0.84 * T) + ' L' + P2(0.18 * w, -0.94 * T) + 'Z', fill: P.collarEm > 0.5 ? C.emerald : P.shirtD });
    A(R.tie, { d: 'M' + P2(0.4 * w, -0.96 * T) + ' L' + P2(0.5 * w, -0.94 * T) + ' L' + P2(0.62 * w, -0.42 * T) + ' L' + P2(0.55 * w, -0.34 * T) + ' L' + P2(0.48 * w, -0.44 * T) + 'Z', opacity: n(P.tie * (1 - P.gown)) });
    A(R.tieStripe, { d: 'M' + P2(0.46 * w, -0.74 * T) + ' L' + P2(0.56 * w, -0.78 * T) + ' L' + P2(0.58 * w, -0.72 * T) + ' L' + P2(0.48 * w, -0.68 * T) + 'Z', opacity: n(P.tie * (1 - P.gown)) });
    A(R.badge, { cx: n(0.22 * w), cy: n(-0.66 * T), r: n(0.1 * w), opacity: n(1 - P.gown) });
    A(R.badgeIn, { cx: n(0.22 * w), cy: n(-0.66 * T), r: n(0.045 * w), opacity: n(1 - P.gown) });
    A(R.strap, { d: 'M' + P2(-0.18 * w, -1.04 * T) + ' C' + P2(0.12 * w, -1.0 * T) + ' ' + P2(0.12 * w, -0.7 * T) + ' ' + P2(0.0 * w, -0.4 * T) + ' L' + P2(-0.12 * w, -0.42 * T) + ' C' + P2(-0.02 * w, -0.7 * T) + ' ' + P2(-0.04 * w, -0.92 * T) + ' ' + P2(-0.26 * w, -0.98 * T) + 'Z', opacity: n(P.bp * (1 - P.drape * 0.6)) });
    // backpack
    var bs = P.bpSize, bpD = 0.6 * w * bs, bpTop = -0.98 * T, bpBot = lerp(-0.98 * T, -0.18 * T, 0.75 + 0.25 * bs);
    var bx = -0.46 * w;
    A(R.bpBody, { d: 'M' + P2(bx, bpTop) + ' L' + P2(bx - bpD + 4, bpTop) + ' Q' + P2(bx - bpD, bpTop) + ' ' + P2(bx - bpD, bpTop + 5) + ' L' + P2(bx - bpD - 1, bpBot - 4) + ' Q' + P2(bx - bpD - 1, bpBot) + ' ' + P2(bx - bpD + 4, bpBot) + ' L' + P2(bx + 2, bpBot) + 'Z', fill: C.emerald, opacity: n(P.bp) });
    A(R.bpSide, { d: 'M' + P2(bx - bpD - 1.5, bpBot - (bpBot - bpTop) * 0.42) + ' L' + P2(bx - bpD * 0.4, bpBot - (bpBot - bpTop) * 0.42) + ' L' + P2(bx - bpD * 0.4, bpBot - 1) + ' L' + P2(bx - bpD + 3, bpBot - 1) + ' Q' + P2(bx - bpD - 2.5, bpBot - 2) + ' ' + P2(bx - bpD - 1.5, bpBot - (bpBot - bpTop) * 0.42) + 'Z', fill: C.emD, opacity: n(P.bp) });
    A(R.bpFlap, { d: 'M' + P2(bx, bpTop) + ' L' + P2(bx - bpD + 4, bpTop) + ' Q' + P2(bx - bpD, bpTop) + ' ' + P2(bx - bpD, bpTop + 5) + ' L' + P2(bx - bpD + 1, bpTop + (bpBot - bpTop) * 0.34) + ' Q' + P2(bx - bpD * 0.5, bpTop + (bpBot - bpTop) * 0.4) + ' ' + P2(bx, bpTop + (bpBot - bpTop) * 0.3) + 'Z', fill: C.emL, opacity: n(P.bp) });
    A(R.bpZip, { cx: n(bx - bpD * 0.5), cy: n(bpTop + (bpBot - bpTop) * 0.37), r: n(1.3 * bs + 0.4), opacity: n(P.bp) });
    A(R.bpLoop, { d: 'M' + P2(bx - bpD * 0.7, bpTop + 1) + ' Q' + P2(bx - bpD * 0.5, bpTop - 6) + ' ' + P2(bx - bpD * 0.25, bpTop + 1) + ' L' + P2(bx - bpD * 0.32, bpTop + 1) + ' Q' + P2(bx - bpD * 0.5, bpTop - 3.4) + ' ' + P2(bx - bpD * 0.63, bpTop + 1) + 'Z', opacity: n(P.bp) });
    // hijab drape over shoulders
    var dr = P.drape, dl = -0.5 * T + (1 - Math.min(dr, 1.3)) * 0.3 * T;
    var hij = P.hij, hijD = P.hijD;
    A(R.drape, { d: 'M' + P2(-0.2 * w, -T - P.neck - 2) + ' C' + P2(-0.62 * w, -1.0 * T) + ' ' + P2(-0.66 * w, -0.86 * T) + ' ' + P2(-0.6 * w, dl - 0.05 * T) +
      ' Q' + P2(-0.1 * w, dl + 0.1 * T) + ' ' + P2(0.5 * w, dl) + ' C' + P2(0.64 * w, -0.7 * T) + ' ' + P2(0.6 * w, -0.92 * T) + ' ' + P2(0.36 * w, -T - P.neck) + 'Z', fill: hij, opacity: n(P.hijab) });
    A(R.drapeShade, { d: 'M' + P2(-0.62 * w, -0.86 * T) + ' C' + P2(-0.66 * w, -0.7 * T) + ' ' + P2(-0.64 * w, dl) + ' ' + P2(-0.6 * w, dl - 0.05 * T) + ' Q' + P2(-0.35 * w, dl + 0.05 * T) + ' ' + P2(-0.2 * w, dl + 0.04 * T) + ' C' + P2(-0.36 * w, -0.7 * T) + ' ' + P2(-0.4 * w, -0.86 * T) + ' ' + P2(-0.62 * w, -0.86 * T) + 'Z', fill: hijD, opacity: n(P.hijab) });
    // neck
    var nx = 0.06 * w, nw = Math.max(0.24 * w, r * 0.5);
    A(R.neck, { d: 'M' + P2(nx - nw / 2, -T + 2) + ' L' + P2(nx - nw / 2, -T - P.neck - 3) + ' L' + P2(nx + nw / 2, -T - P.neck - 3) + ' L' + P2(nx + nw / 2, -T + 2) + 'Z', fill: P.skinD });
    // head
    R.headX = nx + 0.05 * w; R.headY = -T - P.neck - r * 0.82;
    var j = P.jaw;
    A(R.face, { d: 'M' + P2(-0.92 * r, 0) + ' C' + P2(-0.92 * r, -0.62 * r) + ' ' + P2(-0.5 * r, -r) + ' ' + P2(0.05 * r, -r) +
      ' C' + P2(0.62 * r, -r) + ' ' + P2(0.98 * r, -0.62 * r) + ' ' + P2(0.98 * r, -0.14 * r) +
      ' C' + P2(1.02 * r, -0.02 * r) + ' ' + P2((1.1 + 0.04 * j) * r, 0.1 * r) + ' ' + P2((1.05 + 0.03 * j) * r, 0.2 * r) +
      ' C' + P2(1.02 * r, 0.25 * r) + ' ' + P2(0.98 * r, 0.26 * r) + ' ' + P2(0.96 * r, 0.3 * r) +
      ' C' + P2(0.98 * r, 0.52 * r) + ' ' + P2((0.8 + 0.06 * j) * r, (0.82 + 0.08 * j) * r) + ' ' + P2((0.42 + 0.06 * j) * r, (0.9 + 0.1 * j) * r) +
      ' C' + P2(0.0, (0.98 + 0.04 * j) * r) + ' ' + P2(-0.6 * r, 0.82 * r) + ' ' + P2(-0.82 * r, 0.5 * r) +
      ' C' + P2(-0.9 * r, 0.36 * r) + ' ' + P2(-0.92 * r, 0.2 * r) + ' ' + P2(-0.92 * r, 0) + 'Z', fill: P.skin });
    A(R.ear, { cx: n(-0.14 * r), cy: n(0.1 * r), rx: n(0.18 * r), ry: n(0.24 * r), fill: P.skinD, opacity: n(1 - P.hijab) });
    A(R.earIn, { cx: n(-0.12 * r), cy: n(0.1 * r), rx: n(0.08 * r), ry: n(0.13 * r), fill: shade(P.skinD, -0.18), opacity: n(1 - P.hijab) });
    A(R.blush, { cx: n(0.52 * r), cy: n(0.42 * r), rx: n(0.2 * r), ry: n(0.12 * r) });
    A(R.eye, { cx: n(0.6 * r), cy: n(-0.02 * r), rx: n(0.085 * r), ry: n(0.125 * r) });
    A(R.eyeHi, { cx: n(0.625 * r), cy: n(-0.07 * r), r: n(0.032 * r) });
    R.eyeG.style.transformOrigin = n(0.6 * r) + 'px ' + n(-0.02 * r) + 'px';
    A(R.brow, { d: 'M' + P2(0.44 * r, -0.24 * r) + ' Q' + P2(0.6 * r, -0.34 * r) + ' ' + P2(0.8 * r, -0.26 * r) + ' L' + P2(0.79 * r, -0.22 * r) + ' Q' + P2(0.6 * r, -0.29 * r) + ' ' + P2(0.45 * r, -0.2 * r) + 'Z' });
    A(R.mouth, { d: 'M' + P2(0.7 * r, 0.5 * r) + ' Q' + P2(0.82 * r, 0.62 * r) + ' ' + P2(0.93 * r, 0.5 * r) + ' Q' + P2(0.82 * r, 0.55 * r) + ' ' + P2(0.7 * r, 0.5 * r) + 'Z' });
    A(R.hair, { d: 'M' + P2(0.9 * r, -0.4 * r) + ' C' + P2(0.98 * r, -0.82 * r) + ' ' + P2(0.55 * r, -1.14 * r) + ' ' + P2(0.0, -1.12 * r) +
      ' C' + P2(-0.64 * r, -1.1 * r) + ' ' + P2(-1.04 * r, -0.7 * r) + ' ' + P2(-1.02 * r, -0.08 * r) +
      ' C' + P2(-1.0 * r, 0.25 * r) + ' ' + P2(-0.9 * r, 0.5 * r) + ' ' + P2(-0.68 * r, 0.64 * r) +
      ' C' + P2(-0.56 * r, 0.3 * r) + ' ' + P2(-0.42 * r, 0.02 * r) + ' ' + P2(-0.34 * r, -0.16 * r) +
      ' C' + P2(-0.16 * r, -0.36 * r) + ' ' + P2(0.12 * r, -0.5 * r) + ' ' + P2(0.34 * r, -0.56 * r) +
      ' C' + P2(0.52 * r, -0.5 * r) + ' ' + P2(0.72 * r, -0.4 * r) + ' ' + P2(0.9 * r, -0.4 * r) + 'Z', opacity: n(P.hair) });
    A(R.hairHi, { d: 'M' + P2(-0.5 * r, -0.86 * r) + ' Q' + P2(0.1 * r, -1.12 * r) + ' ' + P2(0.6 * r, -0.86 * r) + ' Q' + P2(0.1 * r, -1.0 * r) + ' ' + P2(-0.5 * r, -0.86 * r) + 'Z', opacity: n(P.hair) });
    // hijab hood
    A(R.hoodBack, { d: 'M' + P2(-0.3 * r, 0.8 * r) + ' C' + P2(-0.9 * r, 1.0 * r) + ' ' + P2(-1.2 * r, 1.5 * r) + ' ' + P2(-1.0 * r, 1.9 * r) + ' L' + P2(0.2 * r, 1.4 * r) + 'Z', fill: hijD, opacity: n(P.hijab) });
    A(R.hood, { d: 'M' + P2(0.7 * r, -0.74 * r) + ' C' + P2(0.34 * r, -1.3 * r) + ' ' + P2(-0.98 * r, -1.34 * r) + ' ' + P2(-1.16 * r, -0.2 * r) +
      ' C' + P2(-1.24 * r, 0.52 * r) + ' ' + P2(-0.84 * r, 1.2 * r) + ' ' + P2(-0.08 * r, 1.26 * r) +
      ' C' + P2(0.34 * r, 1.28 * r) + ' ' + P2(0.66 * r, 1.14 * r) + ' ' + P2(0.8 * r, 0.94 * r) + 'Z', fill: hij, opacity: n(P.hijab) });
    A(R.hoodFront, { d: 'M' + P2(0.7 * r, -0.74 * r) + ' C' + P2(0.34 * r, -1.3 * r) + ' ' + P2(-0.98 * r, -1.34 * r) + ' ' + P2(-1.16 * r, -0.2 * r) +
      ' C' + P2(-1.24 * r, 0.52 * r) + ' ' + P2(-0.84 * r, 1.2 * r) + ' ' + P2(-0.08 * r, 1.26 * r) +
      ' C' + P2(0.34 * r, 1.28 * r) + ' ' + P2(0.66 * r, 1.14 * r) + ' ' + P2(0.82 * r, 0.94 * r) +
      ' C' + P2(0.5 * r, 0.9 * r) + ' ' + P2(0.2 * r, 0.66 * r) + ' ' + P2(0.14 * r, 0.3 * r) +
      ' C' + P2(0.1 * r, -0.12 * r) + ' ' + P2(0.3 * r, -0.56 * r) + ' ' + P2(0.7 * r, -0.74 * r) + 'Z', fill: hij, opacity: n(P.hijab) });
    A(R.hoodRim, { d: 'M' + P2(0.82 * r, 0.94 * r) + ' C' + P2(0.5 * r, 0.9 * r) + ' ' + P2(0.2 * r, 0.66 * r) + ' ' + P2(0.14 * r, 0.3 * r) +
      ' C' + P2(0.1 * r, -0.12 * r) + ' ' + P2(0.3 * r, -0.56 * r) + ' ' + P2(0.7 * r, -0.74 * r) + ' L' + P2(0.6 * r, -0.62 * r) +
      ' C' + P2(0.0, -0.4 * r) + ' ' + P2(-0.08 * r, 0.1 * r) + ' ' + P2(-0.2 * r, 0.3 * r) + ' C' + P2(-0.3 * r, 0.7 * r) + ' ' + P2(0.3 * r, 1.0 * r) + ' ' + P2(0.82 * r, 0.94 * r) + 'Z', fill: hijD, opacity: n(P.hijab) });
    A(R.pin, { cx: n(0.24 * r), cy: n(0.98 * r), r: n(0.07 * r), opacity: n(P.hijab) });
    // mortarboard
    A(R.capSkull, { d: 'M' + P2(-0.82 * r, -0.62 * r) + ' Q' + P2(0, -0.9 * r) + ' ' + P2(0.82 * r, -0.62 * r) + ' L' + P2(0.86 * r, -1.0 * r) + ' L' + P2(-0.86 * r, -1.0 * r) + 'Z' });
    A(R.capBoard, { d: 'M' + P2(-1.35 * r, -1.02 * r) + ' L' + P2(0.05 * r, -1.3 * r) + ' L' + P2(1.4 * r, -1.02 * r) + ' L' + P2(0.05 * r, -0.82 * r) + 'Z' });
    A(R.capTassel, { d: 'M' + P2(0.05 * r, -1.06 * r) + ' L' + P2(-1.1 * r, -0.98 * r) + ' L' + P2(-1.1 * r, -0.3 * r) + ' L' + P2(-1.22 * r, -0.3 * r) + ' L' + P2(-1.22 * r, -0.96 * r) + 'Z' });
    A(R.capBtn, { cx: n(0.05 * r), cy: n(-1.06 * r), r: n(0.09 * r) });
    R.capG.setAttribute('opacity', n(P.cap));
    // ---- arms
    [R.farArm, R.nearArm].forEach(function (Ar) {
      var far = Ar.side === 'far';
      var sk = far ? shade(P.skin, farK) : P.skin, sl = far ? shade(P.shirt, -0.12) : P.shirt;
      var aw = P.armW, ua = P.ua, fa = P.fa;
      A(Ar.upShadow, { d: capsule(ua, aw * 1.1, aw * 0.95) });
      A(Ar.foShadow, { d: capsule(fa, aw * 0.95, aw * 0.8) });
      A(Ar.upSkin, { d: capsule(ua, aw, aw * 0.84), fill: sk });
      A(Ar.upSleeve, { d: capsule(ua, aw, aw * 0.84, 0, P.sleeveUp, 0.9, true, P.sleeveUp > 0.97), fill: sl, opacity: n(1 - P.gown) });
      A(Ar.upGown, { d: 'M' + P2(-aw * 0.6, -aw * 0.4) + ' Q' + P2(0, -aw) + ' ' + P2(aw * 0.6, -aw * 0.4) + ' L' + P2(aw * 0.9, ua) + ' L' + P2(-aw * 0.9, ua) + 'Z', fill: far ? C.navy : C.navyM, opacity: n(P.gown) });
      A(Ar.foSkin, { d: capsule(fa, aw * 0.84, aw * 0.7), fill: sk });
      A(Ar.foSleeve, { d: capsule(fa, aw * 0.84, aw * 0.7, 0, P.sleeveFore, 0.8, true, P.sleeveFore > 0.99), fill: sl, opacity: n(1 - P.gown) });
      A(Ar.cuff, { d: capsule(fa, aw * 0.84, aw * 0.7, Math.max(0, P.sleeveFore - 0.12), P.sleeveFore, 0.85, false, false), opacity: n(P.sleeveFore > 0.5 ? 1 - P.gown : 0) });
      A(Ar.foGown, { d: 'M' + P2(-aw * 0.8, -1) + ' L' + P2(aw * 0.8, -1) + ' L' + P2(aw * 1.5, fa * 0.82) + ' Q' + P2(0, fa * 0.98) + ' ' + P2(-aw * 1.3, fa * 0.8) + 'Z', fill: far ? C.navy : C.navyM, opacity: n(P.gown) });
      var hr = aw * 0.62;
      A(Ar.palm, { d: 'M' + P2(-hr * 0.9, 0) + ' C' + P2(-hr, hr * 1.5) + ' ' + P2(hr, hr * 1.6) + ' ' + P2(hr * 0.95, 0) + ' C' + P2(hr * 0.8, -hr * 0.8) + ' ' + P2(-hr * 0.8, -hr * 0.8) + ' ' + P2(-hr * 0.9, 0) + 'Z', fill: sk });
      A(Ar.thumb, { cx: n(hr * 0.75), cy: n(hr * 0.2), rx: n(hr * 0.32), ry: n(hr * 0.5), fill: shade(sk, -0.08) });
      Ar.hand.setAttribute('data-len', fa);
      Ar.elbow.setAttribute('data-len', ua);
    });
  }

  /* ============================================================== POSES
     Angles in degrees. thigh/arm: + forward. knee: + bends back. elbow: + bends
     forward. foot: absolute, + toe-up. lean: + forward. head: + looks down. */
  function poseZero() { return { nTh: 0, nKn: 0, nFt: 0, fTh: 0, fKn: 0, fFt: 0, nSh: 0, nEl: 0, fSh: 0, fEl: 0, lean: 0, head: 0, hop: 0 }; }
  var POSE_KEYS = ['nTh', 'nKn', 'nFt', 'fTh', 'fKn', 'fFt', 'nSh', 'nEl', 'fSh', 'fEl', 'lean', 'head', 'hop'];
  function blendPose(a, b, t) { var o = {}; for (var i = 0; i < POSE_KEYS.length; i++) { var k = POSE_KEYS[i]; o[k] = lerp(a[k], b[k], t); } return o; }

  function idlePose(time) {
    var p = poseZero();
    p.nTh = 3; p.fTh = -3; p.nKn = 3; p.fKn = 4; p.nSh = 5; p.nEl = 14; p.fSh = -3; p.fEl = 12; p.head = -1;
    return p;
  }
  // stride angle -> leg swing curve with a planted (linear) stance
  function legCurve(ph, Adeg, kneeSwing) {
    ph = ((ph % 1) + 1) % 1;
    var sA = Math.sin(Adeg * D2R), s, k, ft, u;
    if (ph >= 0.25 && ph < 0.75) { // stance: foot moves linearly back under hip
      u = (ph - 0.25) / 0.5; s = 1 - 2 * u;
      k = 4 + 7 * Math.sin(Math.PI * u);
      ft = (u < 0.14 ? 10 * (1 - u / 0.14) : 0) + (u > 0.7 ? -26 * Math.pow((u - 0.7) / 0.3, 2) : 0);
    } else {                         // swing: lift and carry forward
      u = ((ph - 0.75 + 1) % 1) / 0.5; s = -Math.cos(Math.PI * u);
      k = 8 + kneeSwing * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.08)), 1.2);
      ft = lerp(-26, 10, sstep(u));
    }
    return { th: Math.asin(clamp(sA * s, -1, 1)) / D2R, kn: k, ft: ft };
  }
  function gaitPose(ph, run, slopeDeg, stair) {
    var p = poseZero();
    var A = lerp(21, 30, run), ks = lerp(48, 78, run) + stair * 30;
    var nl = legCurve(ph, A, ks), fl = legCurve(ph + 0.5, A, ks);
    p.nTh = nl.th + (nl.kn > 20 ? stair * 12 : 0); p.nKn = nl.kn; p.nFt = nl.ft + slopeDeg;
    p.fTh = fl.th + (fl.kn > 20 ? stair * 12 : 0); p.fKn = fl.kn; p.fFt = fl.ft + slopeDeg;
    var Aa = lerp(24, 48, run);
    p.nSh = -Aa * Math.cos(2 * Math.PI * (ph - 0.25)) + 4;
    p.fSh = -Aa * Math.cos(2 * Math.PI * (ph + 0.25)) + 4;
    p.nEl = lerp(14, 78, run) + lerp(16, 20, run) * Math.max(0, p.nSh / Aa);
    p.fEl = lerp(14, 78, run) + lerp(16, 20, run) * Math.max(0, p.fSh / Aa);
    p.lean = lerp(3, 10, run) + slopeDeg * 0.45;
    p.head = -p.lean * 0.45;
    return p;
  }
  function wav(t, f) { return Math.sin(t * Math.PI * 2 * f); }
  function seg01(c, a, b) { return sstep((c - a) / (b - a)); }

  /* Action poses: return {pose, props:{name:opacity}, extra} */
  function actionPose(name, t, P) {
    var p = idlePose(t), pr = {}, ex = {};
    var c;
    switch (name) {
      case 'wave':
        // far arm (behind the head) raised and swinging: the face stays clear
        p.fSh = 112 + 6 * wav(t, 0.5); p.fEl = 46 + 34 * (0.5 + 0.5 * wav(t, 1.6));
        p.nSh = 10; p.nEl = 18; p.head = -8; p.lean = -2;
        break;
      case 'read':
        p.nSh = 34; p.nEl = 92; p.fSh = 30; p.fEl = 100; p.head = 14 + 3 * wav(t, 0.25); p.lean = 2;
        pr.book = 1; ex.bookTilt = 18;
        break;
      case 'silambam':
        c = t * 1.25;
        p.nTh = 22; p.nKn = 26; p.fTh = -16; p.fKn = 10; p.nFt = 0; p.fFt = 0; p.lean = 6;
        p.nSh = 62 + 30 * Math.sin(c * 2 * Math.PI); p.nEl = 34 + 12 * Math.cos(c * 2 * Math.PI);
        p.fSh = 48 + 30 * Math.sin(c * 2 * Math.PI + 0.7); p.fEl = 52;
        p.head = -2; p.hop = 0;
        pr.staff = 1; ex.staffRot = c * 360;
        break;
      case 'karate':
        c = (t / 1.7) % 1;
        var ch = seg01(c, 0.05, 0.28) * (1 - seg01(c, 0.72, 0.95));
        var ext = seg01(c, 0.3, 0.42) * (1 - seg01(c, 0.52, 0.66));
        p.nTh = lerp(4, 82, ch); p.nKn = lerp(6, 105, ch) * (1 - ext * 0.95); p.nFt = lerp(0, 40, ch) + ext * 20;
        p.fTh = -8; p.fKn = 10; p.fFt = 0;
        p.nSh = 42; p.nEl = 118; p.fSh = 24; p.fEl = 122; p.lean = lerp(2, -10, ch); p.head = 2;
        break;
      case 'gymnastics':
        c = (t / 3.4) % 1;
        var up = seg01(c, 0.04, 0.2) * (1 - seg01(c, 0.42, 0.52));
        var ar = seg01(c, 0.46, 0.6) * (1 - seg01(c, 0.86, 0.98));
        p.nSh = lerp(lerp(5, 172, up), 92, ar); p.fSh = lerp(lerp(-3, 166, up), 70, ar);
        p.nEl = lerp(4, 4, up); p.fEl = 4;
        p.lean = lerp(0, 38, ar); p.fTh = lerp(-3, -62, ar); p.fKn = lerp(4, 0, ar); p.fFt = lerp(0, -40, ar);
        p.nTh = lerp(3, 0, ar) - p.lean * 0; p.nKn = 2; p.head = lerp(-8 * up, -20, ar);
        p.hop = -1.5 * up;
        break;
      case 'arts':
        p.nTh = 6; p.fTh = -6;
        p.nSh = 74 + 12 * wav(t, 0.9); p.nEl = 34 + 16 * wav(t, 1.3);
        p.fSh = 26; p.fEl = 76; p.head = 4 + 2 * wav(t, 0.3); p.lean = 3;
        pr.brush = 1; pr.palette = 1;
        break;
      case 'badminton':
        c = (t / 1.5) % 1;
        var wind = seg01(c, 0.0, 0.42), sm = seg01(c, 0.45, 0.56), rec = seg01(c, 0.62, 0.95);
        p.nSh = lerp(lerp(lerp(40, 205, wind), 30, sm), 40, rec); p.nEl = lerp(lerp(lerp(30, 70, wind), 8, sm), 30, rec);
        p.fSh = lerp(lerp(lerp(20, 130, wind), 20, sm), 20, rec); p.fEl = 20;
        p.nTh = 8; p.fTh = -10; p.nKn = 8; p.fKn = 14; p.lean = lerp(lerp(lerp(2, -8, wind), 10, sm), 2, rec);
        p.hop = -9 * Math.sin(Math.PI * clamp((c - 0.36) / 0.3, 0, 1)); p.head = lerp(-4, -16, wind) * (1 - sm);
        pr.racket = 1; ex.racketRot = 0;
        break;
      case 'volleyball':
        c = (t / 1.6) % 1;
        var crouch = 1 - seg01(c, 0.12, 0.32) + seg01(c, 0.75, 1);
        crouch = clamp(crouch, 0, 1);
        p.nTh = lerp(4, 28, crouch); p.nKn = lerp(4, 52, crouch); p.fTh = lerp(-4, 22, crouch); p.fKn = lerp(4, 48, crouch);
        p.nFt = 0; p.fFt = 0;
        p.nSh = lerp(78, 52, crouch); p.nEl = 2; p.fSh = lerp(74, 48, crouch); p.fEl = 4; p.lean = lerp(4, 22, crouch); p.head = -10;
        // ball bounce above hands
        var bh = Math.sin(Math.PI * ((c + 0.78) % 1));
        ex.ball = { x: (P.w * 0.6 + P.ua * 0.8), y: -hipH(P) * 0.45 - bh * (bodyH(P) * 1.05) };
        break;
      case 'trophy':
        c = t * 1.1;
        var b = Math.abs(Math.sin(c * Math.PI));
        // trophy held up and slightly back (over the hijab, not across the face); other arm cheers
        p.nSh = 198; p.nEl = 6; p.fSh = 158; p.fEl = 40; p.head = -12; p.lean = -2;
        p.hop = -7 * b; p.nKn = 12 * (1 - b); p.fKn = 14 * (1 - b); p.nTh = 6; p.fTh = -2;
        pr.trophy = 1;
        break;
      case 'cap':
        c = (t / 2.8) % 1;
        var raise = seg01(c, 0.04, 0.2) * (1 - seg01(c, 0.42, 0.62));
        p.fSh = lerp(-2, 172, raise); p.fEl = lerp(14, 10, raise); p.nSh = lerp(4, 48, raise * 0.7); p.nEl = 40;   // throw with the far arm
        p.head = lerp(0, -18, seg01(c, 0.15, 0.3) * (1 - seg01(c, 0.8, 0.95)));
        p.hop = -4 * Math.sin(Math.PI * clamp((c - 0.14) / 0.18, 0, 1));
        // cap flight: leaves at 0.2, lands at 0.86
        var fT = clamp((c - 0.2) / 0.66, 0, 1);
        ex.capFly = (c > 0.2 && c < 0.86) ? 1 : 0;
        ex.capY = -4 * fT * (1 - fT) * bodyH(P) * 1.1;
        ex.capRot = fT * 720;
        break;
    }
    return { pose: p, props: pr, ex: ex };
  }

  /* ============================================================ WORLD */
  var world = { segs: [], knots: [], bridges: [], flags: [], total: SEG, arch: null };
  function addK(x, h, t) { world.knots.push({ x: x, h: h, t: t || 's' }); }
  function stairs(x0, h0, h1, nSteps, run) { for (var i = 0; i < nSteps; i++) addK(x0 + i * run, h0 + (h1 - h0) * (i + 1) / nSteps, 'p'); }
  function terrainH(x) {
    var K = world.knots, lo = 0, hi = K.length - 1;
    if (x <= K[0].x) return K[0].h;
    if (x >= K[hi].x) return K[hi].h;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (K[m].x <= x) lo = m; else hi = m; }
    var a = K[lo], b = K[hi], u = (x - a.x) / (b.x - a.x);
    if (b.t === 'l') return a.h + (b.h - a.h) * u;
    if (b.t === 'p') return a.h;
    return a.h + (b.h - a.h) * (0.5 - 0.5 * Math.cos(Math.PI * u));
  }
  function bridgeDip(x) {
    for (var i = 0; i < world.bridges.length; i++) {
      var b = world.bridges[i];
      if (x > b[0] && x < b[1]) return b[2] * Math.pow(Math.sin(Math.PI * (x - b[0]) / (b[1] - b[0])), 0.7);
    }
    return 0;
  }
  function visH(x) { return terrainH(x) - bridgeDip(x); }
  function groundUnderFoot(x0, x1) { // highest ground under a foot (heel..toe)
    var a = Math.min(x0, x1), b = Math.max(x0, x1), h = -1e9;
    for (var i = 0; i <= 4; i++) h = Math.max(h, terrainH(lerp(a, b, i / 4)));
    return h;
  }

  /* --- SVG art helpers (world coords: y = -height) --- */
  function rect(x, y, w, h, fill, extra) { return '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function pth(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function circ(x, y, r, fill, extra) { return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function ell(x, y, rx, ry, fill, extra) { return '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="' + n(rx) + '" ry="' + n(ry) + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function txt(x, y, s, size, fill, extra) { return '<text x="' + n(x) + '" y="' + n(y) + '" font-size="' + size + '" fill="' + fill + '" text-anchor="middle"' + (extra || '') + '>' + s + '</text>'; }
  function shadow(x, gy, rx) { return ell(x, gy + 1, rx, rx * 0.12, '#1a2a1a', ' opacity="0.18"'); }

  function tree(x, gy, s, kind) {
    s = s || 1; var o = '';
    o += shadow(x, gy, 34 * s);
    if (kind === 'palm') {
      o += pth('M' + P2(x - 3 * s, gy) + ' Q' + P2(x - 8 * s, gy - 70 * s) + ' ' + P2(x + 4 * s, gy - 132 * s) + ' L' + P2(x + 9 * s, gy - 130 * s) + ' Q' + P2(x - 1 * s, gy - 70 * s) + ' ' + P2(x + 5 * s, gy) + 'Z', C.woodD);
      for (var i = 0; i < 6; i++) {
        var a = -160 + i * 50 + (i > 2 ? 30 : 0), cx = x + 6 * s, cy = gy - 132 * s, L = 52 * s;
        var ex = cx + Math.cos(a * D2R) * L, ey = cy + Math.sin(a * D2R) * L * 0.7 + 14 * s;
        o += pth('M' + P2(cx, cy) + ' Q' + P2((cx + ex) / 2, cy - 18 * s) + ' ' + P2(ex, ey) + ' Q' + P2((cx + ex) / 2 + 2, cy - 6 * s) + ' ' + P2(cx, cy + 3 * s) + 'Z', i % 2 ? C.leaf : C.leafL);
      }
      o += circ(x + 4 * s, gy - 126 * s, 4 * s, C.woodD) + circ(x + 10 * s, gy - 125 * s, 4 * s, '#7a5a2a');
      return o;
    }
    o += pth('M' + P2(x - 5 * s, gy) + ' L' + P2(x - 3 * s, gy - 60 * s) + ' L' + P2(x - 12 * s, gy - 82 * s) + ' L' + P2(x - 8 * s, gy - 84 * s) + ' L' + P2(x + 1 * s, gy - 66 * s) + ' L' + P2(x + 10 * s, gy - 86 * s) + ' L' + P2(x + 13 * s, gy - 82 * s) + ' L' + P2(x + 4 * s, gy - 60 * s) + ' L' + P2(x + 6 * s, gy) + 'Z', C.woodD);
    o += circ(x - 26 * s, gy - 92 * s, 30 * s, C.leafD) + circ(x + 24 * s, gy - 96 * s, 32 * s, C.leafD);
    o += circ(x - 2 * s, gy - 118 * s, 38 * s, C.leaf) + circ(x - 30 * s, gy - 98 * s, 24 * s, C.leaf) + circ(x + 30 * s, gy - 104 * s, 26 * s, C.leaf);
    o += circ(x - 10 * s, gy - 132 * s, 20 * s, C.leafL) + circ(x + 16 * s, gy - 120 * s, 14 * s, C.leafL, ' opacity="0.8"');
    return o;
  }
  function bush(x, gy, s, col) { s = s || 1; return circ(x - 10 * s, gy - 6 * s, 11 * s, col || C.leafD) + circ(x + 6 * s, gy - 8 * s, 13 * s, C.leaf) + circ(x + 18 * s, gy - 4 * s, 8 * s, C.leafD) + circ(x + 2 * s, gy - 14 * s, 6 * s, C.leafL); }
  function flowers(x, gy, cnt, seed) { var r = rng(seed), o = ''; for (var i = 0; i < cnt; i++) { var fx = x + r() * 60 - 30, fy = gy - 2 - r() * 6; o += pth('M' + P2(fx, gy) + ' L' + P2(fx + 0.6, fy), 'none', ' stroke="' + C.grassD + '" stroke-width="1"') + circ(fx, fy, 2.2, [C.gold, '#F4F1E6', '#E9877A', C.goldL][i % 4]); } return o; }
  function lamp(x, gy) { return rect(x - 1.5, gy - 92, 3, 92, C.navyL) + rect(x - 6, gy - 4, 12, 4, C.navy, ' rx="1.5"') + pth('M' + P2(x - 8, gy - 92) + ' L' + P2(x + 8, gy - 92) + ' L' + P2(x + 5, gy - 104) + ' L' + P2(x - 5, gy - 104) + 'Z', C.navy) + circ(x, gy - 97, 4, C.goldL) + circ(x, gy - 97, 12, C.goldL, ' opacity="0.18"'); }
  function bench(x, gy, s) { s = s || 1; return shadow(x, gy, 30 * s) + rect(x - 28 * s, gy - 16 * s, 56 * s, 4 * s, C.wood, ' rx="1.5"') + rect(x - 28 * s, gy - 30 * s, 56 * s, 4 * s, C.wood, ' rx="1.5"') + rect(x - 28 * s, gy - 24 * s, 56 * s, 3 * s, C.woodD, ' rx="1"') + rect(x - 24 * s, gy - 16 * s, 3 * s, 16 * s, C.navy) + rect(x + 21 * s, gy - 16 * s, 3 * s, 16 * s, C.navy); }
  function stoneStairs(x0, run, steps, h0, h1) { // draw stairs as blocks
    var o = '';
    for (var i = 0; i < steps; i++) {
      var hh = h0 + (h1 - h0) * (i + 1) / steps, sx = h1 > h0 ? x0 + i * run : x0 + i * run;
      var w = h1 > h0 ? (steps - i) * run + 4 : (i + 1) * run + 4;
      var left = h1 > h0 ? sx : x0 - 4;
      var prev = h0 + (h1 - h0) * i / steps, hgt = Math.abs(hh - prev) + 0.5;
      if (h1 > h0) { o += rect(left, -hh, w, hgt, i % 2 ? C.stone : C.stoneL) + rect(left, -hh, w, 2, '#FFFFFF', ' opacity="0.45"'); }
      else { o += rect(x0 - 4, -prev, (i + 1) * run + 4, prev + 0.5, i % 2 ? C.stone : C.stoneL) + rect(x0 - 4, -prev, (i + 1) * run + 4, 2, '#FFFFFF', ' opacity="0.45"'); }
    }
    return o;
  }
  function adultFigure(x, gy, kind, face) { // seated parent, simple & warm
    var o = '', sk = '#8E5C3F', f = face || 1;
    var top = kind === 'mom' ? '#3E6F8E' : '#E9E4D6', bot = kind === 'mom' ? '#3E6F8E' : C.navyL;
    o += pth('M' + P2(x - 7 * f, gy - 30) + ' L' + P2(x + 14 * f, gy - 30) + ' L' + P2(x + 15 * f, gy - 4) + ' L' + P2(x + 10 * f, gy - 4) + ' L' + P2(x + 9 * f, gy - 24) + ' L' + P2(x - 7 * f, gy - 24) + 'Z', bot);
    o += pth('M' + P2(x - 9 * f, gy - 26) + ' C' + P2(x - 12 * f, gy - 50) + ' ' + P2(x - 6 * f, gy - 64) + ' ' + P2(x + 2 * f, gy - 64) + ' C' + P2(x + 10 * f, gy - 62) + ' ' + P2(x + 8 * f, gy - 40) + ' ' + P2(x + 6 * f, gy - 26) + 'Z', top);
    o += rect(Math.min(x + 13 * f, x + 19 * f), gy - 5, 6, 5, '#2b2b33', ' rx="2"');
    if (kind === 'mom') {
      o += circ(x + 1 * f, gy - 74, 10.5, '#F1EEE6') + pth('M' + P2(x - 9 * f, gy - 72) + ' Q' + P2(x - 12 * f, gy - 52) + ' ' + P2(x + 8 * f, gy - 56) + ' L' + P2(x + 10 * f, gy - 68) + 'Z', '#F1EEE6');
      o += ell(x + 4 * f, gy - 73, 6, 7.5, sk);
    } else {
      o += circ(x + 1 * f, gy - 74, 9.5, sk) + pth('M' + P2(x - 8.5 * f, gy - 74) + ' Q' + P2(x - 6 * f, gy - 87) + ' ' + P2(x + 8 * f, gy - 83) + ' Q' + P2(x + 2 * f, gy - 80) + ' ' + P2(x - 3 * f, gy - 70) + 'Z', '#1d1715');
    }
    o += pth('M' + P2(x + 4 * f, gy - 56) + ' Q' + P2(x + 16 * f, gy - 48) + ' ' + P2(x + 13 * f, gy - 34) + ' L' + P2(x + 9 * f, gy - 35) + ' Q' + P2(x + 11 * f, gy - 46) + ' ' + P2(x + 1 * f, gy - 50) + 'Z', shade(top, -0.12));
    return o;
  }
  function bunting(x0, x1, y, sag) {
    var o = pth('M' + P2(x0, y) + ' Q' + P2((x0 + x1) / 2, y + sag * 2) + ' ' + P2(x1, y), 'none', ' stroke="' + C.navyL + '" stroke-width="1"');
    var cols = [C.gold, C.emerald, C.red, '#F4F1E6', C.blue], k = 0;
    for (var x = x0 + 8; x < x1 - 6; x += 16) {
      var t = (x - x0) / (x1 - x0), yy = y + sag * 4 * t * (1 - t);
      o += pth('M' + P2(x - 5, yy) + ' L' + P2(x + 5, yy) + ' L' + P2(x, yy + 11) + 'Z', cols[k++ % cols.length]);
    }
    return o;
  }

  /* --- segment builders: add terrain knots (absolute) and return art --- */
  function buildSegment(type, i, stations, first) {
    var x0 = i * SEG;
    function X(u) { return x0 + u; }
    function gy(u) { return -terrainH(x0 + u); }
    var art = { back: '', front: '' };
    switch (type) {
      case 'gate': {
        var gx = first ? 0 : x0 + 500;
        if (first) { addK(X(380), 0, 'l'); addK(X(600), 16); addK(X(760), 6); addK(X(900), 12); addK(X(1000), 0); }
        else { addK(X(150), 8); addK(X(300), 0); addK(X(700), 0, 'l'); addK(X(850), 10); addK(X(1000), 0); }
        art.draw = function () {
          var g = gy(gx - x0), o = '';
          // boundary wall to the left
          o += rect(gx - 900, g - 46, 790, 46, C.ivoryD) + rect(gx - 900, g - 52, 790, 8, C.emerald) + rect(gx - 900, g - 46, 790, 4, C.emD, ' opacity="0.5"');
          for (var k = gx - 880; k < gx - 120; k += 60) o += rect(k, g - 40, 30, 22, C.ivoryDD, ' rx="2"') + rect(k + 13, g - 40, 4, 22, C.ivoryD);
          // gate pillars + arch
          var pw = 30, ph = 132, L = gx - 100, Rx = gx + 100 - pw;
          [L, Rx].forEach(function (px) {
            o += rect(px, g - ph, pw, ph, C.ivory) + rect(px + pw * 0.62, g - ph, pw * 0.38, ph, C.ivoryD) + rect(px - 3, g - ph - 6, pw + 6, 8, C.gold, ' rx="2"') + rect(px - 2, g - 10, pw + 4, 10, C.stoneD);
            o += rect(px + 8, g - 92, pw - 16, 30, C.emerald, ' rx="2"');
          });
          o += pth('M' + P2(L + pw, g - 104) + ' Q' + P2(gx, g - 150) + ' ' + P2(Rx, g - 104) + ' L' + P2(Rx, g - 96) + ' Q' + P2(gx, g - 140) + ' ' + P2(L + pw, g - 96) + 'Z', C.navyL);
          o += rect(gx - 92, g - 172, 184, 34, C.navy, ' rx="4"') + rect(gx - 92, g - 172, 184, 3, C.gold) + rect(gx - 92, g - 141, 184, 3, C.gold);
          o += txt(gx, g - 153, 'RIGHTWAY', 15, C.goldL, ' font-weight="700" letter-spacing="3" font-family="Georgia,serif"');
          o += txt(gx, g - 144, 'MATRICULATION SCHOOL', 6.2, '#F4F1E6', ' letter-spacing="1.6" font-family="Arial,sans-serif"');
          // open iron gates (foreshortened)
          for (var s = 0; s < 2; s++) {
            var hx = s ? Rx + pw : L, dir = s ? 1 : -1;
            o += pth('M' + P2(hx, g - 70) + ' L' + P2(hx + dir * 46, g - 64) + ' L' + P2(hx + dir * 46, g - 4) + ' L' + P2(hx, g - 2) + 'Z', C.navy, ' opacity="0.22"');
            for (var b = 0; b <= 6; b++) o += rect(hx + dir * b * 7.4 - 1, g - 70 + b, 2, 66 - b, C.navyL);
            o += rect(Math.min(hx, hx + dir * 46), g - 58, 46, 3, C.navyL) + rect(Math.min(hx, hx + dir * 46), g - 22, 46, 3, C.navyL);
          }
          o += ell(gx, g + 1, 140, 5, C.stone);
          o += tree(gx + 300, -terrainH(gx + 300), 0.95, 'palm') + bush(gx - 150, g, 1.1) + bush(gx + 150, g, 0.9);
          // welcome board
          var bx = gx + 470 > X(990) ? X(960) : gx + 470, bg = -terrainH(bx);
          o += rect(bx - 2, bg - 50, 3, 50, C.woodD) + rect(bx + 40, bg - 50, 3, 50, C.woodD) + rect(bx - 8, bg - 64, 57, 28, C.emerald, ' rx="3"') + txt(bx + 20.5, bg - 52, 'WELCOME', 8, '#F4F1E6', ' font-weight="700" letter-spacing="1" font-family="Arial,sans-serif"') + txt(bx + 20.5, bg - 43, 'LKG – Class X', 5.4, C.goldL, ' font-family="Arial,sans-serif"');
          o += flowers(gx - 130, g, 9, 3) + flowers(gx + 130, g, 9, 4);
          return o;
        };
        break;
      }
      case 'campus': {
        addK(X(160), 12); addK(X(330), 4); addK(X(470), 26, 'l'); addK(X(905), 26, 'l'); addK(X(1000), 0);
        art.draw = function () {
          var o = '', g = gy(600), bx = X(490), bw = 400, fh = 82;
          o += shadow(bx + bw / 2, g, bw * 0.55);
          // building: two storeys
          o += rect(bx, g - fh * 2 - 6, bw, fh * 2 + 6, C.ivory) + rect(bx + bw * 0.86, g - fh * 2 - 6, bw * 0.14, fh * 2 + 6, C.ivoryD);
          o += rect(bx - 8, g - fh * 2 - 18, bw + 16, 14, C.navy, ' rx="3"') + rect(bx - 8, g - fh * 2 - 6, bw + 16, 3, C.gold);
          o += rect(bx - 4, g - fh - 6, bw + 8, 6, C.ivoryDD);
          for (var fl = 0; fl < 2; fl++) for (var k = 0; k < 6; k++) {
            if (fl === 0 && (k === 2 || k === 3)) continue;
            var wx = bx + 16 + k * 64, wy = g - (fl + 1) * fh + 18 - fl * 6;
            o += rect(wx, wy, 40, 44, C.emerald, ' rx="3"') + rect(wx + 4, wy + 4, 32, 36, '#BFDCE6') + pth('M' + P2(wx + 4, wy + 30) + ' L' + P2(wx + 22, wy + 4) + ' L' + P2(wx + 30, wy + 4) + ' L' + P2(wx + 12, wy + 40) + ' L' + P2(wx + 4, wy + 40) + 'Z', '#FFFFFF', ' opacity="0.45"') + rect(wx + 19, wy + 4, 2, 36, C.emerald) + rect(wx - 3, wy + 44, 46, 4, C.ivoryDD);
          }
          // entrance
          var ex = bx + 160;
          o += rect(ex - 4, g - 86, 88, 86, C.ivoryD) + pth('M' + P2(ex + 8, g) + ' L' + P2(ex + 8, g - 50) + ' Q' + P2(ex + 40, g - 82) + ' ' + P2(ex + 72, g - 50) + ' L' + P2(ex + 72, g) + 'Z', C.navyM) + pth('M' + P2(ex + 14, g) + ' L' + P2(ex + 14, g - 48) + ' Q' + P2(ex + 40, g - 74) + ' ' + P2(ex + 66, g - 48) + ' L' + P2(ex + 66, g) + 'Z', '#2E4572');
          o += rect(ex + 39, g - 60, 2, 60, C.navy) + circ(ex + 40, g - 106, 13, C.gold) + circ(ex + 40, g - 106, 9, C.emerald) + pth('M' + P2(ex + 40, g - 113) + ' L' + P2(ex + 44, g - 104) + ' L' + P2(ex + 36, g - 104) + 'Z', C.goldL);
          o += rect(bx + 60, g - fh * 2 - 2, 280, 0.01, 'none');
          o += txt(bx + bw / 2, g - fh * 2 - 8.5, 'RIGHTWAY MATRICULATION SCHOOL', 7, C.goldL, ' font-weight="700" letter-spacing="2" font-family="Arial,sans-serif"');
          // flagpole with school pennant
          o += rect(bx + bw + 30, g - 210, 3, 210, '#C7CCD6') + circ(bx + bw + 31.5, g - 212, 3, C.gold) + pth('M' + P2(bx + bw + 33, g - 206) + ' L' + P2(bx + bw + 78, g - 196) + ' L' + P2(bx + bw + 33, g - 184) + 'Z', C.emerald);
          o += tree(X(150), gy(150), 1.05) + tree(X(950), gy(950), 0.8, 'palm') + bush(X(380), gy(380), 1) + flowers(X(260), gy(260), 10, 7);
          return o;
        };
        art.drawFront = function () { // ramp handrail
          var o = '', a = X(330), b = X(470);
          o += pth('M' + P2(a, -terrainH(a) - 30) + ' L' + P2(b, -terrainH(b) - 30) + ' L' + P2(b, -terrainH(b) - 27) + ' L' + P2(a, -terrainH(a) - 27) + 'Z', C.navyL);
          for (var k = 0; k <= 4; k++) { var px = lerp(a, b, k / 4); o += rect(px - 1, -terrainH(px) - 30, 2, 30, C.navyL); }
          o += pth('M' + P2(a, -terrainH(a)) + ' L' + P2(b, -terrainH(b)) + ' L' + P2(b, 4) + ' L' + P2(a, 4) + 'Z', C.stone, ' opacity="0.9"');
          o += pth('M' + P2(a, -terrainH(a)) + ' L' + P2(b, -terrainH(b)) + ' L' + P2(b, -terrainH(b) + 2) + ' L' + P2(a, -terrainH(a) + 2) + 'Z', '#FFFFFF', ' opacity="0.5"');
          o += rect(b, -26, X(905) - b, 30, C.stone) + rect(b, -26, X(905) - b, 2, '#FFFFFF', ' opacity="0.5"');
          return o;
        };
        break;
      }
      case 'classroom': {
        var st = stations[0] != null ? stations[0] - x0 : 500;
        addK(X(180), 0, 'l'); stairs(X(200), 0, 36, 4, 18); addK(X(820), 36, 'l'); stairs(X(820), 36, 0, 4, 18); addK(X(1000), 0, 'l');
        art.draw = function () {
          var o = '', f = -36, L = X(268), Rr = X(818), H = 178;
          o += rect(L, f - H, Rr - L, H, '#F2E6CC') + rect(L, f - H, Rr - L, 12, '#E3D3B2') + rect(L, f - 10, Rr - L, 10, '#D9C49E');
          o += rect(L - 10, f - H - 16, Rr - L + 20, 16, C.navy, ' rx="3"') + rect(L - 10, f - H - 2, Rr - L + 20, 3, C.gold);
          // doorway
          o += rect(L, f - 104, 52, 104, C.woodD) + rect(L + 5, f - 99, 42, 99, '#4A3524') + pth('M' + P2(L + 5, f - 99) + ' L' + P2(L - 14, f - 92) + ' L' + P2(L - 14, f + 2) + ' L' + P2(L + 5, f) + 'Z', C.wood);
          // blackboard
          var bx = X(st) - 110, bw = 230;
          o += rect(bx - 6, f - 152, bw + 12, 86, C.wood, ' rx="3"') + rect(bx, f - 146, bw, 74, '#21463A') + rect(bx, f - 146, bw, 74, 'url(#rwjBoard)');
          o += rect(bx - 2, f - 66, bw + 4, 4, C.woodD);
          var ch = '#EDEFE6';
          o += txt(bx + 46, f - 116, 'A B C', 15, ch, ' font-family="Comic Sans MS, Chalkboard, cursive" opacity="0.92"');
          o += txt(bx + 50, f - 92, '2 + 3 = 5', 12, ch, ' font-family="Comic Sans MS, Chalkboard, cursive" opacity="0.85"');
          o += circ(bx + 186, f - 118, 11, 'none', ' stroke="' + C.goldL + '" stroke-width="2"');
          for (var k = 0; k < 8; k++) { var a = k * 45 * D2R; o += pth('M' + P2(bx + 186 + Math.cos(a) * 14, f - 118 + Math.sin(a) * 14) + ' L' + P2(bx + 186 + Math.cos(a) * 19, f - 118 + Math.sin(a) * 19), 'none', ' stroke="' + C.goldL + '" stroke-width="2" stroke-linecap="round"'); }
          o += pth('M' + P2(bx + 120, f - 82) + ' Q' + P2(bx + 140, f - 110) + ' ' + P2(bx + 160, f - 82), 'none', ' stroke="' + ch + '" stroke-width="1.6" opacity="0.7"');
          o += txt(bx + 140, f - 120, 'அ ஆ', 11, ch, ' opacity="0.8" lang="ta" font-family="Noto Sans Tamil, Nirmala UI, Tamil Sangam MN, Latha, sans-serif"');
          // window
          var wx = X(st) + 170;
          o += rect(wx, f - 150, 76, 84, C.emerald, ' rx="3"') + rect(wx + 5, f - 145, 66, 74, '#BFE0EA') + rect(wx + 36, f - 145, 4, 74, C.emerald) + rect(wx + 5, f - 110, 66, 4, C.emerald) + pth('M' + P2(wx + 5, f - 100) + ' L' + P2(wx + 30, f - 145) + ' L' + P2(wx + 38, f - 145) + ' L' + P2(wx + 13, f - 71) + ' L' + P2(wx + 5, f - 71) + 'Z', '#FFFFFF', ' opacity="0.4"');
          // clock, alphabet bunting, poster
          o += circ(X(st) - 160, f - 150, 10, '#FFFFFF') + circ(X(st) - 160, f - 150, 10, 'none', ' stroke="' + C.navy + '" stroke-width="2"') + rect(X(st) - 161, f - 157, 2, 8, C.navy) + rect(X(st) - 160, f - 151, 6, 2, C.navy);
          o += rect(X(st) - 205, f - 128, 32, 42, '#F7E3A8', ' rx="2"') + circ(X(st) - 189, f - 112, 8, C.red, ' opacity="0.8"') + rect(X(st) - 199, f - 98, 20, 3, C.navyL);
          // teacher desk with globe + books
          var dx = X(st) + 70;
          o += rect(dx, f - 34, 70, 6, C.wood, ' rx="1.5"') + rect(dx + 4, f - 28, 6, 28, C.woodD) + rect(dx + 60, f - 28, 6, 28, C.woodD) + rect(dx + 12, f - 28, 46, 14, C.woodD, ' opacity="0.7"');
          o += circ(dx + 52, f - 46, 9, '#6FB2D2') + pth('M' + P2(dx + 46, f - 50) + ' Q' + P2(dx + 52, f - 56) + ' ' + P2(dx + 56, f - 47) + ' Q' + P2(dx + 50, f - 42) + ' ' + P2(dx + 46, f - 50) + 'Z', C.grass) + rect(dx + 51, f - 37, 2, 3, C.navy);
          o += rect(dx + 10, f - 40, 22, 6, C.red, ' rx="1"') + rect(dx + 12, f - 45, 18, 5, C.emerald, ' rx="1"') + rect(dx + 11, f - 50, 20, 5, C.gold, ' rx="1"');
          o += tree(X(80), gy(80), 0.9) + bush(X(930), gy(930), 1.1) + flowers(X(950), gy(950), 8, 21);
          return o;
        };
        art.drawFront = function () {
          var o = '';
          o += rect(X(256), -36, X(822) - X(256), 36, C.stoneD) + rect(X(256), -36, X(822) - X(256), 4, '#E9DFC9');
          o += rect(X(256), -32, X(822) - X(256), 0.8, C.ivoryDD);
          for (var k = X(280); k < X(810); k += 46) o += rect(k, -26, 30, 14, C.stone, ' rx="2" opacity="0.6"');
          o += stoneStairs(X(200), 18, 4, 0, 36) + stoneStairs(X(820), 18, 4, 36, 0);
          // small chairs in front
          return o;
        };
        break;
      }
      case 'day': {
        addK(X(280), 18); addK(X(600), 4); addK(X(800), 12); addK(X(1000), 0);
        art.draw = function () {
          var o = '', tx = X(640), g = gy(640);
          o += shadow(tx, g, 44);
          o += rect(tx - 28, g - 150, 56, 150, C.ivory) + rect(tx + 12, g - 150, 16, 150, C.ivoryD) + rect(tx - 34, g - 12, 68, 12, C.stoneD, ' rx="2"');
          o += rect(tx - 34, g - 154, 68, 10, C.navy, ' rx="2"') + pth('M' + P2(tx - 30, g - 154) + ' Q' + P2(tx, g - 206) + ' ' + P2(tx + 30, g - 154) + 'Z', C.emerald) + pth('M' + P2(tx - 30, g - 154) + ' Q' + P2(tx - 4, g - 198) + ' ' + P2(tx + 2, g - 204) + ' Q' + P2(tx - 14, g - 172) + ' ' + P2(tx - 18, g - 154) + 'Z', C.emL) + rect(tx - 1.5, g - 222, 3, 20, C.gold) + circ(tx, g - 224, 4, C.goldL);
          o += circ(tx, g - 118, 23, C.gold) + circ(tx, g - 118, 19, '#FFFDF4');
          for (var k = 0; k < 12; k++) { var a = k * 30 * D2R; o += circ(tx + Math.sin(a) * 15.5, g - 118 - Math.cos(a) * 15.5, k % 3 ? 0.9 : 1.6, C.navy); }
          o += pth('M' + P2(tx - 9, g - 34) + ' L' + P2(tx - 9, g - 64) + ' Q' + P2(tx, g - 76) + ' ' + P2(tx + 9, g - 64) + ' L' + P2(tx + 9, g - 34) + 'Z', C.emerald) + pth('M' + P2(tx - 6, g - 36) + ' L' + P2(tx - 6, g - 62) + ' Q' + P2(tx, g - 71) + ' ' + P2(tx + 6, g - 62) + ' L' + P2(tx + 6, g - 36) + 'Z', '#BFDCE6');
          o += rect(tx - 22, g - 92, 44, 5, C.gold, ' opacity="0.9"');
          // timetable board
          var bx = X(380), bg = gy(380);
          o += rect(bx - 2, bg - 58, 3, 58, C.woodD) + rect(bx + 78, bg - 58, 3, 58, C.woodD) + rect(bx - 8, bg - 104, 98, 56, C.navy, ' rx="4"') + rect(bx - 8, bg - 104, 98, 12, C.emerald, ' rx="4"');
          o += txt(bx + 41, bg - 95, 'TODAY AT RIGHTWAY', 6, '#F4F1E6', ' font-weight="700" letter-spacing="0.8" font-family="Arial,sans-serif"');
          var rows = ['8:50  Assembly', '9:10  Lessons', '12:30 Lunch', '2:30  Activities', '4:10  Home time'];
          rows.forEach(function (s, q) { o += '<text x="' + n(bx - 1) + '" y="' + n(bg - 83 + q * 7.4) + '" font-size="5.6" fill="' + (q === 4 ? C.goldL : '#E9E5D8') + '" font-family="Arial,sans-serif">' + s + '</text>'; });
          o += tree(X(150), gy(150), 0.9, 'palm') + tree(X(880), gy(880), 1) + bench(X(520), gy(520), 0.9) + flowers(X(260), gy(260), 8, 31);
          return o;
        };
        art.dynamic = { clock: X(640) };
        break;
      }
      case 'garden': {
        addK(X(130), 0, 'l'); addK(X(250), 10); addK(X(370), 0); addK(X(600), 4); addK(X(800), 0); addK(X(1000), 0);
        world.bridges.push([X(150), X(350), 30]);
        art.draw = function () {
          var o = '', g = gy(700), wx0 = X(420), wx1 = X(960);
          o += rect(wx0, g - 92, wx1 - wx0, 92, '#F1E8D4') + rect(wx0 - 4, g - 100, wx1 - wx0 + 8, 10, C.emerald, ' rx="2"') + rect(wx0, g - 92, wx1 - wx0, 4, '#DCCFB2');
          for (var k = 0; k < 6; k++) {
            var ax = wx0 + 30 + k * 88;
            o += pth('M' + P2(ax, g - 14) + ' L' + P2(ax, g - 54) + ' Q' + P2(ax + 25, g - 84) + ' ' + P2(ax + 50, g - 54) + ' L' + P2(ax + 50, g - 14) + 'Z', '#DCCFB2');
            o += pth('M' + P2(ax + 5, g - 14) + ' L' + P2(ax + 5, g - 52) + ' Q' + P2(ax + 25, g - 76) + ' ' + P2(ax + 45, g - 52) + ' L' + P2(ax + 45, g - 14) + 'Z', '#2F5D55');
            // 8-point star lattice
            var cx = ax + 25, cy = g - 44;
            o += rect(cx - 9, cy - 9, 18, 18, C.goldL, ' opacity="0.85"') + rect(cx - 9, cy - 9, 18, 18, C.goldL, ' opacity="0.85" transform="rotate(45 ' + n(cx) + ' ' + n(cy) + ')"') + circ(cx, cy, 5, '#2F5D55');
          }
          o += tree(X(640), gy(640), 1.25) + bench(X(700), gy(700), 1) + lamp(X(560), gy(560)) + lamp(X(880), gy(880));
          o += flowers(X(470), gy(470), 12, 41) + flowers(X(800), gy(800), 12, 42) + bush(X(60), gy(60), 1.1);
          return o;
        };
        art.drawFront = function () { // stream water + wooden bridge
          var o = '', a = X(150), b = X(350), pts = [];
          for (var x = a; x <= b; x += 5) { var h = visH(x); if (h < -6) pts.push([x, -h]); }
          if (pts.length) {
            var d = 'M' + P2(pts[0][0], 6);
            pts.forEach(function (p) { d += ' L' + P2(p[0], p[1]); });
            d += ' L' + P2(pts[pts.length - 1][0], 6) + 'Z';
            o += pth(d, C.water) + rect(pts[0][0], 6, pts[pts.length - 1][0] - pts[0][0], 2, '#FFFFFF', ' opacity="0.5"');
            o += pth('M' + P2(a + 50, 12) + ' q8 -3 16 0 M' + P2(a + 110, 16) + ' q8 -3 16 0', 'none', ' stroke="#FFFFFF" stroke-width="1.2" opacity="0.6"');
          }
          // deck
          var deck = 'M' + P2(a - 10, -terrainH(a - 10));
          for (var x2 = a - 10; x2 <= b + 10; x2 += 10) deck += ' L' + P2(x2, -terrainH(x2));
          for (var x3 = b + 10; x3 >= a - 10; x3 -= 10) deck += ' L' + P2(x3, -terrainH(x3) + 6);
          o += pth(deck + 'Z', C.wood);
          for (var p = a; p <= b; p += 40) o += rect(p - 2, -terrainH(p) - 28, 4, 28, C.woodD) + rect(p - 2, -terrainH(p) + 4, 4, 22, C.woodD);
          var rail = 'M' + P2(a, -terrainH(a) - 28);
          for (var x4 = a; x4 <= b; x4 += 10) rail += ' L' + P2(x4, -terrainH(x4) - 28);
          for (var x5 = b; x5 >= a; x5 -= 10) rail += ' L' + P2(x5, -terrainH(x5) - 24);
          o += pth(rail + 'Z', C.woodL);
          return o;
        };
        break;
      }
      case 'field': {
        var list = stations;
        addK(X(40), 2); addK(X(200), -2); addK(X(350), 3); addK(X(520), -1); addK(X(700), 2); addK(X(860), -1); addK(X(1000), 0);
        art.draw = function () {
          var o = '', acts = art.acts || [];
          o += rect(X(10), -terrainH(X(10)) - 2, 980, 0.01, 'none');
          acts.forEach(function (a, k) {
            var sx = list[k], g = -terrainH(sx);
            o += zoneSign(sx - 46, -terrainH(sx - 46), a);
            switch (a) {
              case 'silambam':
                o += rect(sx + 42, g - 70, 4, 70, C.woodD) + rect(sx + 92, g - 70, 4, 70, C.woodD) + rect(sx + 38, g - 66, 62, 4, C.wood) + rect(sx + 38, g - 30, 62, 4, C.wood);
                for (var q = 0; q < 5; q++) o += rect(sx + 48 + q * 9, g - 96 + q, 3, 96 - q, q % 2 ? C.woodL : '#C99A66', ' rx="1.5"') + rect(sx + 48 + q * 9, g - 96 + q, 3, 6, C.red);
                break;
              case 'karate':
                o += rect(sx + 50, g - 104, 3, 104, C.navyL) + rect(sx + 50, g - 104, 30, 3, C.navyL) + rect(sx + 70, g - 102, 2, 14, '#888') + rect(sx + 62, g - 88, 18, 44, C.red, ' rx="8"') + rect(sx + 62, g - 72, 18, 4, '#9b0710');
                break;
              case 'gymnastics':
                o += rect(sx + 30, g - 36, 84, 7, C.woodL, ' rx="3"') + rect(sx + 30, g - 36, 84, 2, '#FFFFFF', ' opacity="0.4"') + rect(sx + 40, g - 29, 4, 29, C.navyL) + rect(sx + 100, g - 29, 4, 29, C.navyL) + rect(sx + 36, g - 2, 14, 2, C.navy) + rect(sx + 96, g - 2, 14, 2, C.navy);
                break;
              case 'arts':
                var ex = sx + 34;
                o += pth('M' + P2(ex, g) + ' L' + P2(ex + 16, g - 86) + ' L' + P2(ex + 19, g - 86) + ' L' + P2(ex + 6, g) + 'Z', C.woodD) + pth('M' + P2(ex + 34, g) + ' L' + P2(ex + 18, g - 86) + ' L' + P2(ex + 21, g - 86) + ' L' + P2(ex + 38, g) + 'Z', C.woodD);
                o += rect(ex - 2, g - 80, 44, 54, '#FFFDF6', ' rx="1.5"') + rect(ex - 4, g - 26, 48, 4, C.wood);
                o += pth('M' + P2(ex + 2, g - 40) + ' Q' + P2(ex + 14, g - 58) + ' ' + P2(ex + 24, g - 44) + ' Q' + P2(ex + 32, g - 34) + ' ' + P2(ex + 38, g - 46) + ' L' + P2(ex + 38, g - 30) + ' L' + P2(ex + 2, g - 30) + 'Z', C.grass);
                o += circ(ex + 30, g - 66, 7, C.gold) + pth('M' + P2(ex + 4, g - 72) + ' q6 -4 12 0', 'none', ' stroke="' + C.blue + '" stroke-width="1.5"');
                o += rect(sx + 82, g - 10, 9, 10, C.red, ' rx="1.5"') + rect(sx + 93, g - 8, 9, 8, C.blue, ' rx="1.5"') + rect(sx + 104, g - 9, 9, 9, C.gold, ' rx="1.5"');
                break;
              case 'badminton':
                o += netArt(sx + 50, g, 60, 80, 7);
                o += pth('M' + P2(sx + 30, g - 110) + ' l3.5 6 l-7 0z', '#FFFFFF') + circ(sx + 30, g - 103.5, 2.2, C.goldL);
                break;
              case 'volleyball':
                o += netArt(sx + 48, g, 70, 96, 9);
                break;
              case 'read':
                o += rect(sx + 40, g - 90, 60, 90, C.wood) + rect(sx + 44, g - 86, 52, 84, C.woodD);
                for (var s2 = 0; s2 < 3; s2++) for (var bk = 0; bk < 6; bk++) o += rect(sx + 47 + bk * 8, g - 84 + s2 * 28, 6, 24, [C.red, C.emerald, C.gold, C.blue, '#F4F1E6', C.navyL][(bk + s2) % 6]);
                break;
              case 'trophy':
                o += rect(sx + 40, g - 30, 40, 30, C.stone) + circ(sx + 60, g - 44, 10, C.gold);
                break;
            }
          });
          // scoreboard + bunting
          o += bunting(X(100), X(980), gy(500) - 170, 8);
          o += tree(X(990), gy(990), 0.9, 'palm');
          return o;
        };
        art.drawFront = function () { // field lines + mats
          var o = '', acts = art.acts || [];
          o += pth('M' + P2(X(0), -terrainH(X(0)) + 3), 'none');
          acts.forEach(function (a, k) {
            var sx = list[k], g = -terrainH(sx);
            if (a === 'karate') o += pth('M' + P2(sx - 46, g + 0.5) + ' L' + P2(sx + 46, g + 0.5) + ' L' + P2(sx + 52, g + 5) + ' L' + P2(sx - 52, g + 5) + 'Z', C.blue, ' opacity="0.85"') + pth('M' + P2(sx - 20, g + 0.5) + ' L' + P2(sx + 20, g + 0.5) + ' L' + P2(sx + 23, g + 5) + ' L' + P2(sx - 23, g + 5) + 'Z', C.red, ' opacity="0.9"');
            if (a === 'gymnastics') o += pth('M' + P2(sx - 50, g + 0.5) + ' L' + P2(sx + 60, g + 0.5) + ' L' + P2(sx + 66, g + 5) + ' L' + P2(sx - 56, g + 5) + 'Z', '#3E7FC1', ' opacity="0.9"');
            if (a === 'badminton' || a === 'volleyball') o += pth('M' + P2(sx - 60, g + 3) + ' L' + P2(sx + 170, g + 3), 'none', ' stroke="#FFFFFF" stroke-width="1.4" opacity="0.7"');
          });
          return o;
        };
        art.useActions = true;
        break;
      }
      case 'podium': {
        var pc = stations[0] != null ? stations[0] - x0 : 500;
        addK(X(pc - 120), 0, 'l'); addK(X(pc - 96), 10, 'p'); addK(X(pc - 78), 20, 'p'); addK(X(pc - 30), 34, 'p'); addK(X(pc + 30), 14, 'p'); addK(X(pc + 78), 0, 'p'); addK(X(1000), 0, 'l');
        art.draw = function () {
          var o = '', p = X(pc), g = 0;
          g = 26;
          o += rect(p - 190, g - 190, 380, 120, '#F5EEDD', ' rx="6"') + rect(p - 190, g - 190, 380, 4, C.gold, ' rx="2"') + rect(p - 190, g - 74, 380, 4, C.ivoryDD);
          o += txt(p, g - 166, 'OUR WINNERS', 12, C.navy, ' font-weight="700" letter-spacing="3" font-family="Georgia,serif"');
          var ws = [['National', 'Wushu'], ['National', 'Grappling'], ['Science', 'Exhibition']];
          ws.forEach(function (w, k) {
            var mx = p - 120 + k * 120;
            o += pth('M' + P2(mx - 6, g - 150) + ' L' + P2(mx, g - 136) + ' L' + P2(mx + 6, g - 150) + 'Z', k === 1 ? C.red : C.emerald) + circ(mx, g - 128, 9, C.gold) + circ(mx, g - 128, 5.5, C.goldL) + txt(mx, g - 125.5, '★', 7, C.goldD);
            o += txt(mx, g - 104, w[0], 7, C.navyL, ' font-family="Arial,sans-serif"') + txt(mx, g - 94, w[1], 8.5, C.navy, ' font-weight="700" font-family="Arial,sans-serif"');
          });
          o += rect(p - 186, g - 70, 3, 96, C.navyL) + rect(p + 183, g - 70, 3, 96, C.navyL);
          o += bunting(p - 260, p + 260, g - 212, 10);
          o += tree(X(120), gy(120), 1) + tree(X(900), gy(900), 0.85, 'palm');
          return o;
        };
        art.drawFront = function () {
          var o = '', p = X(pc);
          var blocks = [[p - 78, p - 30, 20, '2', '#DADDE3', '#B9BEC9'], [p - 30, p + 30, 34, '1', C.goldL, C.gold], [p + 30, p + 78, 14, '3', '#D7A47A', '#B9845A']];
          o += rect(p - 96, -10, 18, 10, C.stone) + rect(p - 96, -10, 18, 2, '#FFFFFF', ' opacity="0.5"');
          blocks.forEach(function (b) {
            o += rect(b[0], -b[2], b[1] - b[0], b[2] + 2, b[4]) + rect(b[0], -b[2], b[1] - b[0], 3, '#FFFFFF', ' opacity="0.5"') + rect(b[1] - 8, -b[2], 8, b[2] + 2, b[5], ' opacity="0.6"');
            o += txt((b[0] + b[1]) / 2, -b[2] / 2 + 5, b[3], 13, C.navy, ' font-weight="700" font-family="Georgia,serif"');
          });
          return o;
        };
        break;
      }
      case 'courtyard': {
        addK(X(200), 6); addK(X(480), 22); addK(X(700), 10); addK(X(1000), 0);
        art.draw = function () {
          var o = '';
          o += tree(X(120), gy(120), 1.15) + lamp(X(330), gy(330)) + lamp(X(860), gy(860));
          var b1 = X(600), g1 = gy(600);
          o += bench(b1, g1, 1.25) + adultFigure(b1 - 18, g1 - 18, 'mom', 1) + adultFigure(b1 + 14, g1 - 18, 'dad', 1);
          o += quote(b1 - 8, g1 - 120, '“They feel at home here.”');
          var b2 = X(780), g2 = gy(780);
          o += bench(b2, g2, 1.1) + adultFigure(b2 - 4, g2 - 16, 'dad', 1);
          o += quote(b2 + 10, g2 - 108, '“Values + results.”');
          o += tree(X(940), gy(940), 0.9, 'palm') + flowers(X(420), gy(420), 12, 51) + bush(X(250), gy(250), 1.2);
          return o;
        };
        break;
      }
      case 'stage': {
        addK(X(250), 8); addK(X(500), 0); addK(X(760), 6); addK(X(1000), 0);
        art.draw = function () {
          var o = '', s0 = X(330), s1 = X(860), g = gy(600) - 2;
          o += rect(s0, g - 44, s1 - s0, 44, C.navy) + rect(s0, g - 46, s1 - s0, 4, C.gold);
          o += rect(s0 + 10, g - 230, s1 - s0 - 20, 186, '#2B1C3A');
          o += pth('M' + P2(s0, g - 240) + ' L' + P2(s0 + 90, g - 240) + ' Q' + P2(s0 + 60, g - 150) + ' ' + P2(s0 + 30, g - 46) + ' L' + P2(s0, g - 46) + 'Z', C.emerald) + pth('M' + P2(s1, g - 240) + ' L' + P2(s1 - 90, g - 240) + ' Q' + P2(s1 - 60, g - 150) + ' ' + P2(s1 - 30, g - 46) + ' L' + P2(s1, g - 46) + 'Z', C.emerald);
          o += pth('M' + P2(s0 + 20, g - 240) + ' Q' + P2(s0 + 50, g - 150) + ' ' + P2(s0 + 18, g - 46), 'none', ' stroke="' + C.emD + '" stroke-width="5"') + pth('M' + P2(s1 - 20, g - 240) + ' Q' + P2(s1 - 50, g - 150) + ' ' + P2(s1 - 18, g - 46), 'none', ' stroke="' + C.emD + '" stroke-width="5"');
          o += rect(s0 - 6, g - 254, s1 - s0 + 12, 20, C.gold, ' rx="3"');
          for (var k = s0; k < s1; k += 24) o += pth('M' + P2(k, g - 234) + ' Q' + P2(k + 12, g - 222) + ' ' + P2(k + 24, g - 234) + 'Z', C.goldD);
          o += pth('M' + P2((s0 + s1) / 2 - 60, g - 46) + ' L' + P2((s0 + s1) / 2 - 18, g - 220) + ' L' + P2((s0 + s1) / 2 + 18, g - 220) + ' L' + P2((s0 + s1) / 2 + 60, g - 46) + 'Z', '#FFF2C4', ' opacity="0.16"');
          o += rect((s0 + s1) / 2 - 110, g - 200, 220, 38, C.ivory, ' rx="4"') + txt((s0 + s1) / 2, g - 184, 'ANNUAL DAY', 13, C.navy, ' font-weight="700" letter-spacing="3" font-family="Georgia,serif"') + txt((s0 + s1) / 2, g - 170, 'Sports Day · Science Expo · Silambam Show', 6.4, C.emerald, ' font-family="Arial,sans-serif"');
          o += bunting(s0 - 40, s1 + 40, g - 262, 12);
          // chairs/audience silhouettes
          for (var c = s0 + 40; c < s1 - 20; c += 46) o += rect(c, g + 1 - 20, 22, 4, C.navyL, ' rx="1"') + rect(c, g + 1 - 34, 4, 34, C.navyL) + rect(c + 18, g + 1 - 16, 3, 16, C.navyL);
          o += tree(X(150), gy(150), 0.95) + tree(X(950), gy(950), 0.9, 'palm');
          return o;
        };
        break;
      }
      case 'office': {
        addK(X(420), 0, 'l'); addK(X(600), 18, 'l'); addK(X(900), 18, 'l'); addK(X(1000), 0);
        art.draw = function () {
          var o = '', b0 = X(560), b1 = X(920), g = -18;
          o += rect(b0, g - 170, b1 - b0, 170, '#F3EBDA') + rect(b1 - 50, g - 170, 50, 170, C.ivoryD) + rect(b0 - 8, g - 184, b1 - b0 + 16, 16, C.navy, ' rx="3"') + rect(b0 - 8, g - 170, b1 - b0 + 16, 3, C.gold);
          var dx = X(700);
          o += rect(dx - 34, g - 112, 68, 112, C.emerald, ' rx="3"') + rect(dx - 28, g - 106, 56, 106, '#5B3B26') + rect(dx - 24, g - 100, 22, 60, '#BFDCE6') + rect(dx + 2, g - 100, 22, 60, '#BFDCE6') + circ(dx - 5, g - 50, 2, C.gold) + circ(dx + 5, g - 50, 2, C.gold);
          o += rect(dx - 60, g - 146, 120, 26, C.navy, ' rx="4"') + rect(dx - 60, g - 146, 120, 2.5, C.gold) + txt(dx, g - 129, 'ADMISSIONS', 11, C.goldL, ' font-weight="700" letter-spacing="2.5" font-family="Arial,sans-serif"');
          o += rect(dx + 46, g - 98, 34, 16, '#F4F1E6', ' rx="2"') + txt(dx + 63, g - 87, 'OPEN', 7.5, C.emerald, ' font-weight="700" font-family="Arial,sans-serif"');
          o += rect(X(800), g - 120, 90, 60, C.woodD, ' rx="3"') + rect(X(804), g - 116, 82, 52, '#E9DFC6') + txt(X(845), g - 104, 'ENQUIRE TODAY', 6.4, C.navy, ' font-weight="700" font-family="Arial,sans-serif"');
          ['LKG – Class X', 'Visit: Mon–Sat', SCHOOL_TEL].forEach(function (s, q) { o += txt(X(845), g - 94 + q * 9, s, 6, q === 2 ? C.emerald : C.navyL, ' font-family="Arial,sans-serif"'); });
          for (var w = 0; w < 2; w++) o += rect(b0 + 22 + w * 54, g - 140, 36, 46, C.emerald, ' rx="3"') + rect(b0 + 26 + w * 54, g - 136, 28, 38, '#BFDCE6');
          o += pot(dx - 52, g) + pot(dx + 52, g) + tree(X(200), gy(200), 1.05) + flowers(X(330), gy(330), 10, 61);
          return o;
        };
        art.drawFront = function () {
          var o = '', a = X(420), b = X(600);
          o += pth('M' + P2(a, 0) + ' L' + P2(b, -18) + ' L' + P2(X(900), -18) + ' L' + P2(X(900), 4) + ' L' + P2(a, 4) + 'Z', C.stone) + pth('M' + P2(a, 0) + ' L' + P2(b, -18) + ' L' + P2(X(900), -18) + ' L' + P2(X(900), -16) + ' L' + P2(b, -16) + ' L' + P2(a, 2) + 'Z', '#FFFFFF', ' opacity="0.5"');
          o += pth('M' + P2(a, -30) + ' L' + P2(b, -48) + ' L' + P2(b, -45) + ' L' + P2(a, -27) + 'Z', C.navyL);
          for (var k = 0; k <= 4; k++) { var px = lerp(a, b, k / 4); o += rect(px - 1, -terrainH(px) - 30, 2, 30, C.navyL); }
          return o;
        };
        break;
      }
      case 'arch': {
        var ac = stations[0] != null ? stations[0] - x0 : 500;
        addK(X(150), 0, 'l'); stairs(X(170), 0, 40, 4, 20); addK(X(1000), 40, 'l');
        world.arch = { x: X(250), center: X(ac + 6) };
        art.draw = function () {
          var o = '', cx = X(ac + 6), g = -40, R0 = 70, R1 = 53, sp = g - 80;
          o += circ(cx, sp, 170, 'url(#rwjGlow)');
          o += pth('M' + P2(cx - R1, g) + ' L' + P2(cx - R1, sp) + ' A' + R1 + ' ' + R1 + ' 0 0 1 ' + P2(cx + R1, sp) + ' L' + P2(cx + R1, g) + 'Z', '#FFF6DA', ' opacity="0.92"');
          o += pth('M' + P2(cx - R0, g) + ' L' + P2(cx - R0, sp) + ' A' + R0 + ' ' + R0 + ' 0 0 1 ' + P2(cx + R0, sp) + ' L' + P2(cx + R0, g) + ' L' + P2(cx + R1, g) + ' L' + P2(cx + R1, sp) + ' A' + R1 + ' ' + R1 + ' 0 0 0 ' + P2(cx - R1, sp) + ' L' + P2(cx - R1, g) + 'Z', C.ivory);
          o += rect(cx + R1, sp, R0 - R1, g - sp, C.ivoryD) + rect(cx - R0 - 4, g - 8, R0 - R1 + 8, 8, C.stoneD) + rect(cx + R1 - 4, g - 8, R0 - R1 + 8, 8, C.stoneD);
          o += pth('M' + P2(cx - R0 - 3, sp) + ' A' + (R0 + 3) + ' ' + (R0 + 3) + ' 0 0 1 ' + P2(cx + R0 + 3, sp) + ' L' + P2(cx + R0 - 2, sp) + ' A' + (R0 - 2) + ' ' + (R0 - 2) + ' 0 0 0 ' + P2(cx - R0 + 2, sp) + 'Z', C.gold);
          for (var k = 0; k < 12; k++) { var a = Math.PI + k * Math.PI / 11; o += circ(cx + Math.cos(a) * (R0 - 8), sp + Math.sin(a) * (R0 - 8), 3.6, k % 2 ? '#F4F1E6' : C.goldL); }
          o += rect(cx - R0 - 4, sp - 2, R0 - R1 + 8, 5, C.gold) + rect(cx + R1 - 4, sp - 2, R0 - R1 + 8, 5, C.gold);
          o += rect(cx - 56, sp - R0 - 20, 112, 17, C.navy, ' rx="3"') + rect(cx - 56, sp - R0 - 20, 112, 2, C.gold) + txt(cx, sp - R0 - 8.3, 'SHAPING FUTURES', 8, C.goldL, ' font-weight="700" letter-spacing="2" font-family="Georgia,serif"');
          o += pot(cx - R0 - 22, g) + pot(cx + R0 + 22, g);
          var cr = rng(77);
          for (var q = 0; q < 40; q++) o += rect(cx - 220 + cr() * 440, g - 30 - cr() * 150, 3, 6, [C.gold, C.emerald, C.red, C.blue, '#FFFFFF'][q % 5], ' opacity="0.85" transform="rotate(' + Math.round(cr() * 180) + ' ' + n(cx - 220 + cr() * 440) + ' ' + n(g - 100) + ')"');
          o += tree(X(80), gy(80), 0.95, 'palm');
          return o;
        };
        art.drawFront = function () {
          var o = '';
          o += rect(X(228), -40, X(1400) - X(228), 44, C.navyM) + rect(X(228), -40, X(1400) - X(228), 4, C.gold);
          o += stoneStairs(X(170), 20, 4, 0, 40);
          return o;
        };
        break;
      }
      default: {
        addK(X(250), 14); addK(X(520), 2); addK(X(760), 18); addK(X(1000), 0);
        art.draw = function () { return tree(X(220), gy(220), 0.9) + lamp(X(520), gy(520)) + bush(X(700), gy(700), 1) + tree(X(840), gy(840), 0.85, 'palm') + flowers(X(380), gy(380), 10, i * 7); };
      }
    }
    return art;
  }
  function netArt(x, g, w, h, cell) {
    var o = rect(x, g - h - 6, 3, h + 6, C.navyL) + rect(x + w, g - h - 6, 3, h + 6, C.navyL);
    o += rect(x + 3, g - h - 4, w - 3, 3, '#FFFFFF');
    var top = g - h - 1, bot = top + h * 0.38;
    for (var xx = x + 3 + cell; xx < x + w; xx += cell) o += rect(xx, top, 0.7, bot - top, '#FFFFFF', ' opacity="0.65"');
    for (var yy = top + cell; yy < bot; yy += cell) o += rect(x + 3, yy, w - 3, 0.7, '#FFFFFF', ' opacity="0.65"');
    return o;
  }
  function zoneSign(x, g, a) {
    var label = { silambam: 'SILAMBAM', karate: 'KARATE', gymnastics: 'GYMNASTICS', arts: 'ARTS', badminton: 'BADMINTON', volleyball: 'VOLLEYBALL', read: 'LIBRARY', trophy: 'WINNERS', wave: 'HELLO' }[a] || a.toUpperCase();
    var w = label.length * 5.4 + 12;
    return rect(x - 1, g - 40, 2.5, 40, C.woodD) + rect(x - w / 2, g - 52, w, 15, C.navy, ' rx="3"') + rect(x - w / 2, g - 52, w, 2, C.gold, ' rx="1"') + txt(x, g - 41.5, label, 7, '#F4F1E6', ' font-weight="700" letter-spacing="0.6" font-family="Arial,sans-serif"');
  }
  function pot(x, g) { return pth('M' + P2(x - 8, g - 14) + ' L' + P2(x + 8, g - 14) + ' L' + P2(x + 6, g) + ' L' + P2(x - 6, g) + 'Z', '#B7643E') + circ(x - 4, g - 20, 7, C.leaf) + circ(x + 4, g - 22, 8, C.leafL) + circ(x, g - 28, 6, C.leaf); }
  function quote(x, y, s) {
    var w = s.length * 3.9 + 16;
    return rect(x - w / 2, y - 12, w, 20, '#FFFFFF', ' rx="10" opacity="0.94"') + pth('M' + P2(x - 4, y + 7) + ' L' + P2(x + 2, y + 15) + ' L' + P2(x + 5, y + 7) + 'Z', '#FFFFFF', ' opacity="0.94"') + txt(x, y + 1.5, s, 7, C.navy, ' font-style="italic" font-family="Georgia,serif"');
  }

  function buildFarLayer(total) {
    var o = '', x0 = -1600, x1 = total * 0.25 + 1600, d1 = 'M' + P2(x0, 300), d2 = 'M' + P2(x0, 300), x;
    for (x = x0; x <= x1; x += 20) d1 += ' L' + P2(x, -60 - 34 * Math.sin(x / 210) - 18 * Math.sin(x / 73 + 1.3) - 10 * Math.sin(x / 37));
    d1 += ' L' + P2(x1, 300) + 'Z';
    for (x = x0; x <= x1; x += 20) d2 += ' L' + P2(x, -26 - 22 * Math.sin(x / 160 + 2) - 12 * Math.sin(x / 61) - 6 * Math.sin(x / 29 + 0.4));
    d2 += ' L' + P2(x1, 300) + 'Z';
    o += '<path class="rwj-far1" d="' + d1 + '" fill="#7FA6A8" opacity="0.55"/>';
    o += '<path class="rwj-far2" d="' + d2 + '" fill="#5E8C83" opacity="0.6"/>';
    return o;
  }
  function buildMidLayer(total) {
    var o = '', r = rng(4242), x0 = -1400, x1 = total * 0.55 + 1400, x, d = 'M' + P2(x0, 300);
    for (x = x0; x <= x1; x += 16) d += ' L' + P2(x, -10 - 8 * Math.sin(x / 120) - 5 * Math.sin(x / 47 + 2));
    d += ' L' + P2(x1, 300) + 'Z';
    var items = '';
    for (x = x0; x < x1; x += 70 + r() * 110) {
      var by = -10 - 8 * Math.sin(x / 120) - 5 * Math.sin(x / 47 + 2) + 4, k = r(), s = 0.55 + r() * 0.35;
      if (k < 0.45) items += midPalm(x, by, s);
      else if (k < 0.8) items += circ(x, by - 34 * s, 26 * s, '#4E806A') + circ(x + 16 * s, by - 24 * s, 18 * s, '#467560') + rect(x - 2, by - 14 * s, 4, 14 * s, '#4C5B54');
      else items += rect(x - 26 * s, by - 40 * s, 52 * s, 40 * s, '#A9B9B4') + pth('M' + P2(x - 30 * s, by - 40 * s) + ' L' + P2(x, by - 58 * s) + ' L' + P2(x + 30 * s, by - 40 * s) + 'Z', '#8C6E5E') + rect(x - 8 * s, by - 24 * s, 10 * s, 12 * s, '#7F9792');
    }
    o += '<g opacity="0.78">' + items + '<path d="' + d + '" fill="#5F927A"/></g>';
    return o;
  }
  function midPalm(x, g, s) {
    var o = pth('M' + P2(x - 1.5, g) + ' Q' + P2(x - 4 * s, g - 50 * s) + ' ' + P2(x + 3 * s, g - 96 * s) + ' L' + P2(x + 5 * s, g - 96 * s) + ' Q' + P2(x - 1 * s, g - 50 * s) + ' ' + P2(x + 1.5, g) + 'Z', '#566A5E');
    for (var i = 0; i < 5; i++) { var a = -165 + i * 42 + (i > 1 ? 40 : 0), cx = x + 4 * s, cy = g - 96 * s, L = 34 * s; o += pth('M' + P2(cx, cy) + ' Q' + P2(cx + Math.cos(a * D2R) * L * 0.5, cy - 12 * s) + ' ' + P2(cx + Math.cos(a * D2R) * L, cy + Math.sin(a * D2R) * L * 0.6 + 10 * s) + ' Q' + P2(cx + Math.cos(a * D2R) * L * 0.5, cy - 4 * s) + ' ' + P2(cx, cy + 2) + 'Z', '#4A7A62'); }
    return o;
  }
  function buildFgLayer(total) {
    var o = '', r = rng(99), x0 = -2000, x1 = total * 1.3 + 2000;
    for (var x = x0; x < x1; x += 90 + r() * 200) {
      var s = 0.8 + r() * 0.8, c = r() < 0.5 ? '#3E6E3A' : '#4C7F43';
      o += pth('M' + P2(x - 8 * s, 0) + ' Q' + P2(x - 10 * s, -16 * s) + ' ' + P2(x - 16 * s, -26 * s) + ' Q' + P2(x - 4 * s, -14 * s) + ' ' + P2(x - 2 * s, 0) + 'Z', c);
      o += pth('M' + P2(x - 3 * s, 0) + ' Q' + P2(x, -22 * s) + ' ' + P2(x + 2 * s, -34 * s) + ' Q' + P2(x + 4 * s, -18 * s) + ' ' + P2(x + 4 * s, 0) + 'Z', shade(c, 0.08));
      o += pth('M' + P2(x + 2 * s, 0) + ' Q' + P2(x + 10 * s, -12 * s) + ' ' + P2(x + 18 * s, -20 * s) + ' Q' + P2(x + 10 * s, -6 * s) + ' ' + P2(x + 8 * s, 0) + 'Z', c);
      if (r() < 0.35) o += circ(x + 2 * s, -36 * s, 2.6 * s, r() < 0.5 ? C.goldL : '#F4F1E6');
    }
    return o;
  }

  /* ============================================================ STATE */
  var host, shell, stage, svg, gSky, skyTop, skyBot, gSun, gFar, gMid, gWorld, gFg, gWorldBack, gGround, gWorldFront, gFlags, gChar, shadowEl;
  var capCls, capScene, pillBadge, btn, clockHands = null;
  var secs = [], vw = 0, vh = 0, docH = 0, heroEnd = 0;
  var S = {
    x: 0, tx: 0, v: 0, face: 1, faceD: 1, phase: 0, gaitW: 0, run: 0, hipY: 0, camH: 0, axE: 0.5,
    act: null, actTarget: null, aw: 0, at: 0, lastScrollT: 0, waveUntil: 0,
    ci: 0, grad: false, avatar: DEFAULT_AVATAR, P: null, Pfrom: null, Pto: null, morphT: 1,
    mode: 'band', geoFrom: null, geoT: 1, geo: null, collapsed: false, running: false, lastT: 0, calm: false,
    segIndex: 0, segType: 'gate', capFly: 0, preview: null, lastLabel: '', lastScene: ''
  };
  var publicState = { age: 'lkg', classLabel: 'LKG', classIndex: 0, segment: 'gate', scene: '', action: null, x: 0, mode: 'band', avatar: DEFAULT_AVATAR };

  /* ---------------------------------------------------------- DOM build */
  function mount() {
    host = doc.getElementById('journey');
    if (!host) { host = doc.createElement('div'); host.id = 'journey'; doc.body.appendChild(host); }
    host.classList.add('rwj');
    host.innerHTML = '';
    shell = doc.createElement('div'); shell.className = 'rwj-shell'; host.appendChild(shell);
    stage = doc.createElement('div'); stage.className = 'rwj-stage'; stage.setAttribute('aria-hidden', 'true'); shell.appendChild(stage);
    svg = el('svg', { 'class': 'rwj-svg', focusable: 'false', preserveAspectRatio: 'none' });
    stage.appendChild(svg);
    var defs = el('defs', {}, svg);
    defs.innerHTML = '<linearGradient id="rwjSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6EA6D6"/><stop offset="1" stop-color="#E3EEF2"/></linearGradient>' +
      '<radialGradient id="rwjSun"><stop offset="0" stop-color="#FFF6D8"/><stop offset="0.35" stop-color="#FFE7A3" stop-opacity="0.9"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="rwjGlow"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.95"/><stop offset="0.4" stop-color="#FFF1C2" stop-opacity="0.6"/><stop offset="1" stop-color="#FFE3A0" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="rwjSoil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + C.soil + '"/><stop offset="0.5" stop-color="' + C.soilD + '"/></linearGradient>' +
      '<linearGradient id="rwjBoard" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.08"/><stop offset="1" stop-color="#000000" stop-opacity="0.12"/></linearGradient>';
    skyTop = defs.querySelector('stop'); skyBot = defs.querySelectorAll('stop')[1];
    gSky = el('rect', { x: 0, y: 0, width: '100%', height: '100%', fill: 'url(#rwjSky)', 'class': 'rwj-sky' }, svg);
    gSun = el('g', { 'class': 'rwj-sun' }, svg);
    el('circle', { r: 40, fill: 'url(#rwjSun)' }, gSun); el('circle', { r: 11, fill: '#FFF4CF' }, gSun);
    gFar = el('g', {}, svg); gMid = el('g', {}, svg);
    gWorld = el('g', {}, svg);
    gWorldBack = el('g', {}, gWorld); gGround = el('g', {}, gWorld); gWorldFront = el('g', {}, gWorld); gFlags = el('g', {}, gWorld);
    shadowEl = el('ellipse', { fill: '#10200f', opacity: 0.22 }, gWorld);
    gChar = el('g', {}, gWorld);
    buildRig(gChar);
    gFg = el('g', { 'class': 'rwj-fg' }, svg);
    // caption
    var cap = doc.createElement('div'); cap.className = 'rwj-cap'; cap.setAttribute('aria-hidden', 'true');
    cap.innerHTML = '<span class="rwj-cls"></span><span class="rwj-scene"></span>';
    shell.appendChild(cap);
    capCls = cap.firstChild; capScene = cap.lastChild;
    pillBadge = doc.createElement('span'); pillBadge.className = 'rwj-badge'; stage.appendChild(pillBadge);
    // toggle
    btn = doc.createElement('button'); btn.type = 'button'; btn.className = 'rwj-toggle';
    btn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 6 8 10.5 12.5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    btn.addEventListener('click', function () {
      // a page-requested pill (data-auto-pill) is opened by the visitor's tap and stays open
      if (host.hasAttribute('data-auto-pill')) { host.removeAttribute('data-auto-pill'); host.setAttribute('data-auto-pill-off', ''); setCollapsed(false); }
      else setCollapsed(!S.collapsed);
    });
    shell.appendChild(btn);
    updateToggle();
  }
  function updateToggle() {
    var shut = S.collapsed || host.hasAttribute('data-auto-pill');
    btn.setAttribute('aria-expanded', shut ? 'false' : 'true');
    btn.setAttribute('aria-label', shut ? 'Show the journey window' : 'Minimise the journey window');
  }
  function setCollapsed(v) {
    S.collapsed = !!v; store(LS_COL, S.collapsed ? '1' : '0'); updateToggle(); kick();
  }

  /* ------------------------------------------------------- world build */
  var sig = '';
  function buildWorld() {
    var list = secs.map(function (s) { return s.type + ':' + s.actions.join(','); }).join('|');
    if (list === sig && world.segs.length) return;
    sig = list;
    world.knots = []; world.bridges = []; world.flags = []; world.arch = null; world.segs = [];
    addK(-3000, 0, 'l'); addK(0, 0, 'l');
    var N = Math.max(1, secs.length);
    world.total = N * SEG;
    var arts = [];
    for (var i = 0; i < N; i++) {
      var s = secs[i] || { type: 'gate', actions: [] };
      var st = stationsFor(i, s.actions);
      var a = buildSegment(s.type, i, st, i === 0);
      a.acts = s.actions.slice();
      arts.push(a);
      world.segs.push({ type: s.type, x0: i * SEG, stations: st, actions: s.actions, art: a });
    }
    addK(world.total + 3000, terrainH(world.total), 'l');
    world.knots.sort(function (p, q) { return p.x - q.x; });
    // dedupe equal x (keep last)
    var K = [];
    world.knots.forEach(function (k) { if (K.length && Math.abs(K[K.length - 1].x - k.x) < 0.01) K[K.length - 1] = k; else K.push(k); });
    world.knots = K;
    // art
    var back = '', front = '';
    world.segs.forEach(function (sg) {
      if (sg.art.draw) { try { back += sg.art.draw(); } catch (e) { /* keep going */ } }
      if (sg.art.drawFront) { try { front += sg.art.drawFront(); } catch (e2) { } }
    });
    // end-of-world light
    gWorldBack.innerHTML = back;
    gWorldFront.innerHTML = front;
    // ground: three stacked tones of the same silhouette
    var d = 'M' + P2(-3000, 600), x, K2 = world.knots;
    for (var k = 0; k < K2.length - 1; k++) {
      var a = K2[k], b = K2[k + 1];
      if (b.t === 'p') { d += ' L' + P2(a.x, -a.h) + ' L' + P2(b.x, -a.h) + ' L' + P2(b.x, -b.h); continue; }
      for (x = a.x; x < b.x; x += (b.x - a.x > 2000 ? 200 : 8)) d += ' L' + P2(x, -visH(x));
      d += ' L' + P2(b.x, -visH(b.x));
    }
    d += ' L' + P2(world.total + 3000, 600) + 'Z';
    gGround.innerHTML = '<path d="' + d + '" fill="' + C.grassL + '"/>' +
      '<path d="' + d + '" fill="' + C.grass + '" transform="translate(0 2.6)"/>' +
      '<path d="' + d + '" fill="' + C.grassD + '" transform="translate(0 7)"/>' +
      '<path d="' + d + '" fill="url(#rwjSoil)" transform="translate(0 11)"/>';
    // dynamic clock
    clockHands = null;
    world.segs.forEach(function (sg) {
      if (sg.art.dynamic && sg.art.dynamic.clock != null) {
        var cx = sg.art.dynamic.clock, g = -terrainH(cx) - 118;
        var cg = el('g', { transform: 'translate(' + n(cx) + ' ' + n(g) + ')' }, gWorldBack);
        var hh = el('rect', { x: -1.2, y: -9, width: 2.4, height: 10, rx: 1, fill: C.navy }, cg);
        var mh = el('rect', { x: -0.8, y: -14, width: 1.6, height: 15, rx: 0.8, fill: C.emerald }, cg);
        el('circle', { r: 1.8, fill: C.gold }, cg);
        clockHands = { h: hh, m: mh, seg: sg };
      }
    });
    // flags
    buildFlags();
    gFar.innerHTML = buildFarLayer(world.total);
    gMid.innerHTML = buildMidLayer(world.total);
    gFg.innerHTML = buildFgLayer(world.total);
  }
  function stationsFor(i, acts) {
    var k = acts.length, out = [];
    for (var j = 0; j < k; j++) out.push(i * SEG + (j + 0.5) / k * SEG);
    return out;
  }
  function buildFlags() {
    gFlags.innerHTML = '';
    var first = 150, last = world.arch ? world.arch.x - 250 - SEG * 0.5 : world.total - SEG * 0.3;
    if (last < first + 600) last = Math.max(first + 600, world.total - 100);
    for (var i = 0; i < 12; i++) {
      var fx = lerp(first, last, i / 11);
      world.segs.forEach(function (sg) { sg.stations.forEach(function (sx) { if (Math.abs(fx - sx) < 80) fx = fx < sx ? sx - 80 : sx + 80; }); });
      for (var guard = 0; guard < 6 && Math.abs(terrainH(fx - 6) - terrainH(fx + 6)) > 3; guard++) fx += 14;
      // nudge off stair risers
      var g = -groundUnderFoot(fx - 4, fx + 4);
      var f = el('g', { 'class': 'rwj-flag', transform: 'translate(' + n(fx) + ' ' + n(g) + ')' }, gFlags);
      el('rect', { x: -1.3, y: -78, width: 2.6, height: 78, fill: '#E9E5DA', rx: 1.2 }, f);
      el('circle', { cx: 0, cy: -80, r: 3, fill: C.gold }, f);
      el('path', { 'class': 'rwj-pennant', d: 'M1.3 -76 L46 -76 L38 -64 L46 -52 L1.3 -52Z' }, f);
      var t = el('text', { x: 20, y: -59.5, 'font-size': CLASSES[i].length > 3 ? 10 : 12, 'text-anchor': 'middle', 'font-weight': 700, 'font-family': 'Georgia, serif', fill: '#FFFFFF' }, f);
      t.textContent = CLASSES[i];
      world.flags.push({ x: fx, el: f });
    }
  }

  /* ------------------------------------------------------- measuring */
  function measure() {
    vw = win.innerWidth; vh = win.innerHeight; docH = Math.max(doc.documentElement.scrollHeight, doc.body ? doc.body.scrollHeight : 0);
    var y = win.scrollY || win.pageYOffset || 0;
    var nodes = doc.querySelectorAll('[data-journey]');
    secs = [];
    for (var i = 0; i < nodes.length; i++) {
      var nd = nodes[i], r = nd.getBoundingClientRect(), type = (nd.getAttribute('data-journey') || 'generic').trim().toLowerCase();
      if (!SKY[type]) type = SKY[type] ? type : (type in SCENE ? type : 'generic');
      var raw = nd.getAttribute('data-actions'), one = nd.getAttribute('data-action'), acts;
      if (raw != null) acts = raw.split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
      else if (one) acts = [one.trim().toLowerCase()];
      else acts = (DEFAULT_ACTIONS[type] || []).slice();
      if (acts.length === 1 && acts[0] === 'none') acts = [];
      secs.push({ el: nd, type: type, actions: acts, top: r.top + y, h: Math.max(1, r.height), label: nd.getAttribute('data-journey-label') || SCENE[type] || SCENE.generic,
                  stEls: nd.querySelectorAll('[data-station]') });
    }
    if (!secs.length) secs.push({ el: null, type: 'gate', actions: [], top: 0, h: vh * 2, label: SCENE.gate });
    // host page can lift the dock/pill (e.g. above a mobile action bar) via --rwj-lift
    var hcs = win.getComputedStyle(host);
    S.lift = parseFloat(hcs.getPropertyValue('--rwj-lift')) || 0;
    S.pillLift = parseFloat(hcs.getPropertyValue('--rwj-pill-lift'));
    if (isNaN(S.pillLift)) S.pillLift = S.lift;
    buildWorld();
    var hero = secs[0];
    heroEnd = hero.h > vh * 1.2 ? hero.top + (hero.h - vh) * 0.55 : hero.top + hero.h * 0.55;
  }

  /* scroll -> world x (+ held action) */
  function mapScroll(y) {
    var c = y + vh * 0.5, last = secs.length - 1;
    for (var i = 0; i <= last; i++) {
      var s = secs[i], start = s.top, end = s.top + s.h;
      if (i === 0) start = Math.min(Math.max(start, vh * 0.5, heroEnd + vh * 0.5), end - 1);
      if (i === last) end = Math.max(start + 1, Math.min(end, docH - vh * 0.5));
      if (c < start) return { x: i * SEG, act: null, i: Math.max(0, i - (i ? 1 : 0)) };
      if (c < end || i === last) {
        if (s.stEls && s.stEls.length && s.stEls.length === s.actions.length && world.segs[i] && world.segs[i].stations.length === s.actions.length) return domMap(i, s);
        var p = clamp((c - start) / (end - start), 0, 1);
        return localMap(i, p);
      }
    }
    return { x: world.total, act: null, i: last };
  }
  /* stations tied to real elements: the action plays while its card is centred on screen */
  function domMap(i, s) {
    var els = s.stEls, cx = vw / 2, best = 0, bd = Infinity, cs = [], w = 0;
    for (var j = 0; j < els.length; j++) {
      var r = els[j].getBoundingClientRect(), c = (r.left + r.right) / 2;
      cs.push(c); if (Math.abs(c - cx) < bd) { bd = Math.abs(c - cx); best = j; w = r.width; }
    }
    var st = world.segs[i].stations, x0 = i * SEG, acts = s.actions;
    if (bd < Math.max(40, w * 0.35)) { var a = acts[best] === 'walk' ? null : acts[best]; return { x: st[best], act: a, i: i }; }
    var k = cs[best] > cx ? best - 1 : best;
    if (k < 0) return { x: lerp(x0, st[0], clamp(1 - (cs[0] - cx) / vw, 0, 1)), act: null, i: i };
    if (k >= els.length - 1) return { x: lerp(st[st.length - 1], x0 + SEG, clamp((cx - cs[els.length - 1]) / vw, 0, 1)), act: null, i: i };
    return { x: lerp(st[k], st[k + 1], clamp((cx - cs[k]) / (cs[k + 1] - cs[k]), 0, 1)), act: null, i: i };
  }
  function localMap(i, p) {
    var sg = world.segs[i], acts = sg ? sg.actions : [];
    var x0 = i * SEG;
    var st = sg ? sg.stations : [];
    if (!acts.length || !st.length) return { x: x0 + p * SEG, act: null, i: i };
    var k = acts.length, r = p * k, j = Math.min(k - 1, Math.floor(r)), q = r - j;
    var a0 = x0 + j / k * SEG, sx = st[j], a1 = x0 + (j + 1) / k * SEG, act = acts[j] === 'walk' ? null : acts[j];
    if (!act) return { x: x0 + p * SEG, act: null, i: i };
    var lastHold = (i === world.segs.length - 1 && j === k - 1);
    if (q < 0.3) return { x: lerp(a0, sx, sstep(q / 0.3)), act: null, i: i };
    if (q < 0.75 || lastHold) return { x: sx, act: act, i: i };
    return { x: lerp(sx, a1, sstep((q - 0.75) / 0.25)), act: null, i: i };
  }

  /* ----------------------------------------------------------- geometry */
  function geoFor(mode) {
    var mob = vw < 640, P = S.P, bh = P ? bodyH(P) : 80;
    if (mode === 'band') {
      var hBand = (mob ? 0.3 : 0.34) * vh;
      return { l: 0, b: 0, w: vw, h: hBand, r: 0, vh: mob ? 200 : 120, ax: parseFloat(host.getAttribute('data-band-anchor')) || 0.5, gy: mob ? 0.2 : 0.22, focus: 0, sky: 0, chrome: 0 };
    }
    var lift = S.lift || 0;
    if (mode === 'pill') {
      var ps = mob ? 56 : 64;
      return { l: mob ? 12 : 20, b: (mob ? 12 : 20) + (S.pillLift != null ? S.pillLift : lift), w: ps, h: ps, r: ps / 2, vh: bh * 0.62 + 6, ax: 0.5, gy: 0.5, focus: bh * 0.72, sky: 1, chrome: 1 };
    }
    return mob ? { l: 12, b: 12 + lift, w: 200, h: 104, r: 16, vh: 185, ax: 0.38, gy: 0.22, focus: 0, sky: 1, chrome: 1 }
      : (vh < 820 ? { l: 16, b: 16 + lift, w: 276, h: 138, r: 18, vh: 180, ax: 0.38, gy: 0.19, focus: 0, sky: 1, chrome: 1 }   /* short laptop screens */
                  : { l: 20, b: 20 + lift, w: 340, h: 170, r: 20, vh: 190, ax: 0.38, gy: 0.19, focus: 0, sky: 1, chrome: 1 });
  }
  function lerpGeo(a, b, t) { var o = {}; for (var k in b) o[k] = lerp(a[k], b[k], t); return o; }

  /* --------------------------------------------------------------- loop */
  function kick() {
    S.lastScrollT = performance.now();
    if (!S.running && !doc.hidden) { S.running = true; S.lastT = 0; requestAnimationFrame(frame); }
  }

  var lastGeoStr = '', lastVB = '';
  function frame(now) {
    if (doc.hidden) { S.running = false; return; }
    var dt = S.lastT ? Math.min(0.05, (now - S.lastT) / 1000) : 1 / 60;
    S.lastT = now;
    var calm = S.calm = calmNow();
    host.classList.toggle('is-calm', calm);
    var y = win.scrollY || win.pageYOffset || 0;   // single scroll read per frame
    var m = mapScroll(y);
    S.tx = m.x;
    var pv = S.preview;

    /* ---- locomotion */
    var prevX = S.x;
    if (pv && pv.x != null) { S.tx = pv.x; if (pv.snap) S.x = pv.x; }
    if (calm) S.x = S.tx;
    else {
      var diff = S.tx - S.x;
      if (Math.abs(diff) > SEG * 2.5) S.x = S.tx - Math.sign(diff) * 40; // long jump (nav click): teleport close
      else {
        var maxV = 1150 * dt, step = diff * damp(5.5, dt);
        S.x += clamp(step, -maxV, maxV);
      }
    }
    var dx = S.x - prevX;
    S.v = lerp(S.v, dx / dt, damp(8, dt));
    var speed = Math.abs(S.v);
    if (Math.abs(dx) > 0.02) { S.face = dx > 0 ? 1 : -1; S.movedT = now; }
    else if (S.face < 0 && now - (S.movedT || 0) > 1600) S.face = 1;   // rest: turn back toward the journey
    if (S.act || (S.actTarget && S.aw > 0.2)) S.face = 1;
    S.faceD = calm ? S.face : lerp(S.faceD, S.face, damp(9, dt));
    if (Math.abs(S.faceD) < 0.08) S.faceD = 0.08 * (S.face || 1);

    /* ---- class + age */
    var ci = 0;
    for (var f = 0; f < world.flags.length; f++) { var passed = S.x >= world.flags[f].x - 2; if (passed) ci = f; world.flags[f].el.classList.toggle('is-passed', passed); }
    var grad = !!(world.arch && S.x >= world.arch.x + 150);
    if (pv && pv.classIndex != null) { ci = pv.classIndex; grad = !!pv.grad; }
    var av = (pv && pv.avatar) || S.avatar;
    if (!S.P || ci !== S.ci || grad !== S.grad || av !== S.Pav) {
      var target = makeParams(av, ci, grad);
      if (!S.P || calm) { S.P = target; S.Pfrom = target; S.Pto = target; S.morphT = 1; rebuild(S.P); }
      else { S.Pfrom = S.P; S.Pto = target; S.morphT = 0; }
      S.ci = ci; S.grad = grad; S.Pav = av;
    }
    if (S.morphT < 1) {
      S.morphT = Math.min(1, S.morphT + dt / 0.42);
      S.P = mixParams(S.Pfrom, S.Pto, ease(S.morphT));
      rebuild(S.P);
    }
    var P = S.P, hh = hipH(P), bh = bodyH(P);

    /* ---- segment + action targets */
    var segI = clamp(Math.floor(S.x / SEG), 0, world.segs.length - 1), seg = world.segs[segI];
    var heldAct = (m.act && Math.abs(S.tx - S.x) < 8) ? m.act : null;
    if (!calm && now < S.waveUntil && !heldAct) heldAct = 'wave';
    if (pv && pv.action !== undefined) heldAct = pv.action;
    var idleFor = (now - S.lastScrollT) / 1000;
    if (heldAct && idleFor > 9 && !(pv && pv.action)) heldAct = null; // settle so the loop can sleep
    if (calm) heldAct = null;
    S.actTarget = heldAct;
    if (S.act !== S.actTarget) {
      S.aw = Math.max(0, S.aw - dt / 0.22);
      if (S.aw <= 0.001) { S.act = S.actTarget; S.at = 0; }
    } else if (S.act) S.aw = Math.min(1, S.aw + dt / 0.3);
    if (S.act) S.at += dt;

    /* ---- gait */
    var runT = clamp((speed - 260) / 420, 0, 1);
    S.run = lerp(S.run, runT, damp(4, dt));
    var A = lerp(21, 30, S.run), L = P.th + P.sh;
    var stride = 4 * L * Math.sin(A * D2R) * 0.97;
    S.phase += Math.abs(dx) / stride;
    var gaitTarget = calm ? 0 : clamp(speed / 45, 0, 1);
    S.gaitW = lerp(S.gaitW, gaitTarget, damp(gaitTarget > S.gaitW ? 10 : 5, dt));
    var slope = (terrainH(S.x + 6) - terrainH(S.x - 6)) / 12;
    var slopeDeg = Math.atan(slope * S.face) / D2R;
    var ahead = terrainH(S.x + S.face * P.foot * 1.6) - terrainH(S.x);
    var stair = clamp(Math.abs(ahead) / 10, 0, 1) * (Math.abs(slope) < 2 ? 1 : 1);

    var pose = idlePose(now / 1000);
    if (S.gaitW > 0.001) pose = blendPose(pose, gaitPose(S.phase, S.run, clamp(slopeDeg, -25, 25), stair), sstep(S.gaitW));
    var ap = null;
    if (S.act && S.aw > 0) { ap = actionPose(S.act, S.at, P); pose = blendPose(pose, ap.pose, sstep(S.aw)); }

    /* ---- forward kinematics + ground contact */
    var fc = S.faceD;
    function footInfo(th, kn, ft) {
      var a1 = th * D2R, a2 = (th - kn) * D2R;
      var ax = Math.sin(a1) * P.th + Math.sin(a2) * P.sh, ay = Math.cos(a1) * P.th + Math.cos(a2) * P.sh;
      var fa = ft * D2R, f2 = P.foot, ah = f2 * 0.31;
      // heel & toe in hip space (foot rotates about ankle; +ft = toe up)
      var hx = ax + (-0.36 * f2) * Math.cos(fa) + ah * Math.sin(fa), hy = ay + ah * Math.cos(fa) - (-0.36 * f2) * Math.sin(fa);
      var tx = ax + (0.95 * f2) * Math.cos(fa) + ah * Math.sin(fa), ty = ay + ah * Math.cos(fa) - (0.95 * f2) * Math.sin(fa);
      return { hx: hx, hy: hy, tx: tx, ty: ty, low: Math.max(hy, ty) };
    }
    var nF = footInfo(pose.nTh, pose.nKn, pose.nFt), fF = footInfo(pose.fTh, pose.fKn, pose.fFt);
    var gN = groundUnderFoot(S.x + nF.hx * fc, S.x + nF.tx * fc), gF = groundUnderFoot(S.x + fF.hx * fc, S.x + fF.tx * fc);
    // hip world height so the lowest foot rests on its ground
    var hipN = gN + nF.low, hipF = gF + fF.low;
    var hipTarget = Math.max(hipN, hipF) - (ap ? 0 : 0);
    S.hipY = (calm || !S.hipInit) ? hipTarget : lerp(S.hipY, hipTarget, damp(hipTarget > S.hipY ? 30 : 18, dt));
    S.hipInit = true;
    var hop = pose.hop || 0;
    var groundHere = terrainH(S.x);
    S.camH = calm ? groundHere : lerp(S.camH, groundHere, damp(3, dt));

    /* ---- apply rig transforms */
    var lean = pose.lean;
    var rootY = -(S.hipY - hop);
    R.char.setAttribute('transform', 'translate(' + n(S.x) + ' ' + n(rootY) + ') scale(' + n(fc) + ' 1)');
    setLeg(R.nearLeg, pose.nTh, pose.nKn, pose.nFt);
    setLeg(R.farLeg, pose.fTh, pose.fKn, pose.fFt);
    var tr = 'rotate(' + n(lean) + ')';
    R.torso.setAttribute('transform', tr); R.torsoBack.setAttribute('transform', tr);
    var shX = 0.04 * P.w, shY = -P.torso * 0.94;
    setArm(R.nearArm, shX + 0.04 * P.w, shY, pose.nSh, pose.nEl);
    setArm(R.farArm, shX - 0.06 * P.w, shY, pose.fSh, pose.fEl);
    R.head.setAttribute('transform', 'translate(' + n(R.headX) + ' ' + n(R.headY) + ') rotate(' + n(pose.head) + ' ' + n(-0.1 * P.headR) + ' ' + n(0.8 * P.headR) + ')');
    // props
    var props = ap ? ap.props : {}, w8 = S.aw;
    for (var pk in R.props) R.props[pk].setAttribute('opacity', props[pk] ? n(sstep(w8 * 1.4)) : 0);
    if (ap && ap.ex.staffRot != null) R.staffSpin.setAttribute('transform', 'rotate(' + n(ap.ex.staffRot % 360) + ')');
    if (ap && props.book) R.props.book.setAttribute('transform', 'translate(0 ' + n(P.armW * 0.4) + ') rotate(' + n(pose.nSh + pose.nEl - lean) + ') scale(' + n(bh / 110) + ')');
    if (ap && props.trophy) R.props.trophy.setAttribute('transform', 'rotate(' + n(pose.nSh + pose.nEl - lean) + ') scale(' + n(bh / 120) + ')');
    if (ap && props.racket) R.props.racket.setAttribute('transform', 'translate(0 ' + n(P.armW * 0.5) + ') rotate(180) scale(' + n(bh / 116) + ')');
    if (ap && props.brush) R.props.brush.setAttribute('transform', 'translate(0 ' + n(P.armW * 0.4) + ') rotate(' + n(pose.nSh + pose.nEl - lean + 60) + ') scale(' + n(bh / 116) + ')');
    if (ap && props.palette) R.props.palette.setAttribute('transform', 'translate(0 ' + n(P.armW * 0.5) + ') rotate(' + n(pose.fSh + pose.fEl - lean) + ') scale(' + n(bh / 116) + ')');
    if (ap && props.staff) R.props.staff.setAttribute('transform', 'scale(' + n(bh / 120) + ')');
    // volleyball
    if (ap && ap.ex.ball) { R.ball.setAttribute('opacity', n(w8)); R.ball.setAttribute('transform', 'translate(' + n(ap.ex.ball.x) + ' ' + n(ap.ex.ball.y) + ') scale(' + n(bh / 110) + ')'); }
    else R.ball.setAttribute('opacity', 0);
    // mortarboard throw
    var flying = ap && ap.ex.capFly && w8 > 0.5;
    R.capG.setAttribute('opacity', n(P.cap * (flying ? 0 : 1)));
    if (flying) {
      R.flyCap.setAttribute('opacity', 1);
      R.flyCap.setAttribute('transform', 'translate(' + n(R.headX + 4) + ' ' + n(R.headY - P.headR * 1.1 + ap.ex.capY) + ') rotate(' + n(ap.ex.capRot) + ') scale(' + n(P.headR / 13) + ')');
    } else R.flyCap.setAttribute('opacity', 0);
    // sparkles during morph
    if (S.morphT < 1) {
      var st = S.morphT;
      R.spark.setAttribute('opacity', n(Math.sin(Math.PI * st)));
      R.sparks.forEach(function (sp, k) {
        var a = k / R.sparks.length * Math.PI * 2 + st * 2, rr = bh * (0.35 + st * 0.35);
        sp.setAttribute('transform', 'translate(' + n(Math.cos(a) * rr * 0.7) + ' ' + n(-hh * 0.4 + Math.sin(a) * rr * 0.8) + ') scale(' + n((0.6 + (k % 3) * 0.25) * Math.sin(Math.PI * st) * bh / 90) + ')');
      });
    } else R.spark.setAttribute('opacity', 0);
    // ground shadow
    var sx = S.x, sg = -terrainH(sx);
    shadowEl.setAttribute('cx', n(sx)); shadowEl.setAttribute('cy', n(sg + 1));
    shadowEl.setAttribute('rx', n(P.w * 0.85 + Math.abs(pose.nTh - pose.fTh) * 0.22)); shadowEl.setAttribute('ry', n(2.2 + P.w * 0.08));
    shadowEl.setAttribute('opacity', n(0.24 * clamp(1 - hop / 40, 0.3, 1)));

    /* ---- docking geometry */
    var docked = y > heroEnd;
    // host page may ask for the compact pill (e.g. on phones) without touching the saved preference
    var modeT = (pv && pv.mode) || (!docked ? 'band' : (S.collapsed || host.hasAttribute('data-auto-pill')) ? 'pill' : 'dock');
    if (!S.geo) { S.geo = geoFor(modeT); S.mode = modeT; S.geoT = 1; }
    if (modeT !== S.mode) { S.geoFrom = S.geo; S.mode = modeT; S.geoT = calm ? 1 : 0; S.geoStart = now; host.setAttribute('data-mode', modeT); }
    var gT = geoFor(S.mode);
    if (S.geoT < 1) { S.geoT = Math.min(1, (now - S.geoStart) / 600); S.geo = lerpGeo(S.geoFrom, gT, ease(S.geoT)); }
    else S.geo = gT;
    var G = S.geo;
    var gs = n(G.l) + ',' + n(G.b) + ',' + n(G.w) + ',' + n(G.h) + ',' + n(G.r) + ',' + n(G.chrome);
    if (gs !== lastGeoStr) {
      lastGeoStr = gs;
      var st2 = shell.style;
      st2.left = n(G.l) + 'px'; st2.bottom = n(G.b) + 'px'; st2.width = n(G.w) + 'px'; st2.height = n(G.h) + 'px'; st2.borderRadius = n(G.r) + 'px';
      shell.style.setProperty('--rwj-chrome', n(G.chrome));
    }
    host.setAttribute('data-mode', S.mode);
    var W = Math.max(1, G.w), Hh = Math.max(1, G.h);
    var vb = '0 0 ' + n(W) + ' ' + n(Hh);
    if (vb !== lastVB) { svg.setAttribute('viewBox', vb); lastVB = vb; }

    /* ---- camera */
    var z = Hh / G.vh;
    var axTarget = S.face > 0 ? G.ax : 1 - G.ax;
    if (S.mode === 'band' || S.mode === 'pill') axTarget = G.ax;
    S.axE = calm ? axTarget : lerp(S.axE, axTarget, damp(1.6, dt));
    var ax = S.axE * W;
    var refY = Hh * (1 - G.gy);
    var camX = S.x;
    var camLift = S.camH + G.focus + (S.mode === 'dock' ? sstep(S.aw) * bh * (LIFT[S.act] || 0.12) : 0);
    gWorld.setAttribute('transform', 'translate(' + n(ax - camX * z) + ' ' + n(refY + camLift * z) + ') scale(' + n(z) + ')');
    gMid.setAttribute('transform', 'translate(' + n(ax - camX * 0.55 * z) + ' ' + n(refY + camLift * 0.6 * z) + ') scale(' + n(z) + ')');
    gFar.setAttribute('transform', 'translate(' + n(ax - camX * 0.25 * z) + ' ' + n(refY + camLift * 0.3 * z) + ') scale(' + n(z) + ')');
    var zf = Math.min(z * 0.6, 0.9);
    gFg.setAttribute('transform', 'translate(' + n(ax - camX * 1.3 * z) + ' ' + n(Hh + 4) + ') scale(' + n(zf) + ')');
    gFg.setAttribute('opacity', S.mode === 'pill' ? 0 : 1);

    /* ---- sky + sun (time of day across the journey) */
    var fx = S.x / SEG - 0.5, i0 = clamp(Math.floor(fx), 0, world.segs.length - 1), i1 = clamp(i0 + 1, 0, world.segs.length - 1), ft = clamp(fx - Math.floor(fx), 0, 1);
    if (fx < 0) { i0 = 0; i1 = 0; }
    var s0 = SKY[world.segs[i0].type] || SKY.generic, s1 = SKY[world.segs[i1].type] || SKY.generic;
    var top = mix(s0[0], s1[0], sstep(ft)), bot = mix(s0[1], s1[1], sstep(ft));
    if (top !== S.skyTop) { skyTop.setAttribute('stop-color', top); S.skyTop = top; }
    if (bot !== S.skyBot) { skyBot.setAttribute('stop-color', bot); S.skyBot = bot; }
    gSky.setAttribute('opacity', n(G.sky));
    var tod = timeOfDay(S.x);
    gSun.setAttribute('transform', 'translate(' + n(W * (0.1 + 0.8 * tod)) + ' ' + n(Hh * (0.62 - 0.46 * Math.sin(Math.PI * tod))) + ') scale(' + n(clamp(Hh / 170, 0.5, 1.2)) + ')');
    gSun.setAttribute('opacity', n(G.sky * (S.mode === 'pill' ? 0 : 1)));
    gFar.setAttribute('opacity', n(lerp(0.55, 1, G.sky)));
    if (clockHands) {
      var cs = clockHands.seg, cp = clamp((S.x - cs.x0) / SEG, 0, 1);
      var mins = lerp(8 * 60 + 50, 16 * 60 + 10, cp);
      clockHands.h.setAttribute('transform', 'rotate(' + n((mins / 60 % 12) * 30) + ')');
      clockHands.m.setAttribute('transform', 'rotate(' + n((mins % 60) * 6) + ')');
    }

    /* ---- caption + public state */
    var label = grad ? 'Graduate' : classLabel(ci);
    var sceneName = secs[segI] ? secs[segI].label : SCENE[seg.type];
    if (label !== S.lastLabel) { capCls.textContent = label; pillBadge.textContent = grad ? '🎓' : (ci < 2 ? CLASSES[ci] : CLASSES[ci]); S.lastLabel = label; pulse(); }
    if (sceneName !== S.lastScene) { capScene.textContent = sceneName; S.lastScene = sceneName; }
    var changed = publicState.classLabel !== label || publicState.segment !== seg.type || publicState.action !== S.act || publicState.age !== P.stage || publicState.mode !== S.mode;
    publicState.age = ageOf(ci, grad); publicState.classLabel = label; publicState.classIndex = ci; publicState.segment = seg.type; publicState.segmentIndex = segI;
    publicState.scene = sceneName; publicState.action = S.aw > 0.5 ? S.act : null; publicState.x = Math.round(S.x); publicState.mode = S.mode; publicState.avatar = S.avatar;
    if (changed) { try { doc.dispatchEvent(new CustomEvent('rwstudent:change', { detail: publicState })); } catch (e) { } }

    /* ---- sleep when settled */
    var settled = Math.abs(S.tx - S.x) < 0.05 && speed < 0.5 && S.gaitW < 0.01 && S.geoT >= 1 && S.morphT >= 1 && !S.act && !S.actTarget && S.face > 0 && Math.abs(S.faceD - S.face) < 0.01 && Math.abs(S.camH - groundHere) < 0.05 && Math.abs(S.axE - axTarget) < 0.002;
    if (settled && !(pv && pv.keepAlive)) { S.running = false; return; }
    requestAnimationFrame(frame);
  }
  function pulse() { if (!capCls) return; capCls.classList.remove('is-pulse'); void capCls.offsetWidth; capCls.classList.add('is-pulse'); }
  function timeOfDay(x) {
    var day = null;
    for (var i = 0; i < world.segs.length; i++) if (world.segs[i].type === 'day') { day = world.segs[i]; break; }
    var T = world.total;
    if (!day) return clamp(x / T, 0, 1) * 0.9 + 0.05;
    var a = day.x0, b = day.x0 + SEG;
    if (x < a) return lerp(0.04, 0.18, clamp(x / Math.max(1, a), 0, 1));
    if (x < b) return lerp(0.18, 0.82, (x - a) / SEG);
    return lerp(0.82, 0.96, clamp((x - b) / Math.max(1, T - b), 0, 1));
  }
  function setLeg(L, th, kn, ft) {
    L.thigh.setAttribute('transform', 'rotate(' + n(-th) + ')');
    L.knee.setAttribute('transform', 'translate(0 ' + n(S.P.th) + ') rotate(' + n(kn) + ')');
    L.ankle.setAttribute('transform', 'translate(0 ' + n(S.P.sh) + ') rotate(' + n(-ft + th - kn) + ')');
  }
  function setArm(Ar, x, y, a, e) {
    Ar.g.setAttribute('transform', 'translate(' + n(x) + ' ' + n(y) + ') rotate(' + n(-a) + ')');
    Ar.elbow.setAttribute('transform', 'translate(0 ' + n(S.P.ua) + ') rotate(' + n(-e) + ')');
    Ar.hand.setAttribute('transform', 'translate(0 ' + n(S.P.fa) + ')');
  }

  /* ------------------------------------------------------------- avatar */
  function setAvatar(a) {
    a = a === 'boy' ? 'boy' : 'girl';
    S.avatar = a; store(LS_AV, a);
    var picks = doc.querySelectorAll('[data-avatar-pick]');
    for (var i = 0; i < picks.length; i++) picks[i].setAttribute('aria-pressed', picks[i].getAttribute('data-avatar-pick') === a ? 'true' : 'false');
    if (host) host.setAttribute('data-avatar', a);
    kick();
    return a;
  }
  doc.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-avatar-pick]') : null;
    if (t) setAvatar(t.getAttribute('data-avatar-pick'));
  });

  /* --------------------------------------------------------------- init */
  var roPending = false;
  function remeasure() { if (roPending) return; roPending = true; requestAnimationFrame(function () { roPending = false; measure(); kick(); }); }
  function init() {
    mount();
    S.avatar = store(LS_AV) === 'boy' ? 'boy' : store(LS_AV) === 'girl' ? 'girl' : DEFAULT_AVATAR;
    S.collapsed = store(LS_COL) === '1';
    updateToggle();
    measure();
    setAvatar(S.avatar);
    var y = win.scrollY || 0;
    S.x = mapScroll(y).x; S.tx = S.x;
    if (!calmNow() && y < heroEnd * 0.5) S.waveUntil = performance.now() + 2600;
    win.addEventListener('scroll', kick, { passive: true });
    win.addEventListener('resize', remeasure, { passive: true });
    win.addEventListener('load', remeasure);
    if ('ResizeObserver' in win) new ResizeObserver(remeasure).observe(doc.body);
    doc.addEventListener('visibilitychange', function () { if (!doc.hidden) kick(); });
    if ('MutationObserver' in win) new MutationObserver(function () { kick(); }).observe(root, { attributes: true, attributeFilter: ['class'] });
    if ('MutationObserver' in win) new MutationObserver(function () { updateToggle(); kick(); }).observe(host, { attributes: true, attributeFilter: ['data-auto-pill'] });
    if (mqReduce.addEventListener) mqReduce.addEventListener('change', kick);
    kick();
  }

  win.RWStudent = {
    state: publicState,
    setAvatar: setAvatar,
    getAvatar: function () { return S.avatar; },
    collapse: function (v) { setCollapsed(v === undefined ? true : v); },
    refresh: function () { measure(); kick(); },
    /* testing aid: freeze any of {x, classIndex, grad, action, avatar, mode, keepAlive}; preview(null) clears */
    preview: function (o) { S.preview = o || null; kick(); }
  };

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
