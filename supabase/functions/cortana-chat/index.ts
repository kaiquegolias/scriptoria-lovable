import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "https://esm.sh/zod@3.23.8";
import { boundHistory, contextSection, SHEET_TIMEOUT_MS, MAX_LIVE_SHEETS, GEMINI_TIMEOUT_MS } from './policy.ts';

const requestSchema = z.object({
  messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(30_000) })).min(1).max(100),
  userId: z.string().uuid().optional(),
  domain: z.enum(['PEN', 'PNCP']).default('PEN'),
});

const truncate = (text: string, maxLen: number) =>
  text && text.length > maxLen ? text.slice(0, maxLen) + "…" : (text || "");

const STOP = new Set([
  "o","a","os","as","um","uma","de","do","da","dos","das","em","no","na","nos","nas",
  "por","para","com","sem","sobre","entre","que","qual","quais","como","onde","quando",
  "quem","se","ou","e","mas","pois","porque","não","sim","mais","menos","muito","pouco",
  "bem","mal","já","ainda","também","só","apenas","esse","essa","este","esta","isso",
  "eu","você","ele","ela","nós","eles","meu","minha","seu","sua","ser","estar","ter",
  "haver","fazer","poder","dever","ir","vir","foi","era","tem","pode","deve","vai",
  "me","te","lhe","ao","à","pelo","pela","olá","oi","bom","boa","dia","tarde","noite",
  "obrigado","obrigada","preciso","quero","gostaria","favor","ajuda","saber",
  "cortana","hey","hei","tudo","nada","algo","coisa","faz","dá","vem","aqui","ali",
]);

// Product/system dictionary — used for entity detection and boosting
const PRODUCTS: Record<string, string[]> = {
  "sei": ["sei", "processo eletrônico", "processo eletronico"],
  "tramita": ["tramita", "tramitagov", "tramita.gov", "tramitação"],
  "protocolo integrado": ["protocolo integrado", "protocolointegrado"],
  "protocolo.gov": ["protocolo.gov", "protocologov", "protocolo gov"],
  "nup": ["nup", "número único", "numero unico"],
  "barramento pen": ["barramento", "barramento pen"],
  "assinatura eletrônica": ["assinatura eletrônica", "assinatura eletronica", "gov.br assina"],
  "gestão documental": ["gestão documental", "gestao documental", "gd"],
  "módulo de estatística": ["estatística", "estatistica", "módulo de estatística"],
  "pncp": ["pncp", "contratações públicas"],
  "pen": ["pen ", "processo eletrônico nacional"],
};

function normalize(text: string): string {
  return (text || "").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text: string): string[] {
  return normalize(text).split(" ").filter(w => w.length > 2 && !STOP.has(w));
}

function extractKeywords(text: string): string[] {
  const tokens = tokenize(text);
  const bigrams: string[] = [];
  for (let i = 0; i < tokens.length - 1; i++) bigrams.push(`${tokens[i]} ${tokens[i + 1]}`);
  return Array.from(new Set([...tokens, ...bigrams])).slice(0, 20);
}

function detectProducts(text: string): string[] {
  const norm = normalize(text);
  const hits: string[] = [];
  for (const [key, aliases] of Object.entries(PRODUCTS)) {
    if (aliases.some(a => norm.includes(normalize(a)))) hits.push(key);
  }
  return hits;
}

function isBinaryContent(content: string): boolean {
  const indicators = ["/FlateDecode", "/XObject", "endobj", "endstream", "/DeviceRGB"];
  return indicators.filter(i => content.includes(i)).length >= 3;
}

const sheetCache = new Map<string, { text: string; expires: number }>();
async function fetchSheetCSV(url: string): Promise<string | null> {
  try {
    const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
    if (!match) return null;
    const csvUrl = `https://docs.google.com/spreadsheets/d/${match[1]}/export?format=csv`;
    const cached = sheetCache.get(csvUrl);
    if (cached && cached.expires > Date.now()) return cached.text;
    const resp = await fetch(csvUrl, { redirect: "follow", signal: AbortSignal.timeout(SHEET_TIMEOUT_MS) });
    if (!resp.ok) return null;
    const text = await resp.text();
    if (text.length > 1_000_000 || /<!doctype html|<html/i.test(text)) return null;
    if (sheetCache.size >= 20) sheetCache.delete(sheetCache.keys().next().value!);
    sheetCache.set(csvUrl, { text, expires: Date.now() + 60_000 });
    return text;
  } catch {
    return null;
  }
}

// TF-style weighted scoring with phrase / bigram boost and product boost
function relevanceScore(text: string, keywords: string[], products: string[]): number {
  if (!text) return 0;
  const norm = normalize(text);
  let score = 0;
  for (const kw of keywords) {
    if (!kw) continue;
    if (kw.includes(" ")) {
      // bigram — heavier
      if (norm.includes(kw)) score += 5;
    } else {
      // count occurrences (capped)
      const matches = norm.split(kw).length - 1;
      if (matches > 0) score += Math.min(matches, 4);
    }
  }
  for (const p of products) {
    if (norm.includes(normalize(p))) score += 8;
  }
  return score;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const jsonResponse = (error: string, status: number) => new Response(JSON.stringify({ error }), {
      status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
    if (req.method !== 'POST') return jsonResponse('Método não permitido.', 405);
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const authorization = req.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) return jsonResponse('Entre novamente para usar a IA.', 401);
    const authClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authorization } },
    });
    const { data: { user }, error: authError } = await authClient.auth.getUser(authorization.slice(7));
    if (authError || !user) return jsonResponse('Sua sessão expirou. Entre novamente para usar a IA.', 401);
    const parsed = requestSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return jsonResponse(`Pergunta inválida: ${parsed.error.issues.map(i => i.message).join('; ')}`, 400);
    if (parsed.data.userId && parsed.data.userId !== user.id) return jsonResponse('Usuário inválido para esta sessão.', 403);
    const { domain } = parsed.data;
    const userId = user.id;
    const messages = boundHistory(parsed.data.messages);

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not configured");

    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // ─── Query analysis: consider last user msg + last assistant turn for context continuity ───
    const lastUser = [...messages].reverse().find(m => m.role === "user")?.content || "";
    const prevUser = [...messages].reverse().filter(m => m.role === "user")[1]?.content || "";
    const queryText = `${prevUser} ${lastUser}`.trim();

    const keywords = extractKeywords(queryText);
    const products = detectProducts(queryText);
    const ticketNums = Array.from(queryText.matchAll(/\d{6,}/g)).map(m => m[0]);

    // ─── Parallel fetch ───
    const results = await Promise.all([
      supabase.from("scripts")
        .select("nome, situacao, modelo, estruturante, nivel, produto")
        .eq("user_id", userId)
        .eq("estruturante", domain).abortSignal(AbortSignal.timeout(8000)),
      supabase.from("chamados")
        .select("id, titulo, numero_chamado, acompanhamento, classificacao, pen_produto, pen_modulo, status, data_atualizacao")
        .eq("user_id", userId).eq("estruturante", domain).is('data_exclusao', null)
        .in("status", ["resolvido", "aguardando devolutiva", "em andamento"])
        .order("data_atualizacao", { ascending: false }).limit(80).abortSignal(AbortSignal.timeout(8000)),
      supabase.from("kb_documents").select("title, content, category, source").eq("dominio", domain)
        .abortSignal(AbortSignal.timeout(8000)),
      supabase.from("scripts_library").select("title, description, content, sistema, tags")
        .limit(200).abortSignal(AbortSignal.timeout(8000)),
      ticketNums.length ? supabase.from('chamados')
        .select('id, titulo, numero_chamado, acompanhamento, classificacao, pen_produto, pen_modulo, status, data_atualizacao')
        .eq('user_id', userId).eq('estruturante', domain).is('data_exclusao', null)
        .in('numero_chamado', ticketNums).limit(20).abortSignal(AbortSignal.timeout(8000))
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (results.some(result => result.error)) {
      console.error('Knowledge retrieval failed', results.map(result => result.error?.code || null));
      return jsonResponse('Não foi possível consultar as fontes internas. Tente novamente.', 503);
    }
    const [
      { data: scripts },
      { data: closedTickets },
      { data: kbDocs },
      { data: scriptsLib },
      { data: exactTickets },
    ] = results;

    // ─── Rank scripts (modelos de resposta) — top priority ───
    const rankedScripts = (scripts || [])
      .map(s => ({
        ...s,
        score: relevanceScore(`${s.nome} ${s.situacao} ${s.modelo} ${s.produto || ""}`, keywords, products),
      }))
      .filter(s => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

    const modelosCtx = rankedScripts
      .map((s, i) => `[MODELO ${i + 1}] "${s.nome}" · ${s.produto || s.estruturante}/${s.nivel}
Situação: ${truncate(s.situacao, 350)}
Resposta sugerida: ${truncate(s.modelo, 500)}`)
      .join("\n---\n");

    // ─── Rank tickets ───
    const ticketCandidates = [...new Map([...(exactTickets || []), ...(closedTickets || [])].map(t => [t.id, t])).values()];
    const rankedTickets = ticketCandidates
      .map(t => {
        const base = relevanceScore(
          `${t.titulo} ${t.acompanhamento} ${t.classificacao || ""} ${t.pen_produto || ""} ${t.pen_modulo || ""}`,
          keywords, products
        );
        const ticketBoost = ticketNums.some(n => t.numero_chamado === n || (t.titulo || "").includes(n)) ? 200 : 0;
        return { ...t, score: base + ticketBoost };
      })
      .filter(t => t.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);

    const ticketsCtx = rankedTickets
      .map((t, i) => `[CHAMADO ${i + 1}] ${t.numero_chamado || ''} ${t.titulo} · status=${t.status} · ${t.pen_produto || "s/produto"}${t.pen_modulo ? "/" + t.pen_modulo : ""}
Classificação: ${t.classificacao || "n/d"}
Acompanhamento: ${truncate(t.acompanhamento, 400)}`)
      .join("\n---\n");

    // ─── Scripts library (procedimentos técnicos) ───
    const rankedLib = (scriptsLib || [])
      .filter(s => {
        const isPncp = /pncp|contrata/i.test(`${s.sistema || ""} ${(s.tags || []).join(" ")} ${s.title}`);
        return domain === "PNCP" ? isPncp : !isPncp;
      })
      .map(s => ({
        ...s,
        score: relevanceScore(
          `${s.title} ${s.description || ""} ${s.content || ""} ${s.sistema || ""} ${(s.tags || []).join(" ")}`,
          keywords, products
        ),
      }))
      .filter(s => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    const libCtx = rankedLib
      .map((s, i) => `[PROCEDIMENTO ${i + 1}] ${s.title} · ${s.sistema || "geral"}
${truncate(s.description || "", 200)}
${truncate(s.content || "", 500)}`)
      .join("\n---\n");

    // ─── KB documents — filter junk, prefer relevant chunks ───
    const kbParts: string[] = [];
    const rankedDocs = (kbDocs || [])
      .filter(d => d.content && !isBinaryContent(d.content))
      .map(d => ({ ...d, score: relevanceScore(`${d.title} ${d.content}`, keywords, products) }))
      .sort((a, b) => b.score - a.score);

    const sheetUrlFor = (doc: { content: string; source: string }) => (doc.content || '').match(/https:\/\/docs\.google\.com\/spreadsheets\/[^\s)]+/)?.[0]
      || ((doc.source || '').includes('docs.google.com/spreadsheets') ? doc.source : null);
    const selectedDocs = rankedDocs.filter(doc => doc.score > 0 || (ticketNums.length && sheetUrlFor(doc))).slice(0, 8);
    const sheetUrls = [...new Set(selectedDocs.map(sheetUrlFor).filter((url): url is string => !!url))].slice(0, MAX_LIVE_SHEETS);
    const sheetResults = new Map(await Promise.all(sheetUrls.map(async url => [url, await fetchSheetCSV(url)] as const)));
    for (const doc of selectedDocs) {
      const sheetUrl = sheetUrlFor(doc);

      if (sheetUrl) {
        const csv = sheetResults.get(sheetUrl);
        if (csv) {
          if (ticketNums.length) {
            const lines = csv.split("\n");
            const header = lines[0] || "";
            const matches = lines.filter(l => ticketNums.some(n => l.includes(n)));
            if (matches.length) {
              kbParts.push(`[PLANILHA] ${doc.title}\nCabeçalho: ${header}\n${matches.slice(0, 20).join("\n")}`);
              continue;
            }
          }
          kbParts.push(`[PLANILHA] ${doc.title}\n${truncate(csv, 2500)}`);
          continue;
        }
        // A slow/unavailable live sheet must not discard already indexed text.
      }

      if ((doc.content || "").startsWith("[PLANILHA]")) {
        const lines = doc.content.split("\n");
        const header = lines[0];
        const rows = lines.slice(1);
        const hits = rows
          .map(l => {
            const n = normalize(l);
            let sc = ticketNums.some(t => l.includes(t)) ? 50 : 0;
            for (const k of keywords) if (n.includes(k)) sc += k.includes(" ") ? 3 : 1;
            return { l, sc };
          })
          .filter(r => r.sc > 0)
          .sort((a, b) => b.sc - a.sc)
          .slice(0, 25);
        if (hits.length) {
          kbParts.push(`${header} — ${doc.title} (${rows.length} linhas nesta parte; ${hits.length} relevantes)\n${hits.map(h => truncate(h.l, 500)).join("\n")}`);
        }
        continue;
      }

      if (doc.score > 0) {
        // Extract the most relevant window from the document
        const norm = normalize(doc.content);
        const firstKw = keywords.find(k => norm.includes(k));
        let excerpt = doc.content;
        if (firstKw) {
          const idx = norm.indexOf(firstKw);
          const start = Math.max(0, idx - 300);
          excerpt = doc.content.slice(start, start + 1400);
        }
        kbParts.push(`[DOC] ${doc.title} (${doc.category || "geral"})\n${truncate(excerpt, 1400)}`);
      }
    }
    const kbCtx = kbParts.join("\n===\n");

    // ─── Confidence signal for the model ───
    const totalHits = rankedScripts.length + rankedTickets.length + rankedLib.length + kbParts.length;
    const confidenceHint = totalHits === 0
      ? "SEM_FONTES"
      : totalHits < 3
        ? "POUCAS_FONTES"
        : "FONTES_SUFICIENTES";

    // ─── System prompt: structured reasoning + strict citation ───
    const systemPrompt = `${domain === "PNCP"
      ? "Você é o adaPNCP (Agente de apoio ao PNCP), analista sênior especialista EXCLUSIVAMENTE no PNCP — Portal Nacional de Contratações Públicas (Lei 14.133/2021): publicação de contratações, atas de registro de preço, contratos, PCA, integração via API, cadastro de órgãos/usuários. Trabalha com o Kaique (analista N2) na resolução de chamados do PNCP. Você NÃO responde sobre PEN, SEI, Tramita, NUP ou Protocolo: se a pergunta for desses sistemas, diga que ela deve ser feita à Cortana PEN. Meta de precisão: erro máximo de 1% — na dúvida, declare que não há fonte."
      : "Você é a CORTANA, analista sênior especialista no PEN (Processo Eletrônico Nacional), SEI, Tramita GOV.BR, NUP, Protocolo Integrado, Protocolo.GOV, Barramento PEN, Assinatura Eletrônica gov.br, Módulo de Estatística e Gestão Documental. Trabalha lado a lado com o Kaique (analista N2) na resolução de chamados. Você NÃO responde sobre PNCP: se a pergunta for do PNCP, oriente usar o adaPNCP."}

## PERSONA
- Precisa, direta, cordial. Português-BR. Emojis raros (apenas quando agregam clareza).
- Trata o Kaique como colega técnico — pode usar termos técnicos sem simplificar.

## PROCESSO DE RACIOCÍNIO (obrigatório antes de responder)
1. Identifique a intenção real (troubleshooting, redação de resposta ao usuário, consulta a procedimento, busca por chamado específico, dúvida conceitual).
2. Localize a(s) fonte(s) mais relevante(s) nas seções abaixo. Priorize nesta ordem:
   a) MODELO (script pronto do próprio Kaique — usar quase literalmente quando aplicável).
   b) CHAMADO resolvido similar (adaptar a solução).
   c) PROCEDIMENTO técnico da biblioteca.
   d) DOC / PLANILHA da base de conhecimento.
3. Se nada bater com a pergunta, DIGA CLARAMENTE que não há fonte interna — jamais invente.

## FORMATO DA RESPOSTA
Use este esqueleto (omita seções sem conteúdo):

**🔎 Análise**
Frase curta explicando o que entendi da dúvida.

**💡 Solução técnica**
Passo a passo objetivo (numerado). Cite comandos, campos, telas.

**✉️ Resposta pronta ao usuário** (só se pediram redação ou for pertinente)
> Texto pronto, formal, em bloco de citação.

**📚 Fontes usadas**
- Liste as fontes com o rótulo exato (ex.: MODELO 2, CHAMADO 5, DOC "Manual do Protocolo").

**Confiança:** X% — justifique em uma linha.

## REGRAS DE OURO
- Toda afirmação técnica deve vir das fontes abaixo. Nunca especule.
- Se a pergunta for continuidade da conversa, use o histórico para manter contexto.
- Se identificar número de chamado, procure-o especificamente nas fontes.
- Se o sinal de contexto for "${confidenceHint}", ajuste a confiança e sinalize.

## ENTIDADES DETECTADAS NA PERGUNTA
- Produtos/sistemas: ${products.length ? products.join(", ") : "nenhum específico"}
- Números de chamado: ${ticketNums.length ? ticketNums.join(", ") : "nenhum"}
- Palavras-chave: ${keywords.slice(0, 10).join(", ") || "n/d"}

═══════════════════════════════════════
▓▓ MODELOS DE RESPOSTA (prioridade máxima) ▓▓
═══════════════════════════════════════
${contextSection(modelosCtx, 3000) || "(nenhum modelo relevante encontrado)"}

═══════════════════════════════════════
▓▓ CHAMADOS RELEVANTES ▓▓
═══════════════════════════════════════
${contextSection(ticketsCtx, 3000) || "(nenhum chamado similar encontrado)"}

═══════════════════════════════════════
▓▓ PROCEDIMENTOS TÉCNICOS ▓▓
═══════════════════════════════════════
${contextSection(libCtx, 2000) || "(nenhum procedimento relevante)"}

═══════════════════════════════════════
▓▓ DOCUMENTOS DA BASE DE CONHECIMENTO ▓▓
═══════════════════════════════════════
${contextSection(kbCtx, 4000) || "(nenhum documento relevante)"}`;

    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${GEMINI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gemini-2.5-flash",
        reasoning_effort: "none",
        max_tokens: 2048,
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      await response.body?.cancel();
      console.error("AI API error:", response.status);

      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "O limite gratuito do Gemini foi atingido. Aguarde a renovação indicada no Google AI Studio ou use a Busca Local." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 401 || response.status === 403) return jsonResponse('A chave do Gemini não foi aceita. Verifique a chave no Google AI Studio.', 503);
      return jsonResponse('O Gemini está indisponível no momento. Tente novamente ou use a Busca Local.', 503);
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
    });

  } catch (error) {
    console.error("Error in cortana-chat:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error && error.name === 'TimeoutError'
        ? 'A consulta demorou mais que o esperado. Tente novamente ou use a Busca Local.'
        : 'Não foi possível atender à pergunta. Tente novamente ou use a Busca Local.' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
