/** Read Gemini's OpenAI-compatible SSE without silently accepting empty/truncated replies. */
export async function readChatStream(
  body: ReadableStream<Uint8Array>,
  onContent: (content: string) => void,
) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let hasContent = false;
  let completed = false;
  const consume = (line: string) => {
    if (!line.startsWith('data:')) return;
    const data = line.slice(5).trim();
    if (!data) return;
    if (data === '[DONE]') { completed = true; return; }
    const event = JSON.parse(data);
    if (event.error) throw new Error('O Gemini interrompeu a resposta. Tente novamente.');
    const choice = event.choices?.[0];
    if (choice?.finish_reason === 'length') {
      throw new Error('A resposta atingiu o limite de tamanho. Peça uma resposta mais específica.');
    }
    if (choice?.finish_reason && choice.finish_reason !== 'stop') {
      throw new Error('O Gemini não conseguiu concluir esta resposta. Reformule a pergunta.');
    }
    const content = choice?.delta?.content;
    if (typeof content === 'string' && content) {
      hasContent = true;
      onContent(content);
    }
    if (choice?.finish_reason === 'stop') completed = true;
  };
  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      let newline: number;
      while ((newline = buffer.indexOf('\n')) >= 0) {
        consume(buffer.slice(0, newline).replace(/\r$/, ''));
        buffer = buffer.slice(newline + 1);
      }
      if (done) { if (buffer.trim()) consume(buffer.replace(/\r$/, '')); break; }
      if (completed && buffer.trim() === '') break;
    }
    if (!hasContent) throw new Error('O Gemini retornou uma resposta vazia. Tente novamente.');
    if (!completed) throw new Error('A conexão foi interrompida antes de concluir a resposta. Tente novamente.');
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}