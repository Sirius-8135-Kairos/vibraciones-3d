/** Gráficos 2D (canvas) del panel de diagnóstico. Sin dependencias. */

const COL = {
  grid: 'rgba(148,163,184,0.14)',
  axis: 'rgba(148,163,184,0.45)',
  text: '#94a3b8',
  textDim: '#64748b',
  line: '#22d3ee',
  fill1: 'rgba(34,211,238,0.35)',
  fill2: 'rgba(34,211,238,0.02)',
  warn: '#fbbf24'
};

function setup(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const r = canvas.getBoundingClientRect();
  const w = Math.max(80, Math.round(r.width));
  const h = Math.max(60, Math.round(r.height));
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

function axisLabel(ctx, txt, x, y, align = 'center', color = COL.textDim, size = 9) {
  ctx.fillStyle = color;
  ctx.font = `${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(txt, x, y);
}

/** Espectro de velocidad con armónicos marcados. */
export function drawSpectrum(canvas, m) {
  const { ctx, w, h } = setup(canvas);
  const padL = 34, padR = 10, padT = 16, padB = 18;
  const pw = w - padL - padR, ph = h - padT - padB;
  const fmax = 1000;

  const ymax = Math.max(1.2, m.peak.a * 1.3);

  // retícula
  ctx.strokeStyle = COL.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let f = 0; f <= fmax; f += 200) {
    const x = padL + (f / fmax) * pw;
    ctx.moveTo(x, padT); ctx.lineTo(x, padT + ph);
  }
  for (let i = 0; i <= 3; i++) {
    const y = padT + ph - (i / 3) * ph;
    ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y);
  }
  ctx.stroke();

  for (let f = 200; f < fmax; f += 200) {
    axisLabel(ctx, String(f), padL + (f / fmax) * pw, padT + ph + 9);
  }
  axisLabel(ctx, '0', padL - 4, padT + ph + 9, 'right');
  for (let i = 0; i <= 2; i++) {
    axisLabel(ctx, (ymax * i / 2).toFixed(1).replace('.', ','), padL - 5, padT + ph - (i / 2) * ph, 'right');
  }

  // espectro
  const n = m.mags.length;
  ctx.beginPath();
  ctx.moveTo(padL, padT + ph);
  for (let i = 0; i < n; i++) {
    const f = m.freqs[i];
    if (f > fmax) break;
    const x = padL + (f / fmax) * pw;
    const a = Math.min(m.mags[i], ymax);
    const y = padT + ph - (a / ymax) * ph;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(padL + pw, padT + ph);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, padT, 0, padT + ph);
  grad.addColorStop(0, COL.fill1);
  grad.addColorStop(1, COL.fill2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const f = m.freqs[i];
    if (f > fmax) break;
    const x = padL + (f / fmax) * pw;
    const a = Math.min(m.mags[i], ymax);
    const y = padT + ph - (a / ymax) * ph;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.strokeStyle = COL.line;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // marcadores de armónicos (etiquetas abajo, sobre la línea base)
  ctx.setLineDash([2, 3]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(148,163,184,0.32)';
  let lastLabelX = -99;
  for (const c of m.comps) {
    if (c.freq > fmax || c.amp <= 0.02) continue;
    const x = padL + (c.freq / fmax) * pw;
    ctx.beginPath();
    ctx.moveTo(x, padT + 3); ctx.lineTo(x, padT + ph);
    ctx.stroke();
    if (x - lastLabelX > 16) {
      axisLabel(ctx, c.label, x, padT + ph + 9, 'center', 'rgba(203,213,225,0.9)', 8);
      lastLabelX = x;
    }
  }
  if (m.fault.bpfo) {
    const x = padL + (m.fault.bpfo / fmax) * pw;
    ctx.strokeStyle = 'rgba(239,68,68,0.5)';
    ctx.beginPath();
    ctx.moveTo(x, padT + 3); ctx.lineTo(x, padT + ph);
    ctx.stroke();
    axisLabel(ctx, 'BPFO', x, padT + 8, 'center', 'rgba(248,113,113,0.95)', 8);
  }
  if (m.fault.fn) {
    const x = padL + (m.fault.fn / fmax) * pw;
    ctx.strokeStyle = 'rgba(167,139,250,0.6)';
    ctx.beginPath();
    ctx.moveTo(x, padT + 3); ctx.lineTo(x, padT + ph);
    ctx.stroke();
    axisLabel(ctx, 'fn', x, padT + 8, 'center', 'rgba(196,181,253,0.95)', 8);
  }
  ctx.setLineDash([]);
}

/** Forma de onda temporal (mm/s). */
export function drawWaveform(canvas, m) {
  const { ctx, w, h } = setup(canvas);
  const padL = 30, padR = 8, padT = 10, padB = 18;
  const pw = w - padL - padR, ph = h - padT - padB;
  const tmax = m.wave[m.wave.length - 1][0] || 300;
  let peak = 0.01;
  for (const [t, mn, mx] of m.wave) peak = Math.max(peak, Math.abs(mn), Math.abs(mx));
  const ymax = peak * 1.15;

  ctx.strokeStyle = COL.grid;
  ctx.beginPath();
  for (let i = 0; i <= 4; i++) {
    const y = padT + ph - (i / 4) * ph;
    ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y);
  }
  for (let i = 0; i <= 3; i++) {
    const x = padL + (i / 3) * pw;
    ctx.moveTo(x, padT); ctx.lineTo(x, padT + ph);
  }
  ctx.stroke();

  axisLabel(ctx, `+${ymax.toFixed(1)}`, padL - 4, padT, 'right');
  axisLabel(ctx, `-${ymax.toFixed(1)}`, padL - 4, padT + ph, 'right');
  axisLabel(ctx, '0', padL - 4, padT + ph / 2, 'right');
  axisLabel(ctx, '0', padL, padT + ph + 9, 'center');
  axisLabel(ctx, String(Math.round(tmax)), padL + pw, padT + ph + 9, 'center');
  axisLabel(ctx, 'ms', padL + pw + 0, padT + 8, 'right', COL.textDim, 8);

  ctx.beginPath();
  m.wave.forEach(([t, mn, mx], i) => {
    const x = padL + (t / tmax) * pw;
    const y1 = padT + ph / 2 - (mx / ymax) * (ph / 2);
    const y2 = padT + ph / 2 - (mn / ymax) * (ph / 2);
    i === 0 ? ctx.moveTo(x, y1) : ctx.lineTo(x, y1);
    ctx.lineTo(x, y2);
  });
  ctx.strokeStyle = COL.line;
  ctx.lineWidth = 1;
  ctx.stroke();
}

/** Órbita del eje (µm). */
export function drawOrbit(canvas, m) {
  const { ctx, w, h } = setup(canvas);
  const cx = w / 2, cy = h / 2;
  const R = Math.min(w, h) / 2 - 16;
  const scale = R / Math.max(6, m.orbit.max);

  ctx.save();
  ctx.translate(cx, cy);
  // retícula
  ctx.strokeStyle = COL.grid;
  ctx.beginPath();
  for (let r = 1; r <= 3; r++) ctx.arc(0, 0, (R * r) / 3, 0, Math.PI * 2);
  ctx.moveTo(-R, 0); ctx.lineTo(R, 0);
  ctx.moveTo(0, -R); ctx.lineTo(0, R);
  ctx.stroke();

  ctx.beginPath();
  m.orbit.pts.forEach(([y, z], i) => {
    const x = y * scale, yy = -z * scale;
    i === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
  });
  ctx.closePath();
  ctx.fillStyle = hexA(m.fault.color, 0.16);
  ctx.fill();
  ctx.strokeStyle = m.fault.color;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // punto de referencia del eje
  ctx.fillStyle = '#0b1220';
  ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(226,232,240,0.7)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();

  axisLabel(ctx, `1 div = ${(Math.max(6, m.orbit.max) / 3).toFixed(0)} µm`, 6, h - 6, 'left', COL.textDim, 8);
}

/** Espectro de envolvente (aceleración demodulada, gE). */
export function drawEnvelope(canvas, m) {
  const { ctx, w, h } = setup(canvas);
  const padL = 30, padR = 8, padT = 12, padB = 18;
  const pw = w - padL - padR, ph = h - padT - padB;
  const fmax = 500;

  let ymax = 0.05;
  for (let i = 0; i < m.envMags.length && m.envFreqs[i] <= fmax; i++) ymax = Math.max(ymax, m.envMags[i]);
  ymax *= 1.3;

  ctx.strokeStyle = COL.grid;
  ctx.beginPath();
  for (let f = 0; f <= fmax; f += 100) {
    const x = padL + (f / fmax) * pw;
    ctx.moveTo(x, padT); ctx.lineTo(x, padT + ph);
  }
  for (let i = 0; i <= 3; i++) {
    const y = padT + ph - (i / 3) * ph;
    ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y);
  }
  ctx.stroke();

  for (let f = 0; f <= fmax; f += 100) axisLabel(ctx, String(f), padL + (f / fmax) * pw, padT + ph + 9);
  axisLabel(ctx, ymax.toFixed(2).replace('.', ','), padL - 4, padT, 'right');
  ctx.fillStyle = 'rgba(248,113,113,0.55)';
  ctx.font = '8px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('gE', padL + 2, padT + 6);

  ctx.beginPath();
  for (let i = 0; i < m.envMags.length; i++) {
    const f = m.envFreqs[i];
    if (f > fmax) break;
    const x = padL + (f / fmax) * pw;
    const y = padT + ph - (Math.min(m.envMags[i], ymax) / ymax) * ph;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.strokeStyle = '#f87171';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // BPFO y armónicos
  if (m.fault.bpfo) {
    ctx.setLineDash([2, 3]);
    for (let k = 1; k <= 4; k++) {
      const f = m.fault.bpfo * k;
      if (f > fmax) break;
      const x = padL + (f / fmax) * pw;
      ctx.strokeStyle = 'rgba(239,68,68,0.45)';
      ctx.beginPath(); ctx.moveTo(x, padT + 4); ctx.lineTo(x, padT + ph); ctx.stroke();
      axisLabel(ctx, k === 1 ? 'BPFO' : `${k}×BPFO`, x + 2, padT + 8 + (k % 2) * 10, 'left', 'rgba(248,113,113,0.95)', 8);
    }
    ctx.setLineDash([]);
  }

}

function hexA(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
