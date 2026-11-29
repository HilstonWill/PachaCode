import type { QRecord, RecordResult } from '../engine/types';
import { colorRoles, level1 } from '../engine/signature';
import { fmt } from './format';

export interface Evidence { kind: 'num' | 'color' | 'pos' | 'struct' | 'missing'; text: string }

export function evidenceFor(rec: QRecord, r: RecordResult): Evidence[] {
  const out: Evidence[] = [];
  const l1 = level1(rec.cords);
  const b = r.block;
  if (b) {
    out.push({
      kind: 'num',
      text: `Bloque A = cuerdas ${b.aStart + 1}–${b.aEnd + 1} suma ${fmt(b.sumA)} (${fmt(b.subA1)} + ${fmt(b.sumA - b.subA1)}); bloque B = cuerdas ${b.bStart + 1}–${b.bEnd + 1} suma ${fmt(b.sumB)} (${fmt(b.subB1)} + ${fmt(b.sumB - b.subB1)}).`,
    });
    out.push({
      kind: 'num',
      text: `Equilibrio ${fmt(b.balance, 3)} (Huánuco 0,958); subdivisión ${fmt(b.subA1 / b.sumA * 100)} % vs ${fmt(b.subB1 / b.sumB * 100)} % (Huánuco 53 % vs 58 %); los bloques cubren ${fmt(b.coverage * 100)} % del total.`,
    });
    if (b.known < 1) out.push({ kind: 'missing', text: `Bloques incompletos: ${fmt((1 - b.known) * 100)} % de sus cuerdas no tiene valor; esas cuerdas no se sumaron como cero.` });
  } else {
    out.push({ kind: 'num', text: 'Menos de 4 grupos: no se pueden formar dos bloques subdivididos.' });
  }
  if (r.closing && r.closing.score > 0.3) {
    out.push({ kind: 'pos', text: `Par de cierre tras los bloques: cuerdas ${r.closing.i + 1} y ${r.closing.j + 1} (${fmt(r.closing.vi)} y ${fmt(r.closing.vj)}), como 500 + 500 en Huánuco.` });
  }
  const { order, shares } = colorRoles(l1);
  if (order.length) {
    out.push({
      kind: 'color',
      text: `Roles de color: ${order.slice(0, 4).map((c, i) => `${c} ${fmt(shares[i] * 100)} %`).join(' · ')} (Huánuco: W 50 % · AB 23 % · W:KB / KB / GG 8 % c/u).`,
    });
  }
  if (r.raw) {
    out.push({ kind: 'struct', text: `${r.n} cuerdas en ${r.groups} grupos (Huánuco: 26 en 7). Repetición contigua ${fmt(r.raw.rep * 100)} % (Huánuco 65 %); múltiplos de 10 ${fmt(r.raw.dec10 * 100)} % (Huánuco 96 %).` });
  }
  const empty = l1.filter((c) => c.v == null).length;
  const noColor = l1.filter((c) => !c.c).length;
  if (empty || noColor) {
    out.push({ kind: 'missing', text: `Datos faltantes: ${empty} cuerdas sin valor${noColor ? `, ${noColor} sin color` : ''}. Se reportan, no se imputan.` });
  }
  return out;
}
