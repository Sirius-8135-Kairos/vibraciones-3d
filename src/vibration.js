/**
 * Modelo de vibraciones para el grupo motor-bomba.
 *
 * Todo el cálculo se hace con señales sintéticas coherentes:
 *   - velocidad en mm/s RMS por componente (10–1000 Hz)  -> ISO 20816-1, grupo 1
 *   - aceleración demodulada (envolvente, gE) para rodamientos
 *   - órbita del eje en el plano transversal para desbalance / desalineación
 */

export const FR = 24.6;          // frecuencia de giro (1476 rpm)
export const RPM = Math.round(FR * 60);
export const FS = 2560;          // Hz
export const N = 4096;           // muestras -> df = 0,625 Hz
export const FMAX = 1000;        // Hz, rango mostrado en el espectro

/* Límites ISO 20816-1 grupo 1 (máquinas 15–300 kW), velocidad 10–1000 Hz */
export const ISO = { a: 2.8, b: 4.5, c: 7.1 };

export function isoZone(v) {
  if (v <= ISO.a) return 'A';
  if (v <= ISO.b) return 'B';
  if (v <= ISO.c) return 'C';
  return 'D';
}

export const SENSORS = [
  { id: 'mnde', name: 'Motor LNA', desc: 'Lado no acoplado · radial', pos: [0.97, 0.882, 0.055], axis: 'radial', gain: 0.78, dir: [0, 1, 0] },
  { id: 'mde',  name: 'Motor LA',  desc: 'Lado acoplado · radial',   pos: [0.36, 0.882, 0.095], axis: 'radial', gain: 0.95, dir: [0, 1, 0] },
  { id: 'pde',  name: 'Bomba LA',  desc: 'Lado acoplado · radial',   pos: [-0.30, 0.708, 0.09], axis: 'radial', gain: 1.00, dir: [0, 1, 0] },
  { id: 'pax',  name: 'Bomba axial', desc: 'Cojinete lado acoplado · axial', pos: [-0.43, 0.655, 0.09], axis: 'axial', gain: 1.0, dir: [1, 0, 0] }
];

const C = (label, mult, radial, axial, phase = 0) => ({ label, mult, radial, axial, phase });

/**
 * Cada fallo define componentes en mm/s RMS de *velocidad*.
 * radial = componente transversal (sensor radial), axial = componente axial.
 */
export const FAULTS = {
  sano: {
    id: 'sano',
    name: 'Máquina sana',
    short: 'Sana',
    color: '#34d399',
    severity: 'Normal',
    headline: 'Sin defectos significativos',
    summary:
      'Nivel global bajo, espectro dominado por 1× con armónicos débiles y ruido de fondo plano. ' +
      'La máquina está dentro de zona A: aceptable sin restricciones.',
    causes: ['Operación normal', 'Alineación y balanceo correctos'],
    actions: ['Mantener la ruta de medición periódica', 'Registrar la línea base espectral'],
    comps: [
      C('1×', 1, 0.45, 0.30),
      C('2×', 2, 0.12, 0.09),
      C('3×', 3, 0.05, 0.04)
    ],
    noise: 0.10, hfNoise: 0.04,
    envelope: { bpfo: 0.03, sidebands: 0.01 },
    fn: 0,
    anim: { shake: 0.25, axial: 0.15, rock: 0.05, jitter: 0.05, orbit: 0.0015, coupling: 0.1 }
  },

  desbalance: {
    id: 'desbalance',
    name: 'Desbalance',
    short: 'Desbalance',
    color: '#fbbf24',
    severity: 'Zona C · corregir',
    headline: '1× radial dominante con órbita circular',
    summary:
      'Pico único y estable en 1× (24,6 Hz) en dirección radial, con poca energía en 2× y fase repetitiva. ' +
      'La órbita del eje describe un círculo: masa desbalanceada girando.',
    causes: ['Masa de desbalance (ventilador, acoplamiento, impulsor)', 'Impulsor con desgaste o incrustaciones', 'Chaveta o tornillo perdido en el rotor'],
    actions: ['Balanceo dinámico in situ (ISO 1940, grado G6.3)', 'Limpiar y verificar el impulsor', 'Comprobar el acoplamiento y sus tornillos'],
    comps: [
      C('1×', 1, 6.4, 0.9),
      C('2×', 2, 0.35, 0.10),
      C('3×', 3, 0.10, 0.05)
    ],
    noise: 0.22, hfNoise: 0.06,
    envelope: { bpfo: 0.05, sidebands: 0.02 },
    fn: 0,
    anim: { shake: 1.0, axial: 0.12, rock: 0.12, jitter: 0.06, orbit: 0.020, coupling: 0.35 }
  },

  desalineacion: {
    id: 'desalineacion',
    name: 'Desalineación',
    short: 'Desalineación',
    color: '#fb923c',
    severity: 'Zona C · corregir',
    headline: '2× axial fuerte acompañado de 1×',
    summary:
      'Relación 1×/2× próxima a 1 y componente axial marcada en 2×. ' +
      'Patrón clásico de ejes no colineales; la fase cambia 180° entre lados del acoplamiento.',
    causes: ['Desalineación angular o paralela', 'Bancada deformada / patas cojas', 'Dilatación térmica diferencial'],
    actions: ['Alineación láser del acoplamiento', 'Corregir apoyos y calzos (soft foot)', 'Repetir medición en caliente'],
    comps: [
      C('1×', 1, 2.8, 2.6),
      C('2×', 2, 3.6, 3.4),
      C('3×', 3, 0.9, 0.8),
      C('4×', 4, 0.28, 0.22)
    ],
    noise: 0.20, hfNoise: 0.05,
    envelope: { bpfo: 0.06, sidebands: 0.03 },
    fn: 0,
    anim: { shake: 0.75, axial: 0.9, rock: 0.35, jitter: 0.08, orbit: 0.012, coupling: 1.0 }
  },

  soltura: {
    id: 'soltura',
    name: 'Soltura mecánica',
    short: 'Soltura',
    color: '#f472b6',
    severity: 'Zona C · corregir',
    headline: 'Serie de armónicos 1×…4× y subarmónico 0,5×',
    summary:
      'Familia de armónicos de la frecuencia de giro (1×, 2×, 3×, 4×) con amplitudes decrecientes lentamente, ' +
      'más un subarmónico 0,5×. Indica holgura en uniones o bancada.',
    causes: ['Pernos de anclaje flojos', 'Holgura en el alojamiento del rodamiento', 'Grietas o aplastamiento en la bancada'],
    actions: ['Reapriete con par nominal y verificación de tornillos', 'Revisar ajuste del alojamiento', 'Inspección visual de la bancada'],
    comps: [
      C('0,5×', 0.5, 1.9, 0.9),
      C('1×', 1, 2.9, 1.3),
      C('2×', 2, 2.5, 1.1),
      C('3×', 3, 2.0, 0.9),
      C('4×', 4, 1.2, 0.5)
    ],
    noise: 0.42, hfNoise: 0.22,
    envelope: { bpfo: 0.10, sidebands: 0.04 },
    fn: 0,
    anim: { shake: 0.85, axial: 0.5, rock: 1.0, jitter: 0.3, orbit: 0.009, coupling: 0.5 }
  },

  rodamiento: {
    id: 'rodamiento',
    name: 'Fallo de rodamiento (BPFO)',
    short: 'Rodamiento',
    color: '#ef4444',
    severity: 'Zona A en velocidad · severo en envolvente',
    headline: 'BPFO 108 Hz con bandas laterales de 1×',
    summary:
      'La velocidad global permanece baja, pero la aceleración demodulada muestra BPFO (108 Hz) ' +
      'con armónicos y bandas laterales a ±1×: defecto en la pista externa. Caso típico de fallo ' +
      'que la medición de velocidad sola no detecta.',
    causes: ['Fatiga superficial de la pista externa', 'Lubricación insuficiente o contaminada', 'Montaje con ajuste incorrecto'],
    actions: ['Medir envolvente y aceleración de alta frecuencia', 'Relubricar y analizar el lubricante', 'Planificar sustitución del rodamiento'],
    comps: [
      C('1×', 1, 1.2, 0.8),
      C('2×', 2, 0.25, 0.15)
    ],
    noise: 0.30, hfNoise: 0.55,
    envelope: { bpfo: 1.85, sidebands: 0.55 },
    fn: 0,
    bpfo: 108,
    anim: { shake: 0.35, axial: 0.2, rock: 0.12, jitter: 1.0, orbit: 0.004, coupling: 0.2 }
  },

  cavitacion: {
    id: 'cavitacion',
    name: 'Cavitación',
    short: 'Cavitación',
    color: '#38bdf8',
    severity: 'Zona B/C · investigar',
    headline: 'Ruido de banda ancha + paso de álabes (7×)',
    summary:
      'Piso de ruido elevado en alta frecuencia poco definido, con pico en el paso de álabes (7× ≈ 172 Hz) ' +
      'y modulación aleatoria. El espectro "se ensucia" en todo el rango.',
    causes: ['NPSH disponible insuficiente', 'Succión obstruida o filtro tupido', 'Caudal muy por encima del nominal'],
    actions: ['Verificar NPSHd y presión de succión', 'Limpiar filtro / colador de aspiración', 'Ajustar caudal con la válvula de descarga'],
    comps: [
      C('1×', 1, 1.5, 0.9),
      C('2×', 2, 0.7, 0.4),
      C('7× álabes', 7, 3.0, 1.8)
    ],
    noise: 0.62, hfNoise: 2.4,
    envelope: { bpfo: 0.35, sidebands: 0.30 },
    fn: 0,
    anim: { shake: 0.55, axial: 0.35, rock: 0.2, jitter: 0.8, orbit: 0.004, coupling: 0.15 }
  },

  resonancia: {
    id: 'resonancia',
    name: 'Resonancia estructural',
    short: 'Resonancia',
    color: '#a78bfa',
    severity: 'Zona D · parar y corregir',
    headline: '1× amplificado cerca de la frecuencia natural (49 Hz)',
    summary:
      'Amplitud en 1× muy superior a la esperada para el desbalance existente, con desfase de 90° y ' +
      'caída brusca al variar la velocidad ±5 %. La estructura amplifica la excitación.',
    causes: ['Frecuencia natural de bancada o soporte próxima a 1× o 2×', 'Soporte rígido insuficiente', 'Pata coja que altera el modo'],
    actions: ['Barrido de velocidad / impacto para identificar λ', 'Rigidizar o masar la estructura', 'Evitar velocidades de operación cercanas'],
    comps: [
      C('1×', 1, 7.4, 2.2),
      C('2×', 2, 0.8, 0.4),
      C('3×', 3, 0.25, 0.15)
    ],
    noise: 0.28, hfNoise: 0.08,
    envelope: { bpfo: 0.08, sidebands: 0.03 },
    fn: 49,
    anim: { shake: 1.25, axial: 0.4, rock: 0.45, jitter: 0.12, orbit: 0.026, coupling: 0.6 }
  }
};

/* ------------------------------------------------------------------ */
/*  FFT radix-2                                                        */
/* ------------------------------------------------------------------ */
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k], ui = im[i + k];
        const vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
}

/** Espectro de amplitud (RMS, unidad de la señal de entrada). */
function spectrum(signal) {
  const n = signal.length;
  const re = new Float64Array(n), im = new Float64Array(n);
  let mean = 0;
  for (let i = 0; i < n; i++) mean += signal[i];
  mean /= n;
  for (let i = 0; i < n; i++) {
    const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)); // Hann
    re[i] = (signal[i] - mean) * w;
  }
  fft(re, im);
  const half = n / 2;
  const mag = new Float32Array(half);
  for (let i = 0; i < half; i++) {
    // corrección de Hann (ganancia coherente 0,5) y paso de pico a RMS
    mag[i] = (4 / n) * Math.hypot(re[i], im[i]) / Math.SQRT2;
  }
  return mag;
}

let seed = 20260417;
function rnd() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function gauss() {
  let u = 0, v = 0;
  while (u === 0) u = rnd();
  while (v === 0) v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function buildVelocity(fault, sensor) {
  const n = N;
  const out = new Float64Array(n);
  const axial = sensor.axis === 'axial';
  for (const c of fault.comps) {
    const amp = (axial ? c.axial : c.radial) * sensor.gain;
    if (amp <= 0) continue;
    const f = c.mult * FR;
    const ph = (c.phase || 0) + (c.mult * 1.7);
    const peak = amp * Math.SQRT2;
    for (let i = 0; i < n; i++) out[i] += peak * Math.sin(2 * Math.PI * f * i / FS + ph);
  }
  // ruido de banda ancha (limitado a < 400 Hz por filtro simple de 2 pasadas)
  let prev = 0, prev2 = 0;
  const noiseAmp = fault.noise * sensor.gain;
  if (noiseAmp > 0) {
    const k = 0.28;
    for (let i = 0; i < n; i++) {
      prev = prev + k * (gauss() - prev);
      prev2 = prev2 + k * (prev - prev2);
      out[i] += prev2 * noiseAmp * 3.2;
    }
  }
  // ruido de alta frecuencia (cavitación / rodamiento), sin filtrar
  const hf = fault.hfNoise * sensor.gain;
  if (hf > 0) for (let i = 0; i < n; i++) out[i] += gauss() * hf * 0.22;
  return out;
}

/** Tren de impulsos del rodamiento + ring-down a la frecuencia de resonancia. */
function buildAccelImpacts(fault, sensor) {
  const n = N;
  const out = new Float64Array(n);
  if (!fault.bpfo) return out;
  const bpfo = fault.bpfo;
  const amp = fault.envelope.bpfo * sensor.gain;
  const fnRes = 2300;
  let t = 0.002;
  while (t < n / FS) {
    const i0 = Math.floor(t * FS);
    const len = Math.min(n - i0, Math.floor(0.004 * FS));
    for (let k = 0; k < len; k++) {
      const tt = k / FS;
      out[i0 + k] += amp * Math.exp(-tt / 0.00075) * Math.sin(2 * Math.PI * fnRes * tt);
    }
    t += (1 / bpfo) * (1 + 0.02 * gauss());
  }
  // modulación de amplitud por 1× (bandas laterales)
  for (let i = 0; i < n; i++) out[i] *= 1 + 0.35 * Math.sin(2 * Math.PI * FR * i / FS);
  for (let i = 0; i < n; i++) out[i] += gauss() * (fault.hfNoise + 0.15) * 0.35;
  return out;
}

function envelopeOf(accel) {
  const n = accel.length;
  const abs = new Float64Array(n);
  for (let i = 0; i < n; i++) abs[i] = Math.abs(accel[i]);
  // paso bajo simple (media móvil de 12 muestras) = demodulación
  const win = 12;
  const out = new Float64Array(n);
  let acc = 0;
  for (let i = 0; i < win; i++) acc += abs[i];
  for (let i = 0; i < n; i++) {
    if (i + win < n) acc += abs[i + win] - abs[i];
    out[i] = acc / win;
  }
  return out;
}

/** Órbita del eje (plano Z-Y) en µm de desplazamiento. */
function buildOrbit(fault, sensor) {
  const pts = [];
  const gain = sensor.axis === 'axial' ? 0.25 : 1;
  const r1 = (fault.comps.find(c => c.mult === 1)?.radial ?? 0) * sensor.gain * gain;
  const r2 = (fault.comps.find(c => c.mult === 2)?.radial ?? 0) * sensor.gain * gain;
  const r05 = (fault.comps.find(c => c.mult === 0.5)?.radial ?? 0) * sensor.gain * gain;
  const n = 360;
  const K = 1000 / (2 * Math.PI * FR);   // mm/s -> µm de desplazamiento pico
  let max = 0;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    // 1× circular + 2× elíptico + 0,5× (soltura) -> figura característica
    const y = (r1 * Math.cos(a) + r2 * 0.55 * Math.cos(2 * a) + r05 * 0.9 * Math.cos(0.5 * a)) * K;
    const z = (r1 * Math.sin(a) + r2 * 0.30 * Math.sin(2 * a + 0.8) + r05 * 0.5 * Math.sin(0.5 * a + 1.2)) * K;
    pts.push([y, z]);
    max = Math.max(max, Math.hypot(y, z));
  }
  return { pts, max };
}

function downsample(signal, points, span) {
  const n = Math.min(signal.length, Math.floor(span * FS));
  const step = n / points;
  const out = [];
  for (let i = 0; i < points; i++) {
    const a = Math.floor(i * step), b = Math.floor((i + 1) * step);
    let mn = Infinity, mx = -Infinity;
    for (let k = a; k < Math.max(b, a + 1); k++) { mn = Math.min(mn, signal[k]); mx = Math.max(mx, signal[k]); }
    out.push([(i / points) * (n / FS) * 1000, mn, mx]);
  }
  return out;
}

/**
 * Simula la medición completa de un sensor para un fallo dado.
 * @returns {object} medición lista para pintar
 */
export function simulate(faultId, sensorId) {
  const fault = FAULTS[faultId];
  const sensor = SENSORS.find(s => s.id === sensorId) || SENSORS[2];
  const vel = buildVelocity(fault, sensor);

  // RMS global a partir de la señal (incluye ruido)
  let sum = 0;
  for (let i = 0; i < vel.length; i++) sum += vel[i] * vel[i];
  const rms = Math.sqrt(sum / vel.length);

  const mag = spectrum(vel);
  const freqs = new Float32Array(mag.length);
  for (let i = 0; i < mag.length; i++) freqs[i] = i * FS / N;

  // pico dominante 5–1000 Hz (con interpolación parabólica de la frecuencia)
  let peak = { f: 0, a: 0 };
  const df = FS / N;
  for (let i = Math.ceil(5 / df); i < mag.length - 1; i++) {
    if (freqs[i] > FMAX) break;
    if (mag[i] > peak.a) {
      const y0 = mag[i - 1], y1 = mag[i], y2 = mag[i + 1];
      const den = y0 - 2 * y1 + y2;
      const d = den !== 0 ? Math.max(-0.5, Math.min(0.5, 0.5 * (y0 - y2) / den)) : 0;
      peak = { f: (i + d) * df, a: y1 - 0.25 * (y0 - y2) * d };
    }
  }

  const accel = buildAccelImpacts(fault, sensor);
  const env = envelopeOf(accel);
  const envMag = spectrum(env);
  const envFreqs = new Float32Array(envMag.length);
  for (let i = 0; i < envMag.length; i++) envFreqs[i] = i * FS / N;

  const orbit = buildOrbit(fault, sensor);
  const wave = downsample(vel, 480, 0.30);

  const comps = fault.comps.map(c => ({
    label: c.label,
    freq: c.mult * FR,
    amp: (sensor.axis === 'axial' ? c.axial : c.radial) * sensor.gain
  }));

  return {
    fault, sensor, rms, zone: isoZone(rms), peak, comps,
    freqs, mags: mag, wave, orbit, envFreqs, envMags: envMag,
    anim: fault.anim,
    rpm: RPM
  };
}
