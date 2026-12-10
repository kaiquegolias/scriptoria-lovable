import { useState, useCallback, useRef, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useCortanaDomain } from '@/context/CortanaDomainContext';
import { generateLocal, checkWebGPU } from '@/lib/local-ai/engine';
import { retrieveKnowledge } from '@/lib/local-ai/knowledge';
import { agentPrompt, evidenceText } from '@/lib/local-ai/policy';
export interface CortanaMessage { id: string; role: 'user'|'assistant'; content: string; timestamp: Date }
export function useCortana() {
  const [messages, setMessages] = useState<CortanaMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();
  const domain = useCortanaDomain();
  const abortRef = useRef<AbortController | null>(null);
  const busyRef = useRef(false);
  useEffect(() => { setMessages([]); abortRef.current?.abort(); return () => abortRef.current?.abort(); }, [domain, user?.id]);
  const sendMessage = useCallback(async (input: string) => {
    if (!user || !input.trim() || busyRef.current) return;
    busyRef.current = true;
    const controller = new AbortController(); abortRef.current = controller;
    const userMsg: CortanaMessage = { id: crypto.randomUUID(), role:'user', content:input.trim(), timestamp:new Date() };
    const assistantId = crypto.randomUUID();
    setMessages(prev => [...prev, userMsg]); setIsLoading(true);
    const startedAt = Date.now(); let response = ''; let success = true; let errorMessage: string | null = null;
    const append = (chunk: string) => {
      if (controller.signal.aborted) return;
      response += chunk;
      setMessages(prev => prev.some(m => m.id === assistantId) ? prev.map(m => m.id === assistantId ? {...m, content:response} : m) : [...prev, {id:assistantId, role:'assistant', content:response, timestamp:new Date()}]);
    };
    try {
      await checkWebGPU();
      const query = `${messages.filter(m=>m.role==='user').slice(-1).map(m=>m.content.slice(0,350)).join(' ')} ${input}`;
      const sources = await retrieveKnowledge(query, user.id, domain);
      if (controller.signal.aborted) return;
      if (!sources.length) append('Não encontrei conteúdo relevante nas fontes internas de ' + domain + ' para responder com precisão. Cadastre uma fonte ou detalhe o produto e o problema.');
      else {
        const history = messages.slice(-2).map(m => ({role:m.role,content:m.content.slice(0,350)}));
        await generateLocal([
          {role:'system',content:agentPrompt(domain) + '\nEstruture: Análise; Solução técnica; Resposta pronta (quando solicitada); Fontes; Confiança estimada (não medida).\nFONTES:\n' + evidenceText(sources)},
          ...history, {role:'user',content:input},
        ], {signal:controller.signal,onChunk:append});
      }
    } catch (error) {
      if (controller.signal.aborted) { success = false; errorMessage = 'Geração interrompida pelo usuário'; return; }
      success = false; errorMessage = error instanceof Error ? error.message : 'Falha na IA local';
      append('\n\n' + errorMessage); toast.error(errorMessage);
    } finally {
      if (abortRef.current === controller) { abortRef.current = null; setIsLoading(false); }
      busyRef.current = false;
      // Keep existing DB enum compatibility; the stored preview identifies the local engine.
      await supabase.from('cortana_queries').insert({ dominio:domain,user_id:user.id,pergunta:userMsg.content.slice(0,2000),resposta_preview:('[WebLLM local] ' + response).slice(0,500),mode:'offline',latency_ms:Date.now()-startedAt,success,error_message:errorMessage });
    }
  }, [user,messages,domain]);
  const clearChat = useCallback(() => { abortRef.current?.abort(); setMessages([]); }, []);
  const stopGeneration = useCallback(() => { abortRef.current?.abort(); }, []);
  return {messages,isLoading,sendMessage,clearChat,stopGeneration};
}
