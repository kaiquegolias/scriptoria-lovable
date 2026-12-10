import { useSyncExternalStore } from 'react';
import { Cpu, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { getLocalAIState, subscribeLocalAI, initializeLocalAI } from '@/lib/local-ai/engine';
export default function LocalAIStatus({ floating = false }: { floating?: boolean }) {
  const state = useSyncExternalStore(subscribeLocalAI, getLocalAIState);
  if (floating && (state.status === 'idle' || state.status === 'ready')) return null;
  const loading = state.status === 'checking' || state.status === 'loading';
  return (
    <div role="status" aria-live="polite" className={floating ? 'fixed top-20 right-4 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-card p-4 shadow-lg' : 'border-b border-border/40 bg-muted/30 px-4 py-2'}>
      <div className="flex items-center gap-2 text-xs">
        {loading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" /> : <Cpu className="h-4 w-4 shrink-0 text-primary" />}
        <span className="flex-1 break-words">{state.message}{loading && ` ${state.progress}%`}</span>
        {(state.status === 'idle' || state.status === 'error' || state.status === 'unsupported') && <Button size="sm" variant="outline" className="shrink-0" onClick={() => { void initializeLocalAI().catch(() => undefined); }} title="Inicializar IA local"><RefreshCw className="h-3 w-3 mr-1" />{state.status === 'idle' ? 'Inicializar' : 'Tentar novamente'}</Button>}
      </div>
      {loading && <Progress className="mt-2 h-1" value={state.progress} aria-label="Progresso do modelo local" />}
      {state.model && <p className="mt-1 break-all text-[10px] text-muted-foreground">{state.model}</p>}
      {state.status === 'idle' && !floating && <p className="mt-1 text-[10px] text-muted-foreground">Primeiro uso: download de centenas de MB ou mais. O navegador reutiliza o cache quando disponível.</p>}
    </div>
  );
}
