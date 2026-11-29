# Uso del corpus · PachaCode

## Qué quipus se usaron
- **Fuente:** Open Quipu, nivel **Medium** (`quipus.sqlite`, tablas `quipu` y `cord`).
- **Unidad de análisis:** la *ficha* = (`quipu_id`, `record_index`), identificada como `QU####/KH####` con `okr_ids[record_index-1]`. Así se evita mezclar fichas que comparten un código QU.
- **Total:** 588 fichas, 52 706 cuerdas (37 526 de nivel 1).
- **Nivel Large:** sólo se usó `okr_ascher_color_dc`, para convertir códigos Ascher a RGB al dibujar. No interviene en el puntaje.
- **Modelo:** QU1001, la reconstrucción moderna de Huánuco (`cords.csv`, `model_group_spacing.csv`). Es una referencia independiente del corpus.

## Cómo se filtraron (sin muestreo)
Se recorren **todas** las fichas. El criterio de evaluabilidad se fijó antes del análisis:
- al menos 6 cuerdas de nivel 1;
- al menos 50 % de valores registrados (un vacío **no** es cero);
- al menos un valor positivo.

Resultado: **470 evaluables**. No se evaluaron 118: 82 por tener menos del 50 % de valores y 36 por tener menos de 6 cuerdas. La lista completa está en la app (Corpus → «Fichas que no se pudieron evaluar»).

Tratamiento de los datos:
- Cuerdas de nivel 1 ordenadas por `recorded_order` (desempate por orden de inserción).
- Grupos = corridas contiguas de `okr_group_id`.
- Subsidiarias enlazadas por `parent_cord_id`; sólo cuentan para E4 y el dibujo.
- `group_spacing_cm` no entra en la firma porque en QU1001 es ilustrativo. Sólo se usa para dibujar.
- Colores: se normalizan los espacios. «:» = moteado y «-» = torzal (*barber pole*).

## Qué evidencias se obtuvieron
Con pesos por defecto, 1 000 permutaciones por ficha y semilla 1549:

| Evidencia | Valor |
|---|---|
| Fichas con p ≤ 0,05 | 83 (esperadas por azar: 23,5) |
| Fichas compatibles con FDR ≤ 10 % | 39 |
| Fichas ≥ 60 puntos: orden real frente a la media mezclada | 12 frente a 5,8 (p = 0,009 sobre 1 000 corpus mezclados) |
| Control positivo (Huánuco mezclado) | p = 0,001 |
| Control negativo (292 quipus sintéticos) | máximo 55,2; ninguno alcanza el umbral del Top 5 (62,3) |

### Top 5 (Nivel 2)
| # | Ficha | Procedencia / museo | Puntaje | p | q | Bloques A / B |
|---|---|---|---|---|---|---|
| 1 | QU0566/KH0581 | MNAAHP, Lima | 68,1 | 0,001 | 0,034 | 147 / 134 |
| 2 | QU0479/KH0494 | Inkawasi (Cañete), centro administrativo inca | 67,6 | 0,001 | 0,034 | 668 / 646 |
| 3 | QU0300/KH0313 | Huaquerones (Puruchuco) | 63,6 | 0,002 | 0,047 | 33 / 28 |
| 4 | QU0228/KH0234 | Hood Museum of Art | 63,5 | 0,007 | 0,091 | 86 / 85 |
| 5 | QU0032/KH0033 | Peabody Museum | 62,3 | 0,005 | 0,076 | 807 / 913 |

La evidencia por cuerda de cada candidato se ve en la app (Top 5 y Ficha): rangos de cuerdas de cada bloque, subdivisión, par de cierre, roles de color, alineamiento con las 26 cuerdas del modelo y datos faltantes.

## Límites
- La compatibilidad es estructural; no traduce el quipu.
- La permutación pone a prueba las métricas que dependen del orden. Las invariantes (tamaño, paleta, escala) se reportan aparte.
- Los pesos son una decisión del equipo. La app permite cambiarlos y medir la estabilidad del Top 5.
- Las coordenadas del mapa son aproximadas, a nivel de sitio.
