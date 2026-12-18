import { useState, useCallback, useRef, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useCortanaDomain } from '@/context/CortanaDomainContext';
import { readChatStream } from '@/lib/chatStream';

export interface CortanaMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/cortana-chat`;

export function useCortana() {
  const [messages, setMessages] = useState<CortanaMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();
  const domain = useCortanaDomain();
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => () => { abortRef.current?.abort(); }, []);

  const sendMessage = useCallback(async (input: string) => {
    if (!user || !input.trim() || abortRef.current) return;
    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;
    const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, 60_000);

    const userMsg: CortanaMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);
    const startedAt = Date.now();
    let logSuccess: boolean | null = true;
    let logError: string | null = null;

    // Build message history for context
    const chatHistory = [...messages.filter(m => m.role !== 'assistant' || !m.content.includes('**Não foi possível concluir:**')), userMsg].slice(-6).map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

    let assistantContent = '';
    const assistantId = crypto.randomUUID();

    const upsertAssistant = (chunk: string) => {
      assistantContent += chunk;
      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last?.role === 'assistant' && last.id === assistantId) {
          return prev.map((m, i) =>
            i === prev.length - 1 ? { ...m, content: assistantContent } : m
          );
        }
        return [...prev, {
          id: assistantId,
          role: 'assistant' as const,
          content: assistantContent,
          timestamp: new Date(),
        }];
      });
    };

    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session) throw new Error('Sua sessão expirou. Entre novamente para usar a IA.');
      if (controller.signal.aborted) throw new DOMException('Cancelado', 'AbortError');

      const resp = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
          apikey: import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({ messages: chatHistory, userId: user.id, domain }),
        signal: controller.signal,
      });

      if (!resp.ok) {
        const errorData = await resp.json().catch(() => ({}));
        const errorMsg = errorData.error || `Erro ${resp.status}`;
        throw new Error(`${resp.status}: ${errorMsg}`);
      }

      if (!resp.body) throw new Error('O Gemini não enviou uma resposta. Tente novamente.');
      await readChatStream(resp.body, upsertAssistant);
    } catch (err) {
      if (controller.signal.aborted && !timedOut) {
        logSuccess = null;
        return;
      }
      console.error('Cortana chat error:', err);
      logSuccess = false;
      logError = timedOut ? 'A resposta demorou mais que o esperado. Tente novamente ou use a Busca Local.'
        : err instanceof Error ? err.message : 'Não foi possível comunicar com a IA. Tente novamente.';
      toast.error(logError);
      upsertAssistant(`${assistantContent ? '\n\n**Resposta incompleta.** ' : ''}**Não foi possível concluir:** ${logError}`);
    } finally {
      clearTimeout(timeout);
      if (abortRef.current === controller) {
        setIsLoading(false);
        abortRef.current = null;
      }

      // Log query for training/metrics dashboard (fire-and-forget)
      try {
        await supabase.from('cortana_queries').insert({
          dominio: domain,
          user_id: user.id,
          pergunta: userMsg.content.slice(0, 2000),
          resposta_preview: assistantContent.slice(0, 500) || null,
          mode: 'online',
          latency_ms: Date.now() - startedAt,
          success: logSuccess,
          error_message: logError,
        });
      } catch (logErr) {
        console.warn('Failed to log cortana query:', logErr);
      }
    }
  }, [user, messages, domain]);

  const clearChat = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
  }, []);

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return {
    messages,
    isLoading,
    sendMessage,
    clearChat,
    stopGeneration,
  };
}
