// Time-horizon trend radar + momentum ("look ahead") engine.
// Compares today vs week vs month across Reddit + Hacker News + Google News.
const { NUTRITION_SUBS, LIFESTYLE_SUBS, redditTop, hnStories, newsFeed, mastodonTag } = require('./sources');
const VOCAB = require('./vocab');
const nutrition = require('../data/nutrition');
const lifestyle = require('../data/lifestyle');

const ALL_SUBS = NUTRITION_SUBS.concat(LIFESTYLE_SUBS);

const MASTODON_TAGS = ['nutrition', 'health', 'wellness', 'fitness', 'guthealth', 'protein', 'pcos', 'mindfulness', 'selfcare', 'weightloss', 'diabetes', 'yoga', 'food'];

function mastodonScan(tally, windowKey, weightFn) {
  return Promise.all(MASTODON_TAGS.map(function (tag) {
    return mastodonTag(tag, 20).then(function (posts) { scan(posts, tally, windowKey, weightFn, 'mastodon'); return posts.length; }).catch(function () { return 0; });
  })).then(function (counts) { return counts.reduce(function (a, b) { return a + b; }, 0); });
}

function classify(m, w, t) {
  if (m === 0 && w === 0 && t > 0) return { label: '⚡ New today', key: 'new' };
  if (m === 0 && w > 0) return { label: '🌱 Emerging', key: 'emerging' };
  var growth = w / m;
  if (growth >= 1.5) return { label: '📈 Rising', key: 'rising' };
  if (growth >= 0.7) return { label: '🏔 Peaking', key: 'peaking' };
  return { label: '📉 Settling', key: 'settling' };
}

function why(m, w, t) {
  if (m === 0 && w > 0) return 'Broke out this week — not on last month radar.';
  if (m === 0 && w === 0 && t > 0) return 'Surfaced in the last 24 hours.';
  var growth = Math.round((w / m) * 10) / 10;
  if (growth >= 1.5) return '~' + growth + 'x week-over-month momentum — early signal.';
  if (growth >= 1.0) return 'Growing ' + growth + 'x vs last month.';
  return 'Stable / maturing — ride while relevant.';
}

function boom(e) { return (e.t + e.w * 2) / Math.sqrt(e.m + 1); }

function card(e, key) {
  return { topic: e.topic, tag: e.tag, niche: e.niche, score: Math.round(e[key] * 10) / 10, momentum: classify(e.m, e.w, e.t).label, why: why(e.m, e.w, e.t) };
}

function scan(items, tally, windowKey, weightFn, source) {
  items.forEach(function (it) {
    var lower = (it.title || '').toLowerCase();
    for (var i = 0; i < VOCAB.length; i++) {
      var k = VOCAB[i];
      if (lower.indexOf(k.kw) !== -1) {
        var e = tally[k.topic];
        if (!e) { e = tally[k.topic] = { topic: k.topic, t: 0, w: 0, m: 0, tag: k.tag, niche: k.niche, sources: {} }; }
        e[windowKey] += weightFn(it);
        e.sources[source] = (e.sources[source] || 0) + 1;
      }
    }
  });
}

function curatedFallback() {
  const out = [];
  nutrition.trendingTopics.slice(0, 7).forEach(function (t, i) { out.push({ topic: t.topic, tag: (t.tags && t.tags[0]) || '', niche: 'nutrition', t: 0, w: 100 - i * 8, m: 60, why: t.why }); });
  lifestyle.trendingTopics.slice(0, 4).forEach(function (t, i) { out.push({ topic: t.topic, tag: (t.tags && t.tags[0]) || '', niche: 'lifestyle', t: 0, w: 80 - i * 8, m: 50, why: t.why }); });
  return out;
}

let _cache = null;
let _cacheAt = 0;
const CACHE_TTL = 5 * 60 * 1000;

async function getRadar() {
  const now = Date.now();
  if (_cache && (now - _cacheAt) < CACHE_TTL) return _cache;
  const tally = {};
  const status = {};

  const rw = function (it) { return Math.min(30, (it.ups || 0) / 20) + 3; };
  const hw = function (it) { return Math.min(15, (it.points || 0) / 10) + 2; };
  const nw = function () { return 2; };
  const mw = function (it) { return Math.min(20, ((it.likes || 0) + (it.boosts || 0)) / 10) + 2; };

  await Promise.all([
    redditTop(ALL_SUBS, 'day', 20).then(function (r) { status.reddit = (status.reddit || 0) + r.length; scan(r, tally, 't', rw, 'reddit'); }).catch(function () {}),
    hnStories(1, 100).then(function (h) { status.hackernews = (status.hackernews || 0) + h.length; scan(h, tally, 't', hw, 'hackernews'); }).catch(function () {}),
    newsFeed('nutrition health wellness', 40).then(function (n) { status.news = (status.news || 0) + n.length; scan(n, tally, 't', nw, 'news'); }).catch(function () {}),
    mastodonScan(tally, 't', mw).then(function (n) { status.mastodon = (status.mastodon || 0) + n; }).catch(function () {}),
    redditTop(ALL_SUBS, 'week', 20).then(function (r) { status.reddit = (status.reddit || 0) + r.length; scan(r, tally, 'w', rw, 'reddit'); }).catch(function () {}),
    hnStories(7, 100).then(function (h) { status.hackernews = (status.hackernews || 0) + h.length; scan(h, tally, 'w', hw, 'hackernews'); }).catch(function () {}),
    redditTop(ALL_SUBS, 'month', 20).then(function (r) { status.reddit = (status.reddit || 0) + r.length; scan(r, tally, 'm', rw, 'reddit'); }).catch(function () {}),
    hnStories(30, 100).then(function (h) { status.hackernews = (status.hackernews || 0) + h.length; scan(h, tally, 'm', hw, 'hackernews'); }).catch(function () {})
  ]);

  let entries = Object.keys(tally).map(function (k) { return tally[k]; });
  if (entries.length === 0) { entries = curatedFallback(); }

  const byT = entries.filter(function (e) { return e.t > 0; }).sort(function (a, b) { return b.t - a.t; }).slice(0, 12).map(function (e) { return card(e, 't'); });
  const byW = entries.filter(function (e) { return e.w > 0; }).sort(function (a, b) { return b.w - a.w; }).slice(0, 12).map(function (e) { return card(e, 'w'); });
  const byM = entries.filter(function (e) { return e.m > 0; }).sort(function (a, b) { return b.m - a.m; }).slice(0, 12).map(function (e) { return card(e, 'm'); });

  const emerging = entries.filter(function (e) { return (e.w > 0 || e.t > 0); })
    .sort(function (a, b) { return boom(b) - boom(a); })
    .slice(0, 10)
    .map(function (e) { return card(e, 'w'); });

  // If a window is empty (e.g. no "today" signal yet), fall back to week list so the tab is never blank
  function fill(list, alt) { return list.length ? list : alt.slice(0, 12); }

  const out = {
    generatedAt: new Date().toISOString(),
    windows: {
      today: fill(byT, byW),
      week: fill(byW, byM.length ? byM : byT),
      month: fill(byM, byW)
    },
    emerging: emerging.length ? emerging : fill(byW, []),
    sources: [
      { id: 'reddit', label: 'Reddit (social)', ok: (status.reddit || 0) > 0, count: status.reddit || 0 },
      { id: 'hackernews', label: 'Hacker News (professional/startup)', ok: (status.hackernews || 0) > 0, count: status.hackernews || 0 },
      { id: 'mastodon', label: 'Mastodon (social)', ok: (status.mastodon || 0) > 0, count: status.mastodon || 0 },
      { id: 'news', label: 'Google News (India)', ok: (status.news || 0) > 0, count: status.news || 0 }
    ],
    note: 'Momentum compares this week vs last month. Topics with high week-over-month growth are flagged as early opportunities — cross-post them to Reels before they saturate.'
  };

  _cache = out;
  _cacheAt = Date.now();
  return out;
}

async function getFreshTopics() {
  const r = await getRadar();
  const seen = {};
  const topics = [];
  (r.emerging || []).forEach(function (t) { if (!seen[t.topic]) { seen[t.topic] = 1; topics.push(t.topic); } });
  ((r.windows && r.windows.today) || []).forEach(function (t) { if (!seen[t.topic]) { seen[t.topic] = 1; topics.push(t.topic); } });
  return topics.slice(0, 14);
}

module.exports = { getRadar, getFreshTopics, classify, why };
