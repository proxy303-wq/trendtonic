// Per-topic hashtag deep-dive: categorized tags + recommended set + guidance
const hashtags = require('../data/hashtags');
const VOCAB = require('./vocab');
const { guessNiche } = require('./subtopics');

function buildTagDive(topic, niche) {
  const n = niche || guessNiche(topic);
  const bank = hashtags[n] || hashtags.nutrition;
  const topicTag = String(topic).replace(/[^a-z0-9]/gi, '').toLowerCase();

  const lower = String(topic).toLowerCase();
  const related = [];
  VOCAB.forEach(function (v) {
    if (v.niche === n && (lower.indexOf(v.kw) !== -1 || v.kw.indexOf(lower.split(' ')[0]) !== -1)) {
      if (related.indexOf(v.tag) === -1) related.push(v.tag);
    }
  });

  const groups = [
    { id: 'topic', label: 'Your topic tag', tags: topicTag ? [topicTag] : [] },
    { id: 'related', label: 'Related trend tags', tags: related.slice(0, 6) },
    { id: 'broad', label: 'Broad reach', tags: bank.broad.slice(0, 6) },
    { id: 'niche', label: 'Niche / authority', tags: bank.niche.slice(0, 6) },
    { id: 'trend', label: 'Trending now', tags: bank.trend.slice(0, 8) },
    { id: 'india', label: 'India / local', tags: bank.india.slice(0, 5) },
    { id: 'seasonal', label: 'Seasonal / festive', tags: (bank.seasonal || []).slice(0, 5) },
    { id: 'audience', label: 'Audience', tags: (bank.audience || []).slice(0, 5) },
    { id: 'goal', label: 'Goal / intent', tags: (bank.goal || []).slice(0, 5) },
    { id: 'growth', label: 'Growth / discovery', tags: ((hashtags.general || {}).growth || []).slice(0, 5) }
  ].filter(function (g) { return g.tags.length > 0; });

  const recommendedSet = [];
  const take = function (arr, k) { (arr || []).slice(0, k).forEach(function (t) { if (recommendedSet.indexOf(t) === -1 && recommendedSet.length < 18) recommendedSet.push(t); }); };
  if (topicTag) recommendedSet.push(topicTag);
  take(bank.broad, 4); take(bank.niche, 5); take(related, 4); take(bank.india, 3); take(bank.trend, 3);

  return {
    topic: topic,
    niche: n,
    topicTag: topicTag ? '#' + topicTag : '',
    groups: groups,
    recommendedSet: recommendedSet,
    guidance: [
      'Use 8–15 total — never 30 (spammy sets look bot-like).',
      'Mix: 3–4 broad + 4–5 niche + 2–3 local/trending + your topic tag.',
      'Put 2–3 keywords in the caption text too — Instagram Search reads captions.',
      'Rotate trending tags daily; keep niche tags stable.',
      'Refresh your set every 2–3 weeks.'
    ]
  };
}

module.exports = { buildTagDive };
