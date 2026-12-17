import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildMachine } from './machine.js';
import { simulate, SENSORS, FAULTS, FR, RPM, ISO } from './vibration.js';
import { drawSpectrum, drawWaveform, drawOrbit, drawEnvelope } from './charts.js';

const $ = (id) => document.getElementById(id);
const isMobile = matchMedia('(max-width: 900px)').matches;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ */
/*  Escena                                                             */
/* ------------------------------------------------------------------ */
const container = $('scene');
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  stencil: false
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.75 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.localClippingEnabled = true;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080d12);
scene.fog = new THREE.Fog(0x080d12, 9, 22);

const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.05, 80);
camera.position.set(2.95, 1.72, 3.18);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.0, 0.6, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 0.9;
controls.maxDistance = 6.5;
controls.maxPolarAngle = Math.PI * 0.495;
controls.enablePan = false;
controls.autoRotateSpeed = 0.55;
controls.update();

/* entorno PBR */
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
const envRT = pmrem.fromScene(new RoomEnvironment(), 0.06);
scene.environment = envRT.texture;
scene.environmentIntensity = 0.34;

/* luces */
const key = new THREE.DirectionalLight(0xfff3e6, 1.7);
key.position.set(3.6, 6.2, 3.0);
key.castShadow = true;
key.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
key.shadow.camera.left = -2.4;
key.shadow.camera.right = 2.4;
key.shadow.camera.top = 2.4;
key.shadow.camera.bottom = -2.4;
key.shadow.camera.near = 0.5;
key.shadow.camera.far = 14;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.018;
scene.add(key);

const fill = new THREE.DirectionalLight(0x7fb6ff, 0.5);
fill.position.set(-4, 2.2, -3.2);
scene.add(fill);

const rim = new THREE.PointLight(0x9fc3ff, 7, 7.5, 2);
rim.position.set(-2.0, 1.5, -2.4);
scene.add(rim);

const hemi = new THREE.HemisphereLight(0x2b4257, 0x04070a, 0.35);
scene.add(hemi);

/* suelo */
const floorMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.92,
  metalness: 0.05,
  map: (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const x = c.getContext('2d');
    x.fillStyle = '#24272a';
    x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
      const g = 40 + Math.random() * 46;
      x.fillStyle = `rgba(${g},${g + 2},${g + 5},${Math.random() * 0.45})`;
      x.fillRect(Math.random() * 512, Math.random() * 512, Math.random() * 3 + 0.5, Math.random() * 3 + 0.5);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(10, 10);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })()
});
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const grid = new THREE.GridHelper(30, 60, 0x1b2b36, 0x111c24);
grid.position.y = 0.002;
grid.material.opacity = 0.55;
grid.material.transparent = true;
scene.add(grid);

// marca de seguridad en el suelo
const ring = new THREE.Mesh(
  new THREE.RingGeometry(1.58, 1.63, 96),
  new THREE.MeshBasicMaterial({ color: 0xe8b21a, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
);
ring.rotation.x = -Math.PI / 2;
ring.position.set(0.05, 0.006, 0);
scene.add(ring);

/* máquina */
const machine = buildMachine();
scene.add(machine.root);

/* órbita del eje */
const ORBIT_N = 240;
const orbitGeo = new THREE.BufferGeometry();
orbitGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ORBIT_N * 3), 3));
const orbitLine = new THREE.LineLoop(orbitGeo, new THREE.LineBasicMaterial({
  color: 0x22d3ee, transparent: true, opacity: 0.9, depthWrite: false
}));
orbitLine.position.set(-0.33, 0.62, 0);
scene.add(orbitLine);

/* post-proceso */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  isMobile ? 0.18 : 0.24, 0.5, 0.96
);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ------------------------------------------------------------------ */
/*  Estado                                                             */
/* ------------------------------------------------------------------ */
const state = {
  fault: 'desbalance',
  sensor: 'pde',
  chart: 'espectro',
  cutaway: false,
  explode: 0,
  explodeTarget: 0,
  view: 'general'
};

const EXAG = 250;
const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.0);

let meas = simulate(state.fault, state.sensor);
let sensorRms = {};

function computeSensorRms() {
  for (const s of SENSORS) sensorRms[s.id] = simulate(state.fault, s.id).rms;
}

/* ------------------------------------------------------------------ */
/*  Interfaz                                                           */
/* ------------------------------------------------------------------ */
const faultsEl = $('faults');
for (const key of Object.keys(FAULTS)) {
  const f = FAULTS[key];
  const b = document.createElement('button');
  b.className = 'chip';
  b.dataset.fault = key;
  b.style.setProperty('--chip-color', f.color);
  b.innerHTML = `<span class="dot" style="background:${f.color}"></span>${f.short}`;
  b.addEventListener('click', () => setFault(key));
  faultsEl.appendChild(b);
}

const sensorsEl = $('sensors');
for (const s of SENSORS) {
  const b = document.createElement('button');
  b.className = 'chip';
  b.dataset.sensor = s.id;
  b.innerHTML = `<span class="dot"></span>${s.name}`;
  b.title = s.desc;
  b.addEventListener('click', () => setSensor(s.id));
  sensorsEl.appendChild(b);
}

function zoneInfo(z) {
  return {
    A: { color: '#34d399', name: 'Buena' },
    B: { color: '#a3e635', name: 'Aceptable' },
    C: { color: '#fbbf24', name: 'Insatisfactoria' },
    D: { color: '#ef4444', name: 'Inadmisible' }
  }[z];
}

function setFault(id) {
  state.fault = id;
  meas = simulate(id, state.sensor);
  computeSensorRms();
  render();
}

function setSensor(id) {
  state.sensor = id;
  meas = simulate(state.fault, id);
  render();
}

function render() {
  const m = meas;
  const zone = zoneInfo(m.zone);

  document.documentElement.style.setProperty('--zone-color', zone.color);
  document.documentElement.style.setProperty('--accent', m.fault.color);

  $('rms').textContent = m.rms.toFixed(1).replace('.', ',');
  $('zone').textContent = m.zone;
  $('zoneName').textContent = zone.name;
  $('rpm').textContent = RPM.toLocaleString('es-ES');
  $('sensorName').textContent = m.sensor.name;
  $('peak').textContent = `${m.peak.f.toFixed(1).replace('.', ',')} Hz · ${m.peak.a.toFixed(1).replace('.', ',')} mm/s`;
  $('orbitMax').textContent = `${m.orbit.max.toFixed(0)} µm pico`;
  $('gaugeMarker').style.left = `${Math.min(100, (m.rms / 12) * 100)}%`;

  // chips
  faultsEl.querySelectorAll('.chip').forEach(c =>
    c.classList.toggle('on', c.dataset.fault === state.fault));
  sensorsEl.querySelectorAll('.chip').forEach(c =>
    c.classList.toggle('on', c.dataset.sensor === state.sensor));

  // diagnóstico
  const sev = $('dSev');
  sev.textContent = `Zona ${m.zone}`;
  sev.style.setProperty('--zone-color', zone.color);
  $('dTitle').textContent = m.fault.headline;
  $('dSum').textContent = m.fault.summary;
  $('dCauses').innerHTML = m.fault.causes.map(c => `<li>${c}</li>`).join('');
  $('dActions').innerHTML = m.fault.actions.map(c => `<li>${c}</li>`).join('');

  // etiquetas de sensores
  for (const s of SENSORS) {
    const el = labelEls.sensor[s.id];
    if (el) el.span.textContent = `${sensorRms[s.id].toFixed(2).replace('.', ',')} mm/s`;
  }

  updateOrbit();
  drawCharts();
}

function drawCharts() {
  const c = $('chart');
  const cap = $('chartCap');
  if (state.chart === 'espectro') {
    drawSpectrum(c, meas);
    cap.textContent = 'Velocidad · 0–1000 Hz';
  } else if (state.chart === 'onda') {
    drawWaveform(c, meas);
    cap.textContent = 'Forma de onda · 300 ms';
  } else {
    drawEnvelope(c, meas);
    cap.textContent = 'Envolvente · 0–500 Hz (gE)';
  }
  drawOrbit($('orbit'), meas);
}

function updateOrbit() {
  const pos = orbitGeo.attributes.position;
  const pts = meas.orbit.pts;
  const k = 1e-6 * EXAG;
  for (let i = 0; i < ORBIT_N; i++) {
    const p = pts[i % pts.length];
    pos.setXYZ(i, 0, p[0] * k, p[1] * k);
  }
  pos.needsUpdate = true;
  orbitGeo.computeBoundingSphere();
  orbitLine.material.color.set(meas.fault.color);
  orbitLine.material.opacity = meas.fault.id === 'sano' ? 0.35 : 0.95;
}

/* pestañas de gráficos */
$('tabs').addEventListener('click', (e) => {
  const b = e.target.closest('.tab');
  if (!b) return;
  state.chart = b.dataset.chart;
  $('tabs').querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t === b));
  drawCharts();
});

/* ------------------------------------------------------------------ */
/*  Vistas de cámara                                                   */
/* ------------------------------------------------------------------ */
const aspectScale = () => {
  const aspect = window.innerWidth / window.innerHeight;
  return Math.max(1, Math.min(1.45, 1.3 / Math.min(1, aspect)));
};

const VIEWS = {
  general:   { pos: [2.95, 1.72, 3.18], target: [0.00, 0.60, 0], cut: false, explode: 0 },
  corte:     { pos: [0.40, 1.02, 2.10], target: [-0.22, 0.62, 0], cut: true, explode: 0 },
  explosion: { pos: [3.20, 2.10, 3.30], target: [0.05, 0.66, 0], cut: false, explode: 1 },
  sensores:  { pos: [1.55, 1.42, 1.75], target: [0.18, 0.68, 0], cut: false, explode: 0 }
};

let tween = null;
function goView(name) {
  const v = VIEWS[name];
  if (!v) return;
  state.view = name;
  const k = aspectScale();
  const tgt = new THREE.Vector3(...v.target);
  const dest = new THREE.Vector3(...v.pos).sub(tgt).multiplyScalar(k).add(tgt);
  tween = {
    t: 0,
    dur: 0.9,
    fromPos: camera.position.clone(),
    toPos: dest,
    fromTgt: controls.target.clone(),
    toTgt: tgt
  };
  state.explodeTarget = v.explode;
  setCutaway(v.cut);
  document.querySelectorAll('.view-btn').forEach(b =>
    b.classList.toggle('on', b.dataset.view === name));
  controls.autoRotate = false;
  $('autoRotate').checked = false;
}

document.querySelectorAll('.view-btn').forEach(b =>
  b.addEventListener('click', () => goView(b.dataset.view)));

controls.addEventListener('start', () => { tween = null; });

function setCutaway(on) {
  state.cutaway = on;
  for (const mat of machine.clipTargets) {
    mat.clippingPlanes = on ? [clipPlane] : null;
    mat.clipShadows = true;
    mat.needsUpdate = true;
  }
}

$('autoRotate').addEventListener('change', (e) => {
  controls.autoRotate = e.target.checked;
});

/* ------------------------------------------------------------------ */
/*  Etiquetas HTML                                                     */
/* ------------------------------------------------------------------ */
const labelEls = { sensor: {}, part: [] };
const labelHost = $('labels');

for (const s of SENSORS) {
  const el = document.createElement('div');
  el.className = 'lbl';
  el.innerHTML = `<b>${s.name}</b><span>—</span>`;
  labelHost.appendChild(el);
  const dy = { mnde: -4, mde: -4, pde: -30, pax: 16 }[s.id] || 0;
  labelEls.sensor[s.id] = { el, span: el.querySelector('span'), pos: new THREE.Vector3(...s.pos), dy };
}

for (const l of machine.labels) {
  const el = document.createElement('div');
  el.className = 'lbl cut';
  el.innerHTML = `<b>${l.text}</b>${l.sub ? `<span>${l.sub}</span>` : ''}`;
  labelHost.appendChild(el);
  labelEls.part.push({ el, pos: l.pos, cutaway: !!l.cutaway, dy: l.dy || 0 });
}

const _v = new THREE.Vector3();
function updateLabels() {
  const w = window.innerWidth, h = window.innerHeight;
  const push = (entry, always) => {
    if (!always && !state.cutaway) { entry.el.classList.add('hide'); return; }
    _v.copy(entry.pos).project(camera);
    const x = (_v.x * 0.5 + 0.5) * w;
    const y = (-_v.y * 0.5 + 0.5) * h;
    const visible = _v.z < 1 && x > -80 && x < w + 80 && y > 0 && y < h;
    entry.el.classList.toggle('hide', !visible);
    const dy = entry.dy || 0;
    entry.el.style.transform = `translate(-50%, -140%) translate(${x}px, ${y + dy}px)`;
  };
  if (!state.cutaway) for (const s of SENSORS) push(labelEls.sensor[s.id], true);
  else for (const s of SENSORS) labelEls.sensor[s.id].el.classList.add('hide');
  for (const l of labelEls.part) push(l, false);
}

/* ------------------------------------------------------------------ */
/*  Selección de sensor con el puntero                                 */
/* ------------------------------------------------------------------ */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let down = null;

renderer.domElement.addEventListener('pointerdown', (e) => {
  down = { x: e.clientX, y: e.clientY, t: performance.now() };
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down) return;
  const dist = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  const dt = performance.now() - down.t;
  down = null;
  if (dist > 8 || dt > 450) return;

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(machine.sensorMeshes.map(s => s.group), true);
  if (hits.length) {
    let o = hits[0].object;
    while (o && !o.userData.sensorId) o = o.parent;
    if (o) setSensor(o.userData.sensorId);
  }
});

/* ------------------------------------------------------------------ */
/*  Bucle de animación                                                 */
/* ------------------------------------------------------------------ */
const clock = new THREE.Clock();
let elapsed = 0;
let frames = 0;
let paused = false;
let fpsAcc = 0, fpsTime = 0, fpsWindows = 0;
let quality = 2;

function degrade() {
  if (quality === 2) {
    quality = 1;
    bloom.enabled = false;
  } else if (quality === 1) {
    quality = 0;
    renderer.shadowMap.enabled = false;
    renderer.setPixelRatio(1);
    scene.traverse(o => { if (o.isMesh) o.castShadow = false; });
  }
}

function animate() {
  if (paused) {
    requestAnimationFrame(animate);
    return;
  }
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  // transición de cámara
  if (tween) {
    tween.t = Math.min(1, tween.t + dt / tween.dur);
    const e = 1 - Math.pow(1 - tween.t, 3);
    camera.position.lerpVectors(tween.fromPos, tween.toPos, e);
    controls.target.lerpVectors(tween.fromTgt, tween.toTgt, e);
    if (tween.t >= 1) tween = null;
  }

  // explosión
  state.explode += (state.explodeTarget - state.explode) * Math.min(1, dt * 4.5);
  machine.setExplode(state.explode);

  // giro de rotores
  const w = 2 * Math.PI * FR;
  machine.rotor.rotation.x += w * dt;
  machine.pumpRotor.rotation.x += w * dt;
  machine.fan.rotation.x += w * dt;
  machine.shaftC.rotation.x += w * dt;

  // vibración exagerada
  const m = meas;
  const a = m.anim;
  const disp = reduceMotion ? 0 : (m.rms * 1e-3) * Math.SQRT2 / (2 * Math.PI * FR) * EXAG;
  const ph = 2 * Math.PI * FR * elapsed;
  machine.root.position.y = Math.sin(ph) * disp * 0.30 * a.shake;
  machine.root.position.z = Math.sin(ph + 1.1) * disp * 0.45 * a.shake;
  machine.root.position.x = Math.sin(ph + 0.5) * disp * 0.22 * a.axial;
  machine.root.rotation.x = Math.sin(ph + 0.7) * disp * 0.55 * a.rock;

  // cabeceo del acoplamiento (desalineación)
  machine.couplingSpin.rotation.y = Math.sin(ph + 0.3) * disp * 0.9 * a.coupling;
  machine.couplingSpin.rotation.z = Math.sin(2 * ph) * disp * 0.45 * a.coupling;

  // vibración de alta frecuencia en los cojinetes (rodamiento / soltura)
  const jitter = disp * a.jitter * 0.25;
  const hj = Math.sin(elapsed * 2 * Math.PI * 108) * jitter;
  machine.pumpBearing.position.y = 0.62 + hj;
  machine.pumpBearing.position.z = Math.sin(elapsed * 2 * Math.PI * 108 + 1.7) * jitter;
  machine.motorBearing.position.y = 0.62 + hj * 0.7;

  // pulso del led del sensor activo
  for (const s of machine.sensorMeshes) {
    const active = s.id === state.sensor;
    s.led.material.emissiveIntensity = active
      ? 1.6 + Math.sin(elapsed * 5) * 0.9
      : 0.9;
  }

  orbitLine.rotation.x = elapsed * 0.2;

  controls.update();
  updateLabels();
  composer.render();

  frames++;
  fpsAcc++;
  fpsTime += dt;
  if (fpsTime > 2.5) {
    const fps = fpsAcc / fpsTime;
    fpsWindows++;
    if (fpsWindows >= 2 && fps < 26) degrade();
    fpsAcc = 0; fpsTime = 0;
  }

  if (frames === 2) {
    setTimeout(() => $('loader').classList.add('done'), 250);
  }
  requestAnimationFrame(animate);
}

/* ------------------------------------------------------------------ */
/*  Redimensionado                                                     */
/* ------------------------------------------------------------------ */
let resizeTimer = 0;
function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloom.setSize(w, h);
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { drawCharts(); }, 150);
}
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', () => setTimeout(onResize, 250));

/* ------------------------------------------------------------------ */
/*  Móvil: hoja inferior y cajón de controles                          */
/* ------------------------------------------------------------------ */
const dataPanel = $('dataPanel');

const btnControls = document.createElement('button');
btnControls.id = 'btnControls';
btnControls.innerHTML = '<span>⚙</span> Condición';
document.body.appendChild(btnControls);
const leftPanel = document.querySelector('.panel-left');
$('sheetHandle').addEventListener('click', () => {
  const open = dataPanel.classList.toggle('expanded');
  btnControls.style.visibility = open ? 'hidden' : 'visible';
  setTimeout(drawCharts, 340);
});

btnControls.addEventListener('click', (e) => {
  e.stopPropagation();
  leftPanel.classList.toggle('open');
});
leftPanel.addEventListener('click', (e) => {
  if (e.target.closest('.chip') || e.target.closest('.view-btn')) {
    if (window.innerWidth <= 900) leftPanel.classList.remove('open');
  }
});

/* modal */
$('btnHelp').addEventListener('click', () => { $('modal').hidden = false; });
$('btnCloseModal').addEventListener('click', () => { $('modal').hidden = true; });
$('modal').addEventListener('click', (e) => {
  if (e.target.id === 'modal') $('modal').hidden = true;
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') $('modal').hidden = true;
});

/* encuadre inicial adaptado a la relación de aspecto */
{
  if (window.innerWidth / window.innerHeight < 1) controls.target.set(0, 0.46, 0);
  const k = aspectScale();
  const offset = camera.position.clone().sub(controls.target).multiplyScalar(k);
  camera.position.copy(controls.target).add(offset);
  controls.update();
}

/* arranque */
computeSensorRms();
setCutaway(false);
render();
animate();

/* hook de automatización / depuración */
window.__vib = {
  state, scene, camera, machine, controls,
  setFault,
  setSensor,
  goView,
  pause: (v = true) => {
    paused = v;
    clock.getDelta();
    if (v) composer.render();
  },
  repaint: () => { controls.update(); updateLabels(); composer.render(); },
  get quality() { return quality; }
};
