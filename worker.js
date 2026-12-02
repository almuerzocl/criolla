// Worker de Cri-Olla: solo atiende /api/ocupacion; todo lo demás son archivos estáticos (binding ASSETS).
// La ocupación la escribe fudo-sync (cada 5 min). Aquí solo se lee, vía una función pública que entrega
// únicamente la proporción (0..1) y la hora de actualización, nunca cifras de personas. No requiere secretos.
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=30" },
  });

async function occupancy(env) {
  try {
    const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/get_occupancy_ratio`, {
      method: "POST",
      headers: { apikey: env.SUPABASE_KEY, "content-type": "application/json" },
      body: JSON.stringify({ p_restaurant: env.RESTAURANT_ID }),
    });
    if (!r.ok) throw new Error("db " + r.status);
    const row = (await r.json())[0];
    if (!row) return json({ ratio: null, updatedAt: null });
    return json({ ratio: Number(row.ratio), updatedAt: row.updated_at });
  } catch {
    return json({ ratio: null, updatedAt: null }, 502);
  }
}

export default {
  fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (pathname === "/api/ocupacion" && req.method === "GET") return occupancy(env);
    if (pathname.startsWith("/api/")) return new Response("Not found", { status: 404 });
    return env.ASSETS.fetch(req);
  },
};
