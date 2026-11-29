/**
 * Lectura etnohistórica del modelo de Huánuco (Alejo Rojas), a partir de la
 * Visita de Íñigo Ortiz de Zúñiga (1549/1562) a los chupaychos.
 * Fuente: presentación oficial de la hackatón (protocolo del quipu de Huánuco).
 * Las citas son de la visita; la asignación cuerda→servicio es la del modelo.
 */
export interface ServiceNote {
  order: number;
  service: string;
  category: string;
  block: 'Estatal' | 'Local' | 'Local (otros)';
  quote?: string;
  note?: string;
}

export const SERVICES: ServiceNote[] = [
  { order: 1, service: 'Albañiles (hacer paredes)', category: 'Estatal', block: 'Estatal', quote: '…quedauan en el Cuzco a la continua quatrocientos yndios e yndias para hazer paredes…' },
  { order: 2, service: 'Agricultores en el Cuzco', category: 'Estatal', block: 'Estatal', quote: '…más dauan quatrocientos yndios para sembrar chácaras en el Cuzco…' },
  { order: 3, service: 'Yanaconas de Huayna Cápac', category: 'Estatal', block: 'Estatal', quote: 'Más para yanaconas de Guaynacaba çiento e çinquenta yndios a la continua.' },
  { order: 4, service: 'Guarda del cuerpo de Túpac Inca Yupanqui', category: 'Estatal', block: 'Estatal', quote: 'Más para guarda del cuerpo de Topa Ynga Yupangue después de muerto çiento çinquenta yndios.' },
  { order: 5, service: 'Mitmas: guarda de los Chachapoyas', category: 'Estatal', block: 'Estatal', quote: 'Más para guarda de los Chachapoyas dozientos indios.' },
  { order: 6, service: 'Mitmas: guarda de Quito', category: 'Estatal', block: 'Estatal', quote: 'Más para guarda de Quyto dozientos yndios.' },
  { order: 7, service: 'Mineros de oro', category: '1 · Extractores', block: 'Local', quote: '…a las mynas de oro dixeron que de cada cient indios hechaban tres…' },
  { order: 8, service: 'Mineros de plata', category: '1 · Extractores', block: 'Local', quote: '…daban ansimysmo sesenta yndios y sesenta yndias para que sacasen plata…' },
  { order: 9, service: 'Plumas', category: '1 · Extractores', block: 'Local', quote: 'Más para hacer plumas ciento veynte indios.' },
  { order: 10, service: 'Miel', category: '1 · Extractores', block: 'Local', quote: 'Más para sacar miel sesenta indios.' },
  { order: 11, service: 'Tejedores de cumbi', category: '2 · Tejedores', block: 'Local', quote: 'Más daban para cumbicos quatrocientos yndios.' },
  { order: 12, service: 'Tintoreros', category: '2 · Tejedores', block: 'Local', quote: 'Más para hacer tinturas e colores quarenta yndios.' },
  { order: 13, service: 'Pastores (guarda de ganado)', category: '3 · Pastores', block: 'Local', quote: 'Más para guardar las obejas dozientos e quarenta yndios.' },
  { order: 14, service: 'Guardas de chácaras de maíz', category: '4 · Productores', block: 'Local', quote: 'Más le daban para guarda de las chácaras… quarenta yndios.' },
  { order: 15, service: 'Ají', category: '4 · Productores', block: 'Local', quote: 'Más daban quarenta yndios para senbrar axí el qual lleuaban al Cuzco.' },
  { order: 16, service: 'Sal', category: '4 · Productores', block: 'Local', quote: 'Más daban para hazer sal vnas vezes sesenta yndios y otras quarenta…' },
  { order: 17, service: 'Coca', category: '4 · Productores', block: 'Local', quote: 'Mas daban sesenta yndios para hazer la coca…' },
  { order: 18, service: 'Cazadores de venados', category: '5 · Cazadores', block: 'Local', quote: '…quarenta yndios para que andubiesen con la persona del Ynga a tomar benados.' },
  { order: 19, service: 'Zapateros (suelas)', category: '6 · Artesanos', block: 'Local', quote: 'Más daban quarenta yndios para hazer suelas…' },
  { order: 20, service: 'Carpinteros', category: '6 · Artesanos', block: 'Local', quote: 'Más daban quarenta carpinteros para hazer platos y escudillas…' },
  { order: 21, service: 'Alfareros', category: '6 · Artesanos', block: 'Local', quote: 'Más daban quarenta olleros para hazer ollas…' },
  { order: 22, service: 'Guardas de tambo', category: 'Local (otros)', block: 'Local (otros)', note: 'Fuera de las sumas de los dos bloques.' },
  { order: 23, service: 'Servicios locales (tambo)', category: 'Local (otros)', block: 'Local (otros)', note: 'Asignación exacta incierta en el protocolo; fuera de las sumas.' },
  { order: 24, service: 'Guardas de las vírgenes del Inca', category: 'Local (otros)', block: 'Local (otros)', note: 'Fuera de las sumas de los dos bloques.' },
  { order: 25, service: 'Soldados y hamaqueros del Inca', category: 'Estatal', block: 'Estatal', quote: '…para yr con la persona del Ynga a la guerra e para las amacas quinientos yndios…' },
  { order: 26, service: 'Agricultores y otros servicios sin salir de sus tierras', category: 'Local', block: 'Local', quote: 'Más daban quynientos yndios para sembrar y otras cosas syn salir de sus tierras.' },
];

export const MODEL_GROUPS = [
  { g: 1, cords: '1–2', sum: 800, block: 'Estatal', label: 'Cuzco: paredes y chácaras' },
  { g: 2, cords: '3–6', sum: 700, block: 'Estatal', label: 'Yanaconas y mitmas' },
  { g: 3, cords: '7–12', sum: 800, block: 'Local', label: 'Extractores y tejedores' },
  { g: 4, cords: '13–21', sum: 580, block: 'Local', label: 'Pastores, productores, cazadores, artesanos' },
  { g: 5, cords: '22–24', sum: 148, block: 'Fuera de bloques', label: 'Tambo y otros' },
  { g: 6, cords: '25', sum: 500, block: 'Estatal', label: 'Guerra y hamacas' },
  { g: 7, cords: '26', sum: 500, block: 'Local', label: 'Sembrar sin salir de sus tierras' },
];
