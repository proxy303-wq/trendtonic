/* TrendTonic — front-end SPA (vanilla JS, no build step) */
(function () {
  "use strict";

  var state = {
    view: "radar",
    niche: localStorage.getItem("tt_niche") || "nutrition",
    explorerTopic: "",
    studioTopic: "",
    studioFormat: "",
    bankFormat: "",
    radarWindow: "today",
    lastIdeas: [],
    radar: null
  };

  var BANK_AUDIENCES = [
    ["", "All audiences"], ["students", "Students / hostel"], ["working", "Working professionals"],
    ["moms", "New & busy moms"], ["women40", "Women 40+ / perimenopause"], ["men30", "Men 30+"],
    ["hormonal", "PCOS / hormonal health"], ["gym", "Athletes / gym-goers"], ["families", "Families"],
    ["seniors", "Seniors / parents"], ["budget", "Budget-conscious"]
  ];

  /* ---------- utilities ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function qs(sel) { return document.querySelector(sel); }
  function qsa(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  function api(path) {
    return fetch(path).then(function (r) {
      if (!r.ok) throw new Error("API error " + r.status);
      return r.json();
    });
  }

  function showToast(msg) {
    var t = qs("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { t.classList.remove("show"); }, 1800);
  }

  function doCopy(text) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      document.execCommand("copy"); document.body.removeChild(ta);
      showToast("Copied to clipboard ✓");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast("Copied to clipboard ✓"); }).catch(fallback);
    } else { fallback(); }
  }

  function saveIdea(idx) {
    var idea = state.lastIdeas[idx];
    if (!idea) return;
    fetch("/api/saved", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(idea) })
      .then(function (r) { if (!r.ok) throw new Error("save failed"); return r.json(); })
      .then(function () { showToast("Saved to the team library ✓"); })
      .catch(function (e) { showToast("Could not save: " + e.message); });
  }

  function deleteSaved(id) {
    fetch("/api/saved?id=" + encodeURIComponent(id), { method: "DELETE" })
      .then(function (r) { if (!r.ok) throw new Error("failed"); return r.json(); })
      .then(function () { showToast("Removed ✓"); renderView(); })
      .catch(function () { showToast("Could not remove"); });
  }

  function heatColor(v) {
    var hue = 160 - (v / 100) * 45;
    var light = 16 + (v / 100) * 32;
    return "hsl(" + hue.toFixed(0) + ", 72%, " + light.toFixed(0) + "%)";
  }

  function scoreRingHtml(score) {
    var deg = Math.round((score / 100) * 360);
    return "<div class='score-ring' style='background: conic-gradient(var(--accent) " + deg + "deg, var(--surface3) 0deg)'>" +
      "<div class='score-num'>" + score + "</div></div>";
  }

  function momentumBadgeHtml(label) {
    var cls = "badge";
    if (label.indexOf("Emerging") !== -1 || label.indexOf("New today") !== -1) cls = "badge live";
    else if (label.indexOf("Rising") !== -1) cls = "badge";
    else if (label.indexOf("Peaking") !== -1) cls = "badge hot";
    return "<span class='" + cls + "'>" + esc(label) + "</span>";
  }

  function sourceLabel(d) {
    if (d.source === "live") return "⚡ Based on today's live radar";
    if (d.source === "topic") return "🔎 Based on your topic";
    return "📚 From the curated 2025 bank";
  }

  function errorHtml(err) {
    return "<div class='empty'><div class='big'>😕</div>Something went wrong.<div class='small muted'>" + esc(err && err.message ? err.message : err) + "</div></div>";
  }

  function exampleChips() {
    return ["gut health", "high protein", "PCOS", "millets", "bloating", "menopause", "slow living", "digital detox"]
      .map(function (t) { return "<span class='chip' data-topic='" + esc(t) + "'>" + esc(t) + "</span>"; }).join(" ");
  }

  /* ---------- navigation ---------- */
  function navigate(view) {
    state.view = view;
    qsa("#nav .nav-item").forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("data-view") === view);
    });
    renderView();
    window.scrollTo(0, 0);
  }

  function renderView() {
    var v = qs("#view");
    var map = {
      radar: renderRadar, explorer: renderExplorer, bank: renderBank, saved: renderSaved,
      algorithm: renderAlgorithm, studio: renderStudio, times: renderTimes,
      calendar: renderCalendar, nutrition: renderNutrition, lifestyle: renderLifestyle,
      engagement: renderEngagement, playbook: renderPlaybook
    };
    (map[state.view] || renderRadar)(v);
  }

  function setNiche(niche) {
    state.niche = niche;
    localStorage.setItem("tt_niche", niche);
    qsa("[data-niche]").forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-niche") === niche); });
    renderView();
  }

  function setLive(on) {
    var dot = qs("#liveDot"), status = qs("#liveStatus");
    if (!dot || !status) return;
    if (on) { dot.className = "dot on"; status.textContent = "Server online"; }
    else { dot.className = "dot off"; status.textContent = "Server offline"; }
  }

  /* ---------- radar (home) ---------- */
  function renderRadar(v) {
    v.innerHTML =
      "<div class='hero' style='padding:26px'>" +
      "<span class='badge live'>⚡ Cross-platform trend intelligence</span>" +
      "<h1>What's <span class='grad-text'>trending</span> — and what's about to <span class='grad-text'>boom</span></h1>" +
      "<p class='lead'>TrendTonic scans Reddit, Hacker News and Google News, compares today vs this week vs this month, and flags early signals — so you get in before a trend hits Instagram.</p>" +
      "<div class='searchbar'>" +
      "<input id='heroSearch' type='text' placeholder='Search any topic: gut health, PCOS, millets, slow living…'>" +
      "<button class='btn btn-primary' data-action='hero-search'>Explore trends</button>" +
      "</div>" +
      "<div class='hero-badges'>" + exampleChips() + "</div>" +
      "</div>" +
      "<div id='radarSources'></div>" +
      "<div class='section-head'><h2>🚀 Look ahead — what might boom next</h2><span class='muted small'>early = before it saturates</span></div>" +
      "<div id='radarEmerging' class='grid cols-2'><div class='loading'><span class='spinner'></span> Scanning sources…</div></div>" +
      "<div class='section-head'><h2>📡 Trend radar</h2><div class='tabs' id='radarTabs'>" +
      "<button class='tab active' data-window='today'>Today</button>" +
      "<button class='tab' data-window='week'>This week</button>" +
      "<button class='tab' data-window='month'>This month</button>" +
      "</div></div>" +
      "<div id='radarList' class='grid cols-2'></div>";
    loadRadar();
  }

  function loadRadar() {
    api("/api/radar").then(function (r) {
      state.radar = r;
      renderRadarSources(r);
      renderRadarEmerging(r.emerging);
      renderRadarWindow(state.radarWindow);
    }).catch(function (err) {
      var el = qs("#radarList"); if (el) el.innerHTML = errorHtml(err);
    });
  }

  function renderRadarSources(r) {
    var el = qs("#radarSources");
    if (!el) return;
    var chips = r.sources.map(function (s) {
      return "<span class='chip' style='cursor:default'>" + (s.ok ? "🟢" : "⚪") + " " + esc(s.label) + (s.count ? " (" + s.count + ")" : "") + "</span>";
    }).join(" ");
    el.innerHTML = "<div class='card' style='display:flex;align-items:center;gap:8px;flex-wrap:wrap'><span class='meta' style='font-weight:600'>Live sources:</span>" + chips + "</div>";
  }

  function radarCardHtml(t) {
    var badge = t.niche === "lifestyle" ? "<span class='badge niche-lifestyle'>Lifestyle</span>" : "<span class='badge'>Nutrition</span>";
    return "<div class='card clickable' data-topic='" + esc(t.topic) + "'>" +
      "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px'><h3>" + esc(t.topic) + "</h3>" + badge + "</div>" +
      "<div style='display:flex;align-items:center;gap:8px;margin:8px 0;flex-wrap:wrap'>" + momentumBadgeHtml(t.momentum) + "<span class='meta'>buzz " + t.score + " · " + esc(t.tag) + "</span></div>" +
      "<p class='small muted'>" + esc(t.why) + "</p>" +
      "</div>";
  }

  function renderRadarEmerging(list) {
    var el = qs("#radarEmerging");
    if (!el) return;
    el.innerHTML = (list && list.length) ? list.map(radarCardHtml).join("") : "<div class='empty'>No emerging signal yet — check back soon.</div>";
  }

  function renderRadarWindow(w) {
    var r = state.radar;
    var el = qs("#radarList");
    if (!r || !el) return;
    var list = r.windows[w] || [];
    el.innerHTML = list.length ? list.map(radarCardHtml).join("") : "<div class='empty'>No signal for this window yet.</div>";
  }

  function refreshRadarTabs() {
    qsa("[data-window]").forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-window") === state.radarWindow); });
    renderRadarWindow(state.radarWindow);
  }

  /* ---------- explorer ---------- */
  function renderExplorer(v) {
    v.innerHTML = "<div class='hero' style='padding:26px'>" +
      "<h1>🔎 Trend Explorer</h1>" +
      "<p class='lead'>Deep-dive any topic: subtopics, a trend + momentum score, and live buzz from Reddit, Hacker News and Google News — with hashtags and hooks.</p>" +
      "<div class='searchbar'>" +
      "<input id='explorerSearch' type='text' value='" + esc(state.explorerTopic) + "' placeholder='e.g. gut health, PCOS, high-protein, millets, slow living…'>" +
      "<button class='btn btn-primary' data-action='explorer-search'>Search trends</button>" +
      "</div>" +
      "<div class='hero-badges'>" + exampleChips() + "</div>" +
      "</div>" +
      "<div id='explorerResults' class='empty'><div class='big'>🔍</div>Search a topic above, or tap a suggestion, to see its subtopics, live buzz, momentum and content angles.</div>";
  }

  function explore(topic) {
    topic = String(topic || "").trim();
    if (!topic) return;
    state.explorerTopic = topic;
    if (state.view !== "explorer") { navigate("explorer"); return; }
    runExplorer();
  }

  function runExplorer() {
    var input = qs("#explorerSearch");
    var topic = (input ? input.value.trim() : "") || state.explorerTopic;
    if (!topic) return;
    state.explorerTopic = topic;
    var res = qs("#explorerResults");
    if (!res) return;
    res.innerHTML = "<div class='loading'><span class='spinner'></span> Researching “" + esc(topic) + "” across Reddit, Hacker News, Google News & Wikipedia…</div>";
    api("/api/trends?q=" + encodeURIComponent(topic)).then(function (d) {
      res.innerHTML = resultsHtml(d);
    }).catch(function (err) {
      res.innerHTML = "<div class='empty'>😕 Could not fetch trends for “" + esc(topic) + "”.<div class='small'>" + esc(err.message) + "</div></div>";
    });
  }

  function resultsHtml(d) {
    var left = [], right = [];
    var liveBadge = (d.reddit.fetched || d.news.fetched) ? "<span class='badge live'>● live</span>" : "<span class='badge'>curated</span>";
    var nicheBadge = d.niche === "lifestyle" ? "<span class='badge niche-lifestyle'>Lifestyle</span>" : "<span class='badge'>Nutrition</span>";

    left.push("<div class='card' style='display:flex;align-items:center;gap:16px'>" +
      scoreRingHtml(d.score.score) +
      "<div style='flex:1'>" +
      "<div style='display:flex;align-items:center;gap:8px;flex-wrap:wrap'><h2 style='text-transform:capitalize'>" + esc(d.topic) + "</h2>" + nicheBadge + liveBadge + "</div>" +
      "<p class='muted' style='margin:5px 0 2px'>" + esc(d.score.label) + "</p>" +
      "<div style='margin:6px 0'>" + momentumBadgeHtml(d.momentum.label) + " <span class='muted small'>" + esc(d.momentum.why) + "</span></div>" +
      "<div class='small' style='color:var(--faint)'>day " + d.momentum.day + " · week " + d.momentum.week + " · month " + d.momentum.month + "</div>" +
      "</div></div>");

    if (d.wiki) {
      left.push("<div class='card'><h3>📖 What is " + esc(d.topic) + "?</h3><p>" + esc(d.wiki.extract) + "</p>" +
        (d.wiki.url ? "<a href='" + esc(d.wiki.url) + "' target='_blank' rel='noopener'>Read more on Wikipedia →</a>" : "") + "</div>");
    }

    left.push("<div class='card'><h3>🧩 Subtopics to cover</h3><div class='subtopics-list'>" +
      d.subtopics.map(function (s) { return "<span class='chip' data-topic='" + esc(s) + "'>" + esc(s) + "</span>"; }).join("") +
      "</div></div>");
    left.push("<div class='card'><h3>🎣 Hook angles for this topic</h3>" + anglesHtml(d) + "</div>");
    left.push("<div class='card'><h3>💬 Reddit buzz <span class='small muted'>" + esc(d.reddit.source) + "</span></h3>" + redditHtml(d) + "</div>");

    right.push("<div class='card'><h3># Hashtags to use</h3>" + hashtagsHtml(d) + "</div>");
    right.push("<div class='card'><h3>🎯 Hashtag deep-dive</h3>" + tagDiveHtml(d.tagDive) + "</div>");
    right.push("<div class='card'><h3>💼 Professional buzz (Hacker News)</h3>" + hnHtml(d) + "</div>");
    right.push("<div class='card'><h3>🐘 Mastodon buzz (social)</h3>" + mastoHtml(d) + "</div>");
    right.push("<div class='card'><h3>📰 In the news — India</h3>" + newsHtml(d) + "</div>");
    if (d.related && d.related.length) right.push("<div class='card'><h3>🔗 Related topics</h3><div class='subtopics-list'>" +
      d.related.map(function (r) { return "<span class='chip' data-topic='" + esc(r) + "'>" + esc(r) + "</span>"; }).join("") + "</div></div>");
    right.push("<div class='card'><h3>✨ Ready to create?</h3><p class='muted small'>Turn this topic into ready-to-post content with hooks, captions, hashtags and best times.</p>" +
      "<button class='btn btn-primary btn-sm' style='margin-top:10px' data-action='explorer-to-studio'>Generate content ideas →</button></div>");

    return "<div class='result-layout'><div class='result-col'>" + left.join("") + "</div><div class='result-col'>" + right.join("") + "</div></div>" +
      "<div class='note info' style='margin-top:16px'>" + sourcesHtml(d) + "<div style='margin-top:6px'>" + esc(d.disclaimer) + "</div></div>";
  }

  function sourcesHtml(d) {
    return (d.sources || []).map(function (s) {
      return "<span class='chip' style='cursor:default;margin-right:6px'>" + (s.ok ? "🟢" : "⚪") + " " + esc(s.label) + "</span>";
    }).join("");
  }

  function anglesHtml(d) {
    return d.angles.map(function (a, i) {
      return "<div class='hook-item'><span class='hnum'>" + (i + 1) + "</span><div><div>" + esc(a.hook) + "</div><div class='small muted'>" + esc(a.pillar) + "</div></div></div>";
    }).join("");
  }

  function redditHtml(d) {
    if (!d.reddit.fetched || !d.reddit.posts.length) return "<p class='muted small'>No Reddit results (source may be unreachable).</p>";
    return d.reddit.posts.map(function (p) {
      return "<div class='live-item'><div class='title'>" + esc(p.title) + "</div>" +
        "<div class='sub'><span>r/" + esc(p.subreddit) + "</span><span>▲ " + p.ups + "</span><span>💬 " + p.comments + "</span>" +
        (p.url ? "<a href='" + esc(p.url) + "' target='_blank' rel='noopener'>view</a>" : "") + "</div></div>";
    }).join("");
  }

  function hnHtml(d) {
    if (!d.hn || !d.hn.fetched || !d.hn.posts.length) return "<p class='muted small'>No professional/startup buzz yet — an early-stage (low-saturation) signal.</p>";
    return d.hn.posts.map(function (p) {
      return "<div class='live-item'><div class='title'>" + esc(p.title) + "</div>" +
        "<div class='sub'><span>▲ " + p.points + "</span>" + (p.url ? "<a href='" + esc(p.url) + "' target='_blank' rel='noopener'>read</a>" : "") + "</div></div>";
    }).join("");
  }

  function mastoHtml(d) {
    if (!d.mastodon || !d.mastodon.fetched || !d.mastodon.posts.length) return "<p class='muted small'>No Mastodon posts yet for this tag.</p>";
    return d.mastodon.posts.map(function (p) {
      return "<div class='live-item'><div class='title'>" + esc(p.title) + "</div>" +
        "<div class='sub'><span>❤ " + p.likes + "</span><span>🔁 " + p.boosts + "</span>" + (p.url ? "<a href='" + esc(p.url) + "' target='_blank' rel='noopener'>view</a>" : "") + "</div></div>";
    }).join("");
  }

  function newsHtml(d) {
    if (!d.news.fetched || !d.news.items.length) return "<p class='muted small'>No recent news found for this topic.</p>";
    return d.news.items.map(function (n) {
      return "<div class='live-item'><div class='title'>" + esc(n.title) + "</div>" +
        "<div class='sub'>" + (n.url ? "<a href='" + esc(n.url) + "' target='_blank' rel='noopener'>read</a>" : "") +
        (n.date ? "<span>" + esc(n.date) + "</span>" : "") + "</div></div>";
    }).join("");
  }

  function hashtagsHtml(d) {
    var joined = d.hashtags.map(function (t) { return "#" + t; }).join(" ");
    return "<div class='idea-tags'>" + d.hashtags.map(function (t) { return "<span>#" + esc(t) + "</span>"; }).join(" ") + "</div>" +
      "<button class='btn btn-sm btn-ghost' style='margin-top:10px' data-copy='" + esc(joined) + "'>📋 Copy all hashtags</button>";
  }

  function tagDiveHtml(td) {
    if (!td) return "<p class='muted small'>No hashtag data.</p>";
    var groups = td.groups.map(function (g) {
      return "<div style='margin-bottom:9px'><div class='meta' style='font-weight:700;text-transform:uppercase;letter-spacing:.4px'>" + esc(g.label) + "</div>" +
        "<div class='idea-tags'>" + g.tags.map(function (t) { return "<span>#" + esc(t) + "</span>"; }).join(" ") + "</div></div>";
    }).join("");
    var rec = td.recommendedSet.map(function (t) { return "#" + t; }).join(" ");
    var guidance = td.guidance.map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("");
    return groups +
      "<div class='divider'></div>" +
      "<div class='meta' style='font-weight:700'>Recommended set</div>" +
      "<div class='idea-caption' style='margin:6px 0'>" + esc(rec) + "</div>" +
      "<button class='btn btn-sm btn-ghost' data-copy='" + esc(rec) + "'>📋 Copy set</button>" +
      "<ul class='small muted' style='margin-top:10px;padding-left:18px'>" + guidance + "</ul>";
  }

  /* ---------- content bank ---------- */
  function renderBank(v) {
    v.innerHTML = "<div class='hero' style='padding:26px'>" +
      "<h1>🧪 Content Bank</h1>" +
      "<p class='lead'>The massive idea engine. It cross-multiplies topics × audiences × goals × formats to generate hundreds of ready-to-post combinations. Pick a niche and filter endlessly.</p>" +
      "<div class='searchbar'>" +
      "<input id='bankTopic' type='text' placeholder='Topic (leave blank for the trending bank)'>" +
      "<select id='bankAudience' class='select'>" + audienceOptions() + "</select>" +
      "<button class='btn btn-primary' data-action='bank-generate'>⚡ Generate bank</button>" +
      "</div>" +
      "<div class='hero-badges' id='bankFormats'>" + bankFormatChips() + "</div>" +
      "</div>" +
      "<div id='bankResults'></div>";
    runBank();
  }

  function audienceOptions() {
    return BANK_AUDIENCES.map(function (a) {
      return "<option value='" + esc(a[0]) + "'>" + esc(a[1]) + "</option>";
    }).join("");
  }

  function bankFormatChips() {
    var opts = [["", "🎲 Any format"], ["reel", "🎬 Reels"], ["carousel", "🖼️ Carousels"], ["story", "⚡ Stories"], ["single", "📸 Photo"], ["live", "🔴 Live"]];
    return opts.map(function (o) {
      var active = state.bankFormat === o[0] ? " active" : "";
      return "<button class='chip" + active + "' data-bankformat='" + esc(o[0]) + "'>" + esc(o[1]) + "</button>";
    }).join(" ");
  }

  function refreshBankFormatChips() {
    qsa("[data-bankformat]").forEach(function (c) { c.classList.toggle("active", c.getAttribute("data-bankformat") === state.bankFormat); });
  }

  function runBank() {
    var topic = qs("#bankTopic") ? qs("#bankTopic").value.trim() : "";
    var audience = qs("#bankAudience") ? qs("#bankAudience").value : "";
    var res = qs("#bankResults");
    if (!res) return;
    res.innerHTML = "<div class='loading'><span class='spinner'></span> Building your content bank…</div>";
    var url = "/api/bank?niche=" + encodeURIComponent(state.niche) + "&limit=60" +
      (topic ? "&topic=" + encodeURIComponent(topic) : "") +
      (audience ? "&audience=" + encodeURIComponent(audience) : "") +
      (state.bankFormat ? "&format=" + encodeURIComponent(state.bankFormat) : "");
    api(url).then(function (d) {
      state.lastIdeas = d.ideas || [];
      res.innerHTML = bankCardsHtml(d);
    }).catch(function (err) {
      res.innerHTML = "<div class='empty'>😕 Could not build the bank.<div class='small'>" + esc(err.message) + "</div></div>";
    });
  }

  function bankCardsHtml(d) {
    if (!d.ideas || !d.ideas.length) return "<div class='empty'>No ideas yet.</div>";
    return "<div class='meta' style='margin-bottom:10px'>" + sourceLabel(d) + " · " + d.count + " combinations</div>" +
      "<div class='grid cols-2'>" + d.ideas.map(function (i, idx) { return bankCardHtml(i, idx); }).join("") + "</div>";
  }

  function bankCardHtml(i, idx) {
    var tags = i.hashtags.map(function (t) { return "<span>#" + esc(t) + "</span>"; }).join(" ");
    return "<div class='card idea-card'>" +
      "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px'>" +
      "<span class='badge'>" + esc(i.emoji + " " + i.format) + "</span>" +
      "<span class='meta'>" + esc(i.concept) + " · " + esc(i.audience) + " · " + esc(i.goal) + "</span>" +
      "</div>" +
      "<div class='idea-hook' style='font-size:14px'>" + esc(i.hook) + "</div>" +
      "<div class='small' style='color:var(--accent2);margin:4px 0 8px'>🎯 " + esc(i.trigger) + " · 🔥 " + esc(i.whyHot) + "</div>" +
      "<div class='idea-caption'>" + esc(i.caption) + "</div>" +
      "<div class='idea-tags'>" + tags + "</div>" +
      "<div class='idea-foot'><span class='cell'>⏰ " + esc(i.bestTime) + "</span><span class='cell'>📈 " + esc(i.signal) + "</span></div>" +
      "<div style='display:flex;gap:8px;flex-wrap:wrap'>" +
      "<button class='btn btn-sm btn-ghost' data-copyidx='" + idx + "'>📋 Copy caption</button>" +
      "<button class='btn btn-sm btn-primary' data-saveidx='" + idx + "'>💾 Save</button>" +
      "</div>" +
      "</div>";
  }

  /* ---------- saved library ---------- */
  function renderSaved(v) {
    v.innerHTML = "<div class='loading'><span class='spinner'></span> Loading saved ideas…</div>";
    api("/api/saved").then(function (d) {
      state.lastIdeas = d.saved || [];
      v.innerHTML = savedHtml(d);
    }).catch(function (err) { v.innerHTML = errorHtml(err); });
  }

  function savedHtml(d) {
    var storage = d.storage === "github" ? "GitHub repo (shared with the team)" : "Local file (this machine only)";
    var items = (d.saved || []).map(function (i, idx) { return savedCardHtml(i, idx); }).join("");
    return "<div class='hero' style='padding:26px'><h1>💾 Saved ideas</h1>" +
      "<p class='lead'>A persistent, team-shared library. Storage: <strong>" + esc(storage) + "</strong>.</p></div>" +
      "<div class='meta' style='margin:12px 0'>" + (d.count || 0) + " saved</div>" +
      (items ? "<div class='grid cols-2'>" + items + "</div>" : "<div class='empty'><div class='big'>🗂️</div>Nothing saved yet. Hit 💾 on any idea in the Studio or Content Bank.</div>");
  }

  function savedCardHtml(i, idx) {
    var tags = (i.hashtags || []).map(function (t) { return "<span>#" + esc(t) + "</span>"; }).join(" ");
    var meta = [i.topic, i.audience, i.goal, i.concept].filter(Boolean).join(" · ");
    return "<div class='card idea-card'>" +
      "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px'>" +
      "<span class='badge'>" + esc((i.emoji || "💡") + " " + (i.format || "Idea")) + "</span>" +
      "<button class='btn btn-sm btn-ghost' data-del='" + esc(i.id) + "' title='Remove'>🗑️</button>" +
      "</div>" +
      "<div class='idea-hook' style='font-size:15px'>" + esc(i.hook || i.topic || "") + "</div>" +
      (meta ? "<div class='meta'>" + esc(meta) + "</div>" : "") +
      (i.caption ? "<div class='idea-caption'>" + esc(i.caption) + "</div>" : "") +
      (tags ? "<div class='idea-tags'>" + tags + "</div>" : "") +
      "<div class='small muted'>Saved " + esc(String(i.savedAt || "").slice(0, 10)) + "</div>" +
      "<div style='display:flex;gap:8px;flex-wrap:wrap'>" +
      "<button class='btn btn-sm btn-ghost' data-copyidx='" + idx + "'>📋 Copy caption</button>" +
      "<button class='btn btn-sm btn-primary' data-saveidx='" + idx + "'>💾 Save</button>" +
      "</div>" +
      "</div>";
  }

  /* ---------- studio ---------- */
  function renderStudio(v) {
    v.innerHTML = "<div class='hero' style='padding:26px'>" +
      "<h1>✨ Content Studio</h1>" +
      "<p class='lead'>Turn one topic into a polished, ready-to-post set: hook, structure, caption, hashtags and the best time to post.</p>" +
      "<div class='searchbar'>" +
      "<input id='studioTopic' type='text' value='" + esc(state.studioTopic) + "' placeholder='Leave blank to use trending topics…'>" +
      "<button class='btn btn-primary' data-action='studio-generate'>⚡ Generate ideas</button>" +
      "<button class='btn btn-ghost' data-action='studio-random'>🎲 Surprise me</button>" +
      "</div>" +
      "<div class='hero-badges' id='studioFormats'>" + formatChips() + "</div>" +
      "</div>" +
      "<div id='studioResults'></div>";
    runStudio();
  }

  function formatChips() {
    var opts = [["", "🎲 Any format"], ["reel", "🎬 Reels"], ["carousel", "🖼️ Carousels"], ["story", "⚡ Stories"], ["single", "📸 Photo"]];
    return opts.map(function (o) {
      var active = state.studioFormat === o[0] ? " active" : "";
      return "<button class='chip" + active + "' data-format='" + esc(o[0]) + "'>" + esc(o[1]) + "</button>";
    }).join(" ");
  }

  function refreshFormatChips() {
    qsa("[data-format]").forEach(function (c) { c.classList.toggle("active", c.getAttribute("data-format") === state.studioFormat); });
  }

  function runStudio() {
    var input = qs("#studioTopic");
    var topic = input ? input.value.trim() : "";
    state.studioTopic = topic;
    var res = qs("#studioResults");
    if (!res) return;
    res.innerHTML = "<div class='loading'><span class='spinner'></span> Generating ideas…</div>";
    var url = "/api/ideas?niche=" + encodeURIComponent(state.niche) +
      (topic ? "&topic=" + encodeURIComponent(topic) : "") +
      (state.studioFormat ? "&format=" + encodeURIComponent(state.studioFormat) : "");
    api(url).then(function (d) {
      state.lastIdeas = d.ideas || [];
      res.innerHTML = ideaCardsHtml(d);
    }).catch(function (err) {
      res.innerHTML = "<div class='empty'>😕 Could not generate ideas.<div class='small'>" + esc(err.message) + "</div></div>";
    });
  }

  function ideaCardsHtml(d) {
    if (!d.ideas || !d.ideas.length) return "<div class='empty'>No ideas yet.</div>";
    return "<div class='meta' style='margin-bottom:10px'>" + sourceLabel(d) + "</div>" +
      "<div class='grid cols-2'>" + d.ideas.map(function (idea, idx) { return ideaCardHtml(idea, idx); }).join("") + "</div>";
  }

  function ideaCardHtml(i, idx) {
    var steps = i.structure.map(function (s, n) {
      return "<div class='idea-step'><span class='n'>" + (n + 1) + ".</span><span>" + esc(s) + "</span></div>";
    }).join("");
    var tags = i.hashtags.map(function (t) { return "<span>#" + esc(t) + "</span>"; }).join(" ");
    return "<div class='card idea-card'>" +
      "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px'>" +
      "<span class='badge'>" + esc(i.emoji + " " + i.format) + "</span>" +
      "<span class='meta'>" + esc(i.concept) + " · " + esc(i.goal) + "</span>" +
      "</div>" +
      "<div class='idea-hook'>" + esc(i.hook) + "</div>" +
      "<div class='small' style='color:var(--accent2);margin:4px 0 8px'>🎯 " + esc(i.trigger) + " · 🔥 " + esc(i.whyHot) + "</div>" +
      "<div class='idea-steps'>" + steps + "</div>" +
      "<div class='idea-caption'>" + esc(i.caption) + "</div>" +
      "<div class='idea-tags'>" + tags + "</div>" +
      "<div class='idea-foot'>" +
      "<span class='cell'>⏰ " + esc(i.bestTime) + "</span>" +
      "<span class='cell'>📈 " + esc(i.signal) + "</span>" +
      "<span class='cell' style='flex:1 1 100%'>💡 " + esc(i.whyItWorks) + "</span>" +
      "</div>" +
      "<div style='display:flex;gap:8px;flex-wrap:wrap'>" +
      "<button class='btn btn-sm btn-ghost' data-copyidx='" + idx + "'>📋 Copy caption</button>" +
      "<button class='btn btn-sm btn-primary' data-saveidx='" + idx + "'>💾 Save</button>" +
      "</div>" +
      "</div>";
  }

  /* ---------- algorithm ---------- */
  function renderAlgorithm(v) {
    v.innerHTML = "<div class='loading'><span class='spinner'></span> Loading the Algorithm Bible…</div>";
    api("/api/knowledge/algorithm").then(function (a) { v.innerHTML = algorithmHtml(a); }).catch(function (err) { v.innerHTML = errorHtml(err); });
  }

  function algorithmHtml(a) {
    var signals = a.rankingSignals.map(function (s) {
      return "<div class='signal-row'><div class='head'><span><strong>" + esc(s.name) + "</strong> <span class='muted small'>— " + esc(s.why) + "</span></span><span class='w'>" + s.weight + "</span></div>" +
        "<div class='bar'><span style='width:" + s.weight + "%'></span></div>" +
        "<div class='muted small'>💡 " + esc(s.tip) + "</div></div>";
    }).join("");

    var surfaces = a.surfaces.map(function (s) {
      return "<div class='card surface-card'><h3>" + esc(s.name) + "</h3><p>" + esc(s.how) + "</p></div>";
    }).join("");

    var changes = a.changes.map(function (c) {
      return "<div class='timeline-item'><span class='badge'>" + esc(c.year) + "</span><h3 style='margin-top:6px'>" + esc(c.title) + "</h3><p class='muted small'>" + esc(c.detail) + "</p></div>";
    }).join("");

    var myths = a.myths.map(function (m) {
      return "<div class='myth'><div class='m'>❌ " + esc(m.myth) + "</div><div class='t'>✅ " + esc(m.truth) + "</div></div>";
    }).join("");

    var formula = a.formula.map(function (f) {
      return "<div class='card'><span class='badge'>Step " + f.step + "</span><h3 style='margin-top:6px'>" + esc(f.name) + "</h3><p>" + esc(f.how) + "</p></div>";
    }).join("");

    var metrics = a.keyMetrics.map(function (m) {
      return "<div class='card'><h3>" + esc(m.metric) + "</h3><p>" + esc(m.why) + "</p></div>";
    }).join("");

    var sources = a.sources.map(function (s) {
      return "<li><a href='" + esc(s.url) + "' target='_blank' rel='noopener'>" + esc(s.label) + "</a></li>";
    }).join("");

    return "<div class='hero' style='padding:26px'><h1>🧠 The Algorithm Bible</h1><p class='lead'>" + esc(a.intro) + "</p></div>" +
      "<div class='section-head'><h2>📊 Ranking signals (by impact on reach)</h2></div>" +
      "<div class='card'>" + signals + "</div>" +
      "<div class='section-head'><h2>🗂️ How each surface ranks</h2></div>" +
      "<div class='grid cols-2'>" + surfaces + "</div>" +
      "<div class='section-head'><h2>🆕 What changed (2024–2025)</h2></div>" +
      "<div class='card'><div class='timeline'>" + changes + "</div></div>" +
      "<div class='section-head'><h2>🧨 Myths, debunked</h2></div>" +
      "<div class='grid cols-2'>" + myths + "</div>" +
      "<div class='section-head'><h2>🏗️ The winning formula</h2></div>" +
      "<div class='grid cols-4'>" + formula + "</div>" +
      "<div class='section-head'><h2>📈 Metrics that matter</h2></div>" +
      "<div class='grid cols-3'>" + metrics + "</div>" +
      "<div class='section-head'><h2>🔗 Sources</h2></div>" +
      "<div class='card'><ul>" + sources + "</ul></div>";
  }

  /* ---------- times ---------- */
  function renderTimes(v) {
    v.innerHTML = "<div class='loading'><span class='spinner'></span> Loading the posting schedule…</div>";
    api("/api/knowledge/best-times").then(function (b) { v.innerHTML = timesHtml(b); }).catch(function (err) { v.innerHTML = errorHtml(err); });
  }

  function fmtLabel(k) {
    return { reel: "Reels", carousel: "Carousels", story: "Stories", single: "Photo posts", live: "Lives" }[k] || k;
  }

  function heatmapHtml(b) {
    var rows = [];
    var header = ["<div class='hm-label'></div>"];
    b.dayLabels.forEach(function (d) { header.push("<div class='hm-label'>" + esc(d) + "</div>"); });
    rows.push(header.join(""));
    for (var h = 0; h < 24; h++) {
      var row = ["<div class='hm-label'>" + esc(b.hourLabels[h]) + "</div>"];
      for (var d = 0; d < 7; d++) {
        var val = b.heatmap[h][d];
        row.push("<div class='hm-cell' style='background:" + heatColor(val) + "' title='" + esc(b.dayLabels[d]) + " " + esc(b.hourLabels[h]) + " — " + val + "/100'>" + val + "</div>");
      }
      rows.push(row.join(""));
    }
    return "<div class='heatmap' style='grid-template-columns:56px repeat(7,1fr)'>" + rows.join("") + "</div>";
  }

  function legendHtml() {
    var sw = [];
    for (var i = 0; i <= 5; i++) sw.push("<div class='sw' style='background:" + heatColor(i * 20) + "'></div>");
    return "<div class='legend'><span>Low</span>" + sw.join("") + "<span>High activity</span></div>";
  }

  function timesHtml(b) {
    var slots = b.bestSlots.map(function (s) {
      return "<div class='card'><div style='display:flex;justify-content:space-between;align-items:center;gap:8px'><h3>" + esc(s.label) + "</h3><span class='badge'>" + s.score + "/100</span></div>" +
        "<div class='meta'>" + esc(s.window) + "</div><p>" + esc(s.why) + "</p></div>";
    }).join("");

    var formats = Object.keys(b.byFormat).map(function (k) {
      var f = b.byFormat[k];
      return "<div class='card surface-card'><h3>" + esc(fmtLabel(k)) + "</h3>" +
        "<div class='small' style='margin:6px 0'><strong>Best:</strong> " + esc(f.best) + " · <strong>Second:</strong> " + esc(f.second) + "</div>" +
        "<p>" + esc(f.note) + "</p></div>";
    }).join("");

    var days = b.dayNotes.map(function (d) {
      return "<div class='card'><h3>" + esc(d.day) + "</h3><p>" + esc(d.note) + "</p></div>";
    }).join("");

    return "<div class='hero' style='padding:26px'><h1>⏰ Best times to post (India)</h1>" +
      "<p class='lead'>Aggregated best posting windows for an " + esc(b.timezone) + " audience. Hover any cell for its score.</p></div>" +
      "<div class='section-head'><h2>🕐 Weekly heatmap</h2></div>" +
      "<div class='card'><div class='heatmap-wrap'>" + heatmapHtml(b) + "</div>" + legendHtml() + "</div>" +
      "<div class='section-head'><h2>🏆 Best slots</h2></div>" +
      "<div class='grid cols-2'>" + slots + "</div>" +
      "<div class='section-head'><h2>🎬 By content format</h2></div>" +
      "<div class='grid cols-2'>" + formats + "</div>" +
      "<div class='section-head'><h2>📅 Day-by-day</h2></div>" +
      "<div class='grid cols-4'>" + days + "</div>" +
      "<div class='note' style='margin-top:20px'>💡 " + esc(b.tip) + "</div>";
  }

  /* ---------- calendar ---------- */
  function renderCalendar(v) {
    v.innerHTML = "<div class='loading'><span class='spinner'></span> Loading the calendar…</div>";
    api("/api/calendar").then(function (c) { v.innerHTML = calendarHtml(c); }).catch(function (err) { v.innerHTML = errorHtml(err); });
  }

  function calendarHtml(c) {
    var months = c.months.map(function (m) {
      var nut = m.nutrition.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
      var life = m.lifestyle.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
      return "<div class='card'>" +
        "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px'><h3>" + esc(m.month) + "</h3><span class='badge niche-lifestyle'>" + esc(m.season) + "</span></div>" +
        "<div class='meta'>" + esc(m.events) + "</div>" +
        "<p class='small' style='margin:8px 0 4px'><strong>🥗 Nutrition:</strong></p><ul class='small muted'>" + nut + "</ul>" +
        "<p class='small' style='margin:8px 0 4px'><strong>🌿 Lifestyle:</strong></p><ul class='small muted'>" + life + "</ul>" +
        "</div>";
    }).join("");
    return "<div class='hero' style='padding:26px'><h1>📅 Seasonal & festival calendar</h1><p class='lead'>" + esc(c.intro) + "</p></div>" +
      "<div class='grid cols-2'>" + months + "</div>" +
      "<div class='note' style='margin-top:20px'>💡 " + esc(c.tip) + "</div>";
  }

  /* ---------- hubs (nutrition / lifestyle) ---------- */
  function renderNutrition(v) { renderHub(v, "nutrition"); }
  function renderLifestyle(v) { renderHub(v, "lifestyle"); }

  function renderHub(v, niche) {
    v.innerHTML = "<div class='loading'><span class='spinner'></span> Loading…</div>";
    var endpoint = niche === "lifestyle" ? "/api/knowledge/lifestyle" : "/api/knowledge/nutrition";
    api(endpoint).then(function (m) { v.innerHTML = hubHtml(m); }).catch(function (err) { v.innerHTML = errorHtml(err); });
  }

  function hubHtml(m) {
    var pillars = m.pillars.map(function (p) {
      return "<div class='pillar'><div class='p-head'><span class='p-emoji'>" + esc(p.emoji) + "</span>" +
        "<div><h3>" + esc(p.title) + "</h3><span class='p-goal'>" + esc(p.goal) + "</span></div></div>" +
        "<p class='muted small'>" + esc(p.why) + "</p>" +
        "<ul>" + p.examples.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>";
    }).join("");

    var trends = m.trendingTopics.map(function (t) {
      return "<div class='card clickable' data-topic='" + esc(t.topic) + "'>" +
        "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px'><h3>" + esc(t.topic) + "</h3><span class='badge hot'>" + esc(t.urgency) + "</span></div>" +
        "<p>" + esc(t.why) + "</p>" +
        "<p class='small' style='margin-top:8px'><strong>Angle:</strong> " + esc(t.angle) + "</p>" +
        "<div class='idea-tags' style='margin-top:8px'>" + t.tags.map(function (g) { return "<span>#" + esc(g) + "</span>"; }).join(" ") + "</div>" +
        "</div>";
    }).join("");

    var mix = m.contentMix.map(function (r) {
      return "<div class='mix-row'><span class='mix-label'>" + esc(r.type) + "</span>" +
        "<div class='bar'><span style='width:" + r.share + "%'></span></div>" +
        "<span class='mix-pct'>" + r.share + "%</span></div>";
    }).join("");

    var hooks = m.hooks.map(function (h) { return "<div class='hook-item'><span class='hnum'>›</span><span>" + esc(h) + "</span></div>"; }).join("");
    var ctas = m.ctas.map(function (c) { return "<div class='hook-item'><span class='hnum'>›</span><span>" + esc(c) + "</span></div>"; }).join("");

    var title = m.niche === "lifestyle" ? "🌿 Lifestyle Hub" : "🥗 Nutrition Hub";
    return "<div class='hero' style='padding:26px'><h1>" + title + "</h1><p class='lead'>" + esc(m.positioning) + "</p></div>" +
      "<div class='section-head'><h2>📚 Content pillars</h2></div><div class='grid cols-2'>" + pillars + "</div>" +
      "<div class='section-head'><h2>🔥 Trending right now</h2></div><div class='grid cols-3'>" + trends + "</div>" +
      "<div class='section-head'><h2>⚖️ Recommended content mix</h2></div><div class='card'>" + mix + "</div>" +
      "<div class='section-head'><h2>🎣 Hook formulas</h2></div>" +
      "<div class='grid cols-2'><div class='card'>" + hooks + "</div><div class='card'><h3>Call-to-actions</h3>" + ctas + "</div></div>";
  }

  /* ---------- engagement ---------- */
  function renderEngagement(v) {
    v.innerHTML = "<div class='loading'><span class='spinner'></span> Loading the engagement playbook…</div>";
    api("/api/engagement").then(function (e) { v.innerHTML = engagementHtml(e); }).catch(function (err) { v.innerHTML = errorHtml(err); });
  }

  function engagementHtml(e) {
    var cats = e.categories.map(function (c) {
      var items = c.tips.map(function (tip) {
        return "<div class='myth'><div class='m'>" + esc(tip.title) + "</div>" +
          "<div class='t'>" + esc(tip.detail) + "</div>" +
          "<div class='small' style='color:var(--accent);margin-top:6px'>→ " + esc(tip.action) + "</div></div>";
      }).join("");
      return "<div class='card'><h3>" + esc(c.icon + " " + c.title) + "</h3>" + items + "</div>";
    }).join("");

    var firstHour = e.firstHour.map(function (f) {
      return "<div class='check-item' style='cursor:default'><span>⏱️</span><span class='ci-text'>" + esc(f) + "</span></div>";
    }).join("");

    return "<div class='hero' style='padding:26px'><h1>💬 Engagement playbook</h1><p class='lead'>" + esc(e.intro) + "</p></div>" +
      "<div class='grid cols-2'>" + cats + "</div>" +
      "<div class='section-head'><h2>⏱️ The first-hour playbook</h2></div>" +
      "<div class='card'>" + firstHour + "</div>";
  }

  /* ---------- playbook ---------- */
  function renderPlaybook(v) {
    v.innerHTML = "<div class='loading'><span class='spinner'></span> Loading the playbook…</div>";
    api("/api/knowledge/tips").then(function (t) { state.checklist = t.checklist; v.innerHTML = playbookHtml(t); }).catch(function (err) { v.innerHTML = errorHtml(err); });
  }

  function loadChecks() {
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem("tt_checks") || "{}"); } catch (e) {}
    return (state.checklist || []).map(function (text, i) { return { text: text, done: !!saved[i] }; });
  }

  function playbookHtml(t) {
    var cats = t.categories.map(function (c) {
      var items = c.tips.map(function (tip) {
        return "<div class='myth'><div class='m'>" + esc(tip.title) + "</div>" +
          "<div class='t'>" + esc(tip.detail) + "</div>" +
          "<div class='small' style='color:var(--accent);margin-top:6px'>→ " + esc(tip.action) + "</div></div>";
      }).join("");
      return "<div class='card'><h3>" + esc(c.icon + " " + c.title) + "</h3>" + items + "</div>";
    }).join("");

    var checks = loadChecks().map(function (c, i) {
      return "<label class='check-item" + (c.done ? " done" : "") + "' data-checkidx='" + i + "'>" +
        "<input type='checkbox' " + (c.done ? "checked" : "") + "><span class='ci-text'>" + esc(c.text) + "</span></label>";
    }).join("");

    var hacks = t.growthHacks.map(function (g) {
      return "<div class='card'><h3>" + esc(g.title) + "</h3><p>" + esc(g.detail) + "</p></div>";
    }).join("");

    return "<div class='hero' style='padding:26px'><h1>📘 The Growth Playbook</h1><p class='lead'>" + esc(t.intro) + "</p></div>" +
      "<div class='section-head'><h2>🧰 Tips, mapped to the algorithm</h2></div><div class='grid cols-2'>" + cats + "</div>" +
      "<div class='section-head'><h2>✅ Profile optimisation checklist</h2></div><div class='card'>" + checks + "</div>" +
      "<div class='section-head'><h2>🚀 Growth hacks</h2></div><div class='grid cols-3'>" + hacks + "</div>";
  }

  function toggleCheck(el) {
    el.classList.toggle("done");
    var cb = el.querySelector("input");
    var idx = parseInt(el.getAttribute("data-checkidx"), 10);
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem("tt_checks") || "{}"); } catch (e) {}
    saved[idx] = cb.checked;
    localStorage.setItem("tt_checks", JSON.stringify(saved));
  }

  /* ---------- global events ---------- */
  function handleAction(a) {
    if (a === "hero-search") explore(qs("#heroSearch") ? qs("#heroSearch").value : "");
    else if (a === "explorer-search") runExplorer();
    else if (a === "studio-generate") runStudio();
    else if (a === "studio-random") { if (qs("#studioTopic")) qs("#studioTopic").value = ""; state.studioTopic = ""; runStudio(); }
    else if (a === "explorer-to-studio") { state.studioTopic = state.explorerTopic; navigate("studio"); }
    else if (a === "bank-generate") runBank();
  }

  function globalClick(e) {
    var t = e.target;
    var viewEl = t.closest("[data-view]");
    if (viewEl) { navigate(viewEl.getAttribute("data-view")); return; }
    var nicheEl = t.closest("[data-niche]");
    if (nicheEl) { setNiche(nicheEl.getAttribute("data-niche")); return; }
    var topicEl = t.closest("[data-topic]");
    if (topicEl) { explore(topicEl.getAttribute("data-topic")); return; }
    var fmtEl = t.closest("[data-format]");
    if (fmtEl) { state.studioFormat = fmtEl.getAttribute("data-format"); refreshFormatChips(); return; }
    var bfEl = t.closest("[data-bankformat]");
    if (bfEl) { state.bankFormat = bfEl.getAttribute("data-bankformat"); refreshBankFormatChips(); return; }
    var winEl = t.closest("[data-window]");
    if (winEl) { state.radarWindow = winEl.getAttribute("data-window"); refreshRadarTabs(); return; }
    var actionEl = t.closest("[data-action]");
    if (actionEl) { handleAction(actionEl.getAttribute("data-action")); return; }
    var saveEl = t.closest("[data-saveidx]");
    if (saveEl) { saveIdea(parseInt(saveEl.getAttribute("data-saveidx"), 10)); return; }
    var delEl = t.closest("[data-del]");
    if (delEl) { deleteSaved(delEl.getAttribute("data-del")); return; }
    var copyEl = t.closest("[data-copy]");
    if (copyEl) { doCopy(copyEl.getAttribute("data-copy")); return; }
    var copyIdxEl = t.closest("[data-copyidx]");
    if (copyIdxEl) {
      var idea = state.lastIdeas[parseInt(copyIdxEl.getAttribute("data-copyidx"), 10)];
      if (idea) doCopy(idea.caption);
      return;
    }
    var checkEl = t.closest("[data-checkidx]");
    if (checkEl) { toggleCheck(checkEl); return; }
  }

  function globalKey(e) {
    if (e.key !== "Enter") return;
    if (e.target.id === "heroSearch") { e.preventDefault(); explore(e.target.value); }
    else if (e.target.id === "explorerSearch") { e.preventDefault(); runExplorer(); }
    else if (e.target.id === "studioTopic") { e.preventDefault(); runStudio(); }
    else if (e.target.id === "bankTopic") { e.preventDefault(); runBank(); }
  }

  /* ---------- init ---------- */
  function init() {
    qsa("[data-niche]").forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-niche") === state.niche); });
    document.addEventListener("click", globalClick);
    document.addEventListener("keydown", globalKey);
    api("/api/health").then(function () { setLive(true); }).catch(function () { setLive(false); });
    renderView();
  }

  init();
})();
