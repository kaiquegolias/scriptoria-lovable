import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/lib/fetchAll';
import { AIDomain, Evidence, rankEvidence } from './policy';
export async function retrieveKnowledge(query: string, userId: string, domain: AIDomain, ticketSuggestions = false) {
  const [scripts, tickets, docs, library] = await Promise.all([
    fetchAllRows(() => supabase.from('scripts').select('nome,situacao,modelo,estruturante').eq('user_id', userId).eq('estruturante', domain).order('id')),
    fetchAllRows(() => supabase.from('chamados').select('id,titulo,acompanhamento,status,estruturante').eq('user_id', userId).eq('estruturante', domain).in('status', ticketSuggestions ? ['resolvido'] : ['resolvido','em andamento','aguardando devolutiva']).order('id')),
    ticketSuggestions && domain === 'PNCP' ? Promise.resolve([]) : fetchAllRows(() => supabase.from('kb_documents').select('title,content,dominio').eq('dominio', domain).order('id')),
    fetchAllRows(() => supabase.from('scripts_library').select('title,content,description,sistema').eq('sistema', domain).order('id')),
  ]);
  const followups = await Promise.all(Array.from({ length: Math.ceil(tickets.length / 150) }, (_, i) => {
    const ids = tickets.slice(i * 150, (i + 1) * 150).map(t => t.id);
    return fetchAllRows(() => supabase.from('ticket_followups').select('ticket_id,content').in('ticket_id', ids).eq('type', 'ultimo_acompanhamento').order('id'));
  }));
  const solutions = new Map(followups.flat().map(f => [f.ticket_id, f.content]));
  const sources: Evidence[] = [
    ...scripts.map(s => ({ title: s.nome, content: `${s.situacao}\n${s.modelo}`, domain: s.estruturante, priority: 1 })),
    ...library.map(s => ({ title: s.title, content: `${s.description || ''}\n${s.content}`, domain: s.sistema, priority: 2 })),
    ...docs.map(d => ({ title: d.title, content: d.content, domain: d.dominio, priority: 3 })),
    ...tickets.map(t => ({ title: t.titulo, content: `[${t.status}] ${t.acompanhamento || ''}\nSolução registrada: ${solutions.get(t.id) || 'Não registrada'}`, domain: t.estruturante, priority: 4 })),
  ];
  return rankEvidence(query, sources, domain, 3400);
}
