/// <reference types="bun" />

import { describe, expect, test } from 'bun:test';
import { DashboardTicket, getDashboardSummary } from '../lib/dashboard';

const localDate = (day: number, hour = 12) => new Date(2026, 11, day, hour).toISOString();

const ticket = (values: Partial<DashboardTicket> & Pick<DashboardTicket, 'id'>): DashboardTicket => ({
  id: values.id,
  titulo: values.titulo || `Chamado ${values.id}`,
  status: values.status || 'em_andamento',
  estruturante: values.estruturante || 'PEN',
  data_criacao: values.data_criacao || localDate(16, 9),
  data_atualizacao: values.data_atualizacao || localDate(16, 10),
  data_limite: values.data_limite === undefined ? null : values.data_limite,
  numero_chamado: values.numero_chamado || null,
  nivel: values.nivel || 'N1',
  prioridade: values.prioridade || null,
});

describe('resumo do dashboard', () => {
  test('separa ativos, vencidos, excluídos e resolvidos sem misturar os totais', () => {
    const now = new Date(2026, 11, 16, 12);
    const summary = getDashboardSummary([
      ticket({ id: 'vencido', data_limite: localDate(15), estruturante: 'PEN' }),
      ticket({ id: 'futuro', data_limite: localDate(17), status: 'agendados', estruturante: 'PNCP' }),
      ticket({ id: 'sem-prazo', data_criacao: localDate(15), status: 'agendados_aguardando' }),
      ticket({ id: 'resolvido', status: 'resolvido', data_atualizacao: localDate(16, 11) }),
      ticket({ id: 'excluido', status: 'excluido' }),
    ], now);

    expect(summary.open).toHaveLength(3);
    expect(summary.closed).toHaveLength(1);
    expect(summary.deleted).toBe(1);
    expect(summary.overdue).toBe(1);
    expect(summary.newToday).toBe(3);
    expect(summary.resolvedToday).toBe(1);
    expect(summary.resolutionRate).toBe(25);
  });

  test('ordena as prioridades por prazo e deixa chamados sem prazo por último', () => {
    const summary = getDashboardSummary([
      ticket({ id: 'sem-prazo' }),
      ticket({ id: 'futuro', data_limite: localDate(18) }),
      ticket({ id: 'vencido', data_limite: localDate(14) }),
    ], new Date(2026, 11, 16, 12));

    expect(summary.priorities.map(item => item.id)).toEqual(['vencido', 'futuro', 'sem-prazo']);
  });

  test('resume sete dias e não contabiliza excluídos na movimentação', () => {
    const summary = getDashboardSummary([
      ticket({ id: 'hoje' }),
      ticket({ id: 'resolvido-hoje', status: 'resolvido', data_atualizacao: localDate(16, 11) }),
      ticket({ id: 'antigo', data_criacao: localDate(8) }),
      ticket({ id: 'excluido', status: 'excluido' }),
    ], new Date(2026, 11, 16, 12));

    expect(summary.weeklyActivity).toHaveLength(7);
    expect(summary.weeklyActivity[6].created).toBe(2);
    expect(summary.weeklyActivity[6].resolved).toBe(1);
    expect(summary.weeklyActivity[0].created).toBe(0);
  });

  test('apresenta taxa zero quando a operação ainda não tem chamados', () => {
    const summary = getDashboardSummary([], new Date(2026, 11, 16, 12));

    expect(summary.resolutionRate).toBe(0);
    expect(summary.overdue).toBe(0);
    expect(summary.weeklyActivity.every(day => day.created === 0 && day.resolved === 0)).toBe(true);
  });
});
