// Content Bank — massive "any permutation, any combination" generator.
// Cross-multiplies topics x audiences x goals x formats x hooks.
const nutrition = require('../data/nutrition');
const lifestyle = require('../data/lifestyle');
const hashtags = require('../data/hashtags');
const bestTimes = require('../data/best-times');
const VOCAB = require('./vocab');
const { getSubtopics } = require('./subtopics');
const { getFreshTopics } = require('./radar');
const CONCEPTS = require('../data/concepts');

const AUDIENCES = [
  { id: 'students', label: 'Students / hostel' },
  { id: 'working', label: 'Working professionals' },
  { id: 'moms', label: 'New & busy moms' },
  { id: 'women40', label: 'Women 40+ / perimenopause' },
  { id: 'men30', label: 'Men 30+' },
  { id: 'hormonal', label: 'PCOS / hormonal health' },
  { id: 'gym', label: 'Athletes / gym-goers' },
  { id: 'families', label: 'Families' },
  { id: 'seniors', label: 'Seniors / parents' },
  { id: 'budget', label: 'Budget-conscious' }
];

const NUTRITION_GOALS = ['weight loss', 'muscle gain', 'gut health', 'more energy', 'skin & hair', 'hormone balance', 'immunity', 'longevity'];
const LIFESTYLE_GOALS = ['calm & mindfulness', 'better sleep', 'productivity', 'self-care', 'digital balance', 'slow living'];

const FORMATS = [
  { id: 'reel', label: 'Reel', emoji: '🎬', best: bestTimes.byFormat.reel.best, signal: 'Watch time + sends' },
  { id: 'carousel', label: 'Carousel', emoji: '🖼️', best: bestTimes.byFormat.carousel.best, signal: 'Saves + re-shares' },
  { id: 'story', label: 'Story', emoji: '⚡', best: bestTimes.byFormat.story.best, signal: 'Interaction history' },
  { id: 'single', label: 'Photo', emoji: '📸', best: bestTimes.byFormat.single.best, signal: 'Engagement + SEO' },
  { id: 'live', label: 'Live', emoji: '🔴', best: bestTimes.byFormat.live.best, signal: 'Community + DMs' }
];

const HOOKS = [
  'The {audience} guide to {topic} that actually works',
  '{goal} starts with {topic} — here is why',
  'As a dietitian, this is the {topic} mistake I see most',
  '{topic} for {audience}: the simple version',
  'Stop doing {topic} wrong if you want {goal}',
  '3 {topic} habits that moved my clients toward {goal}',
  '{goal} without giving up {topic}',
  'The truth about {topic} nobody tells {audience}',
  'I fixed my {goal} by changing how I do {topic}',
  'What {audience} get wrong about {topic}'
];

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function cap(s) { return String(s || '').replace(/^./, function (c) { return c.toUpperCase(); }); }

function tagsFor(topic, niche, goal) {
  const bank = hashtags[niche] || hashtags.nutrition;
  const out = [];
  const topicTag = String(topic).replace(/[^a-z0-9]/gi, '').toLowerCase();
  if (topicTag) out.push(topicTag);
  const goalTag = String(goal || '').replace(/[^a-z0-9]/gi, '').toLowerCase();
  if (goalTag && out.indexOf(goalTag) === -1) out.push(goalTag);
  const all = [].concat(bank.niche.slice(0, 3), bank.broad.slice(0, 2), bank.trend.slice(0, 4), bank.india.slice(0, 3));
  for (const t of all) if (out.indexOf(t) === -1 && out.length < 15) out.push(t);
  return out;
}

function makeCard(topic, audience, goal, format, niche, concept) {
  const hook = concept.hook.split('{topic}').join(topic);
  const tags = tagsFor(topic, niche, goal);
  const caption = [
    hook + '.',
    'Here is the simple, no-BS way to think about ' + topic + ' for ' + audience.label.toLowerCase() + '.',
    'Save this, and send it to someone who needs it.',
    'Follow for evidence-based ' + (niche === 'lifestyle' ? 'wellness' : 'nutrition') + ' — minus the fads.'
  ].join('\n') + '\n.\n.\n.\n' + tags.map(function (t) { return '#' + t; }).join(' ');
  return {
    topic: topic,
    audience: audience.label,
    goal: cap(goal),
    format: format.label,
    emoji: format.emoji,
    hook: hook,
    concept: concept.name,
    trigger: concept.trigger,
    whyHot: concept.why,
    caption: caption,
    hashtags: tags,
    bestTime: format.best,
    signal: format.signal
  };
}

async function getBank(opts) {
  opts = opts || {};
  const niche = opts.niche === 'lifestyle' ? 'lifestyle' : 'nutrition';
  const mod = niche === 'lifestyle' ? lifestyle : nutrition;
  const goals = niche === 'lifestyle' ? LIFESTYLE_GOALS : NUTRITION_GOALS;
  const limit = Math.max(1, Math.min(120, parseInt(opts.limit || '60', 10) || 60));

  let topics = [];
  let source = 'curated';
  if (opts.topic) {
    const t = String(opts.topic).trim();
    topics.push(t);
    topics = topics.concat(getSubtopics(t).subtopics.slice(0, 8));
    source = 'topic';
  } else {
    const vocabTopics = VOCAB.filter(function (v) { return v.niche === niche; }).slice(0, 20).map(function (v) { return v.topic; });
    try {
      const fresh = await getFreshTopics();
      if (fresh && fresh.length) {
        topics = fresh.slice(0, 12);
        vocabTopics.forEach(function (t) { if (topics.indexOf(t) === -1 && topics.length < 24) topics.push(t); });
        source = 'live';
      } else {
        topics = mod.trendingTopics.slice(0, 10).map(function (x) { return x.topic; }).concat(vocabTopics);
      }
    } catch (e) {
      topics = mod.trendingTopics.slice(0, 10).map(function (x) { return x.topic; }).concat(vocabTopics);
    }
  }

  let audiences = AUDIENCES;
  if (opts.audience) { audiences = AUDIENCES.filter(function (a) { return a.id === opts.audience; }); }

  let formats = FORMATS;
  if (opts.format) { formats = FORMATS.filter(function (f) { return f.id === opts.format; }); }

  const offset = Math.floor(Math.random() * CONCEPTS.length);
  const cards = [];
  for (let i = 0; i < limit; i++) {
    const topic = topics[i % topics.length];
    const audience = audiences[i % audiences.length];
    const goal = goals[i % goals.length];
    const format = formats[i % formats.length];
    cards.push(makeCard(topic, audience, goal, format, niche, CONCEPTS[(i + offset) % CONCEPTS.length]));
  }
  return { niche: niche, generatedAt: new Date().toISOString(), source: source, count: cards.length, audiences: AUDIENCES, goals: goals, ideas: cards };
}

module.exports = { getBank, AUDIENCES, NUTRITION_GOALS, LIFESTYLE_GOALS, FORMATS };
