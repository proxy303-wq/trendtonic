// Unified multi-source fetchers (all keyless): Reddit, Hacker News, Google News, Wikipedia
const { fetchJson, fetchText } = require('./http');

const NUTRITION_SUBS = ['nutrition', 'HealthyFood', 'IndianFood', 'EatCheapAndHealthy', 'loseit', 'intermittentfasting', 'MealPrepSunday', 'plantbaseddiet', 'Fitness'];
const LIFESTYLE_SUBS = ['selfimprovement', 'simpleliving', 'getdisciplined', 'productivity', 'Meditation', 'yoga', 'SkincareAddiction', 'DecidingToBeBetter', 'bodyweightfitness'];

function cleanXml(s) {
  return String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'").trim();
}

function parseNewsXml(xml) {
  const items = [];
  const re = /<item>([\s\S]*?)<\/item>/g;
  let m;
  while ((m = re.exec(xml)) !== null) {
    const block = m[1];
    const title = cleanXml((block.match(/<title>([\s\S]*?)<\/title>/) || [])[1]);
    const link = cleanXml((block.match(/<link>([\s\S]*?)<\/link>/) || [])[1]);
    const pubDate = cleanXml((block.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1]);
    if (title) items.push({ title: title, url: link, date: pubDate });
  }
  return items;
}

async function redditTop(subs, t, limit) {
  const results = await Promise.all(subs.map(function (sub) {
    const url = 'https://www.reddit.com/r/' + sub + '/top.json?t=' + t + '&limit=' + limit + '&raw_json=1';
    return fetchJson(url, 7000).then(function (data) {
      return (data.data && data.data.children || []).map(function (c) {
        const d = c.data || {};
        return { title: d.title, subreddit: sub, ups: d.ups || 0, url: 'https://www.reddit.com' + (d.permalink || ''), created: d.created_utc || 0, source: 'reddit' };
      });
    }).catch(function () { return []; });
  }));
  const all = [];
  results.forEach(function (r) { all.push.apply(all, r); });
  return all;
}

async function redditSearch(q, t, limit) {
  const url = 'https://www.reddit.com/search.json?q=' + encodeURIComponent(q) + '&sort=top&t=' + t + '&limit=' + limit + '&raw_json=1';
  const data = await fetchJson(url, 8000);
  return (data.data && data.data.children || []).map(function (c) {
    const d = c.data || {};
    return { title: d.title, subreddit: d.subreddit, ups: d.ups || 0, comments: d.num_comments || 0, url: 'https://www.reddit.com' + (d.permalink || ''), created: d.created_utc || 0, source: 'reddit' };
  });
}

function sinceTs(daysAgo) { return Math.floor(Date.now() / 1000) - daysAgo * 86400; }

function mapHnHit(h) {
  return { title: h.title, points: h.points || 0, url: h.url || ('https://news.ycombinator.com/item?id=' + h.objectID), created: h.created_at_i || 0, source: 'hackernews' };
}

async function hnFirebase(limit) {
  const ids = await fetchJson('https://hacker-news.firebaseio.com/v0/topstories.json', 12000);
  const top = (Array.isArray(ids) ? ids : []).slice(0, limit);
  const items = await Promise.all(top.map(function (id) {
    return fetchJson('https://hacker-news.firebaseio.com/v0/item/' + id + '.json', 12000).catch(function () { return null; });
  }));
  return items.filter(function (it) { return it && it.title; }).map(function (it) {
    return { title: it.title, points: it.score || 0, url: it.url || ('https://news.ycombinator.com/item?id=' + it.id), created: it.time || 0, source: 'hackernews' };
  });
}

async function hnStories(daysAgo, limit) {
  const url = 'https://hn.algolia.com/api/v1/search?tags=story&numericFilters=created_at_i%3E' + sinceTs(daysAgo) + '&hitsPerPage=' + limit;
  try {
    const data = await fetchJson(url, 12000);
    if (data && Array.isArray(data.hits) && data.hits.length) return data.hits.map(mapHnHit);
  } catch (e) { /* fall back to Firebase */ }
  return hnFirebase(Math.min(limit, 30));
}

async function newsFeed(query, limit) {
  const url = 'https://news.google.com/rss/search?q=' + encodeURIComponent(query) + '&hl=en-IN&gl=IN&ceid=IN:en';
  const xml = await fetchText(url, 8000);
  return parseNewsXml(xml).slice(0, limit);
}

async function wikiSummary(q) {
  try {
    const url = 'https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(q);
    const data = await fetchJson(url, 6000);
    if (data && data.title && data.extract) {
      return { title: data.title, extract: data.extract, url: data.content_urls && data.content_urls.desktop && data.content_urls.desktop.page };
    }
    return null;
  } catch (e) { return null; }
}

async function hnSearch(q, limit) {
  const url = 'https://hn.algolia.com/api/v1/search?query=' + encodeURIComponent(q) + '&tags=story&hitsPerPage=' + limit;
  try {
    const data = await fetchJson(url, 12000);
    if (data && Array.isArray(data.hits) && data.hits.length) return data.hits.map(mapHnHit);
  } catch (e) { /* fall back to Firebase */ }
  const top = await hnFirebase(30);
  const words = String(q).toLowerCase().split(/\s+/).filter(function (w) { return w.length > 3; });
  if (!words.length) return top;
  return top.filter(function (it) {
    const t = (it.title || '').toLowerCase();
    for (let i = 0; i < words.length; i++) { if (t.indexOf(words[i]) !== -1) return true; }
    return false;
  });
}

function stripHtml(s) {
  return String(s || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

async function mastodonTag(tag, limit) {
  const url = 'https://mastodon.social/api/v1/timelines/tag/' + encodeURIComponent(tag) + '?limit=' + limit;
  const data = await fetchJson(url, 8000);
  return (Array.isArray(data) ? data : []).map(function (s) {
    return { title: stripHtml(s.content), author: s.account ? s.account.acct : '', likes: s.favourites_count || 0, boosts: s.reblogs_count || 0, url: s.url || '', created: s.created_at ? Math.floor(new Date(s.created_at).getTime() / 1000) : 0, source: 'mastodon' };
  });
}

module.exports = { NUTRITION_SUBS, LIFESTYLE_SUBS, redditTop, redditSearch, hnStories, hnSearch, mastodonTag, newsFeed, wikiSummary, parseNewsXml, stripHtml };
