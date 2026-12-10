# Architecture rules
- Route all language-model inference through `src/lib/local-ai/engine.ts` and its Web Worker; a single shared engine prevents duplicate model allocations and serializes generation.
- Reset the engine chat before each request and retrieve knowledge by explicit PEN/PNCP domain under the signed-in Supabase client; this prevents cross-agent context leakage while retaining existing access controls.
- Keep model weights in WebLLM's IndexedDB cache and check WebGPU before downloading; browser storage may be evicted and hardware support is not guaranteed.
- Parse PDFs, EPUBs and spreadsheets locally, with local OCR for image-only PDF pages; document contents must never be sent to an inference provider.
- Retain deprecated inference Edge Functions as non-inferencing compatibility responses; this prevents old clients from spending credits without deleting historical data.
- Validate structured model output before use and keep deterministic MEXX extraction as a fallback; generated output must not silently alter business records.
