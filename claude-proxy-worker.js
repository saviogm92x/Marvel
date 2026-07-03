/**
 * Claude proxy for The Spoiler Wire — deploy as a Cloudflare Worker (free tier).
 *
 * Your Anthropic API key lives HERE as a Worker secret, never in the repo
 * or the browser. The GitHub Pages site calls this worker instead of the
 * Anthropic API directly.
 *
 * Setup (once):
 *   1. dash.cloudflare.com → Workers & Pages → Create Worker → paste this file
 *   2. Worker → Settings → Variables and Secrets → add secret:
 *        Name:  ANTHROPIC_API_KEY   Value: sk-ant-...      (type: Secret)
 *      (or via CLI: wrangler secret put ANTHROPIC_API_KEY)
 *   3. Edit ALLOWED_ORIGINS below to your GitHub Pages origin
 *   4. Copy the worker URL into CONFIG.briefingProxyUrl in the HTML
 *
 * Abuse limits baked in: origin allow-list, forced model, clamped max_tokens,
 * clamped prompt size. Also set a monthly spend limit at console.anthropic.com
 * — a public endpoint is never fully lockable, so cap the blast radius.
 */

const ALLOWED_ORIGINS = [
  "https://YOURUSERNAME.github.io"   // ← change to your GitHub Pages origin
  // "http://localhost:8080"         // ← uncomment while testing locally via a dev server
];

const FORCED_MODEL = "claude-sonnet-4-6"; // callers cannot pick a pricier model
const MAX_TOKENS_CAP = 1024;
const MAX_PROMPT_CHARS = 20000;

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = ALLOWED_ORIGINS.includes(origin);

    const cors = {
      "Access-Control-Allow-Origin": allowed ? origin : ALLOWED_ORIGINS[0],
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== "POST") {
      return json({ error: "POST only" }, 405, cors);
    }
    if (!allowed) {
      return json({ error: "Origin not allowed" }, 403, cors);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid JSON" }, 400, cors);
    }

    const messages = Array.isArray(body.messages) ? body.messages : null;
    if (!messages || !messages.length) {
      return json({ error: "messages[] required" }, 400, cors);
    }
    const totalChars = JSON.stringify(messages).length;
    if (totalChars > MAX_PROMPT_CHARS) {
      return json({ error: "Prompt too large" }, 413, cors);
    }

    const payload = {
      model: FORCED_MODEL,
      max_tokens: Math.min(Number(body.max_tokens) || 1000, MAX_TOKENS_CAP),
      messages
    };

    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify(payload)
    });

    const text = await upstream.text();
    return new Response(text, { status: upstream.status, headers: cors });
  }
};

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers });
}
