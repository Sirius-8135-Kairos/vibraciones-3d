# Vibraciones 3D — diagnóstico de un grupo motor-bomba

Escena interactiva en **Three.js** que reproduce un grupo motor-bomba centrífuga
(30 kW, 1476 r/min) y permite ver, sobre la máquina, cómo se diagnostican sus
vibraciones mecánicas: puntos de medida, espectro de velocidad, órbita del eje,
envolvente de aceleración y clasificación de severidad según **ISO 20816-1**
(curso de análisis de vibraciones, **ISO 18436-2** niveles I–III).

Demo: **https://sirius-8135-kairos.github.io/vibraciones-3d/**

| Vista general | Corte (internos) |
|---|---|
| ![general](docs/img/general.png) | ![corte](docs/img/corte.png) |
| **Móvil** | **Fallo de rodamiento (envolvente)** |
| ![móvil](docs/img/movil.png) | ![rodamiento](docs/img/rodamiento.png) |

## Qué muestra

- Grupo motor-bomba modelado por procedimientos (voluta espiral, impulsor de
  7 álabes, acoplamiento, motor con aletas, caja de bornes, bancada, tuberías y
  los cuatro puntos de medida habituales).
- Siete condiciones: máquina sana, desbalance, desalineación, soltura mecánica,
  fallo de rodamiento (BPFO), cavitación y resonancia estructural.
- Panel de diagnóstico con **velocidad global en mm/s RMS**, zona ISO, gauge de
  severidad, espectro con armónicos marcados, forma de onda, órbita del eje y
  espectro de **envolvente (gE)** para rodamientos.
- Causas probables y acciones correctivas para cada firma espectral.
- Vistas **general / corte / explosión / sensores**, con recorte real de las
  carcasas (clipping planes) para ver impulsor, eje y rodamientos.
- Animación de la vibración **exagerada ×250** (la real sería invisible: 6 mm/s a
  24,6 Hz son 43 µm de desplazamiento).

## Uso

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/ listo para publicar
npm run preview
```

La web es 100 % estática: se publica `dist/` en GitHub Pages (rama `gh-pages`).

### Controles

| Acción | Escritorio | Móvil |
|---|---|---|
| Orbitar | arrastrar | arrastrar |
| Zoom | rueda / pinza | pinza |
| Cambiar condición | chips de la izquierda | botón «⚙ Condición» |
| Cambiar sensor | chips o tocar el sensor 3D | tocar el sensor 3D |
| Gráficos | pestañas | hoja inferior desplegable |

## Cómo leer el diagnóstico

1. **Nivel global** (10–1000 Hz, ISO 20816-1 grupo 1):
   A ≤ 2,8 · B ≤ 4,5 · C ≤ 7,1 · D > 7,1 mm/s RMS. Zona D exige parada.
2. **Dirección**: radial → desbalance/alineación; axial → desalineación,
   empuje, resonancia de bancada.
3. **Frecuencia dominante**: 1× → desbalance; 2× → desalineación; 1×…n× con
   0,5× → soltura; BPFO/BPFI + bandas laterales → rodamiento; banda ancha +
   paso de álabes → cavitación; 1× amplificado con desfase → resonancia.
4. **Envolvente**: si la velocidad es normal pero la envolvente muestra BPFO,
   el rodamiento está empezando a fallar y la velocidad todavía no lo ve.

Detalle completo en [docs/diagnostico-vibraciones.md](docs/diagnostico-vibraciones.md)
y modelo matemático en [docs/modelo-simulacion.md](docs/modelo-simulacion.md).

## Estructura

```
index.html            UI (paneles, chips, modal de método)
src/main.js           escena, luces, post-proceso, interacción, animación
src/machine.js        geometría por procedimientos del grupo motor-bomba
src/vibration.js      modelo de señal, FFT, ISO, firmas de fallo
src/charts.js         gráficos canvas (espectro, onda, órbita, envolvente)
src/style.css         tema HMI oscuro y adaptación a móvil
docs/                 guía de diagnóstico y modelo de simulación
```

## Compatibilidad

- WebGL 2 con degradación automática de calidad: si el dispositivo no alcanza
  ~26 fps se desactiva el bloom y después las sombras y el *pixel ratio*.
- Diseño adaptado a móvil: lienzo a pantalla completa, hoja de datos inferior
  desplegable y cajón de condiciones; se respeta `prefers-reduced-motion`.

## Licencia

MIT. Los datos son sintéticos y la herramienta es docente: no sustituye una
medición real ni un informe de diagnóstico firmado.
