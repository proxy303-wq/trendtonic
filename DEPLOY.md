# 🚀 Deploy TrendTonic (free, for your team)

TrendTonic is a single Node.js process with **zero dependencies** and **no database or API keys**, so it deploys to any free host in minutes. Your teammates just open the public URL — no login needed (the app is read-only).

**Recommendation for a non-commercial team:** use **Render** (free web service, clean URL, reliable). For the absolute fastest test, use **Glitch**.

---

## Option 1 — Render (recommended)

**Via the included blueprint (easiest):**
1. Push this folder to a GitHub repository (public or private).
2. Go to <https://render.com> → sign up (GitHub login, no card for free tier).
3. **New → Blueprint** → connect your repo → Render auto-reads `render.yaml` and creates the service.
4. Done — your app is live at `https://trendtonic.onrender.com`.

**Manual (if you prefer):**
1. Render → **New → Web Service** → connect your repo.
2. Runtime: **Docker** (the `Dockerfile` is included) — or `Node` with build `` and start `node server.js`.
3. Set env var `PORT` = `10000` (Render free tier sets this automatically).
4. Deploy. Share the URL with your team.

> Note: Render free services sleep after ~15 min of inactivity and wake on the next visit (first load may take ~30–60s). That's fine for a team tool.

---

## Option 2 — Glitch (fastest, zero config)

1. Go to <https://glitch.com> → **New project → Import from GitHub** (or drag-and-drop the folder).
2. Glitch auto-detects Node and runs `node server.js` from `package.json`.
3. Your app is instantly live at a `https://<name>.glitch.app` URL — share it with your team.

> Glitch free projects are **public** and sleep after ~5 min idle (wake on visit). For a private project you'd need a paid plan, so Glitch is best as a quick internal test link.

---

## Option 3 — Fly.io (stays warm, small free allowance)

1. Install the Fly CLI and `fly launch` (it will read the included `fly.toml` + `Dockerfile`).
2. `fly deploy`.
3. Get a URL at `https://trendtonic.fly.dev`.

> Fly's free allowance may ask for a credit card on signup; `min_machines_running = 0` keeps costs at/near zero by scaling to nothing when idle.

---

## One thing to know about the live sources

TrendTonic fetches Reddit / Mastodon / Hacker News / Google News **from the server's IP**. If the host's IP is datacenter-blocked by Reddit (common on free hosts), Reddit simply shows as "unreachable" and the app keeps working on **Mastodon + Hacker News + Google News + Wikipedia** — never a broken page.
