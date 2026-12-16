export interface DashboardTicket {
  id: string;
  titulo: string;
  status: string;
  estruturante: string;
  data_criacao: string;
  data_atualizacao: string;
  data_limite: string | null;
  numero_chamado: string | null;
  nivel: string;
  prioridade: string | null;
}

export const isSameDay = (iso: string | null | undefined, reference: Date) => {
  if (!iso) return false;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return false;
  return date.getFullYear() === reference.getFullYear()
    && date.getMonth() === reference.getMonth()
    && date.getDate() === reference.getDate();
};

const timestamp = (value: string | null) => {
  if (!value) return Number.POSITIVE_INFINITY;
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? Number.POSITIVE_INFINITY : parsed;
};

const buildWeeklyActivity = (active: DashboardTicket[], now: Date) => {
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - (6 - index));

    return {
      label: day.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      created: active.filter(ticket => isSameDay(ticket.data_criacao, day)).length,
      resolved: active.filter(ticket => ticket.status === 'resolvido' && isSameDay(ticket.data_atualizacao, day)).length,
    };
  });
};

export const getDashboardSummary = (rows: DashboardTicket[], now: Date) => {
  const active = rows.filter(ticket => ticket.status !== 'excluido');
  const open = active.filter(ticket => ticket.status !== 'resolvido');
  const closed = active.filter(ticket => ticket.status === 'resolvido');
  const deleted = rows.length - active.length;
  const overdue = open.filter(ticket => {
    if (!ticket.data_limite) return false;
    const deadline = new Date(ticket.data_limite).getTime();
    return !Number.isNaN(deadline) && deadline < now.getTime();
  }).length;

  const byStatus = open.reduce<Record<string, number>>((accumulator, ticket) => {
    accumulator[ticket.status] = (accumulator[ticket.status] || 0) + 1;
    return accumulator;
  }, {});

  const domains = ['PEN', 'PNCP', 'Outros'].map(name => ({
    name,
    open: open.filter(ticket => ticket.estruturante === name).length,
    closed: closed.filter(ticket => ticket.estruturante === name).length,
  }));

  const priorities = [...open]
    .sort((first, second) => {
      const deadlineDifference = timestamp(first.data_limite) - timestamp(second.data_limite);
      if (deadlineDifference !== 0) return deadlineDifference;
      return timestamp(first.data_atualizacao) - timestamp(second.data_atualizacao);
    })
    .slice(0, 5);

  const weeklyActivity = buildWeeklyActivity(active, now);

  return {
    active,
    open,
    closed,
    deleted,
    overdue,
    newToday: active.filter(ticket => isSameDay(ticket.data_criacao, now)).length,
    resolvedToday: closed.filter(ticket => isSameDay(ticket.data_atualizacao, now)).length,
    resolutionRate: active.length ? Math.round((closed.length / active.length) * 100) : 0,
    byStatus,
    domains,
    priorities,
    weeklyActivity,
  };
};
