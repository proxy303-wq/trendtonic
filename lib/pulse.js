// Home "pulse": live buzz scan of Reddit + Google News for known trend keywords
const { fetchJson, fetchText } = require('./http');
const nutrition = require('../data/nutrition');
const lifestyle = require('../data/lifestyle');

const SUBREDDITS = ['nutrition', 'HealthyFood', 'IndianFood', 'Fitness', 'selfimprovement', 'simpleliving'];

const TREND_KEYWORDS = [
  { kw: 'fiber', topic: 'Fiber / gut health', tag: '#guthealth', niche: 'nutrition' },
  { kw: 'fibre', topic: 'Fiber / gut health', tag: '#guthealth', niche: 'nutrition' },
  { kw: 'gut', topic: 'Gut health', tag: '#guthealth', niche: 'nutrition' },
  { kw: 'protein', topic: 'High-protein eating', tag: '#highprotein', niche: 'nutrition' },
  { kw: 'bloat', topic: 'Bloating / digestion', tag: '#bloating', niche: 'nutrition' },
  { kw: 'pcos', topic: 'PCOS nutrition', tag: '#pcos', niche: 'nutrition' },
  { kw: 'menopause', topic: 'Menopause / perimenopause', tag: '#menopause', niche: 'nutrition' },
  { kw: 'perimenopause', topic: 'Menopause / perimenopause', tag: '#menopause', niche: 'nutrition' },
  { kw: 'millet', topic: 'Millets', tag: '#millets', niche: 'nutrition' },
  { kw: 'ferment', topic: 'Fermented foods', tag: '#fermentedfoods', niche: 'nutrition' },
  { kw: 'glucose', topic: 'Blood sugar / metabolic health', tag: '#bloodsugar', niche: 'nutrition' },
  { kw: 'sugar', topic: 'Sugar / metabolic health', tag: '#bloodsugar', niche: 'nutrition' },
  { kw: 'diabetes', topic: 'Diabetes / metabolic health', tag: '#bloodsugar', niche: 'nutrition' },
  { kw: 'vegetarian', topic: 'Vegetarian high-protein', tag: '#vegetarian', niche: 'nutrition' },
  { kw: 'weight loss', topic: 'Weight loss', tag: '#weightloss', niche: 'nutrition' },
  { kw: 'diet', topic: 'Diet / nutrition', tag: '#nutrition', niche: 'nutrition' },
  { kw: 'vitamin', topic: 'Vitamins & supplements', tag: '#nutrition', niche: 'nutrition' },
  { kw: 'hydration', topic: 'Hydration', tag: '#hydration', niche: 'nutrition' },
  { kw: 'immunity', topic: 'Immunity', tag: '#immunity', niche: 'nutrition' },
  { kw: 'detox', topic: 'Detox / cleanses', tag: '#detox', niche: 'nutrition' },
  { kw: 'breakfast', topic: 'Breakfast ideas', tag: '#breakfast', niche: 'nutrition' },
  { kw: 'cholesterol', topic: 'Heart health / cholesterol', tag: '#hearthealth', niche: 'nutrition' },
  { kw: 'sleep', topic: 'Sleep / recovery', tag: '#sleep', niche: 'lifestyle' },
  { kw: 'routine', topic: 'Routines / habits', tag: '#morningroutine', niche: 'lifestyle' },
  { kw: 'mindful', topic: 'Mindfulness / slow living', tag: '#mindfulness', niche: 'lifestyle' },
  { kw: 'stress', topic: 'Stress / peace of mind', tag: '#stressrelief', niche: 'lifestyle' },
  { kw: 'walk', topic: 'Walking / movement', tag: '#desifitness', niche: 'lifestyle' },
  { kw: 'yoga', topic: 'Yoga / movement', tag: '#yoga', niche: 'lifestyle' },
  { kw: 'workout', topic: 'Workouts / fitness', tag: '#fitness', niche: 'lifestyle' },
  { kw: 'screen', topic: 'Digital detox', tag: '#digitaldetox', niche: 'lifestyle' },
  { kw: 'journal', topic: 'Journaling / gratitude', tag: '#journaling', niche: 'lifestyle' },
  { kw: 'self care', topic: 'Self-care', tag: '#selfcare', niche: 'lifestyle' },
  { kw: 'productivity', topic: 'Productivity / habits', tag: '#productivity', niche: 'lifestyle' },
  { kw: 'declutter', topic: 'Minimalism / declutter', tag: '#minimalism', niche: 'lifestyle' }
];

function cleanXml(s) {
  return String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&apos;/g, "'").trim();
}

function parseNewsXml(xml) {
  const items = [];
  const re = /<item>([\s\S]*?)<\/item>/g;
  let m;
  while ((m = re.exec(xml)) !== null) {
    const t = cleanXml((m[1].match(/<title>([\s\S]*?)<\/title>/) || [])[1]);
    if (t) items.push({ title: t, kind: 'news' });
  }
  return items;
}

async function redditHot() {
  const results = await Promise.all(SUBREDDITS.map(function (sub) {
    const url = 'https://www.reddit.com/r/' + sub + '/hot.json?limit=12&raw_json=1';
    return fetchJson(url, 6000).then(function (data) {
      return (data.data && data.data.children || []).map(function (c) { const d = c.data || {}; return { title: d.title, subreddit: sub, ups: d.ups || 0, url: 'https://www.reddit.com' + (d.permalink || '') }; });
    }).catch(function () { return []; });
  }));
  const all = [];
  results.forEach(function (r) { all.push.apply(all, r); });
  return all;
}

async function newsIndia() {
  const queries = ['nutrition', 'health wellness'];
  const results = await Promise.all(queries.map(function (q) {
    const url = 'https://news.google.com/rss/search?q=' + encodeURIComponent(q) + '&hl=en-IN&gl=IN&ceid=IN:en';
    return fetchText(url, 6000).then(parseNewsXml).catch(function () { return []; });
  }));
  const seen = {};
  const all = [];
  results.forEach(function (list) {
    list.forEach(function (n) { if (!seen[n.title]) { seen[n.title] = 1; all.push(n); } });
  });
  return all.slice(0, 16);
}

function curatedFallback() {
  const topics = [];
  nutrition.trendingTopics.slice(0, 6).forEach(function (t, i) { topics.push({ topic: t.topic, tag: (t.tags && t.tags[0]) || '', niche: 'nutrition', why: t.why, score: 100 - i * 8 }); });
  lifestyle.trendingTopics.slice(0, 3).forEach(function (t, i) { topics.push({ topic: t.topic, tag: (t.tags && t.tags[0]) || '', niche: 'lifestyle', why: t.why, score: 80 - i * 8 }); });
  return topics;
}

async function getPulse() {
  let live = false;
  const tally = {};
  let evidence = [];

  try {
    const posts = await redditHot();
    const news = await newsIndia();
    if (posts.length || news.length) live = true;
    posts.forEach(function (p) {
      const lower = (p.title || '').toLowerCase();
      TREND_KEYWORDS.forEach(function (k) { if (lower.indexOf(k.kw) !== -1) tally[k.topic] = (tally[k.topic] || 0) + Math.min(30, (p.ups || 0) / 20) + 3; });
    });
    news.forEach(function (n) {
      const lower = (n.title || '').toLowerCase();
      TREND_KEYWORDS.forEach(function (k) { if (lower.indexOf(k.kw) !== -1) tally[k.topic] = (tally[k.topic] || 0) + 2; });
    });
    evidence = posts.slice(0, 8).map(function (p) { return { title: p.title, subreddit: p.subreddit, ups: p.ups, url: p.url }; });
  } catch (e) { /* fallback below */ }

  let topics = TREND_KEYWORDS
    .map(function (k) { return { topic: k.topic, tag: k.tag, niche: k.niche, score: tally[k.topic] || 0 }; })
    .filter(function (t) { return t.score > 0; })
    .sort(function (a, b) { return b.score - a.score; })
    .slice(0, 8);

  if (topics.length === 0) { topics = curatedFallback(); live = false; }

  return {
    generatedAt: new Date().toISOString(),
    live: live,
    source: live ? 'Reddit + Google News India (live scan)' : 'Curated 2025 trend database (live sources unreachable)',
    topics: topics,
    evidence: evidence,
    note: 'Live buzz is computed by scanning real posts and headlines for known trend keywords. Scores reflect current chatter volume.'
  };
}

module.exports = { getPulse };
