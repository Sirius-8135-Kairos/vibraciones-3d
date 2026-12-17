/**
 * Grupo motor-bomba centrífuga construido por procedimientos.
 * Unidades: metros. Eje de la máquina = X. Y = vertical. Z = lateral.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ------------------------------------------------------------------ */
/*  Utilidades                                                         */
/* ------------------------------------------------------------------ */
function noiseCanvas(size = 256, base = 128, amp = 26) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const v = base + (Math.random() - 0.5) * amp;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function concreteTexture() {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3a3d40';
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) {
    const g = 40 + Math.random() * 40;
    ctx.fillStyle = `rgba(${g},${g + 2},${g + 5},${Math.random() * 0.5})`;
    ctx.fillRect(Math.random() * s, Math.random() * s, Math.random() * 3 + 0.5, Math.random() * 3 + 0.5);
  }
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = `rgba(20,20,22,${Math.random() * 0.25})`;
    ctx.lineWidth = Math.random() * 1.6;
    ctx.beginPath();
    const x = Math.random() * s, y = Math.random() * s;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 160, y + (Math.random() - 0.5) * 160);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function nameplateTexture(lines) {
  const w = 512, h = 300;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#c8ccd0');
  g.addColorStop(0.5, '#9aa0a6');
  g.addColorStop(1, '#b6bbc0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#2a2d31';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.fillStyle = '#14171a';
  ctx.font = 'bold 34px Helvetica, Arial, sans-serif';
  ctx.fillText(lines[0], 24, 64);
  ctx.font = '22px ui-monospace, monospace';
  lines.slice(1).forEach((l, i) => ctx.fillText(l, 24, 112 + i * 38));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const _dummy = new THREE.Object3D();

/* ------------------------------------------------------------------ */
/*  Materiales                                                         */
/* ------------------------------------------------------------------ */
export function makeMaterials() {
  const rough = noiseCanvas(256, 140, 40);
  rough.repeat.set(3, 3);
  const concrete = concreteTexture();

  const paint = (color, roughVal, metal) => new THREE.MeshPhysicalMaterial({
    color, metalness: metal, roughness: roughVal,
    roughnessMap: rough,
    clearcoat: 0.22, clearcoatRoughness: 0.45,
    side: THREE.DoubleSide
  });

  return {
    pumpPaint: paint(0x0c3d50, 0.55, 0.08),
    motorPaint: paint(0x1e2a33, 0.58, 0.1),
    motorFins: paint(0x22303a, 0.6, 0.12),
    housingPaint: paint(0x27333c, 0.5, 0.12),
    basePaint: new THREE.MeshStandardMaterial({ color: 0x15181c, metalness: 0.2, roughness: 0.86, roughnessMap: rough }),
    steel: new THREE.MeshStandardMaterial({ color: 0xb9c2c9, metalness: 0.95, roughness: 0.26 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: 0x6e767d, metalness: 0.9, roughness: 0.4 }),
    castIron: new THREE.MeshStandardMaterial({ color: 0x4a5057, metalness: 0.7, roughness: 0.62 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xbf9b4a, metalness: 1.0, roughness: 0.33 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x14171a, metalness: 0.0, roughness: 0.92 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xb06a3b, metalness: 1.0, roughness: 0.35 }),
    black: new THREE.MeshStandardMaterial({ color: 0x0f1215, metalness: 0.4, roughness: 0.7 }),
    guard: new THREE.MeshStandardMaterial({ color: 0xf5a623, metalness: 0.4, roughness: 0.55 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xffffff, map: concrete, roughness: 0.95, metalness: 0.0 }),
    plate: new THREE.MeshStandardMaterial({ color: 0xffffff, map: nameplateTexture([
      'MOTOR TRIFÁSICO', '30 kW   400/690 V   50 Hz', '1476 r/min   IP55   IE3', 'cos φ 0,86   62 A', 'SERIE 3K-2841-07'
    ]), metalness: 0.55, roughness: 0.35 }),
    platePump: new THREE.MeshStandardMaterial({ color: 0xffffff, map: nameplateTexture([
      'BOMBA CENTRÍFUGA', 'Q 120 m³/h   H 42 m', '1476 r/min   7 álabes', 'DN 100 / DN 80', 'IMPULSOR 268 mm'
    ]), metalness: 0.55, roughness: 0.35 })
  };
}

/* ------------------------------------------------------------------ */
/*  Piezas                                                             */
/* ------------------------------------------------------------------ */
function bolt(r = 0.011, h = 0.016, mat) {
  const g = new THREE.Group();
  const head = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), mat);
  head.castShadow = true;
  g.add(head);
  return g;
}

function boltCircle(radius, count, r, h, mat, axis = 'x') {
  const g = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const b = bolt(r, h, mat);
    if (axis === 'x') {
      b.rotation.z = Math.PI / 2;
      b.position.set(0, Math.cos(a) * radius, Math.sin(a) * radius);
    } else {
      b.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
    }
    g.add(b);
  }
  return g;
}

/** Voluta: espiral exterior + cámara circular interior, extruida en X. */
function voluteGeometry(rIn = 0.205, rOut0 = 0.30, rOut1 = 0.415, depth = 0.17) {
  const shape = new THREE.Shape();
  const N = 120;
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = rOut0 + (rOut1 - rOut0) * Math.pow(i / N, 1.15);
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  shape.setFromPoints(pts);
  const hole = new THREE.Path();
  hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 2, curveSegments: 64
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function impeller(mat, vaneMat) {
  const g = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.10, 24), mat);
  hub.rotation.z = Math.PI / 2;
  g.add(hub);

  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.008, 48), mat);
  back.rotation.z = Math.PI / 2;
  back.position.x = 0.038;
  g.add(back);

  const front = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.014, 10, 48), mat);
  front.rotation.y = Math.PI / 2;
  front.position.x = -0.035;
  g.add(front);

  // álabes curvos
  const s = new THREE.Shape();
  s.moveTo(0.062, 0.0);
  s.bezierCurveTo(0.10, 0.028, 0.15, 0.055, 0.182, 0.105);
  s.lineTo(0.176, 0.092);
  s.bezierCurveTo(0.145, 0.045, 0.10, 0.012, 0.062, -0.016);
  s.closePath();
  const vaneGeo = new THREE.ExtrudeGeometry(s, { depth: 0.058, bevelEnabled: false, curveSegments: 12 });
  vaneGeo.translate(0, 0, -0.029);
  for (let i = 0; i < 7; i++) {
    const v = new THREE.Mesh(vaneGeo, vaneMat);
    v.rotation.x = (i / 7) * Math.PI * 2;
    g.add(v);
  }
  return g;
}

function bearingAssembly(outerR = 0.075, innerR = 0.046, width = 0.038, balls = 9) {
  const g = new THREE.Group();
  const ringGeo = (rO, rI) => {
    const sh = new THREE.Shape();
    sh.absarc(0, 0, rO, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, rI, 0, Math.PI * 2, true);
    sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: false, curveSegments: 40 });
    geo.translate(0, 0, -width / 2);
    geo.rotateY(Math.PI / 2);
    return geo;
  };
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xc3ccd4, metalness: 1.0, roughness: 0.18 });
  const outer = new THREE.Mesh(ringGeo(outerR, outerR - 0.012), ringMat);
  const inner = new THREE.Mesh(ringGeo(innerR + 0.011, innerR), ringMat);
  g.add(outer, inner);

  const ballR = (outerR - 0.012 - innerR - 0.011) * 0.46;
  const rm = (outerR + innerR) / 2;
  const ballGeo = new THREE.SphereGeometry(ballR, 16, 12);
  const ballsMesh = new THREE.InstancedMesh(ballGeo, ringMat, balls);
  for (let i = 0; i < balls; i++) {
    const a = (i / balls) * Math.PI * 2;
    _dummy.position.set(0, Math.cos(a) * rm, Math.sin(a) * rm);
    _dummy.rotation.set(0, 0, 0);
    _dummy.updateMatrix();
    ballsMesh.setMatrixAt(i, _dummy.matrix);
  }
  ballsMesh.castShadow = true;
  g.add(ballsMesh);

  const cage = new THREE.Mesh(new THREE.TorusGeometry(rm, ballR * 0.88, 8, 40), new THREE.MeshStandardMaterial({
    color: 0xc9a227, metalness: 1, roughness: 0.35, transparent: true, opacity: 0.55
  }));
  cage.rotation.y = Math.PI / 2;
  g.add(cage);
  return g;
}

/* ------------------------------------------------------------------ */
/*  Ensamblaje                                                         */
/* ------------------------------------------------------------------ */
export function buildMachine() {
  const M = makeMaterials();
  const root = new THREE.Group();
  const explodeParts = [];
  const clipTargets = [];
  const labels = [];
  const sensorMeshes = [];

  const shadow = (o) => {
    o.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
    return o;
  };

  /* ---------- bancada ---------- */
  const baseGroup = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(2.16, 0.16, 0.82, 4, 0.018), M.basePaint);
  base.position.set(0.02, 0.08, 0);
  baseGroup.add(base);

  // pernos de anclaje
  const anchorMat = new THREE.MeshStandardMaterial({ color: 0x8b939a, metalness: 0.95, roughness: 0.35 });
  for (const x of [-0.92, 1.0]) {
    for (const z of [-0.32, 0.32]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.06, 6), anchorMat);
      b.position.set(x, 0.19, z);
      baseGroup.add(b);
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 6), anchorMat);
      nut.position.set(x, 0.18, z);
      baseGroup.add(nut);
    }
  }
  // canaleta de cables
  const tray = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.05, 0.06, 3, 0.01), M.darkSteel);
  tray.position.set(0.55, 0.19, -0.31);
  baseGroup.add(tray);
  shadow(baseGroup);
  root.add(baseGroup);
  explodeParts.push({ obj: baseGroup, dir: new THREE.Vector3(0, -1, 0), dist: 0.22 });

  /* ---------- bomba ---------- */
  const pumpGroup = new THREE.Group();
  const CASING_X = -0.60;
  const AXIS_Y = 0.62;

  const casing = new THREE.Mesh(voluteGeometry(0.20, 0.26, 0.35, 0.16), M.pumpPaint);
  casing.position.set(CASING_X, AXIS_Y, 0);
  pumpGroup.add(casing);
  clipTargets.push(M.pumpPaint);

  // tapa frontal / unión con tornillos
  const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.198, 0.198, 0.018, 48), M.pumpPaint);
  cover.rotation.z = Math.PI / 2;
  cover.position.set(CASING_X + 0.086, AXIS_Y, 0);
  pumpGroup.add(cover);
  const coverBolts = boltCircle(0.158, 8, 0.008, 0.015, M.steel, 'x');
  coverBolts.position.set(CASING_X + 0.101, AXIS_Y, 0);
  pumpGroup.add(coverBolts);

  // boca de impulsión (vertical)
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.086, 0.26, 32), M.pumpPaint);
  nozzle.position.set(CASING_X, 1.00, 0);
  pumpGroup.add(nozzle);
  const dischFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.122, 0.024, 40), M.pumpPaint);
  dischFlange.position.set(CASING_X, 1.142, 0);
  pumpGroup.add(dischFlange);
  const dischBolts = boltCircle(0.098, 8, 0.008, 0.018, M.steel, 'y');
  dischBolts.position.set(CASING_X, 1.158, 0);
  pumpGroup.add(dischBolts);

  // aspiración axial
  const suction = new THREE.Mesh(new THREE.CylinderGeometry(0.090, 0.090, 0.22, 36), M.pumpPaint);
  suction.rotation.z = Math.PI / 2;
  suction.position.set(CASING_X - 0.17, AXIS_Y, 0);
  pumpGroup.add(suction);
  const sFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.138, 0.026, 40), M.pumpPaint);
  sFlange.rotation.z = Math.PI / 2;
  sFlange.position.set(CASING_X - 0.285, AXIS_Y, 0);
  pumpGroup.add(sFlange);
  const sBolts = boltCircle(0.112, 10, 0.008, 0.024, M.steel, 'x');
  sBolts.position.set(CASING_X - 0.302, AXIS_Y, 0);
  pumpGroup.add(sBolts);

  // placa de características de la bomba
  const plateP = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.068), M.platePump);
  plateP.position.set(CASING_X - 0.02, 0.74, 0.155);
  plateP.rotation.y = -0.55;
  pumpGroup.add(plateP);

  // soporte / patas de la bomba
  const bracket = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.17, 0.30, 3, 0.014), M.pumpPaint);
  bracket.position.set(CASING_X, 0.245, 0);
  pumpGroup.add(bracket);
  for (const z of [-0.105, 0.105]) {
    const pad = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.03, 0.10, 3, 0.008), M.pumpPaint);
    pad.position.set(CASING_X, 0.176, z);
    pumpGroup.add(pad);
    for (const dx of [-0.13, 0.13]) {
      const b = bolt(0.009, 0.018, M.steel);
      b.position.set(CASING_X + dx, 0.19, z);
      pumpGroup.add(b);
    }
  }

  // carcasa de cojinete de la bomba
  const brgHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.24, 32), M.housingPaint);
  brgHousing.rotation.z = Math.PI / 2;
  brgHousing.position.set(-0.33, AXIS_Y, 0);
  pumpGroup.add(brgHousing);
  clipTargets.push(M.housingPaint);
  const brgFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.016, 32), M.housingPaint);
  brgFlange.rotation.z = Math.PI / 2;
  brgFlange.position.set(-0.205, AXIS_Y, 0);
  pumpGroup.add(brgFlange);
  // aletas de refrigeración del soporte
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.020, 0.007), M.housingPaint);
    fin.position.set(-0.33, AXIS_Y + Math.cos(a) * 0.074, Math.sin(a) * 0.074);
    fin.rotation.x = -a;
    pumpGroup.add(fin);
  }
  // soporte del cojinete a la bancada
  const brgPedestal = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.40, 0.16, 3, 0.012), M.housingPaint);
  brgPedestal.position.set(-0.30, 0.395, 0);
  pumpGroup.add(brgPedestal);

  // rodamiento de la bomba (visible en corte)
  const pumpBearing = bearingAssembly(0.062, 0.036, 0.036, 9);
  pumpBearing.position.set(-0.33, AXIS_Y, 0);
  pumpGroup.add(pumpBearing);

  // sello mecánico
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.045, 24), M.steel);
  seal.rotation.z = Math.PI / 2;
  seal.position.set(CASING_X + 0.10, AXIS_Y, 0);
  pumpGroup.add(seal);

  shadow(pumpGroup);
  root.add(pumpGroup);
  explodeParts.push({ obj: pumpGroup, dir: new THREE.Vector3(-1, 0, 0), dist: 0.30 });

  labels.push(
    { text: 'Rodamiento bomba', sub: 'BPFO 108 Hz', pos: new THREE.Vector3(-0.33, 0.71, 0.0), cutaway: true, dy: -34 },
    { text: 'Impulsor 7 álabes', sub: 'paso de álabes 172 Hz', pos: new THREE.Vector3(CASING_X, 0.62, 0), cutaway: true, dy: 18 },
    { text: 'Sello mecánico', sub: '', pos: new THREE.Vector3(-0.48, 0.55, 0), cutaway: true, dy: 44 }
  );

  /* ---------- motor ---------- */
  const motorGroup = new THREE.Group();
  const MOTOR_X = 0.52;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.56, 56, 1, true), M.motorPaint);
  body.rotation.z = Math.PI / 2;
  body.position.set(MOTOR_X, 0.62, 0);
  motorGroup.add(body);
  clipTargets.push(M.motorPaint);

  // carcasa interior (para que el corte no quede hueco)
  const bodyIn = new THREE.Mesh(new THREE.CylinderGeometry(0.208, 0.208, 0.56, 48, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x33404a, metalness: 0.35, roughness: 0.75, side: THREE.DoubleSide }));
  bodyIn.rotation.z = Math.PI / 2;
  bodyIn.position.copy(body.position);
  motorGroup.add(bodyIn);

  // aletas longitudinales
  const finGeo = new THREE.BoxGeometry(0.545, 0.030, 0.010);
  const fins = new THREE.InstancedMesh(finGeo, M.motorFins, 56);
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * Math.PI * 2;
    _dummy.position.set(MOTOR_X, 0.62 + Math.cos(a) * 0.236, Math.sin(a) * 0.236);
    _dummy.rotation.set(-a, 0, 0);
    _dummy.updateMatrix();
    fins.setMatrixAt(i, _dummy.matrix);
  }
  fins.castShadow = true;
  motorGroup.add(fins);

  // tapas laterales
  for (const x of [MOTOR_X - 0.28, MOTOR_X + 0.28]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.232, 0.028, 48), M.motorPaint);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(x, 0.62, 0);
    motorGroup.add(cap);
  }
  // carcasa de cojinete lado acoplado
  const deHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.10, 32), M.motorPaint);
  deHousing.rotation.z = Math.PI / 2;
  deHousing.position.set(MOTOR_X - 0.35, 0.62, 0);
  motorGroup.add(deHousing);
  const motorBearing = bearingAssembly(0.058, 0.031, 0.030, 9);
  motorBearing.position.set(MOTOR_X - 0.35, 0.62, 0);
  motorGroup.add(motorBearing);

  // ventilador + carcasa (lado no acoplado)
  const fanCowlGroup = new THREE.Group();
  const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.208, 0.208, 0.15, 48, 1, true), M.motorPaint);
  cowl.rotation.z = Math.PI / 2;
  cowl.position.set(MOTOR_X + 0.355, 0.62, 0);
  fanCowlGroup.add(cowl);
  const cowlCap = new THREE.Mesh(new THREE.CircleGeometry(0.208, 48), M.motorPaint);
  cowlCap.rotation.y = Math.PI / 2;
  cowlCap.position.set(MOTOR_X + 0.43, 0.62, 0);
  fanCowlGroup.add(cowlCap);
  // rejilla
  for (let r = 0.05; r < 0.19; r += 0.045) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.004, 6, 40), M.darkSteel);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(MOTOR_X + 0.432, 0.62, 0);
    fanCowlGroup.add(ring);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.34, 0.006), M.darkSteel);
    spoke.position.set(MOTOR_X + 0.432, 0.62, 0);
    spoke.rotation.x = a;
    fanCowlGroup.add(spoke);
  }
  const fan = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.05), M.black);
    blade.position.y = 0.09;
    blade.rotation.y = 0.5;
    const holder = new THREE.Group();
    holder.rotation.x = (i / 8) * Math.PI * 2;
    holder.add(blade);
    fan.add(holder);
  }
  fan.position.set(MOTOR_X + 0.35, 0.62, 0);
  fanCowlGroup.add(fan);
  shadow(fanCowlGroup);
  motorGroup.add(fanCowlGroup);

  // caja de bornes
  const tbox = new THREE.Group();
  const tb = new THREE.Mesh(new RoundedBoxGeometry(0.20, 0.11, 0.16, 3, 0.012), M.motorPaint);
  tbox.add(tb);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(0.205, 0.014, 0.165, 2, 0.006), M.motorPaint);
  lid.position.y = 0.058;
  tbox.add(lid);
  for (let i = 0; i < 4; i++) {
    const b = bolt(0.006, 0.01, M.steel);
    b.position.set(-0.085 + i * 0.057, 0.068, 0.07);
    tbox.add(b);
  }
  for (const z of [-0.05, 0.05]) {
    const gland = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.023, 0.035, 16), M.darkSteel);
    gland.position.set(-0.108, 0.0, z);
    gland.rotation.z = Math.PI / 2;
    tbox.add(gland);
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 12), M.black);
    cab.position.set(-0.185, -0.02, z);
    cab.rotation.z = Math.PI / 2.5;
    tbox.add(cab);
  }
  tbox.position.set(MOTOR_X - 0.06, 0.90, 0);
  motorGroup.add(tbox);

  // placa de características
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.10), M.plate);
  plate.position.set(MOTOR_X + 0.10, 0.66, 0.229);
  plate.rotation.y = 0;
  motorGroup.add(plate);

  // cáncamos
  for (const x of [MOTOR_X - 0.20, MOTOR_X + 0.20]) {
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 8, 24), M.darkSteel);
    eye.position.set(x, 0.845, 0);
    eye.rotation.y = Math.PI / 2;
    motorGroup.add(eye);
  }

  // patas
  for (const x of [MOTOR_X - 0.20, MOTOR_X + 0.20]) {
    for (const s of [-1, 1]) {
      const foot = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.24, 0.05, 3, 0.01), M.motorPaint);
      foot.position.set(x, 0.275, s * 0.20);
      motorGroup.add(foot);
      const pad = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.022, 0.11, 3, 0.008), M.motorPaint);
      pad.position.set(x, 0.171, s * 0.20);
      motorGroup.add(pad);
      for (const dx of [-0.05, 0.05]) {
        const b = bolt(0.009, 0.02, M.steel);
        b.position.set(x + dx, 0.185, s * 0.20);
        motorGroup.add(b);
      }
    }
  }

  shadow(motorGroup);
  root.add(motorGroup);
  explodeParts.push({ obj: motorGroup, dir: new THREE.Vector3(1, 0, 0), dist: 0.38 });
  explodeParts.push({ obj: fanCowlGroup, dir: new THREE.Vector3(1, 0, 0), dist: 0.30 });

  labels.push(
    { text: 'Rodamiento LA', sub: 'lado acoplado', pos: new THREE.Vector3(MOTOR_X - 0.35, 0.66, 0.0), cutaway: true },
    { text: 'Rotor de jaula', sub: 'barras de cobre', pos: new THREE.Vector3(MOTOR_X + 0.02, 0.62, 0), cutaway: true, dy: 30 }
  );

  /* ---------- acoplamiento ---------- */
  const couplingGroup = new THREE.Group();
  const couplingSpin = new THREE.Group();
  couplingSpin.position.set(0, 0.62, 0);
  const couplingIn = new THREE.Group();
  couplingIn.position.set(0, -0.62, 0);
  couplingSpin.add(couplingIn);
  couplingGroup.add(couplingSpin);
  for (const x of [-0.115, 0.115]) {
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.055, 32), M.steel);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(x, 0.62, 0);
    couplingIn.add(hub);
    const fb = boltCircle(0.062, 6, 0.007, 0.03, M.steel, 'x');
    fb.position.set(x + (x < 0 ? -0.03 : 0.03), 0.62, 0);
    couplingIn.add(fb);
  }
  const spacer = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.17, 32), M.brass);
  spacer.rotation.z = Math.PI / 2;
  spacer.position.set(0, 0.62, 0);
  couplingIn.add(spacer);
  shadow(couplingGroup);
  root.add(couplingGroup);
  explodeParts.push({ obj: couplingGroup, dir: new THREE.Vector3(0, 1, 0), dist: 0.26 });

  /* ---------- ejes giratorios ---------- */
  const rotor = new THREE.Group();   // gira solidario al motor
  rotor.position.set(0, 0.62, 0);
  const rotorIn = new THREE.Group();
  rotorIn.position.set(0, -0.62, 0);
  rotor.add(rotorIn);

  const shaftM = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.92, 24), M.steel);
  shaftM.rotation.z = Math.PI / 2;
  shaftM.position.set(MOTOR_X + 0.06, 0.62, 0);
  rotorIn.add(shaftM);
  const rotorCore = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.40, 40), M.copper);
  rotorCore.rotation.z = Math.PI / 2;
  rotorCore.position.set(MOTOR_X + 0.02, 0.62, 0);
  rotorIn.add(rotorCore);
  // barras de jaula
  const barGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.40, 8);
  const bars = new THREE.InstancedMesh(barGeo, M.copper, 20);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    _dummy.position.set(MOTOR_X + 0.02, 0.62 + Math.cos(a) * 0.178, Math.sin(a) * 0.178);
    _dummy.rotation.set(Math.PI / 2, 0, 0);
    _dummy.updateMatrix();
    bars.setMatrixAt(i, _dummy.matrix);
  }
  rotorIn.add(bars);
  shadow(rotorIn);
  root.add(rotor);

  const pumpRotor = new THREE.Group();
  pumpRotor.position.set(0, 0.62, 0);
  const pumpRotorIn = new THREE.Group();
  pumpRotorIn.position.set(0, -0.62, 0);
  pumpRotor.add(pumpRotorIn);

  const shaftP = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.62, 24), M.steel);
  shaftP.rotation.z = Math.PI / 2;
  shaftP.position.set(-0.52, 0.62, 0);
  pumpRotorIn.add(shaftP);
  const imp = impeller(M.brass, M.steel);
  imp.position.set(CASING_X, 0.62, 0);
  pumpRotorIn.add(imp);
  // tuerca del impulsor
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 6), M.steel);
  nut.rotation.z = Math.PI / 2;
  nut.position.set(CASING_X - 0.075, 0.62, 0);
  pumpRotorIn.add(nut);
  shadow(pumpRotor);
  root.add(pumpRotor);

  // eje del acoplamiento
  const shaftC = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.34, 16), M.steel);
  shaftC.rotation.z = Math.PI / 2;
  shaftC.position.set(0, 0.62, 0);
  root.add(shaftC);

  /* ---------- tuberías ---------- */
  const pipes = new THREE.Group();
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x5b6470, metalness: 0.85, roughness: 0.42 });

  // aspiración: recta hacia -X y codo
  const sPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.30, 32), pipeMat);
  sPipe.rotation.z = Math.PI / 2;
  sPipe.position.set(-0.95, 0.62, 0);
  pipes.add(sPipe);

  // impulsión vertical + codo + tramo horizontal
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(CASING_X, 1.15, 0),
    new THREE.Vector3(CASING_X, 1.30, 0),
    new THREE.Vector3(CASING_X, 1.39, -0.06),
    new THREE.Vector3(CASING_X - 0.03, 1.42, -0.20),
    new THREE.Vector3(CASING_X - 0.05, 1.415, -0.42),
    new THREE.Vector3(CASING_X - 0.06, 1.41, -0.62)
  ]);
  const dPipe = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.088, 24, false), pipeMat);
  pipes.add(dPipe);
  const dFl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.026, 36), pipeMat);
  dFl.rotation.x = Math.PI / 2;
  dFl.position.set(CASING_X - 0.06, 1.41, -0.635);
  pipes.add(dFl);

  // brida de aspiración
  const asFl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 36), pipeMat);
  asFl.rotation.z = Math.PI / 2;
  asFl.position.set(-1.105, 0.62, 0);
  pipes.add(asFl);
  shadow(pipes);
  root.add(pipes);
  explodeParts.push({ obj: pipes, dir: new THREE.Vector3(0, 1, 0), dist: 0.16 });

  /* ---------- sensores ---------- */
  const sensorGroup = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xc8ced4, metalness: 0.9, roughness: 0.3 });
  for (const s of SENSOR_DEFS) {
    const g = new THREE.Group();
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.026, 20), bodyMat);
    cap.position.y = 0.013;
    g.add(cap);
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.008, 6), M.darkSteel);
    hex.position.y = 0.028;
    g.add(hex);
    const led = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 12),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 2.4 }));
    led.position.y = 0.034;
    g.add(led);
    const cable = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.004, 6, 24, Math.PI * 1.1), M.black);
    cable.rotation.set(Math.PI / 2, 0, 0.4);
    cable.position.set(0.01, 0.004, 0.035);
    g.add(cable);
    g.position.set(...s.pos);
    g.userData.sensorId = s.id;
    sensorGroup.add(g);
    sensorMeshes.push({ id: s.id, group: g, led, cap });
  }
  root.add(sensorGroup);

  labels.push(
    { text: 'Rodamiento LNA', sub: 'lado no acoplado', pos: new THREE.Vector3(0.95, 0.62, 0.0), cutaway: true }
  );

  return {
    root, M, baseGroup, pumpGroup, motorGroup, couplingGroup, couplingSpin, pipes,
    rotor, pumpRotor, fan, shaftC,
    sensorMeshes, labels, explodeParts, clipTargets,
    pumpBearing, motorBearing,
    setExplode(t) {
      for (const p of explodeParts) {
        p.obj.position.x = p.dir.x * p.dist * t;
        p.obj.position.y = p.dir.y * p.dist * t;
        p.obj.position.z = p.dir.z * p.dist * t;
      }
    }
  };
}

/* Posiciones de los 4 puntos de medida (coinciden con vibration.js) */
const SENSOR_DEFS = [
  { id: 'mnde', pos: [0.97, 0.882, 0.055] },
  { id: 'mde', pos: [0.36, 0.882, 0.095] },
  { id: 'pde', pos: [-0.30, 0.708, 0.09] },
  { id: 'pax', pos: [-0.43, 0.655, 0.09] }
];
