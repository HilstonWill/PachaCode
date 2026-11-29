// Glosario en lenguaje sencillo: lo usan la sección «Glosario» de Método y los «?» junto a cada término.
export type Termino = { id: string; termino: string; simple: string; ejemplo: string };

export const GLOSARIO: Termino[] = [
  { id: 'p', termino: 'p (p-valor)', simple: 'Probabilidad de obtener un puntaje igual o mayor solo por azar. Cuanto más pequeño, menos probable que el parecido sea casualidad.', ejemplo: 'Inkawasi: p = 0,001, es decir, solo 1 de cada 1 000 mezclas igualó al orden real.' },
  { id: 'q', termino: 'q (q-valor)', simple: 'El p corregido porque revisamos muchas fichas a la vez. Controla cuántos «falsos hallazgos» puede haber entre los resultados.', ejemplo: 'q ≤ 0,10: como máximo 1 de cada 10 fichas compatibles podría ser suerte.' },
  { id: 'fdr', termino: 'FDR', simple: 'Tasa de falsos descubrimientos: la proporción máxima de resultados positivos que podrían ser falsos. Es lo que controla q.', ejemplo: 'FDR ≤ 10 %.' },
  { id: 'bh', termino: 'Benjamini–Hochberg', simple: 'El método que convierte los p en q para corregir por revisar cientos de fichas.', ejemplo: 'Se aplica a las 470 fichas evaluables.' },
  { id: 'permutacion', termino: 'Permutación (mezcla)', simple: 'Desordenar al azar las cuerdas de una ficha, como barajar cartas, sin cambiar sus valores ni colores, y volver a calcular el puntaje.', ejemplo: '1 000 mezclas por ficha.' },
  { id: 'media', termino: 'Media nula', simple: 'El puntaje promedio de las mezclas: lo que sacaría la ficha si el orden no importara.', ejemplo: 'Huánuco: 98,2 real frente a 68,1 de media con sus cuerdas mezcladas.' },
  { id: 'z', termino: 'z', simple: 'Cuántas desviaciones típicas está el puntaje real por encima de la media nula. Mayor z, más lejos del azar.', ejemplo: 'Huánuco: z = 7,1, muy lejos del azar.' },
  { id: 'semilla', termino: 'Semilla (1549)', simple: 'Número que fija el azar del programa para que las mezclas salgan iguales cada vez. Permite repetir todo.', ejemplo: 'npm run analyze -- 1000' },
  { id: 'firma', termino: 'Firma', simple: 'Las 16 medidas que describen la forma de un quipu, como una huella digital.', ejemplo: 'La firma de Huánuco vale 100.' },
  { id: 'metrica', termino: 'Métrica', simple: 'Cada una de las 16 medidas, de 0 a 1. Se nombran por letra: E estructura, N número, C color, P posición.', ejemplo: 'N1 = dos bloques equilibrados.' },
  { id: 'puntaje', termino: 'Puntaje', simple: 'Promedio ponderado de las 16 métricas, de 0 a 100.', ejemplo: 'Top 1: 68,1 puntos.' },
  { id: 'pesos', termino: 'Pesos', simple: 'Cuánto cuenta cada grupo de métricas en el puntaje. Suman 100.', ejemplo: 'Número 40, color 25, estructura 20, posición 15.' },
  { id: 'ficha', termino: 'Ficha (QU / KH)', simple: 'Un quipu del corpus. QU es su código en Open Quipu y KH en el Open Khipu Repository.', ejemplo: 'QU0479/KH0494 es Inkawasi.' },
  { id: 'evaluable', termino: 'Ficha evaluable', simple: 'Quipu con datos suficientes para medirlo: al menos 6 cuerdas, la mitad de los valores registrados y un valor positivo.', ejemplo: '470 evaluables de 588.' },
  { id: 'bloque', termino: 'Bloque', simple: 'Grupo de cuerdas seguidas cuya suma forma un total.', ejemplo: 'Estatal 2 000, local 1 880.' },
  { id: 'equilibrio', termino: 'Equilibrio', simple: 'Qué tan parecidos son los totales de los dos bloques (1 = iguales).', ejemplo: 'Huánuco: 0,958.' },
  { id: 'cierre', termino: 'Par de cierre', simple: 'Las dos cuerdas de 500 al final de cada bloque del modelo.', ejemplo: 'Métrica N3.' },
  { id: 'subsidiaria', termino: 'Cuerda colgante / subsidiaria', simple: 'La colgante cuelga de la cuerda principal; la subsidiaria cuelga de otra cuerda.', ejemplo: 'Métrica E4.' },
  { id: 'ascher', termino: 'Colores Ascher', simple: 'Código estándar de colores de cuerdas (W blanco, AB marrón, KB marrón oscuro…).', ejemplo: 'Paleta del modelo.' },
  { id: 'roles', termino: 'Roles de color', simple: 'Qué papel cumple cada color (dominante, separador…) en lugar del color literal.', ejemplo: 'Métricas C1 y C3.' },
  { id: 'nw', termino: 'Needleman–Wunsch', simple: 'Algoritmo que alinea dos secuencias, como se alinean genes, para compararlas.', ejemplo: 'Alinea los colores del candidato con los del modelo.' },
  { id: 'radar', termino: 'Radar', simple: 'Gráfico en forma de estrella con las 16 métricas: el amarillo es la ficha y el contorno, el modelo.', ejemplo: 'En cada ficha y en «Trae tu quipu».' },
  { id: 'histograma', termino: 'Histograma nulo', simple: 'Barras con los puntajes de las mezclas; la línea dorada es el puntaje real.', ejemplo: '«¿Coincidencia o regularidad?» en cada ficha.' },
  { id: 'percentil', termino: 'Percentil', simple: 'Posición de un puntaje frente a todo el corpus (100 = el más alto).', ejemplo: 'En «Trae tu quipu».' },
  { id: 'control', termino: 'Control positivo / negativo', simple: 'Pruebas para saber si el método funciona: debe reconocer a Huánuco y no a quipus inventados.', ejemplo: 'Huánuco p = 0,001; ningún sintético llega al Top 5.' },
  { id: 'niveles', termino: 'Nivel 1 / 2 / 3', simple: 'Las tres preguntas de las bases: reconocimiento, representatividad (Top 5) y validación.', ejemplo: 'Pregunta principal: Nivel 2.' },
  { id: 'api', termino: 'API REST', simple: 'Dirección web que entrega los resultados como datos para otros programas.', ejemplo: 'pachacode-api.onrender.com/api' },
];

export const termino = (id: string) => GLOSARIO.find((t) => t.id === id);
