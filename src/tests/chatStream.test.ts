/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { readChatStream } from '../lib/chatStream';
import { boundHistory, contextSection, MAX_LIVE_SHEETS, SHEET_TIMEOUT_MS } from '../../supabase/functions/cortana-chat/policy';

const stream = (text: string, size = 7) => {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream<Uint8Array>({ start(controller) {
    for (let i = 0; i < bytes.length; i += size) controller.enqueue(bytes.slice(i, i + size));
    controller.close();
  } });
};
const chunk = (content: string) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\r\n\r\n`;

describe('respostas do Gemini', () => {
  test('reconstrói texto UTF-8 fragmentado e aceita DONE sem quebra de linha final', async () => {
    const parts: string[] = [];
    await readChatStream(stream(`: heartbeat\n${chunk('Publicação ')}${chunk('PNCP ✅')}data: [DONE]`, 1), text => parts.push(text));
    expect(parts.join('')).toBe('Publicação PNCP ✅');
  });
  test('aceita conclusão explícita sem DONE', async () => {
    let result = '';
    await readChatStream(stream(`${chunk('Resposta')}data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n`), text => { result += text; });
    expect(result).toBe('Resposta');
  });
  test('não registra resposta vazia como sucesso', async () => {
    await expect(readChatStream(stream('data: [DONE]\n'), () => {})).rejects.toThrow('vazia');
  });
  test('não aceita conexão truncada como resposta completa', async () => {
    let result = '';
    await expect(readChatStream(stream(chunk('Parcial')), text => { result += text; })).rejects.toThrow('interrompida');
    expect(result).toBe('Parcial');
  });
  test('propaga erro do provedor dentro de uma resposta HTTP 200', async () => {
    await expect(readChatStream(stream('data: {"error":{"message":"unavailable"}}\n'), () => {})).rejects.toThrow('interrompeu');
  });
  test('detecta limite de saída em vez de aceitar texto incompleto', async () => {
    await expect(readChatStream(stream(`${chunk('Parcial')}data: {"choices":[{"finish_reason":"length"}]}\n`), () => {})).rejects.toThrow('tamanho');
  });
  test('não ignora evento inválido e continua como se tivesse funcionado', async () => {
    await expect(readChatStream(stream('data: {invalid}\ndata: [DONE]\n'), () => {})).rejects.toThrow();
  });
});

describe('orçamento de contexto do atendimento', () => {
  test('mantém no máximo seis mensagens, na ordem original', () => {
    const messages = Array.from({ length: 10 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: String(i) }));
    expect(boundHistory(messages).map(m => m.content)).toEqual(['4', '5', '6', '7', '8', '9']);
  });
  test('prioriza mensagens recentes sem exceder doze mil caracteres', () => {
    const result = boundHistory([
      { role: 'user', content: 'a'.repeat(9000) },
      { role: 'assistant', content: 'b'.repeat(9000) },
      { role: 'user', content: 'c'.repeat(9000) },
    ]);
    expect(result.map(m => m.content.length)).toEqual([6000, 6000]);
    expect(result[1].content).toBe('c'.repeat(6000));
  });
  test('limita contexto enviado sem modificar a fonte original', () => {
    const source = 'x'.repeat(5000);
    expect(contextSection(source, 3000).split('\n')[0].length).toBe(3000);
    expect(source.length).toBe(5000);
  });
  test('limita a leitura simultânea de planilhas e a espera por cada uma', () => {
    expect(MAX_LIVE_SHEETS).toBe(3);
    expect(SHEET_TIMEOUT_MS).toBe(2500);
  });
});