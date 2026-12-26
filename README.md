# ⚡ TrendTonic

**Instagram growth & trend intelligence for nutrition and lifestyle creators.**

TrendTonic is a self-contained web app that acts as an up-to-date encyclopedia for the Instagram algorithm and global content trends — with a **look-ahead engine** that spots what is about to boom *before* it saturates. Enter any topic and it breaks it into subtopics, scans multiple platforms for what is buzzing, compares **today vs this week vs this month**, and generates ready-to-post content with hooks, captions, hashtags, and the best time to post (India, IST).

---

## 🚀 Run it (2 steps)

Requires **Node.js 18+** (nothing else — zero npm dependencies).

```bash
cd TrendTonic
node server.js
```

Then open **http://localhost:3000**.

---

## ✨ What it does

### 📡 Trend Radar (home) — "what's trending, and what's next"
- **Today / This Week / This Month** tabs, each ranked by live buzz.
- **🚀 Look Ahead** — an emerging-trends section that flags topics with high week-over-month growth ("broke out this week, not on last month's radar") — your early-mover edge.
- **Momentum classification** per topic: ⚡ New today · 🌱 Emerging · 📈 Rising · 🏔 Peaking · 📉 Settling.
- **Multi-source, cross-platform** (because trends hit Twitter/LinkedIn before Instagram):
  - **Reddit** — social discussion (works from residential IPs; some datacenters block it)
  - **Mastodon** — real global social posts via public hashtag timelines (no key)
  - **Hacker News** — professional/startup buzz (LinkedIn-adjacent early signal)
  - **Google News (India)** — mainstream headlines
  - **Wikipedia** — encyclopedia context
- Live source-status chips show exactly which sources are live.

> Twitter/X and LinkedIn require paid API keys, so TrendTonic uses the strongest **keyless** proxies. It gracefully degrades to a curated 2025 trend database if any source is unreachable — never a broken screen.

### 🔎 Trend Explorer — "Google, but for your Instagram profile"
Search any topic → subtopics, a trend score, a **momentum analysis** (day/week/month), hashtags, hook angles, Wikipedia summary, and live buzz from all sources.

### 🧪 Content Bank — the massive idea engine
Cross-multiplies **topics × audiences × goals × formats × 36 creative concepts** (hundreds of combinations). Every idea pairs a topic with a distinct, curiosity-driven concept — myth-vs-fact, unpopular opinion, ₹50-vs-₹500, shock stat, quiz, checklist — each tagged with its psychological trigger and *why it goes hot*. Filter by audience and format, and copy captions in one click.

### 🧠 Algorithm Bible
Ranking signals by reach impact (sends → watch time → saves → comments → likes), per-surface ranking, 2024–25 changes, debunked myths, and the winning formula — with sources.

### ⏰ Best Times (India, IST)
A 24×7 heatmap, best slots, format-specific timing, and day-by-day guidance.

### 📅 Seasonal & Festival Calendar
Month-by-month India triggers (Diwali, Navratri, monsoon, summer) with nutrition + lifestyle angles — plan a week early to catch the search spike.

### 🥗 Nutrition Hub · 🌿 Lifestyle Hub
10+ content pillars each, trending 2025 topics (fiber dethroning protein, gut health, PCOS/menopause, millets, desi fitness, slow living), content mix, hooks and CTAs.

### 💬 Engagement Playbook
The *proper means of engagement*: DM strategy, comment velocity, Lives, stickers/polls, collabs & remix, and the first-hour playbook.

### 📘 Growth Playbook
Profile-optimisation checklist (persisted), tips mapped to ranking signals, and growth hacks.

### # Massive bank
A **200-keyword trend vocabulary** + categorized hashtag bank (broad / niche / India / trend / seasonal / audience / goal).

---

## 🔌 API endpoints

| Endpoint | Description |
|----------|-------------|
| `/api/health` | health check |
| `/api/radar` | today/week/month radar + emerging/look-ahead + momentum |
| `/api/trends?q=<topic>` | full trend report (subtopics, momentum, multi-source buzz) |
| `/api/bank?topic=&niche=&audience=&format=&limit=` | content permutations |
| `/api/ideas?topic=&niche=&format=` | curated content ideas |
| `/api/pulse` | dashboard buzz scanner |
| `/api/engagement` | engagement playbook |
| `/api/calendar` | seasonal/festival calendar |
| `/api/vocab` | 200-keyword trend vocabulary |
| `/api/knowledge/algorithm` · `/best-times` · `/tips` · `/nutrition` · `/lifestyle` · `/hashtags` | curated knowledge base |

---

## 🌐 Deploy (free, so teammates can access it)

TrendTonic is a single Node.js process (no build step), so it deploys to almost any free host:

| Host | Free tier | Notes |
|------|-----------|-------|
| **Render** | Yes (web service) | Easiest — connect the folder, set start command `node server.js`, get a public URL. |
| **Railway** | Free trial / $5 hobby | One-click Node deploy. |
| **Fly.io** | Free allowance | Needs a small `fly.toml` + Dockerfile. |
| **Glitch** | Yes | Import the folder, runs instantly, public URL. |
| **Koyeb / Vercel** | Free tier | Vercel is serverless (needs a small adapter); Koyeb runs plain Node. |

**Recommended:** **Render** (or **Glitch** for the fastest test). Push the folder to a GitHub repo, then point the host at it — no database or env vars required. Note the live sources fetch from the *server's* IP, so pick a host region that isn't datacenter-blocked by Reddit (or just rely on Mastodon/HN/News).

## 🗂️ Project structure

```
TrendTonic/
├── server.js            # zero-dependency Node server + JSON API
├── data/                # curated knowledge base (algorithm, best-times, tips,
│                        #   nutrition, lifestyle, engagement, calendar, hashtags)
├── lib/                 # live engine
│   ├── sources.js       #   Reddit + Hacker News + Google News + Wikipedia fetchers
│   ├── vocab.js         #   200-keyword trend vocabulary (the bank)
│   ├── radar.js         #   time-horizon radar + momentum ("look ahead")
│   ├── trends.js        #   per-topic aggregation + momentum
│   ├── bank.js          #   content-permutation generator
│   ├── ideas.js         #   curated idea generator
│   ├── subtopics.js     #   topic taxonomy + generator
│   ├── pulse.js         #   dashboard buzz scanner
│   └── http.js          #   fetch helpers (timeout + cache)
└── public/              # front-end SPA (vanilla JS, no build step)
    ├── index.html · styles.css · app.js
```

---

## 💡 Notes

- **No API keys needed.** All live sources are public endpoints.
- **Data freshness:** live results are cached ~4 min in-memory; curated knowledge lives in `data/`.
- **Honesty on sources:** Instagram exposes no public trend API; Twitter/X and LinkedIn need paid keys. TrendTonic uses Reddit + Hacker News + Google News + Wikipedia as the strongest keyless cross-platform proxies, plus a curated 2025 database.
- This is an educational/research tool — verify claims and add your own expertise. Nutrition content should carry a "general education, not medical advice" note where appropriate.
