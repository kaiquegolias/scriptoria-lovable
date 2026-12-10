// Compatibility endpoint: inference moved to the user's browser. No provider calls.
Deno.serve((request) => {
  const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Content-Type': 'application/json' };
  if (request.method === 'OPTIONS') return new Response(null, { headers });
  return new Response(JSON.stringify({ error: 'A IA agora funciona no navegador com WebLLM. Atualize o aplicativo para utilizar a inferência local gratuita.', code: 'LOCAL_AI_REQUIRED' }), { status: 410, headers });
});
