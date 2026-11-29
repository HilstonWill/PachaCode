# PachaCode · La firma de Huánuco

**Hackatón Global del Quipu 2026 · Descifrando el Quipu** · 27–29 de noviembre de 2026 · Cusco (híbrido)

PachaCode convierte el **modelo etnohistórico de Huánuco (1549)** en una *firma computacional* de 16 métricas sobre
**color**, **valor de los nudos** y **posición** de cada cuerda. Después la busca en **588 fichas y 52 706 cuerdas** de quipus arqueológicos (Open Quipu)
y demuestra con **pruebas de permutación** que las coincidencias encontradas no son azar.

> Una coincidencia es evidencia de **estructura compatible**, no una traducción del quipu ni una prueba de que registraba lo mismo.

## Entregables (bases, sección 11)

| # | Entregable | Dónde está |
|---|---|---|
| 1 | Repositorio público | Este repo: código, [instrucciones de reproducción](#reproducir) y [declaración de uso de IA](#uso-de-herramientas-de-ia-declaración-obligatoria). Licencia [MIT](LICENSE). |
| 2 | Demo en vivo | **https://pachacode.vercel.app** · API: https://pachacode-api.onrender.com/api |
| 3 | Presentación (láminas con enlace abierto) | [Láminas (Google Drive)](https://docs.google.com/presentation/d/1HeOLQFn8dKwVJaLjPtf4H0dbH1-ysZxh/edit?usp=sharing): 6 láminas de pitch y 2 de anexo para preguntas. [Video de la plataforma (51 s)](https://drive.google.com/file/d/10zcXQtQTltKMqvYMHQuCnuKHMG2ayPkv/view?usp=sharing), incluido en la lámina 2. |
| 4 | Pitch en vivo | 3 min de exposición con el video de 50 s incluido, más preguntas, en español |
| 5 | Uso del corpus | [`docs/USO_DEL_CORPUS.md`](docs/USO_DEL_CORPUS.md), con un resumen [más abajo](#uso-del-corpus) |
| 6 | Pregunta respondida | **Principal: Nivel 2.** Secundarias: Niveles 1 y 3 (ver [Pregunta respondida](#pregunta-respondida)) |

**Equipo: Yachay Core** · Hilston Will Callañaupa Chihuantito · Yesica Rivera Cereceda

> La API usa un servidor gratuito que se duerme sin uso: el primer pedido puede tardar cerca de un minuto. La web avisa mientras despierta y también puede calcular todo en el navegador con el mismo motor.

## Pregunta respondida

**Pregunta principal declarada: Nivel 2.** El mismo método responde también los niveles 1 y 3.
Todos los resultados usan los pesos por defecto, 1 000 permutaciones por ficha y la semilla 1549.

| Nivel | Pregunta de las bases | Respuesta |
|---|---|---|
| **1** · Reconocimiento | ¿Qué quipus presentan patrones estructurales, numéricos y cromáticos compatibles con el modelo? | **39 fichas** compatibles con FDR ≤ 10 % (Benjamini–Hochberg), de 470 evaluables. Las 470 se puntúan y se ordenan. |
| **2** · Representatividad | ¿Cuáles son los cinco quipus que mejor representan el género del modelo y qué evidencias sustentan su selección? | Los 5 candidatos de la tabla siguiente, cada uno con evidencia por cuerda en la demo. |
| **3** · Validación | ¿Cómo demostrar que las correspondencias son una regularidad y no una coincidencia? | 12 fichas superan 60 puntos con su orden real frente a 5,8 de media con las cuerdas mezcladas (p = 0,009). Hay 83 fichas con p ≤ 0,05 frente a 23,5 esperadas por azar. Control positivo: Huánuco da p = 0,001. Control negativo: ningún quipu sintético llega al umbral del Top 5. |

### Top 5 (Nivel 2)

Regla declarada antes de ver resultados: fichas con q ≤ 0,10 ordenadas por puntaje; si faltan, se completa con p ≤ 0,05.

| # | Ficha | Procedencia / museo | Puntaje | p | q | Bloques A / B |
|---|---|---|---|---|---|---|
| 1 | QU0566/KH0581 | MNAAHP, Lima | 68,1 | 0,001 | 0,034 | 147 / 134 |
| 2 | QU0479/KH0494 | Inkawasi (Cañete), centro administrativo inca | 67,6 | 0,001 | 0,034 | 668 / 646 |
| 3 | QU0300/KH0313 | Huaquerones (Puruchuco) | 63,6 | 0,002 | 0,047 | 33 / 28 |
| 4 | QU0228/KH0234 | Hood Museum of Art | 63,5 | 0,007 | 0,091 | 86 / 85 |
| 5 | QU0032/KH0033 | Peabody Museum | 62,3 | 0,005 | 0,076 | 807 / 913 |

La evidencia para el arqueólogo de cada candidato está en la demo (Top 5 y Ficha):
- los rangos de cuerdas de cada bloque, la subdivisión y el par de cierre;
- los roles de color y el alineamiento con las 26 cuerdas del modelo;
- los datos faltantes;
- una prueba de permutación en vivo.

### Términos en palabras simples

| Término | Qué significa | Ejemplo |
|---|---|---|
| **p** (p-valor) | Probabilidad de que el parecido sea suerte. Cuanto más pequeño, menos probable. | Inkawasi: p = 0,001, solo 1 de cada 1 000 mezclas igualó al orden real. |
| **q** (q-valor) | El p corregido porque se revisan cientos de fichas a la vez. | q ≤ 0,10: como máximo 1 de cada 10 compatibles podría ser suerte. |
| **FDR / Benjamini–Hochberg** | La tasa máxima de falsos hallazgos (FDR) y el método que la controla, convirtiendo los p en q. | FDR ≤ 10 % sobre 470 fichas. |
| **Permutación** | Desordenar las cuerdas de una ficha, como barajar cartas, sin cambiar valores ni colores, y recalcular. | 1 000 mezclas por ficha. |
| **Firma** | Las 16 medidas que describen la forma de un quipu, como una huella digital. | La firma de Huánuco vale 100. |
| **Puntaje** | Promedio ponderado de las 16 medidas, de 0 a 100. | Top 1: 68,1 puntos. |
| **Ficha evaluable** | Quipu con datos suficientes para medirlo: 6 cuerdas o más, la mitad de los valores y uno positivo. | 470 de 588. |
| **z** | Cuántas desviaciones típicas está el puntaje real por encima del promedio de las mezclas. | Huánuco: z = 7,1. |

Glosario completo, con 27 términos: [pachacode.vercel.app/metodo/glosario](https://pachacode.vercel.app/metodo/glosario). En la plataforma, el «?» junto a cada término muestra la misma explicación.

## Uso del corpus

Resumen; el detalle está en [`docs/USO_DEL_CORPUS.md`](docs/USO_DEL_CORPUS.md).

- **Qué quipus se usaron:** todo el nivel **Medium** de Open Quipu, 588 fichas y 52 706 cuerdas. La unidad de análisis es la ficha `QU####/KH####`.
  - Del nivel Large solo se usó el diccionario de colores Ascher, para dibujar.
  - El modelo es QU1001, la reconstrucción de Huánuco.
- **Cómo se filtraron:** no hubo muestreo; se recorrieron todas las fichas. El criterio de evaluabilidad se fijó antes del análisis:
  - al menos 6 cuerdas;
  - al menos 50 % de valores registrados;
  - al menos un valor positivo.

  Así quedan **470 evaluables**. Las 118 restantes se listan en la demo con su motivo.
- **Qué evidencias se obtuvieron:** las de la tabla de [Pregunta respondida](#pregunta-respondida) y la evidencia por cuerda de cada candidato.
- **Regla de datos:** un valor vacío **nunca se trata como cero**: se excluye de las sumas y se reporta como cobertura.

## Cómo cubrimos los criterios de evaluación (bases, sección 13)

| Criterio | Puntos | Qué aporta PachaCode |
|---|---|---|
| Coherencia etnohistórica y aplicación del modelo | 25 | Bloques oficiales (estatal G1+G2, local G3+G4) y par de cierre 500 + 500. Las metas se miden sobre QU1001 con el mismo código. Cada cuerda del modelo lleva su cita de la visita de 1549. El color se compara por roles, sin suponer que un color sea un servicio. |
| Desarrollo y funcionamiento de la solución | 25 | Pipeline Python, un único motor TypeScript, API REST pública, web desplegada y responsive con historia animada, comparador, laboratorio de pesos, mapa y «Trae tu quipu». |
| Resultados y respuesta a la pregunta guía | 35 | Nivel 2 respondido con 5 candidatos y su evidencia; también los niveles 1 y 3 con números reproducibles. |
| Validación, documentación, transparencia y presentación | 15 | Permutaciones con p y q, controles positivo y negativo, robustez de pesos, límites explícitos, este README, Uso del corpus y las láminas. |

## Qué hace la app (`web/`)

- **Inicio:** historia del quipu como una **línea de tiempo animada**, de c. 1450 a 2026.
  - El año rueda de escena en escena y cada escena dibuja su gráfica: datos reales del corpus o del modelo, salvo la escena de 1583, que es ilustrativa.
  - Tiene reproducir, pausa, velocidad 1×/2×/4× y salto a cualquier año.
- **Modelo Huánuco:** quipu interactivo con las 26 cuerdas, sus colores Ascher y los nudos en sistema decimal posicional. Cada cuerda lleva su cita de 1549.
- **Corpus (Nivel 1):** las 470 fichas evaluables con su puntaje y su p, más un buscador y la lista de fichas no evaluables.
- **Ficha / Comparador:** Huánuco frente al candidato con los bloques, el par de cierre y el alineamiento cromático. Incluye un radar de 16 métricas, evidencia en palabras y una prueba de permutación en vivo.
- **Top 5 (Nivel 2):** candidatos con evidencia, un laboratorio de pesos y una prueba de robustez.
- **Validación (Nivel 3):** permutación del corpus completo, controles positivo y negativo, y límites.
- **Trae tu quipu:** sube un CSV (o arrástralo) con las cuerdas de cualquier quipu y obtén su firma, su p, su percentil y sus «quipus hermanos». «Mezclar orden» baraja las cuerdas para ver cómo cae el puntaje sin su orden original.
- **Mapa y Método:** procedencias, fórmulas, pesos y reproducción.

- **Guía y glosario:** cada pantalla tiene un recorrido guiado (botón «?» del menú) que explica qué muestra cada parte y para qué sirve. Los términos técnicos (p, q, z, percentil…) llevan un «?» con su explicación en palabras simples, y el glosario completo está en Método.

La interfaz funciona en celulares (menú compacto, quipus y gráficas que se ajustan al ancho) y respeta la preferencia de «reducir movimiento».

## La firma (16 métricas, cada una de 0 a 1 frente al modelo)

| Eje | Métricas |
|---|---|
| Estructura | E1 tamaño (26 cuerdas) · E2 nº de grupos (7) · E3 perfil de grupos (2-4-6-9-3-1-1) · E4 subsidiarias |
| Número | **N1 dos bloques contiguos equilibrados** · **N2 subdivisión comparable** · N3 par de cierre (500 + 500) · N4 base decimal · N5 repetición contigua · N6 escala |
| Color | C1 perfil de roles · C2 paleta literal · C3 secuencia de roles alineada (Needleman–Wunsch semiglobal) · C4 contraste entre grupos |
| Posición | P1 perfil posicional de valores · P2 bloques al inicio |

**Validación:** siguiendo las bases, se mezclan las cuerdas dentro de cada ficha.
- Cada cuerda conserva su valor, color y subsidiarias, y los tamaños de grupo quedan fijos.
- A cada mezcla se le aplica la misma regla.
- p = (1 + #{mezcla ≥ real}) / (1 + N), y q se calcula con Benjamini–Hochberg.

## Arquitectura

```
┌──────────────────────────┐   REST/JSON   ┌────────────────────────────────┐
│ Frontend (Vercel)        │ ────────────▶ │ Backend (Node/Express)         │
│ React + Vite + TS (web/) │               │ api/server.ts                  │
│ Web Worker de permutación│ ◀──────────── │ mismo motor: web/src/engine    │
└──────────────────────────┘    respaldo   └────────────────────────────────┘
          ▲  si la API no responde, se calcula en el navegador con el mismo motor
          │
 pipeline/export_corpus.py (Python) → web/public/data/*.json ← web/scripts/analyze.ts (Node)
```

El backend **no duplica lógica**: importa el mismo motor TypeScript que genera `results.json`. Por eso la API, el análisis reproducible y el navegador dan resultados idénticos.

### API (`api/`)
| Método | Ruta | Qué devuelve |
|---|---|---|
| GET | `/api` | índice de endpoints |
| GET | `/api/health` | estado |
| GET | `/api/stats` | corpus, validación y controles |
| GET | `/api/modelo` | modelo de Huánuco, servicios de 1549 y firma de referencia |
| GET | `/api/metricas` | las 16 métricas y sus pesos |
| GET | `/api/fichas?q=&compatibles=1&orden=puntaje\|p\|cuerdas&limit=&offset=` | ranking y listado |
| GET | `/api/fichas/:qu/:kh` | detalle, evidencia y alineamiento con Huánuco |
| GET | `/api/fichas/:qu/:kh/similares` | fichas con firma más parecida |
| GET | `/api/top5` | Top 5 (Nivel 2) |
| POST | `/api/ranking` | `{pesos}` → ranking y Top 5 con pesos propios |
| POST | `/api/permutacion` | `{id, permutaciones≤5000, pesos?, semilla?}` → p, z, histograma nulo |
| POST | `/api/analizar` | `{cuerdas:[{valor,color,grupo,subsidiarias?}]}` → firma, p, percentil y quipus hermanos |

## Reproducir

Requisitos: Python 3.10+ (solo biblioteca estándar) y Node 20+.

```bash
# 1) Exportar el corpus (Open Quipu Medium + diccionario de colores de Large + modelo QU1001)
python -I pipeline/export_corpus.py \
  --medium "recursos/medium/quipus (2).sqlite" \
  --large  "recursos/large/quipus (3).sqlite" \
  --model  archivos-de-fichas \
  --out    web/public/data

# 2) Análisis completo (puntuación + 1 000 permutaciones por ficha, semilla 1549) → results.json
cd web
npm install
npm run analyze -- 1000

# 3) App
npm run dev        # o: npm run build && npm run preview

# 4) API (opcional)
cd ../api && npm install && npm start      # http://localhost:8787/api
```

**Datos:** los archivos oficiales del corpus (SQLite, CSV y XLSX) **no se redistribuyen** en este repositorio (ver `.gitignore`), como piden las bases.
Se obtienen de los materiales del evento.
`web/public/data/` contiene solo el JSON derivado que necesita la demo: las cuerdas exportadas y los resultados.

**Despliegue:**
- `render.yaml` define la API (Node, `rootDir: api`, health check `/api/health`).
- `vercel.json` compila `web/`, apunta `VITE_API_URL` a la API y redirige cualquier otro dominio a `pachacode.vercel.app`.

## Estructura

```
pipeline/export_corpus.py   SQLite → JSON (vacíos como null)
web/src/engine/signature.ts Motor de la firma (16 métricas, alineamiento, bloques)
web/src/engine/run.ts       Análisis completo: permutaciones, p, q (BH), controles
web/scripts/analyze.ts      CLI reproducible → web/public/data/results.json
web/src/worker/             Prueba de permutación en vivo (Web Worker)
web/src/components/         QuipuSVG, Historia (línea de tiempo), gráficos, aviso del servidor
web/src/pages/              Inicio, Modelo, Corpus, Ficha, Top 5, Validación, Trae tu quipu, Mapa, Método
api/server.ts               Backend REST (Express) sobre el mismo motor
docs/USO_DEL_CORPUS.md      Entregable «Uso del corpus»
```

## Uso de herramientas de IA (declaración obligatoria)

Según la sección 9 de las bases, declaramos que usamos **Claude Code (Anthropic, modelo Claude Opus)** como asistente de programación y redacción en estas partes:

| Parte | Uso de IA |
|---|---|
| Exportador del corpus (`pipeline/`) | Escribió el código a partir de nuestras indicaciones sobre el esquema de Open Quipu. |
| Motor de la firma y validación (`web/src/engine/`) | Implementó las métricas, el alineamiento Needleman–Wunsch, la búsqueda de bloques, las permutaciones y Benjamini–Hochberg. |
| Web (`web/src/`) | Escribió los componentes React, el dibujo de quipus en SVG, la línea de tiempo animada, las gráficas y el diseño responsive. |
| API y despliegue (`api/`, `render.yaml`, `vercel.json`) | Escribió el servidor Express y la configuración de Render y Vercel. |
| Textos | Redactó los textos de la interfaz, este README, `docs/USO_DEL_CORPUS.md` y las láminas. |

Lo que decidió el equipo:
- el enfoque: firma de 16 métricas, comparación de color por roles y protocolo de permutación de las bases;
- la regla del Top 5, fijada antes de ver los resultados;
- la revisión de los resultados.

El equipo puede explicar cada módulo. **Ningún número de resultados se escribió a mano:** todos salen de `npm run analyze`.

## Créditos y licencias

- Código: MIT (ver `LICENSE`). Según las bases, la organización puede archivar, exhibir y reutilizar el código y los resultados, con atribución al equipo.
- Datos: Open Quipu (MIT), basado en el Open Khipu Repository 2.1.0 (doi:10.5281/zenodo.18025748). Se usan solo según las bases del evento.
- Modelo etnohistórico de Huánuco: Alejo Rojas, a partir de la visita a los chupaychos de Huánuco (1549).
- Mapa: © colaboradores de OpenStreetMap.
