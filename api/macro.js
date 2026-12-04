// Vercel Serverless Function: /api/macro
// Reemplaza al proxy que estaba en el Supabase viejo: cotizaciones del dólar (DolarApi)
// y riesgo país (ArgentinaDatos) en una sola llamada, con caché de 5 minutos.

const UA = { headers: { 'User-Agent': 'Mozilla/5.0 (MiInflacion)' } };
const get = async (url) => {
  try {
    const r = await fetch(url, UA);
    return r.ok ? await r.json() : null;
  } catch (_) { return null; }
};

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const [dolares, riesgo] = await Promise.all([
    get('https://dolarapi.com/v1/dolares'),
    get('https://api.argentinadatos.com/v1/finanzas/indices/riesgo-pais/ultimo'),
  ]);
  if (!Array.isArray(dolares) || !dolares.length) {
    res.setHeader('Cache-Control', 's-maxage=60');
    return res.status(502).send(JSON.stringify({ error: 'Sin cotizaciones' }));
  }
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=900');
  res.status(200).send(JSON.stringify({ dolares, riesgo: riesgo && riesgo.valor != null ? riesgo : null, reservas: null }));
};
