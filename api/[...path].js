// Vercel Edge Function — Discord REST proxy.
// Any request to /api/<discord-path> is forwarded to discord.com/<discord-path>
// with the same method, headers (sans hop-by-hop), and body.
//
// Example: POST /api/v10/channels/123/messages → POST https://discord.com/api/v10/channels/123/messages

export const config = { runtime: "edge" };

const HOP_BY_HOP = new Set([
  "host", "connection", "keep-alive", "proxy-authenticate",
  "proxy-authorization", "te", "trailers", "transfer-encoding", "upgrade",
  "content-length",
]);

export default async function handler(request) {
  const incoming = new URL(request.url);
  // Strip the leading "/api" so /api/v10/users/@me → /api/v10/users/@me on discord.
  // Wait: /api/[...path].js means request.url is /api/v10/users/@me.
  // Discord expects /api/v10/users/@me. So we just swap host.
  const target = new URL("https://discord.com" + incoming.pathname + incoming.search);

  const headers = new Headers();
  for (const [k, v] of request.headers.entries()) {
    if (HOP_BY_HOP.has(k.toLowerCase())) continue;
    if (k.toLowerCase().startsWith("x-vercel")) continue;
    if (k.toLowerCase().startsWith("x-forwarded")) continue;
    headers.set(k, v);
  }

  const init = {
    method: request.method,
    headers,
    redirect: "manual",
  };

  if (!["GET", "HEAD"].includes(request.method)) {
    init.body = await request.arrayBuffer();
  }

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
}
