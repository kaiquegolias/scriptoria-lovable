import { useState, useCallback } from 'react';
import { suggestTicketLocal } from '@/lib/local-ai/tasks';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';

export interface AnaliseInterna {
  fontesEncontradas: string[];
  trechosRelevantes: string[];
}

export interface AISuggestion {
  analiseInterna?: AnaliseInterna;
  explicacaoTecnica: string;
  respostasFormais: string[];
  confiancaEstimada: number;
  scriptsRelacionados: Array<{
    nome: string;
    relevancia: string;
    motivo: string;
  }>;
  chamadosSimilares: Array<{
    titulo: string;
    similaridade: string;
    solucaoAplicada: string;
  }>;
}

export function useAISuggestions() {
  const [suggestion, setSuggestion] = useState<AISuggestion | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const getAISuggestions = useCallback(async (ticketId: string) => {
    if (!user || !ticketId) return null;

    try {
      setLoading(true);
      setError(null);

      const suggestions = await suggestTicketLocal(ticketId, user.id);

      setSuggestion(suggestions as any);
      return suggestions;
    } catch (err) {
      console.error('Error getting AI suggestions:', err);
      const errorMessage = err instanceof Error ? err.message : 'Erro ao obter sugestões da IA';
      setError(errorMessage);
      toast.error(errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  }, [user]);

  const clearSuggestions = useCallback(() => {
    setSuggestion(null);
    setError(null);
  }, []);

  return {
    suggestion,
    loading,
    error,
    getAISuggestions,
    clearSuggestions,
  };
}
