export const fmt = (n: number | null | undefined, d = 0) =>
  n == null || Number.isNaN(n) ? '—' : n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' } as Intl.NumberFormatOptions);

export const fmtP = (p: number | undefined) => (p == null ? '—' : p < 0.001 ? '< 0,001' : p.toLocaleString('es-ES', { maximumFractionDigits: 3 }));
