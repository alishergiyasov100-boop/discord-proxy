// Deno Deploy version of the Discord REST proxy.
// Forwards any incoming request to https://discord.com/<same-path-and-query>.
// Used by the Aether Empire bot to bypass HF Spaces' blocked egress.

const HOP_BY_HOP = new Set([
  "host", "connection", "keep-alive", "proxy-authenticate",
  "proxy-authorization", "te", "trailers", "transfer-encoding", "upgrade",
  "content-length",
]);

Deno.serve(async (req: Request) => {
  const incoming = new URL(req.url);

  // Health check at /
  if (incoming.pathname === "/" || incoming.pathname === "/healthz") {
    return new Response(
      JSON.stringify({ ok: true, service: "discord-proxy", target: "discord.com" }),
      { headers: { "content-type": "application/json" } },
    );
  }

  const target = new URL("https://discord.com" + incoming.pathname + incoming.search);

  const headers = new Headers();
  for (const [k, v] of req.headers.entries()) {
    const lk = k.toLowerCase();
    if (HOP_BY_HOP.has(lk)) continue;
    if (lk.startsWith("x-forwarded")) continue;
    if (lk === "cf-connecting-ip" || lk === "cf-ray" || lk === "cf-visitor") continue;
    headers.set(k, v);
  }

  const init: RequestInit = {
    method: req.method,
    headers,
    redirect: "manual",
  };
  if (!["GET", "HEAD"].includes(req.method)) {
    init.body = await req.arrayBuffer();
  }

  try {
    const upstream = await fetch(target.toString(), init);
    const respHeaders = new Headers();
    for (const [k, v] of upstream.headers.entries()) {
      if (HOP_BY_HOP.has(k.toLowerCase())) continue;
      respHeaders.set(k, v);
    }
    return new Response(upstream.body, {
      status: upstream.status,
      headers: respHeaders,
    });
  } catch (e) {
    return new Response(
      JSON.stringify({ error: "upstream", message: String(e) }),
      { status: 502, headers: { "content-type": "application/json" } },
    );
  }
});
