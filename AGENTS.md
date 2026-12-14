# Architecture rules
- Route AI inference through the Supabase Edge Functions calling Google's free Gemini API (OpenAI-compatible endpoint) with the GEMINI_API_KEY secret; the user requires a no-cost provider and rejected in-browser WebLLM.
- Retrieve knowledge by explicit PEN/PNCP domain; this prevents cross-agent context leakage.
- Parse PDFs, EPUBs and spreadsheets locally, with local OCR for image-only PDF pages; then send extracted text to the edge functions.
- Validate structured model output before use and keep deterministic MEXX extraction as a fallback; generated output must not silently alter business records.
