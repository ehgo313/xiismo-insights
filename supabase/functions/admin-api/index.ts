import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const MASTER = Deno.env.get("ADMIN_PASSWORD") ?? "Muhammad11_1213?";
const ALL = { articles: true, profiles: true, markers: true, keys: true, conversions: true };
const TABLE_PERM: Record<string, keyof typeof ALL> = {
  articles: "articles", profiles: "profiles", city_pins: "markers",
  access_keys: "keys", conversion_requests: "conversions",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const body = await req.json();
    const cred = typeof body.credential === "string" ? body.credential : "";
    let perms: Record<string, boolean> | null = null;
    if (cred && cred === MASTER) perms = ALL;
    else if (cred) {
      const { data } = await db.from("access_keys").select("permissions").eq("key", cred).eq("active", true).maybeSingle();
      if (data) perms = { articles: false, profiles: false, markers: false, keys: false, conversions: false, ...(data.permissions as object || {}) };
    }
    if (!perms) return json({ error: "Credencial inválida" }, 401);
    const { action } = body;
    if (action === "login") return json({ perms });

    if (action === "upload") {
      if (!perms.profiles) return json({ error: "Sem permissão" }, 403);
      const ext = String(body.ext || "png").replace(/[^a-z0-9]/gi, "").slice(0, 5) || "png";
      const bytes = Uint8Array.from(atob(body.base64), (c) => c.charCodeAt(0));
      if (bytes.length > 5 * 1024 * 1024) return json({ error: "Ficheiro grande demais" }, 400);
      const path = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
      const { error } = await db.storage.from("avatars").upload(path, bytes, { contentType: body.contentType || "image/png" });
      if (error) return json({ error: error.message }, 400);
      return json({ url: db.storage.from("avatars").getPublicUrl(path).data.publicUrl });
    }

    const table = String(body.table);
    const perm = TABLE_PERM[table];
    if (!perm || !perms[perm]) return json({ error: "Sem permissão" }, 403);
    let q;
    if (action === "select") {
      q = db.from(table).select("*");
      if (body.order) q = q.order(body.order.column, { ascending: !!body.order.ascending });
    } else if (action === "insert") q = db.from(table).insert(body.payload);
    else if (action === "update") q = db.from(table).update(body.payload).eq("id", body.id);
    else if (action === "delete") q = db.from(table).delete().eq("id", body.id);
    else return json({ error: "Ação inválida" }, 400);
    const { data, error } = await q;
    if (error) return json({ error: error.message }, 400);
    return json({ data });
  } catch (e) {
    return json({ error: "Erro interno" }, 500);
  }
});
