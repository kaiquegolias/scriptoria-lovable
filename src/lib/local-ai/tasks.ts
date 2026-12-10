import { z } from 'zod';
import { generateLocal } from './engine';
import { agentPrompt, AIDomain, Evidence, evidenceText, rankEvidence } from './policy';
import { retrieveKnowledge } from './knowledge';
import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/lib/fetchAll';
const analysisSchema = z.object({
  analiseInterna: z.object({ fontesEncontradas: z.array(z.string()), trechosRelevantes: z.array(z.string()) }).optional(),
  explicacaoTecnica: z.string(), respostasFormais: z.array(z.string()).length(3), confiancaEstimada: z.number().min(0).max(100), observacoes: z.string().optional(),
  scriptsRelacionados: z.array(z.object({ nome: z.string(), relevancia: z.string(), motivo: z.string() })).default([]),
  chamadosSimilares: z.array(z.object({ titulo: z.string(), similaridade: z.string(), solucaoAplicada: z.string() })).default([]),
});
export async function generateJSON<T>(system: string, prompt: string, schema: z.ZodType<T>) {
  const text = await generateLocal([{ role: 'system', content: system }, { role: 'user', content: prompt }], { json: true });
  try { return schema.parse(JSON.parse(text)); }
  catch { throw new Error('O modelo local não produziu uma resposta estruturada válida. Tente novamente com menos detalhes; nenhum dado foi alterado.'); }
}
async function analyzeEvidence(query: string, sources: Evidence[], domain: AIDomain) {
  if (!sources.length) return analysisSchema.parse({ explicacaoTecnica: 'Não encontrei conteúdo relevante nas fontes para responder com precisão.', respostasFormais: Array(3).fill('Não há evidência suficiente. Solicite mais informações ao usuário.'), confiancaEstimada: 0, analiseInterna: { fontesEncontradas: [], trechosRelevantes: [] } });
  const result = await generateJSON(agentPrompt(domain), `Pergunta: ${query.slice(0, 1000)}\nFONTES:\n${evidenceText(sources)}\nRetorne JSON: {"analiseInterna":{"fontesEncontradas":["título"],"trechosRelevantes":["trecho"]},"explicacaoTecnica":"...","respostasFormais":["resposta 1","resposta 2","resposta 3"],"confiancaEstimada":0,"scriptsRelacionados":[],"chamadosSimilares":[]}. O percentual é estimativa, não medição de precisão.`, analysisSchema);
  // Source labels come from retrieved records, never from invented model citations.
  result.analiseInterna = { fontesEncontradas: [...new Set(sources.map(s => s.title))], trechosRelevantes: sources.slice(0,3).map(s => s.content) };
  result.observacoes = 'Sugestões geradas no dispositivo. Confiança estimada, não validada; revise antes de enviar.';
  return result;
}
export async function suggestTicketLocal(ticketId: string, userId: string) {
  const { data: ticket, error } = await supabase.from('chamados').select('*').eq('id', ticketId).eq('user_id', userId).single();
  if (error) throw error;
  if (!ticket || (ticket.estruturante !== 'PEN' && ticket.estruturante !== 'PNCP')) throw new Error('Não há agente configurado para a área deste chamado.');
  const query = `${ticket.titulo}\n${ticket.acompanhamento || ''}`;
  const sources = await retrieveKnowledge(query, userId, ticket.estruturante, true);
  return analyzeEvidence(query, sources, ticket.estruturante);
}
export async function searchDocumentLocal(query: string, content: string, title: string, domain: AIDomain = 'PEN') {
  const sources = rankEvidence(query, [{ title, content, domain, priority: 3 }], domain, 3400);
  return { result: await analyzeEvidence(query, sources, domain), sourceInfo: `Documento: ${title} · ${sources.length} trechos selecionados de todo o conteúdo` };
}
const priority = z.enum(['alta','media','baixa']);
const dashboardSchema = z.object({ resumoExecutivo: z.string(), pontosAtencao: z.array(z.object({ titulo: z.string(), descricao: z.string(), prioridade: priority })), tendencias: z.array(z.object({ titulo: z.string(), descricao: z.string() })), recomendacoes: z.array(z.object({ acao: z.string(), impacto: z.string(), esforco: z.enum(['baixo','medio','alto']) })), scoresSaude: z.object({ geral: z.number().min(0).max(100), chamados: z.number().min(0).max(100), scripts: z.number().min(0).max(100), erros: z.number().min(0).max(100) }) });
const logsSchema = z.object({ padroesErro: z.array(z.object({ tipo:z.string(), frequencia:z.string(), descricao:z.string() })), eventosCriticos:z.array(z.object({ evento:z.string(), impacto:z.string(), acao:z.string() })), correlacoes:z.array(z.object({ eventos:z.array(z.string()), analise:z.string() })), sugestoesInvestigacao:z.array(z.object({ area:z.string(), motivo:z.string(), prioridade:priority })) });
const alertsSchema = z.object({ statusGeral:z.string(), alertasCriticos:z.array(z.object({ nome:z.string(), urgencia:z.string(), acaoRecomendada:z.string() })), sugestoesConfiguracao:z.array(z.object({ alerta:z.string(), sugestao:z.string() })), prevencao:z.array(z.object({ cenario:z.string(), acao:z.string() })) });
export async function analyzeSupervisorLocal(type: 'dashboard'|'logs'|'alerts', metrics: unknown) {
  const [logs, alerts] = await Promise.all([
    fetchAllRows(() => supabase.from('system_logs').select('event_type,severity,message,timestamp').order('timestamp', { ascending: false }).limit(30)),
    fetchAllRows(() => supabase.from('alerts').select('name,status,trigger_count').eq('status','triggered').order('id').limit(10)),
  ]);
  const shapes = {
    dashboard: '{"resumoExecutivo":"...","pontosAtencao":[{"titulo":"...","descricao":"...","prioridade":"alta|media|baixa"}],"tendencias":[{"titulo":"...","descricao":"..."}],"recomendacoes":[{"acao":"...","impacto":"...","esforco":"baixo|medio|alto"}],"scoresSaude":{"geral":0,"chamados":0,"scripts":0,"erros":0}}',
    logs: '{"padroesErro":[{"tipo":"...","frequencia":"...","descricao":"..."}],"eventosCriticos":[{"evento":"...","impacto":"...","acao":"..."}],"correlacoes":[{"eventos":[],"analise":"..."}],"sugestoesInvestigacao":[{"area":"...","motivo":"...","prioridade":"alta|media|baixa"}]}',
    alerts: '{"statusGeral":"...","alertasCriticos":[{"nome":"...","urgencia":"...","acaoRecomendada":"..."}],"sugestoesConfiguracao":[{"alerta":"...","sugestao":"..."}],"prevencao":[{"cenario":"...","acao":"..."}]}',
  };
  const prompt = `Analise ${type}. Dados observados (amostra recente de logs, não total): ${JSON.stringify({ metrics, logs, alerts }).slice(0,3900)}\nRetorne JSON neste formato: ${shapes[type]}`;
  const system = 'Você analisa a saúde do Thoth em português brasileiro. Use apenas os dados fornecidos. Não invente eventos nem tendências sem evidência. Escores são estimativas, não métricas medidas. Retorne somente JSON.';
  if (type === 'dashboard') return generateJSON(system, prompt, dashboardSchema);
  if (type === 'logs') return generateJSON(system, prompt, logsSchema);
  return generateJSON(system, prompt, alertsSchema);
}
