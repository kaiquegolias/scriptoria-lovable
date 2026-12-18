export const SHEET_TIMEOUT_MS = 2500;
export const MAX_LIVE_SHEETS = 3;
export const GEMINI_TIMEOUT_MS = 30_000;

export function boundHistory<T extends { role: string; content: string }>(messages: T[]): T[] {
  let remaining = 12_000;
  return messages.slice(-6).reverse().map(message => {
    const content = message.content.slice(0, Math.min(6000, remaining));
    remaining -= content.length;
    return { ...message, content };
  }).filter(message => message.content.trim()).reverse();
}

export function contextSection(text: string, budget: number): string {
  return text.length > budget ? `${text.slice(0, budget)}\n[Contexto limitado aos trechos disponíveis.]` : text;
}