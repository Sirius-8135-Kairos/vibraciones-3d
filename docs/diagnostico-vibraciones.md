# Diagnóstico de vibraciones en un grupo motor-bomba

Guía de trabajo alineada con **ISO 20816-1** (evaluación de vibraciones de
máquinas), **ISO 10816-3** (grupos industriales de 15–300 kW) e **ISO 18436-2**
(certificación de analistas, niveles I a III). Los valores numéricos que se citan
son los que reproduce la escena.

## 1. La máquina

| Elemento | Dato |
|---|---|
| Motor | asíncrono trifásico, 30 kW, 400/690 V, 50 Hz, 1476 r/min, IE3 |
| Bomba | centrífuga end-suction, Q 120 m³/h, H 42 m, impulsor 268 mm, 7 álabes |
| Acoplamiento | rígido con espaciador, 2 platos × 6 tornillos |
| Frecuencia de giro | **1× = fr = 24,6 Hz** (1476 r/min) |
| Potencia / grupo ISO | grupo 1, máquina rígida, 15–300 kW |
| Puntos de medida | motor LNA, motor LA, bomba LA (radiales) y bomba axial |

Nomenclatura: **LA** = lado acoplado (*drive end*), **LNA** = lado no acoplado
(*non-drive end*). La dirección **axial** es paralela al eje; **radial** es
perpendicular.

## 2. Nivel global y zonas ISO 20816-1

Velocidad eficaz en banda 10–1000 Hz, mm/s RMS, máquinas del grupo 1:

| Zona | Rango | Interpretación | Acción |
|---|---|---|---|
| **A** | ≤ 2,8 | máquina nueva / buena | ninguna |
| **B** | 2,8 – 4,5 | aceptable, sin restricción | seguimiento |
| **C** | 4,5 – 7,1 | insatisfactoria | corregir en parada programada |
| **D** | > 7,1 | inadmisible, riesgo de daño | parada inmediata |

Dos matices que la escena enseña de forma explícita:

- **La velocidad global no detecta defectos incipientes de rodamiento.** El fallo
  de pista externa simulado da 1,24 mm/s (zona A) mientras la envolvente muestra
  BPFO a 108 Hz con 1,85 gE. Se necesita medición de aceleración/envolvente.
- **La zona no identifica la causa.** Zona C puede ser desbalance, desalineación
  o soltura: hay que mirar el espectro.

## 3. Firma espectral de cada fallo

| Condición | Firma | Amplitud simulada (bomba LA) |
|---|---|---|
| Sana | 1× con armónicos débiles, ruido bajo | 0,48 mm/s · zona A |
| **Desbalance** | **1× radial dominante**, órbita circular, fase estable | 6,42 mm/s · C |
| **Desalineación** | **2× axial ≈ 1×**, fase 180° entre lados del acoplamiento | 4,63 mm/s · C |
| **Soltura** | serie **1×, 2×, 3×, 4×** + subarmónico **0,5×** | 4,82 mm/s · C |
| **Rodamiento (BPFO)** | velocidad normal; **BPFO 108 Hz** + bandas laterales ±1× en envolvente | 1,27 mm/s · A |
| **Cavitación** | **ruido de banda ancha** + pico de **paso de álabes 7× ≈ 172 Hz** | 3,52 mm/s · B |
| **Resonancia** | 1× amplificado, desfase 90°, cae al variar la velocidad | 7,42 mm/s · D |

### Frecuencias de defecto de rodamiento

Para un rodamiento con *n* bolas de diámetro *d*, diámetro de paso *D* y ángulo
de contacto *α*:

```
BPFO = (n/2) · fr · (1 − (d/D)·cos α)     pista externa
BPFI = (n/2) · fr · (1 + (d/D)·cos α)     pista interna
BSF  = (D/2d) · fr · (1 − ((d/D)cos α)²)  bola
FTF  = (fr/2) · (1 − (d/D)·cos α)         jaula
```

En la escena BPFO = 108 Hz ≈ 4,4 × fr. BPFO y BPFI **no son armónicos de 1×**:
por eso hay que demodular (envolvente) para verlos, y por eso se marcan aparte en
el espectro.

## 4. Secuencia de diagnóstico

1. **Nivel global** en los cuatro puntos. Anotar el mayor y su dirección.
2. **Localizar**: ¿el punto peor es el lado acoplado del motor, el de la bomba o
   el axial? Un axial alto con radial moderado apunta a desalineación.
3. **Espectro**: identificar la frecuencia dominante y su relación con 1×.
   - 1× → masa.
   - 2× → alineación / eje.
   - 1×…n× y 0,5× → holgura.
   - pico no sincrónico → rodamiento o problema eléctrico (2× línea).
   - banda ancha con paso de álabes → hidráulico (cavitación, recirculación).
4. **Envolvente** si hay ruido de alta frecuencia o la velocidad es normal:
   buscar BPFO/BPFI y bandas laterales de 1×.
5. **Confirmar** antes de intervenir:
   - órbita y fase → desbalance vs. desalineación;
   - barrido de velocidad → resonancia (la amplitud cae al salir de fn; en la
     escena fn = 49 Hz ≈ 2×);
   - termografía, ruido, presión de succión → cavitación.
6. **Decidir** con la zona ISO y la criticidad del equipo; registrar la
   conclusión en el histórico del activo.

## 5. Detalles prácticos de medición

- **Montaje del acelerómetro**: tornillo o pega rígida > base magnética >
  sonda de mano. Un imán introduce resonancia propia (~2–5 kHz) y limita la
  banda útil; para envolvente se recomienda tornillo.
- **Punto de medida**: sobre el alojamiento del rodamiento, lo más cerca posible
  de la carga, en dirección radial y axial. Siempre el mismo punto y la misma
  orientación para poder comparar tendencias.
- **Banda**: 10–1000 Hz para velocidad global (ISO 20816); hasta 10 kHz o más
  para alta frecuencia y envolvente.
- **Ventana**: 1–2 s con resolución ≤ 1 Hz para separar 1× de 2× en máquinas
  lentas; promedio de varias capturas para reducir ruido.
- **Condición**: régimen estable, carga representativa; anotar caudal, presión y
  temperatura para poder repetir la medida.

## 6. Del espectro a la acción

| Hallazgo | Comprobación | Acción típica |
|---|---|---|
| 1× alto, órbita circular | masa de prueba, histórico de balanceo | balanceo in situ ISO 1940 G6.3 |
| 2× axial, fase 180° | alineación láser, patas cojas | alinear, corregir calzos |
| armónicos + 0,5× | pares de apriete, holguras | reapriete, revisar alojamiento |
| BPFO/BPFI en envolvente | tendencia de gE, lubricante | relubricar, planificar cambio |
| banda ancha + 7× | NPSHd, filtro de aspiración | limpiar, ajustar caudal |
| 1× amplificado | impacto / barrido de velocidad | rigidizar o masar la estructura |

## 7. En la aplicación

- El selector de condición cambia la firma completa (espectro, onda, órbita,
  envolvente, texto de diagnóstico y animación).
- La pestaña **Envolvente** solo tiene sentido con el fallo de rodamiento
  seleccionado: es el ejemplo de fallo que la velocidad global no ve.
- La vista **Corte** abre las carcasas para relacionar cada frecuencia con la
  pieza que la genera (impulsor, rodamiento, sello).
- La etiqueta «datos simulados» y la nota de exageración ×250 son deliberadas:
  la herramienta es docente.
