// Content-idea generator: hooks + structure + caption + hashtags + best time
const nutrition = require('../data/nutrition');
const lifestyle = require('../data/lifestyle');
const hashtags = require('../data/hashtags');
const bestTimes = require('../data/best-times');
const { getSubtopics } = require('./subtopics');
const { getFreshTopics } = require('./radar');
const CONCEPTS = require('../data/concepts');

const FORMATS = [
  { id: 'reel', label: 'Reel', emoji: '🎬', best: bestTimes.byFormat.reel.best, signal: 'Watch time + sends', why: 'Reels are the reach engine. A strong hook, fast cuts and a share trigger earn maximum non-follower reach.' },
  { id: 'carousel', label: 'Carousel', emoji: '🖼️', best: bestTimes.byFormat.carousel.best, signal: 'Saves + re-shares', why: 'Carousels are save magnets. Educational swipeable guides power Explore and long-tail growth.' },
  { id: 'story', label: 'Story', emoji: '⚡', best: bestTimes.byFormat.story.best, signal: 'Interaction history', why: 'Stories keep you top-of-feed and drive DMs — the relationship signal that re-ranks you.' },
  { id: 'single', label: 'Photo post', emoji: '📸', best: bestTimes.byFormat.single.best, signal: 'Engagement + SEO', why: 'A strong image + keyword-rich caption still works for search and shareable quotes.' }
];

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function tagsFor(topic, niche) {
  const bank = hashtags[niche] || hashtags.nutrition;
  const topicTag = String(topic).replace(/[^a-z0-9]/gi, '').toLowerCase();
  const out = [];
  if (topicTag) out.push(topicTag);
  const all = [].concat(bank.niche.slice(0, 3), bank.broad.slice(0, 2), bank.trend.slice(0, 4), bank.india.slice(0, 3));
  for (const t of all) if (out.indexOf(t) === -1 && out.length < 15) out.push(t);
  return out;
}

function makeIdea(topic, mod, format, concept) {
  const cta = pick(mod.ctas);
  const pillar = pick(mod.pillars);
  const hook = concept.hook.split('{topic}').join(topic);
  const tags = tagsFor(topic, mod.niche);
  const caption = [
    hook,
    topic + ' — ' + pillar.goal + '.',
    'Save this, and send it to someone who needs to hear it.',
    cta,
    '.', '.', '.',
    tags.map(function (t) { return '#' + t; }).join(' ')
  ].join('\n');
  return {
    format: format.label,
    emoji: format.emoji,
    hook: hook,
    topic: topic,
    concept: concept.name,
    trigger: concept.trigger,
    whyHot: concept.why,
    pillar: pillar.title,
    goal: pillar.goal,
    structure: ['Hook (0–3s)', 'Deliver the promise', 'Proof / example', cta],
    caption: caption,
    hashtags: tags,
    bestTime: format.best,
    signal: format.signal,
    whyItWorks: format.why
  };
}

async function getIdeas(opts) {
  opts = opts || {};
  const topic = String(opts.topic || opts.q || '').trim();
  const niche = opts.niche === 'lifestyle' ? 'lifestyle' : 'nutrition';
  const mod = niche === 'lifestyle' ? lifestyle : nutrition;

  let topics = [];
  let source = 'curated';
  if (topic) {
    topics.push(topic);
    topics = topics.concat(getSubtopics(topic).subtopics.slice(0, 6));
    source = 'topic';
  } else {
    try {
      const fresh = await getFreshTopics();
      if (fresh && fresh.length) { topics = fresh; source = 'live'; }
    } catch (e) { /* fall back */ }
    if (!topics.length) topics = mod.trendingTopics.map(function (t) { return t.topic; });
  }

  let formats = FORMATS;
  if (opts.format) { formats = FORMATS.filter(function (f) { return f.id === opts.format; }); }
  if (formats.length === 0) { formats = FORMATS; }

  const offset = Math.floor(Math.random() * CONCEPTS.length);
  const ideas = [];
  for (let i = 0; i < 8; i++) {
    ideas.push(makeIdea(topics[i % topics.length], mod, formats[i % formats.length], CONCEPTS[(i + offset) % CONCEPTS.length]));
  }
  return { niche: niche, generatedAt: new Date().toISOString(), source: source, ideas: ideas };
}

module.exports = { getIdeas };
