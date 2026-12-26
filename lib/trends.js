// Live trend aggregation + momentum: Reddit + Hacker News + Google News + Wikipedia
const { redditSearch, hnSearch, mastodonTag, newsFeed, wikiSummary } = require('./sources');
const hashtags = require('../data/hashtags');
const nutrition = require('../data/nutrition');
const lifestyle = require('../data/lifestyle');
const { getSubtopics } = require('./subtopics');
const { classify, why } = require('./radar');
const { buildTagDive } = require('./tagDive');

function buildHashtags(topic, niche) {
  const bank = hashtags[niche] || hashtags.nutrition;
  const topicTag = String(topic).replace(/[^a-z0-9]/gi, '').toLowerCase();
  const out = [];
  if (topicTag) out.push(topicTag);
  const all = [].concat(bank.trend.slice(0, 5), bank.niche.slice(0, 3), bank.broad.slice(0, 3), bank.india.slice(0, 2));
  for (const t of all) if (out.indexOf(t) === -1 && out.length < 16) out.push(t);
  return out.slice(0, 16);
}

function redditScore(posts) {
  return (posts || []).reduce(function (s, p) { return s + Math.min(20, (p.ups || 0) / 50); }, 0) + (posts || []).length * 2;
}

function computeScore(weekPosts, newsItems) {
  let score = 30;
  if (weekPosts && weekPosts.length) score += Math.min(40, redditScore(weekPosts));
  if (newsItems && newsItems.length) score += Math.min(30, newsItems.length * 4);
  return { score: Math.max(5, Math.min(100, Math.round(score))), label: (Math.max(5, Math.min(100, Math.round(score))) >= 70 ? 'High interest — ride this now' : (Math.max(5, Math.min(100, Math.round(score))) >= 45 ? 'Moderate — solid evergreen angle' : 'Low interest — low competition')) };
}

async function safe(fn) { try { return { ok: true, data: await fn() }; } catch (e) { return { ok: false, data: null }; } }

async function getTrends(topic) {
  const cleanTopic = String(topic || '').trim();
  const sub = getSubtopics(cleanTopic);
  const niche = sub.niche;
  const mod = niche === 'lifestyle' ? lifestyle : nutrition;

  const angles = mod.hooks.slice(0, 5).map(function (h, i) {
    return { hook: h.split('{X}').join(cleanTopic).split('{habit}').join(cleanTopic), pillar: mod.pillars[i % mod.pillars.length].title };
  });

  const tag = cleanTopic.toLowerCase().replace(/[^a-z0-9]/g, '');
  const [rWeek, rDay, rMonth, hn, masto, news, wiki] = await Promise.all([
    safe(function () { return redditSearch(cleanTopic, 'week', 8); }),
    safe(function () { return redditSearch(cleanTopic, 'day', 8); }),
    safe(function () { return redditSearch(cleanTopic, 'month', 8); }),
    safe(function () { return hnSearch(cleanTopic, 8); }),
    safe(function () { return mastodonTag(tag, 10); }),
    safe(function () { return newsFeed(cleanTopic, 8); }),
    safe(function () { return wikiSummary(cleanTopic); })
  ]);

  const weekPosts = rWeek.data || [];
  const dayPosts = rDay.data || [];
  const monthPosts = rMonth.data || [];
  const hnPosts = hn.data || [];
  const mastoPosts = masto.data || [];
  const newsItems = news.data || [];

  const mastoScore = mastoPosts.reduce(function (s, p) { return s + Math.min(20, ((p.likes || 0) + (p.boosts || 0)) / 10); }, 0) + mastoPosts.length * 2;
  const t = redditScore(dayPosts) + newsItems.length * 2 + hnPosts.length * 2 + mastoScore;
  const w = redditScore(weekPosts);
  const m = redditScore(monthPosts);
  const momentum = { label: classify(m, w, t).label, why: why(m, w, t), day: Math.round(t), week: Math.round(w), month: Math.round(m) };

  const result = {
    topic: cleanTopic,
    niche: niche,
    generatedAt: new Date().toISOString(),
    subtopics: sub.subtopics,
    related: sub.related,
    hashtags: buildHashtags(cleanTopic, niche),
    tagDive: buildTagDive(cleanTopic, niche),
    angles: angles,
    momentum: momentum,
    reddit: { fetched: rWeek.ok, posts: weekPosts, source: 'Reddit (top, last 7 days)' },
    hn: { fetched: hn.ok, posts: hnPosts.map(function (p) { return { title: p.title, points: p.points, url: p.url }; }), source: 'Hacker News (professional)' },
    mastodon: { fetched: masto.ok, posts: mastoPosts.slice(0, 6).map(function (p) { return { title: p.title, likes: p.likes, boosts: p.boosts, url: p.url }; }), source: 'Mastodon (social)' },
    news: { fetched: news.ok, items: newsItems, source: 'Google News (India)' },
    wiki: wiki.data || null,
    score: computeScore(weekPosts, newsItems),
    sources: [
      { id: 'reddit', label: 'Reddit', ok: rWeek.ok },
      { id: 'hackernews', label: 'Hacker News', ok: hn.ok },
      { id: 'mastodon', label: 'Mastodon', ok: masto.ok },
      { id: 'news', label: 'Google News', ok: news.ok },
      { id: 'wikipedia', label: 'Wikipedia', ok: !!wiki.data }
    ],
    disclaimer: 'Live signals aggregated from Reddit (social), Hacker News (professional/startup), Google News (mainstream) and Wikipedia. Instagram exposes no public trend API; Twitter/X and LinkedIn require API keys. These are the strongest keyless proxies for what is buzzing across platforms right now.'
  };
  return result;
}

module.exports = { getTrends };
