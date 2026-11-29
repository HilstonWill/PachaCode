# PachaCode · La firma de Huánuco

**Hackatón Global del Quipu 2026 · Descifrando el Quipu**

- 🌐 **Demo:** https://pachacode.vercel.app
- ⚙️ **API:** https://pachacode-api.onrender.com/api (plan gratuito de Render: el primer pedido tras un rato inactivo puede tardar ~50 s)

PachaCode convierte el **modelo etnohistórico de Huánuco (1549)** en una *firma computacional* de 16 métricas sobre
**color**, **valor de los nudos** y **posición** de cada cuerda. Después la busca en **588 fichas y 52 706 cuerdas** de quipus arqueológicos (Open Quipu)
y demuestra con **pruebas de permutación** que las coincidencias encontradas no son azar.

> Una coincidencia es evidencia de **estructura compatible**, no una traducción del quipu ni una prueba de que registraba lo mismo.

| Pregunta | Respuesta (pesos por defecto, 1 000 permutaciones por ficha, semilla 1549) |
|---|---|
| **Nivel 1:** ¿qué quipus son compatibles? | **39 fichas** compatibles con FDR ≤ 10 % (Benjamini–Hochberg) de 470 evaluables. Todas las fichas evaluables se puntúan y se ordenan. |
| **Nivel 2:** ¿cuáles son los 5 mejores? | QU0566/KH0581 · QU0479/KH0494 (Inkawasi) · QU0300/KH0313 (Huaquerones) · QU0228/KH0234 · QU0032/KH0033, cada uno con evidencia por cuerda. |
| **Nivel 3:** ¿regularidad o coincidencia? | 12 fichas superan 60 puntos con su orden real frente a 5,8 de media con las cuerdas mezcladas (p = 0,009). Hay 83 fichas con p ≤ 0,05 frente a 23,5 esperadas. Control positivo: Huánuco da p = 0,001. Control negativo: ningún quipu sintético alcanza el umbral del Top 5. |

**Pregunta principal declarada:** Nivel 2. También responde los niveles 1 y 3.

## Arquitectura

```
┌──────────────────────────┐   REST/JSON   ┌───────────────────────────────┐
│ Frontend · Vercel        │ ────────────▶ │ Backend · Render (Node/Express)│
│ React + Vite + TS (web/) │               │ api/server.ts                  │
│ Web Worker de permutación│ ◀──────────── │ mismo motor: web/src/engine    │
└──────────────────────────┘   fallback    └───────────────────────────────┘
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
| GET | `/api/fichas?q=&compatibles=1&orden=puntaje\|p\|cuerdas&limit=&offset=` | ranking/listado |
| GET | `/api/fichas/:qu/:kh` | detalle, evidencia y alineamiento con Huánuco |
| GET | `/api/fichas/:qu/:kh/similares` | fichas con firma más parecida |
| GET | `/api/top5` | Top 5 (Nivel 2) |
| POST | `/api/ranking` | `{pesos}` → ranking y Top 5 con pesos propios |
| POST | `/api/permutacion` | `{id, permutaciones≤5000, pesos?, semilla?}` → p, z, histograma nulo |
| POST | `/api/analizar` | `{cuerdas:[{valor,color,grupo,subsidiarias?}]}` → firma, p, percentil y **quipus hermanos** de un quipu nuevo |

```bash
cd api && npm install && npm start      # http://localhost:8787/api
```

## Qué hace la app (`web/`)

- **Modelo Huánuco:** quipu interactivo con las 26 cuerdas, sus colores Ascher reales y los nudos dibujados según el sistema decimal posicional. Cada cuerda lleva la cita de la visita de 1549 y se muestran los bloques estatal (800 + 700) y local (800 + 580).
- **Corpus (Nivel 1):** gráfico de puntaje frente a −log₁₀ p con las 470 fichas evaluables, buscador, mini-quipus y la lista de fichas no evaluables con su motivo.
- **Ficha / Comparador:** Huánuco frente al candidato con los bloques detectados, el par de cierre y el alineamiento de roles cromáticos. Incluye radar de 16 métricas, evidencia para el arqueólogo y una **prueba de permutación en vivo** (Web Worker) de 1 000 o 5 000 mezclas.
- **Top 5 (Nivel 2):** candidatos con evidencia, un **laboratorio de pesos** que recalcula el ranking al instante y una **prueba de robustez** que perturba los pesos 1 000 veces.
- **Validación (Nivel 3):** permutación del corpus completo, distribución de p-valores, control positivo, control negativo sintético y la lista de límites.
- **Trae tu quipu (API):** pega las cuerdas de cualquier quipu y el backend calcula su firma, su p-valor, su percentil en el corpus y sus quipus hermanos.
- **Mapa:** procedencia de las fichas y de los candidatos compatibles.
- **Método:** fórmulas, pesos, uso del corpus y cómo reproducir.

## La firma (16 métricas, cada una 0–1 frente al modelo)

| Eje | Métricas |
|---|---|
| Estructura | E1 tamaño (26 cuerdas) · E2 nº de grupos (7) · E3 perfil de grupos (2-4-6-9-3-1-1) · E4 subsidiarias |
| Número | **N1 dos bloques contiguos equilibrados** · **N2 subdivisión comparable** · N3 par de cierre (500 + 500) · N4 base decimal · N5 repetición contigua · N6 escala |
| Color | C1 perfil de roles (sin asumir que un color sea un servicio) · C2 paleta literal · C3 secuencia de roles alineada (Needleman–Wunsch semiglobal) · C4 contraste entre grupos |
| Posición | P1 perfil posicional de valores · P2 bloques al inicio |

Las metas de cada métrica **se miden sobre el modelo con el mismo código**; no se escribieron a mano. Los bloques de referencia son los oficiales de las bases
(estatal = G1+G2, local = G3+G4). **Un valor vacío nunca se trata como cero:** se excluye de las sumas y se reporta como cobertura.

**Validación:** siguiendo las bases, se mezclan las cuerdas dentro de cada ficha. Cada cuerda conserva su valor, color y subsidiarias, y los tamaños de grupo quedan fijos.
A cada mezcla se le aplica la misma regla. El p empírico es (1 + #{mezcla ≥ real}) / (1 + N) y el q se calcula con Benjamini–Hochberg.

**Regla del Top 5 (declarada antes de ver resultados):** fichas con q ≤ 0,10 ordenadas por puntaje; si faltan, se completa con p ≤ 0,05.

## Reproducir

Requisitos: Python 3.10+ (sólo biblioteca estándar) y Node 20+.

```bash
# 1) Exportar el corpus (Open Quipu Medium + diccionario de colores de Large + modelo QU1001)
python -I pipeline/export_corpus.py \
  --medium "recursos/medium/quipus (2).sqlite" \
  --large  "recursos/large/quipus (3).sqlite" \
  --model  archivos-de-fichas \
  --out    web/public/data

# 2) Análisis completo (puntuación + 1 000 permutaciones por ficha), escribe results.json
cd web
npm install
npm run analyze -- 1000

# 3) App
npm run dev        # o: npm run build && npm run preview
```

Los SQLite y CSV oficiales no se versionan (ver `.gitignore`). Se descargan de los materiales del evento o de
[open-quipu/quipus](https://github.com/open-quipu/quipus). El JSON derivado que usa la app está en `web/public/data/`.

### Despliegue
- **Backend → Render:** `render.yaml` (Blueprint) crea el servicio `pachacode-api` (Node, `rootDir: api`, health check `/api/health`).
- **Frontend → Vercel:** `vercel.json` compila `web/` y apunta `VITE_API_URL` a `https://pachacode-api.onrender.com`. Si Render asigna otra URL, cambia esa variable.

## Estructura

```
pipeline/export_corpus.py   SQLite → JSON (vacíos como null)
web/src/engine/signature.ts Motor de la firma (16 métricas, alineamiento, bloques, permutación)
web/src/engine/run.ts       Análisis completo: p, q (BH), controles positivo/negativo
web/scripts/analyze.ts      CLI reproducible → web/public/data/results.json
web/src/worker/             Prueba de permutación en vivo (Web Worker)
web/src/components/         QuipuSVG (render de quipus), gráficos SVG
web/src/pages/              Inicio, Modelo, Corpus, Ficha, Top 5, Validación, Trae tu quipu, Mapa, Método
api/server.ts               Backend REST (Express) sobre el mismo motor
render.yaml / vercel.json   Despliegue
docs/USO_DEL_CORPUS.md      Entregable «Uso del corpus»
```

## Uso de herramientas de IA (declaración obligatoria)

Usamos **Claude Code (Anthropic, Claude Opus)** como asistente de programación para:
- el andamiaje de la app React + Vite + TypeScript y el componente de dibujo de quipus en SVG;
- el motor de métricas, el alineamiento, la búsqueda de bloques y las pruebas de permutación (TypeScript);
- el exportador en Python;
- el backend REST (Express) y su despliegue (Render/Vercel);
- los textos de la interfaz y de esta documentación.

El equipo definió el enfoque (firma de 16 métricas, protocolo de permutación de las bases, regla del Top 5), revisó el código y puede explicar cada módulo.
Ningún número de resultados se escribió a mano: todos salen de `npm run analyze`.

## Créditos y licencias

- Código: MIT (ver `LICENSE`).
- Datos: Open Quipu (MIT), basado en el Open Khipu Repository 2.1.0 (doi:10.5281/zenodo.18025748). Se usan según las bases del evento.
- Modelo etnohistórico de Huánuco: Alejo Rojas. Fuente primaria: visita de Íñigo Ortiz de Zúñiga a los chupaychos (1549).
- Mapa: © OpenStreetMap, © CARTO.
