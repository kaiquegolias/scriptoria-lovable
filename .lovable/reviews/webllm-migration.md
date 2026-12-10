# Relatório de migração para WebLLM

## Análise anterior à implementação

| Função anterior | Viabilidade | Adaptação |
|---|---|---|
| Cortana PEN e adaPNCP, resposta progressiva e histórico | Compatível com limites de hardware/contexto | WebLLM no navegador, prompts distintos e fontes isoladas |
| Sugestões técnicas e 3 respostas formais de chamados | Compatível; qualidade não equivalente garantida | Recuperação por domínio, saída JSON validada |
| Busca em documentos/URLs e planilhas | Compatível com seleção de trechos | Leitura local, todas as linhas avaliadas, trechos relevantes selecionados |
| Supervisor: dashboard, logs e alertas | Compatível | Métricas existentes e amostra recente de registros, JSON validado |
| MEXX: PDF textual e campos personalizados | Compatível | PDF.js + extração determinística + WebLLM por partes |
| MEXX: PDF escaneado/imagens | Não reproduzível diretamente pelos modelos textuais escolhidos | Tesseract local para OCR de páginas sem texto; erros de leitura continuam possíveis |
| Treinamento, cadastro/exclusão de fontes e indexação | Preservado | Continua como base de consulta (RAG), não altera pesos do modelo |
| Varredura de links/Google Sheets | Preservada como coleta de conteúdo | Supabase pode continuar buscando páginas; não executa inferência |

## Componentes modificados
- `package.json`, `bun.lock`: WebLLM, Tesseract e JSZip.
- `src/lib/local-ai/{policy,worker,engine,knowledge,tasks,files}`: seleção automática Qwen2.5 0.5B/1.5B/3B, fallback para modelo menor, cache IndexedDB, progresso, inferência compartilhada, fontes, análises e leitores locais.
- `useCortana`: chat local progressivo, interrupção, histórico limitado, registro de uso local nas métricas existentes.
- `useAISuggestions`, `useSupervisorAI`: geração local com validação das respostas.
- `mexxPdfExtractor`: extração local completa por partes, OCR quando necessário, preservação do preenchimento e responsável obrigatório.
- `DocumentSearchTab`, `URLCrawlerTab`, `CortanaDocumentUpload`: análise local e leitura correta de documentos.
- `CortanaChat`, `LocalAIStatus`, `App`, `AIInsightsPanel`, `SuggestionPanel`: mesmos layouts/identidades, indicador de download e termos da IA local.
- Cinco Edge Functions antigas: respostas de compatibilidade 410, sem chamadas a provedores. Não foram apagados registros, fontes, tabelas ou chaves existentes.

## Limites importantes
- Inferência sem cobrança por tokens, requisições ou chaves de IA; hospedagem Lovable, Supabase, rede e energia não se tornam gratuitos por esta migração.
- O primeiro uso baixa pesos, bibliotecas e, quando necessário, recursos de OCR de repositórios públicos. Estes são downloads, não servidores de inferência.
- O cache é reutilizado, mas o navegador pode apagá-lo; a inicialização/compilação gráfica ocorre novamente após reabrir a página.
- Não há garantia de disponibilidade 24h, precisão de 99% ou qualidade equivalente ao Gemini. A aba deve permanecer aberta, com memória e GPU disponíveis.
- WebGPU sem suporte: mensagem informativa, sem redirecionamento pago; busca por palavras-chave continua dependendo da base Supabase e conexão.
- Modelos locais têm contexto limitado. Consultas extensas precisam ser divididas; planilhas/documentos são pesquisados em todos os registros, não injetados integralmente no modelo.
- Não existe ajuste automático dos pesos ou fine-tuning: o treinamento do sistema mantém o significado atual de indexação e recuperação de fontes.

## Verificação
Resultados de testes e navegador serão registrados após a validação.
