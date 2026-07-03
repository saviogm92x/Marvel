# The Spoiler Wire

Single-file dashboard tracking leaks, rumors and theories about upcoming Marvel movies.
Pulls Reddit RSS + film-news feeds client-side (via rss2json), auto-classifies items as
LEAK / RUMOR / THEORY / NEWS, and builds per-movie dossiers — character radar, intel
buckets, and optional AI briefings that connect the dots.

## Run it

- **Locally:** open `marvel-spoiler-wire.html` in a browser. That's it.
- **GitHub Pages:** push this repo → Settings → Pages → deploy from branch.
  The wire, dossiers, radar and whispers all work with zero configuration.

Feeds auto-sync every 60 minutes, or on the **Sync now** button.

## AI briefings

The "Generate briefing" button sends a movie's collected headlines to the Claude API
and renders a structured dossier. It needs a backend — pick one:

### Option A — proxy worker (use this for the public site)

Your API key stays server-side as a secret. Never in this repo, never in the browser.

1. Go to dash.cloudflare.com → **Workers & Pages** → Create Worker
2. Paste the contents of `claude-proxy-worker.js`
3. Worker → Settings → **Variables and Secrets** → add a **Secret**:
   `ANTHROPIC_API_KEY` = your `sk-ant-...` key
4. In the worker file, set `ALLOWED_ORIGINS` to your Pages origin
   (e.g. `https://yourusername.github.io`)
5. In `marvel-spoiler-wire.html`, set `CONFIG.briefingProxyUrl` to the worker URL
6. Commit + push. Done — the deployed site now has AI briefings, keylessly.

### Option B — session key (quick local use)

If no proxy is configured, the briefing panel shows a paste field. The key is held
in a JavaScript variable for that tab only — never saved, only sent to
`api.anthropic.com`. Fine on your own machine; not a deployment strategy.

## Security notes — read before pushing

- **Never** put an API key in `CONFIG.anthropicApiKey` in a committed file.
  GitHub is scraped by bots constantly; exposed keys are stolen within minutes
  and revoked by secret scanning.
- The worker clamps model, token count and prompt size, and rejects foreign
  origins — but a public endpoint can never be fully locked (Origin headers can
  be spoofed outside browsers). **Set a monthly spend limit** at
  console.anthropic.com to cap the blast radius.
- The feed side of the site uses no keys at all and is safe to host anywhere.
