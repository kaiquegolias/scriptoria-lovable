// O plano gratuito do Gemini renova o limite diário à meia-noite no Pacífico.
export function startOfPacificDay(now = new Date()): Date {
  const la = new Date(now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
  const diff = now.getTime() - la.getTime();
  const start = new Date(la);
  start.setHours(0, 0, 0, 0);
  return new Date(start.getTime() + diff);
}

export function nextPacificDayStart(now = new Date()): Date {
  // Somar 36 horas garante chegar ao dia seguinte também nas transições de horário de verão.
  return startOfPacificDay(new Date(now.getTime() + 36 * 60 * 60 * 1000));
}

export const DEFAULT_DAILY_LIMIT = 250; // Gemini 2.5 Flash no plano gratuito (requisições/dia).
export const DEFAULT_MINUTE_LIMIT = 10; // Requisições por minuto.

export interface AIUsageRow {
  dominio: string | null;
  success: boolean | null;
  created_at: string;
  error_message: string | null;
}

export function summarizeAIUsage(rows: AIUsageRow[], now = new Date()) {
  const minuteAgo = now.getTime() - 60 * 1000;

  return {
    total: rows.length,
    pncp: rows.filter(row => row.dominio === 'PNCP').length,
    pen: rows.filter(row => row.dominio !== 'PNCP').length,
    failures: rows.filter(row => row.success === false).length,
    lastMinute: rows.filter(row => new Date(row.created_at).getTime() > minuteAgo).length,
    limitHit: rows.some(row => /429|limite|quota/i.test(row.error_message || '')),
    resetAt: nextPacificDayStart(now),
  };
}

export function parseDailyLimit(value: number): number {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : DEFAULT_DAILY_LIMIT;
}
