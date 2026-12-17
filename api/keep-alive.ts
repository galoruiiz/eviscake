// Mantiene activo el proyecto de Supabase.
// Supabase pausa los proyectos gratuitos tras 7 días sin actividad;
// Vercel llama a esta función una vez al día (ver "crons" en vercel.json)
// y hace una consulta mínima a la tabla pública de categorías.
// Requiere la variable CRON_SECRET en Vercel (Settings → Environment Variables).

export async function GET(request: Request): Promise<Response> {
  // Solo acepta llamadas del cron de Vercel, que envía
  // "Authorization: Bearer <CRON_SECRET>" automáticamente.
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "No autorizado" }, { status: 401 });
  }

  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return Response.json(
      { ok: false, error: "Faltan VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY" },
      { status: 500 }
    );
  }

  const res = await fetch(`${url}/rest/v1/categories?select=id&limit=1`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });

  return Response.json(
    { ok: res.ok, status: res.status, at: new Date().toISOString() },
    { status: res.ok ? 200 : 502 }
  );
}
