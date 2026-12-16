import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Wrench, RefreshCw, Landmark, Sparkles, Clock, AlertTriangle } from 'lucide-react';
import { fetchAllRows } from '@/lib/fetchAll';
import {
  DEFAULT_DAILY_LIMIT,
  DEFAULT_MINUTE_LIMIT,
  parseDailyLimit,
  startOfPacificDay,
  summarizeAIUsage,
  type AIUsageRow,
} from '@/lib/aiQuota';

const LIMIT_KEY = 'thoth:ai-daily-limit';

const ManutencaoIA: React.FC = () => {
  const { user } = useAuth();
  const [limit, setLimit] = useState<number>(() => (
    parseDailyLimit(Number(localStorage.getItem(LIMIT_KEY) || DEFAULT_DAILY_LIMIT))
  ));

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['ai-quota', user?.id],
    enabled: !!user,
    refetchInterval: 30000,
    queryFn: async () => {
      const rows = await fetchAllRows<AIUsageRow>(() => supabase
        .from('cortana_queries')
        .select('dominio, success, created_at, error_message')
        .eq('mode', 'online')
        .gte('created_at', startOfPacificDay().toISOString())
        .order('created_at', { ascending: false }));

      return summarizeAIUsage(rows);
    },
  });

  if (!user) return <Navigate to="/" replace />;

  const used = data?.total ?? 0;
  const remaining = Math.max(0, limit - used);
  const pct = Math.min(100, (used / limit) * 100);
  const saveLimit = (value: number) => {
    const validLimit = parseDailyLimit(value);
    setLimit(validLimit);
    localStorage.setItem(LIMIT_KEY, String(validLimit));
    return validLimit;
  };

  return (
    <div className="container mx-auto max-w-5xl space-y-6 px-4 py-6">
      <div className="flex flex-col gap-3 rounded-3xl border border-border/60 bg-gradient-to-br from-primary/10 to-background p-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <div className="rounded-2xl bg-primary/15 p-3 text-primary"><Wrench className="h-7 w-7" /></div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Manutenção da IA</h1>
            <p className="text-sm text-muted-foreground">Quantas perguntas ainda cabem hoje no plano gratuito do Gemini.</p>
          </div>
        </div>
        <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} /> Atualizar
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">Não foi possível carregar o uso: {(error as Error).message}</p>}

      <Card className="rounded-2xl">
        <CardHeader><CardTitle>Perguntas restantes hoje</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-end gap-3">
            <span className="text-6xl font-bold text-primary">{isLoading ? '…' : remaining}</span>
            <span className="pb-2 text-muted-foreground">de {limit} por dia</span>
          </div>
          <Progress value={pct} />
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1"><Clock className="h-4 w-4" />
              Renova em {data?.resetAt.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) ?? '—'}
            </span>
            <span>Último minuto: {data?.lastMinute ?? 0} de {DEFAULT_MINUTE_LIMIT} permitidas</span>
          </div>
          {data?.limitHit && (
            <p className="flex items-center gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4" /> Hoje o Google já recusou perguntas por limite atingido.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="rounded-2xl"><CardContent className="pt-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground"><Landmark className="h-4 w-4" /> adaPNCP hoje</div>
          <p className="mt-1 text-3xl font-bold">{data?.pncp ?? 0}</p>
        </CardContent></Card>
        <Card className="rounded-2xl"><CardContent className="pt-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground"><Sparkles className="h-4 w-4" /> Cortana PEN hoje</div>
          <p className="mt-1 text-3xl font-bold">{data?.pen ?? 0}</p>
        </CardContent></Card>
        <Card className="rounded-2xl"><CardContent className="pt-6">
          <div className="text-sm text-muted-foreground">Perguntas com falha</div>
          <p className="mt-1 text-3xl font-bold">{data?.failures ?? 0}</p>
        </CardContent></Card>
      </div>

      <Card className="rounded-2xl">
        <CardHeader><CardTitle className="text-base">Como esse número é calculado</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>A Cortana PEN e o adaPNCP usam a mesma chave gratuita, então o limite diário é dividido entre os dois. O Google não informa o saldo restante de perguntas ou tokens; o número acima é uma estimativa feita a partir das suas perguntas registradas no sistema.</p>
          <p>As sugestões de chamados, a análise do Supervisor e a leitura de PDF MEXX também gastam desse limite, mas não entram nessa contagem.</p>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="daily-ai-limit">Limite diário do seu plano:</label>
            <Input
              id="daily-ai-limit"
              type="number"
              min={1}
              className="w-28"
              defaultValue={limit}
              onBlur={event => { event.currentTarget.value = String(saveLimit(Number(event.currentTarget.value))); }}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ManutencaoIA;
