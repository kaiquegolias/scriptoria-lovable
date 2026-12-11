import { selectModelCandidates, UNSUPPORTED_MESSAGE } from './policy';
import type { WebWorkerMLCEngine, ChatCompletionMessageParam } from '@mlc-ai/web-llm';
export interface LocalAIState {
  status: 'idle' | 'checking' | 'loading' | 'ready' | 'generating' | 'unsupported' | 'error';
  progress: number; message: string; model: string | null;
}
let state: LocalAIState = { status: 'idle', progress: 0, message: 'IA no dispositivo', model: null };
const listeners = new Set<() => void>();
export const subscribeLocalAI = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const getLocalAIState = () => state;
function update(patch: Partial<LocalAIState>) { state = { ...state, ...patch }; listeners.forEach(fn => fn()); }
let engine: WebWorkerMLCEngine | null = null;
let worker: Worker | null = null;
let initializing: Promise<WebWorkerMLCEngine> | null = null;
let generating = false;
export async function checkWebGPU() {
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter: (options?: { powerPreference: string }) => Promise<{ limits: { maxStorageBufferBindingSize: number }; features: { has: (name: string) => boolean } } | null> } }).gpu;
  if (!window.isSecureContext || !gpu) throw new Error(UNSUPPORTED_MESSAGE);
  const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new Error(UNSUPPORTED_MESSAGE);
  if (adapter.limits.maxStorageBufferBindingSize < 128 * 1024 ** 2) throw new Error(UNSUPPORTED_MESSAGE);
  return adapter;
}
export async function initializeLocalAI(): Promise<WebWorkerMLCEngine> {
  if (engine) return engine;
  if (initializing) return initializing;
  initializing = (async () => {
    update({ status: 'checking', progress: 0, message: 'Verificando compatibilidade gráfica…' });
    let adapter;
    try { adapter = await checkWebGPU(); }
    catch (error) { update({ status: 'unsupported', message: UNSUPPORTED_MESSAGE }); throw error; }
    const { CreateWebWorkerMLCEngine, prebuiltAppConfig } = await import('@mlc-ai/web-llm');
    const candidates = selectModelCandidates({
      memoryGB: (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 2,
      maxBufferBytes: adapter.limits.maxStorageBufferBindingSize,
      shaderF16: adapter.features.has('shader-f16'),
    });
    await navigator.storage?.persist?.().catch(() => false);
    for (const model of candidates) {
      const record = prebuiltAppConfig.model_list.find(m => m.model_id === model);
      if (!record) continue;
      const estimate = await navigator.storage?.estimate?.().catch(() => null);
      // Browser cache may be evicted; WebLLM reuses existing artifacts when present.
      if (estimate?.quota && estimate.quota - (estimate.usage || 0) < 400 * 1024 ** 2) {
        update({ status: 'error', message: 'Espaço insuficiente para armazenar o modelo. Libere armazenamento e tente novamente.' });
        throw new Error(state.message);
      }
      update({ status: 'loading', model, progress: 0, message: 'Baixando ou recuperando modelo do cache…' });
      worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
      try {
        engine = await CreateWebWorkerMLCEngine(worker, model, {
          appConfig: { ...prebuiltAppConfig, cacheBackend: "indexeddb" } as any,
          initProgressCallback: report => update({ status: 'loading', progress: Math.max(0, Math.min(100, Math.round(report.progress * 100))), message: report.progress < 1 ? 'Baixando e inicializando modelo…' : 'Finalizando inicialização…' }),
        }, { context_window_size: 4096 });
        update({ status: 'ready', progress: 100, message: 'Modelo pronto · inferência no dispositivo' });
        return engine;
      } catch {
        worker.terminate(); worker = null; engine = null;
        update({ message: 'Tentando modelo menor compatível…' });
      }
    }
    update({ status: 'error', message: 'Não foi possível carregar um modelo neste dispositivo. Verifique memória, conexão para download e aceleração gráfica. Nenhuma API paga será utilizada.' });
    throw new Error(state.message);
  })();
  try { return await initializing; }
  finally { initializing = null; }
}
export interface LocalMessage { role: 'system' | 'user' | 'assistant'; content: string }
export async function generateLocal(messages: LocalMessage[], options: { signal?: AbortSignal; onChunk?: (text: string) => void; json?: boolean } = {}) {
  if (generating) throw new Error('A IA está atendendo outra solicitação neste dispositivo. Aguarde a conclusão.');
  generating = true;
  const stop = () => engine?.interruptGenerate();
  try {
    if (options.signal?.aborted) throw new DOMException('Interrompido', 'AbortError');
    const local = await initializeLocalAI();
    if (options.signal?.aborted) throw new DOMException('Interrompido', 'AbortError');
    options.signal?.addEventListener('abort', stop, { once: true });
    await local.resetChat(); // Never reuse another agent's KV context.
    update({ status: 'generating', message: 'Gerando resposta no dispositivo…' });
    const chunks = await local.chat.completions.create({
      messages: messages as ChatCompletionMessageParam[], stream: true, temperature: 0.1,
      max_tokens: 1100, ...(options.json ? { response_format: { type: 'json_object' as const } } : {}),
    });
    let text = '';
    for await (const chunk of chunks) {
      if (options.signal?.aborted) throw new DOMException('Interrompido', 'AbortError');
      const delta = chunk.choices[0]?.delta.content || '';
      text += delta; if (delta) options.onChunk?.(delta);
      if (chunk.choices[0]?.finish_reason === 'length') throw new Error('Resposta excedeu o contexto local. Faça uma pergunta mais específica.');
    }
    if (!text.trim()) throw new Error('O modelo não retornou uma resposta. Tente uma pergunta mais específica.');
    return text;
  } catch (error) {
    if (state.status === 'generating') {
      if (error instanceof Error && /device|gpu|memory|lost/i.test(error.message)) {
        worker?.terminate(); worker = null; engine = null;
        update({ status: 'error', message: 'A memória gráfica ficou indisponível. Tente novamente para recarregar o modelo.' });
      } else update({ status: 'ready', message: 'Modelo pronto · inferência no dispositivo' });
    }
    throw error;
  } finally {
    generating = false; options.signal?.removeEventListener('abort', stop);
    if (state.status === 'generating') update({ status: 'ready', message: 'Modelo pronto · inferência no dispositivo' });
  }
}
