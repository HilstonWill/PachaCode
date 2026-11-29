// Guía de cada pantalla: qué muestra cada parte y para qué sirve.
// Cada paso apunta a un título visible (h: comienzo del texto de un h1/h2) o a un selector CSS (sel).
// Sin objetivo, o si no se encuentra en la página, el paso se muestra centrado.
export type Paso = { t: string; d: string; h?: string; sel?: string };

export const GUIAS: Record<string, Paso[]> = {
  '': [
    { t: 'Bienvenido a PachaCode', d: 'Buscamos qué quipus del corpus se parecen al de Huánuco (1549) y comprobamos que no es casualidad. Este recorrido de 30 segundos te muestra cómo usar la plataforma.' },
    { sel: '.historia', t: 'La historia del quipu', d: 'Una línea de tiempo de 1450 a 2026. Pulsa reproducir, cambia la velocidad o salta a cualquier año: cada escena muestra datos reales.' },
    { sel: '.stats', t: 'El corpus en cifras', d: 'Cuántos quipus y cuerdas analizamos, y cuántas mezclas hicimos para descartar la suerte.' },
    { sel: '.answers', t: 'Las tres respuestas', d: 'Nivel 1: cuántos se parecen. Nivel 2: los cinco mejores. Nivel 3: la prueba de que no es azar.' },
    { sel: '#nav, .menu-btn', t: 'El menú', d: 'Desde aquí vas a cada vista. Cada pantalla tiene su propia guía, y el botón «?» de arriba la repite cuando quieras.' },
  ],
  modelo: [
    { h: 'El quipu de Huánuco', t: 'El modelo de 1549', d: 'La reconstrucción del quipu que registró los servicios de Huánuco al Inca. Es la referencia que buscamos en el corpus.' },
    { sel: '.quipu-card', t: 'El quipu dibujado', d: 'Cada cuerda con su color y sus nudos. Pasa el cursor o toca una cuerda para ver qué servicio registraba según la visita de 1549.' },
    { h: 'La hipótesis de los dos bloques', t: 'Dos bloques', d: 'Servicios estatales (2 000) y locales (1 880). Buscamos esa forma: dos grupos seguidos que casi se equilibran.' },
    { h: 'La firma, medida sobre el modelo', t: 'Su huella digital', d: 'Las 16 medidas calculadas sobre el propio modelo: Huánuco saca 100. Con ellas se compara cada quipu.' },
  ],
  explorar: [
    { h: '¿Qué quipus son compatibles', t: 'Nivel 1: el corpus', d: 'Las 470 fichas que se pudieron medir, comparadas una por una con Huánuco.' },
    { sel: 'main .card svg', t: 'El mapa de parecidos', d: 'Cada punto es un quipu. Más a la derecha, más parecido a Huánuco; más arriba, menos probable que sea suerte. Los dorados son compatibles.' },
    { sel: '.toolbar', t: 'Buscar y filtrar', d: 'Busca por código, sitio o museo, muestra solo los compatibles u ordena por puntaje.' },
    { sel: '.list', t: 'La lista', d: 'Haz clic en cualquier ficha para ver su comparación con Huánuco cuerda por cuerda.' },
    { h: 'Fichas que no se pudieron evaluar', t: 'Transparencia', d: 'Los 118 quipus sin datos suficientes, con su motivo. No escondemos ninguno.' },
  ],
  ficha: [
    { sel: '.ficha-h', t: 'La ficha', d: 'Código, procedencia y museo del quipu. El círculo es su puntaje frente a Huánuco (100 = misma forma).' },
    { sel: '.ficha-score', t: '¿Es suerte?', d: 'p y q dicen qué tan probable es que el parecido sea casualidad. Pulsa el «?» junto a cada término para entenderlo.' },
    { h: 'Comparador', t: 'El comparador', d: 'Huánuco arriba y este quipu abajo, con sus bloques marcados. Así se ve dónde se parecen.' },
    { h: 'Evidencia para el arqueólogo', t: 'La evidencia en palabras', d: 'Qué se parece y qué no, explicado para quien estudia el quipu.' },
    { sel: '.live', t: 'Pruébalo tú', d: 'Mezcla las cuerdas 1 000 veces aquí mismo y mira si el orden real (la línea dorada) le gana al azar.' },
  ],
  top5: [
    { h: 'Los cinco quipus', t: 'Nivel 2: el Top 5', d: 'Los cinco quipus que mejor representan a Huánuco. La regla para elegirlos se fijó antes de ver los resultados.' },
    { h: 'QU0566', t: 'Cada candidato', d: 'Su puntaje, su probabilidad de ser suerte, el dibujo de sus cuerdas y la evidencia. Haz clic en el código para ver la ficha completa.' },
    { h: 'Laboratorio de pesos', t: 'Laboratorio de pesos', d: 'Cambia cuánto cuenta cada grupo de pruebas y mira si el Top 5 cambia.' },
    { h: '¿Es estable el Top 5?', t: '¿Es estable?', d: 'Pulsa el botón: movemos los pesos al azar 1 000 veces y contamos cuántas veces sigue cada candidato.' },
  ],
  validacion: [
    { h: '¿Regularidad verificable', t: 'Nivel 3: ¿es suerte?', d: 'Las pruebas que muestran que los parecidos no son casualidad.' },
    { h: 'Prueba 1', t: 'Orden real frente a mezclas', d: 'Cuántos quipus superan 60 puntos con su orden real, frente a sus versiones desordenadas.' },
    { h: 'Control positivo', t: 'Control positivo', d: 'El método debe reconocer al propio Huánuco; si no lo hiciera, no serviría.' },
    { h: 'Control negativo', t: 'Control negativo', d: 'Quipus inventados al azar no deben llegar al Top 5, y no llegan.' },
    { h: 'Límites y supuestos', t: 'Límites', d: 'Lo que el método no hace, dicho con claridad.' },
  ],
  laboratorio: [
    { h: 'Trae tu quipu', t: 'Trae tu quipu', d: 'Analiza cualquier quipu con el mismo método que usamos en el corpus.' },
    { sel: '.csv-drop', t: 'Sube tu CSV', d: 'Pulsa «Subir CSV» o arrastra el archivo: columnas valor, color y grupo (descarga el ejemplo si dudas). Las cuerdas aparecen abajo y en la vista previa.' },
    { h: 'Cuerdas', t: 'Tus cuerdas', d: 'Aquí se ven las cuerdas cargadas, una por línea, y se pueden corregir a mano. Viene Huánuco como ejemplo; «Mezclar orden» lo desordena.' },
    { sel: '.lab-run', t: 'Analizar', d: 'Calcula en el servidor. Si está dormido, puedes calcular en tu navegador con el mismo motor.' },
    { h: 'Vista previa', t: 'Vista previa', d: 'Así se dibuja tu quipu mientras escribes.' },
    { h: 'API pública', t: 'API pública', d: 'Otros programas pueden usar el mismo análisis a través de la API.' },
  ],
  mapa: [
    { h: '¿Dónde aparece', t: 'El mapa', d: 'De dónde vienen los quipus del corpus y dónde aparece la forma de Huánuco.' },
    { sel: '.map-card', t: 'Los sitios', d: 'Cada círculo es un sitio; su tamaño es el número de quipus. Los dorados tienen al menos uno compatible. Haz clic para ver el detalle.' },
    { h: 'Sitios', t: 'La tabla', d: 'La misma información ordenada por número de fichas.' },
  ],
  metodo: [
    { h: 'Método', t: 'Método', d: 'Cómo funciona PachaCode por dentro, para quien quiera revisarlo.' },
    { h: 'Las 16 métricas', t: 'Las 16 pruebas', d: 'Qué mide cada una y cuánto pesa en el puntaje.' },
    { sel: '#glosario', t: 'Glosario', d: 'Los términos técnicos (p, q, z, percentil…) explicados en palabras simples.' },
    { h: 'Reproducir', t: 'Reproducir', d: 'Los comandos para obtener los mismos números.' },
  ],
};
