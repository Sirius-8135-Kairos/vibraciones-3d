# Modelo de simulación

Todo el panel se calcula en el navegador a partir de un modelo de componentes
`src/vibration.js`. No hay datos precocinados: cambiar de sensor o de condición
vuelve a sintetizar la señal y a calcular su FFT.

## 1. Parámetros

| Parámetro | Valor |
|---|---|
| Frecuencia de giro | fr = 24,6 Hz (1476 r/min) |
| Frecuencia de muestreo | fs = 2560 Hz |
| Muestras | N = 4096 (1,6 s, df = 0,625 Hz) |
| Banda mostrada | 0–1000 Hz (espectro), 0–500 Hz (envolvente) |

## 2. Señal de velocidad

Para cada condición y sensor se suman componentes sinusoidales en mm/s RMS más
ruido:

```
v(t) = Σ_i A_i·√2·sin(2π·f_i·t + φ_i) + n(t)
```

- `A_i` es la amplitud **RMS** de la componente (no el pico), de modo que la
  suma cuadrática de componentes coincide con la velocidad global.
- `f_i = mult · fr` con `mult ∈ {0,5; 1; 2; 3; 4; 7}`.
- `φ_i` depende de la componente: la fase entre 1× radial y axial es lo que
  dibuja la órbita (circular en desbalance, elíptica/figura de ocho en
  desalineación y soltura).
- `n(t)` es ruido blanco filtrado (paso bajo de dos polos) escalado al nivel de
  la condición, más un término de alta frecuencia en cavitación y rodamiento.

El sensor axial usa la componente axial de cada firma con su propia ganancia;
el resto usa la radial. Los cuatro sensores tienen ganancias distintas
(0,78 · 0,95 · 1,00 · 1,00) para que el punto peor no sea siempre el mismo.

## 3. Espectro

FFT radix-2 sobre la señal enventanada con **Hann**. Correcciones aplicadas:

- ganancia coherente de Hann = 0,5 → factor 2/Σw;
- paso de amplitud pico a RMS → ÷√2.

La magnitud resultante está en mm/s RMS y es comparable con la velocidad global.
El pico dominante se busca en 5–1000 Hz y se interpola parabólicamente
(`y = ax² + bx + c` sobre los tres bins vecinos) para no depender de que la
frecuencia caiga exactamente en el centro de un bin.

## 4. Envolvente (rodamientos)

1. Se genera un tren de impulsos a **BPFO = 108 Hz**, cada impulso con un
   *ring-down* exponencial a 2300 Hz (resonancia del conjunto sensor-carcasa):
   `e^(−t/0,75 ms)·sin(2π·2300·t)`.
2. Se modula en amplitud con 1× (`1 + 0,35·sin(2π·fr·t)`) para generar las
   **bandas laterales** ±1×.
3. Se añade ruido de alta frecuencia.
4. Se demodula con el valor absoluto y un paso bajo (media móvil de 12 muestras).
5. FFT de la señal demodulada → espectro de envolvente en gE.

En el resto de condiciones la envolvente queda en el nivel de ruido, que es
justo el mensaje docente: sin demodulación no se ve el defecto.

## 5. Órbita y desplazamiento

La órbita en el plano transversal se construye con las componentes 1×, 2× y 0,5×
y desfases distintos por eje:

```
y(θ) = (A1·cos θ + 0,55·A2·cos 2θ + 0,9·A0,5·cos θ/2) · K
z(θ) = (A1·sin θ + 0,30·A2·sin(2θ+0,8) + 0,5·A0,5·sin(θ/2+1,2)) · K
K = 1000 / (2π·fr)   µm por mm/s de velocidad
```

El desplazamiento pico se obtiene de la velocidad con `d = v/(2πf)`; para
6,4 mm/s a 24,6 Hz son **43 µm**, invisibles a escala humana: la escena exagera
el movimiento **×250** (≈ 11 mm en pantalla) y lo indica en el panel.

## 6. Clasificación

`isoZone(rms)` aplica los límites de ISO 20816-1 grupo 1 (2,8 / 4,5 / 7,1 mm/s)
sobre la velocidad global calculada de la propia señal (incluido el ruido), no
sobre la tabla de componentes. Así el número del panel y la zona son
consistentes entre sí.

## 7. Valores de referencia

| Condición | 1× | 2× | 3× | 4× | 0,5× | 7× | ruido | global |
|---|---|---|---|---|---|---|---|---|---|
| Sana | 0,45 | 0,12 | 0,05 | — | — | — | 0,10 | 0,48 |
| Desbalance | 6,40 | 0,35 | 0,10 | — | — | — | 0,22 | 6,42 |
| Desalineación | 2,80 | 3,60 | 0,90 | 0,28 | — | — | 0,20 | 4,63 |
| Soltura | 2,90 | 2,50 | 2,00 | 1,20 | 1,90 | — | 0,42 | 4,82 |
| Rodamiento | 1,20 | 0,25 | — | — | — | — | 0,30 | 1,27 |
| Cavitación | 1,50 | 0,70 | — | — | — | 3,00 | 0,62 | 3,52 |
| Resonancia | 7,40 | 0,80 | 0,25 | — | — | — | 0,28 | 7,42 |

Amplitudes radiales en el sensor «Bomba LA» (ganancia 1,00), mm/s RMS.

## 8. Reproducibilidad

Las señales de ruido usan un generador congruencial lineal con semilla fija, así
que la misma condición produce siempre la misma captura: la web puede usarse
para comparar pantallas o hacer capturas de documentación.
