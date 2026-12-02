// Worker de Cri-Olla: solo atiende /api/ocupacion; todo lo demás son archivos estáticos (binding ASSETS).
const MAX_AGE_MS = 5 * 60 * 1000; // dato más viejo que esto => se pide a Fudo directamente

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=30" },
  });

const sb = (env, path, init = {}) =>
  fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: env.SUPABASE_SERVICE_KEY, authorization: `Bearer ${env.SUPABASE_SERVICE_KEY}`, "content-type": "application/json", ...init.headers },
  });

async function readRow(env) {
  const r = await sb(env, `restaurant_occupancy?restaurant_id=eq.${env.RESTAURANT_ID}&select=people,updated_at`);
  if (!r.ok) throw new Error("db " + r.status);
  return (await r.json())[0] || null;
}

async function readCapacity(env) {
  const r = await sb(env, `restaurants?id=eq.${env.RESTAURANT_ID}&select=capacity`);
  if (!r.ok) throw new Error("db " + r.status);
  const cap = (await r.json())[0]?.capacity;
  return cap > 0 ? cap : null;
}

/** Pide el indicador a Fudo y lo guarda. Devuelve la fila nueva o null si no está configurado / falla. */
async function refreshFromFudo(env) {
  if (!env.FUDO_URL) return null;
  try {
    const r = await fetch(env.FUDO_URL, { headers: env.FUDO_TOKEN ? { authorization: `Bearer ${env.FUDO_TOKEN}` } : {} });
    if (!r.ok) return null;
    let v = await r.json();
    for (const k of String(env.FUDO_PEOPLE_PATH || "").split(".").filter(Boolean)) v = v?.[k];
    const people = Math.round(Number(v));
    if (!Number.isFinite(people) || people < 0) return null;
    const row = { restaurant_id: env.RESTAURANT_ID, people, updated_at: new Date().toISOString() };
    await sb(env, "restaurant_occupancy?on_conflict=restaurant_id", { method: "POST", headers: { prefer: "resolution=merge-duplicates" }, body: JSON.stringify(row) });
    return row;
  } catch {
    return null;
  }
}

async function occupancy(env) {
  try {
    let [row, capacity] = await Promise.all([readRow(env), readCapacity(env)]);
    if (!row || Date.now() - Date.parse(row.updated_at) > MAX_AGE_MS) row = (await refreshFromFudo(env)) || row;
    if (!row || !capacity) return json({ ratio: null, updatedAt: null });
    return json({ ratio: Math.min(row.people / capacity, 1), updatedAt: row.updated_at });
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
