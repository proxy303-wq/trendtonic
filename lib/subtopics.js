// Topic taxonomy + subtopic generation (curated for nutrition/lifestyle + generic fallback)
const TAXONOMY = {
  'protein': { niche: 'nutrition', subs: ['High-protein Indian vegetarian meals', 'How much protein you actually need', 'Whey vs whole-food protein', 'Protein timing: myths vs facts', 'Protein for weight loss', 'Protein for muscle & recovery', 'Signs you are under-eating protein'] },
  'fiber': { niche: 'nutrition', subs: ['Soluble vs insoluble fiber', '30 plants a week explained', 'High-fiber Indian foods', 'Fiber for weight loss', 'Fiber and gut health', 'How to add fiber without bloating'] },
  'fibre': { niche: 'nutrition', subs: ['Soluble vs insoluble fibre', '30 plants a week explained', 'High-fibre Indian foods', 'Fibre for weight loss', 'Fibre and gut health', 'How to add fibre without bloating'] },
  'gut health': { niche: 'nutrition', subs: ['Fermented foods for gut health', 'Probiotics vs prebiotics', 'Bloating: causes and fixes', 'The gut-brain connection', 'Gut-healing foods', 'IBS-friendly eating'] },
  'bloating': { niche: 'nutrition', subs: ['Foods that cause bloating', 'How to reduce bloating fast', 'Bloating vs fat: know the difference', 'FODMAPs explained simply', 'Bloating-friendly breakfasts', 'When bloating is a red flag'] },
  'weight loss': { niche: 'nutrition', subs: ['Calorie deficit, explained', 'High-protein weight loss meals', 'Weight loss without crash diets', 'Why your weight is stuck', 'Sustainable fat loss habits', 'Weight loss mistakes to avoid'] },
  'pcos': { niche: 'nutrition', subs: ['PCOS-friendly breakfasts', 'Insulin resistance and PCOS', 'Foods to support PCOS', 'PCOS and weight management', 'PCOS supplements: what works', 'A day of eating for PCOS'] },
  'pcod': { niche: 'nutrition', subs: ['PCOD-friendly breakfasts', 'Insulin resistance and PCOD', 'Foods to support PCOD', 'PCOD and weight management', 'PCOD supplements: what works', 'A day of eating for PCOD'] },
  'diabetes': { niche: 'nutrition', subs: ['Blood-sugar-friendly Indian meals', 'The plate method for diabetes', 'Glycemic index, explained', 'Snacks that do not spike sugar', 'Diabetes myths debunked', 'Reversing prediabetes with food'] },
  'blood sugar': { niche: 'nutrition', subs: ['Why your glucose spikes', 'Foods that flatten the curve', 'Pairing carbs to lower spikes', 'Signs of insulin resistance', 'Glucose-friendly Indian meals', 'The truth about sugar'] },
  'sugar': { niche: 'nutrition', subs: ['How sugar affects your body', 'Hidden sugar in Indian food', 'Healthy sugar swaps', 'Fruit sugar vs added sugar', 'Breaking sugar cravings', 'Sugar and skin'] },
  'cholesterol': { niche: 'nutrition', subs: ['Good vs bad cholesterol', 'Foods that lower cholesterol', 'Eggs and cholesterol: the truth', 'Heart-healthy Indian meals', 'Cholesterol myths debunked'] },
  'immunity': { niche: 'nutrition', subs: ['Foods that support immunity', 'Vitamins for immunity', 'Monsoon immunity foods', 'Immunity myths debunked', 'Gut health and immunity'] },
  'hydration': { niche: 'nutrition', subs: ['How much water you really need', 'Natural electrolytes (nimbu-pani, coconut water)', 'Signs you are dehydrated', 'Hydration for skin and energy', 'Best summer drinks'] },
  'skin': { niche: 'nutrition', subs: ['Foods for glowing skin', 'Sugar and acne: the link', 'Hydration and skin', 'Anti-inflammatory foods for skin', 'Hair and skin nutrients'] },
  'hair': { niche: 'nutrition', subs: ['Nutrients for hair growth', 'Iron and hair fall', 'Protein and hair health', 'Hair fall: food fixes', 'Hair myths debunked'] },
  'sleep': { niche: 'lifestyle', subs: ['The 3-2-1 sleep rule', 'Foods that help sleep', 'Caffeine and sleep', 'Evening routine for better sleep', 'Sleep and weight gain'] },
  'stress': { niche: 'lifestyle', subs: ['Foods that help stress', 'Micro-stress explained', 'Stress and belly fat', 'Calm-down habits', 'Stress relief without quitting your job'] },
  'hormones': { niche: 'nutrition', subs: ['How food affects hormones', 'Cycle-syncing nutrition', 'Insulin and hormones', 'Foods for hormone balance', 'Hormone myths debunked'] },
  'thyroid': { niche: 'nutrition', subs: ['Thyroid-friendly foods', 'Iodine and thyroid', 'Hypothyroidism and weight', 'Thyroid myths debunked', 'Foods to watch with thyroid'] },
  'menopause': { niche: 'nutrition', subs: ['Nutrition for menopause', 'Protein needs after 40', 'Bone health in menopause', 'Hot flashes and diet', 'Menopause weight management'] },
  'perimenopause': { niche: 'nutrition', subs: ['What to eat in perimenopause', 'Hormone changes explained', 'Protein needs after 40', 'Sleep and perimenopause', 'Weight changes in perimenopause'] },
  'pregnancy': { niche: 'nutrition', subs: ['Prenatal nutrition basics', 'Foods to avoid in pregnancy', 'Folate and iron needs', 'Healthy pregnancy snacks', 'Pregnancy myths debunked'] },
  'millets': { niche: 'nutrition', subs: ['Ragi vs jowar vs bajra', 'Millet recipes for beginners', 'Why millets are trending', 'Millets for diabetes', 'Millets vs rice: what is better'] },
  'vegetarian': { niche: 'nutrition', subs: ['Vegetarian protein sources', 'B12 for vegetarians', 'Iron for vegetarians', 'Complete proteins, explained', 'High-protein vegetarian meals'] },
  'vegan': { niche: 'nutrition', subs: ['Vegan protein sources', 'B12 and omega-3 for vegans', 'Vegan Indian meals', 'Calcium without dairy', 'Vegan myths debunked'] },
  'breakfast': { niche: 'nutrition', subs: ['High-protein Indian breakfasts', 'Breakfasts that keep you full', 'Quick breakfasts under 10 minutes', 'Best breakfast for weight loss', 'Breakfast myths debunked'] },
  'meal prep': { niche: 'nutrition', subs: ['Meal prep for beginners', 'High-protein meal prep', 'Budget meal prep', 'Meal prep mistakes to avoid', 'A week of healthy lunches'] },
  'mindful eating': { niche: 'nutrition', subs: ['What mindful eating actually is', 'How to stop overeating', 'Eating without distractions', 'Mindful eating for weight loss', 'Intuitive eating basics'] },
  'metabolism': { niche: 'nutrition', subs: ['What metabolism actually is', 'Foods that support metabolism', 'Why crash diets slow metabolism', 'Muscle and metabolism', 'Metabolism myths debunked'] },
  'detox': { niche: 'nutrition', subs: ['The truth about detox teas', 'Your liver already detoxes you', 'Detox myths debunked', 'What to do instead of detoxing'] },
  'supplements': { niche: 'nutrition', subs: ['Supplements you actually need', 'Whey protein: worth it?', 'Multivitamins: yes or no', 'Supplement red flags', 'Food first vs supplements'] },
  'iron': { niche: 'nutrition', subs: ['Iron-rich Indian foods', 'Iron and anaemia', 'Iron absorption boosters', 'Iron for women', 'Signs of low iron'] },
  'vitamin d': { niche: 'nutrition', subs: ['Why everyone is low on vitamin D', 'Vitamin D foods and sun', 'Vitamin D and immunity', 'How much vitamin D you need'] },
  'magnesium': { niche: 'nutrition', subs: ['Magnesium-rich foods', 'Magnesium and sleep', 'Signs of magnesium deficiency', 'Magnesium and muscle cramps'] },
  'electrolytes': { niche: 'nutrition', subs: ['What electrolytes actually do', 'Natural electrolyte drinks', 'Electrolytes for workouts', 'Signs of imbalance'] },
  'muscle': { niche: 'nutrition', subs: ['Protein for muscle growth', 'Building muscle as a vegetarian', 'Muscle-building foods', 'Recovery nutrition', 'Muscle myths debunked'] },
  'budget meals': { niche: 'nutrition', subs: ['Healthy meals under ₹100', 'Hostel nutrition hacks', 'Student meal prep', 'Budget protein sources', 'Eating healthy on a budget'] },
  'morning routine': { niche: 'lifestyle', subs: ['A realistic morning routine', '5-minute morning habits', 'Morning routine mistakes', 'How to wake up earlier', 'Slow morning routines'] },
  'slow living': { niche: 'lifestyle', subs: ['What slow living actually means', 'Slow living on a budget', 'Mindful hobbies', 'Simplifying your schedule', 'Slow living vs laziness'] },
  'mindfulness': { niche: 'lifestyle', subs: ['Mindfulness for beginners', '5-minute mindfulness', 'Mindfulness vs meditation', 'Mindful habits for busy people'] },
  'digital detox': { niche: 'lifestyle', subs: ['How to cut screen time', 'Phone addiction signs', 'A realistic digital detox', 'Replacing doomscrolling'] },
  'minimalism': { niche: 'lifestyle', subs: ['Minimalism for beginners', 'Decluttering without stress', 'Minimalism that fits real life', 'Buy less, choose better'] },
  'self care': { niche: 'lifestyle', subs: ['Realistic self-care', '5-minute self-care', 'Self-care vs indulgence', 'A Sunday reset routine'] },
  'habits': { niche: 'lifestyle', subs: ['Habit stacking explained', 'The 2-minute rule', 'Building one habit, not ten', 'Why willpower fails'] },
  'productivity': { niche: 'lifestyle', subs: ['Productivity without burnout', 'Morning planning that works', 'Focus habits', 'The truth about hustle culture'] },
  'fitness': { niche: 'lifestyle', subs: ['Desi fitness explained', 'Movement without a gym', 'Walking for health', 'Fitness habits that stick'] },
  'yoga': { niche: 'lifestyle', subs: ['Yoga for beginners', 'Yoga for digestion', '5-minute morning yoga', 'Yoga vs gym'] },
  'sleep hygiene': { niche: 'lifestyle', subs: ['The 3-2-1 rule', 'Evening routine for sleep', 'Caffeine and sleep', 'Sleep environment basics'] },
  'gratitude': { niche: 'lifestyle', subs: ['Gratitude that actually works', '5-minute gratitude practice', 'Journaling prompts', 'Gratitude and mental health'] },
  'journaling': { niche: 'lifestyle', subs: ['Journaling for beginners', 'Morning pages explained', 'Journaling prompts', 'Journaling and mental health'] },
  'sustainable living': { niche: 'lifestyle', subs: ['Sustainable swaps that stick', 'A less-waste kitchen', 'Sustainable on a budget', 'Conscious consumption'] }
};

const NUTRITION_GENERIC = [
  'The complete beginner guide to {topic}',
  'The real science behind {topic}',
  '{topic}: myths debunked',
  'Common {topic} mistakes to avoid',
  'How to start with {topic} (step by step)',
  'Hidden {topic} benefits you did not know',
  '{topic} on a budget',
  'Best foods for {topic}',
  '{topic} for Indian diets',
  '{topic}: your FAQ answered'
];

const LIFESTYLE_GENERIC = [
  'The complete beginner guide to {topic}',
  'The real science behind {topic}',
  '{topic}: myths debunked',
  'Common {topic} mistakes to avoid',
  'How to start with {topic} (step by step)',
  'A realistic {topic} that actually works',
  '{topic} on a budget',
  '{topic} for busy people',
  'Simple {topic} habits that stick',
  '{topic}: your FAQ answered'
];

const NUTRITION_KEYWORDS = ['protein', 'fiber', 'fibre', 'gut', 'weight', 'diet', 'calorie', 'food', 'meal', 'nutri', 'vitamin', 'mineral', 'sugar', 'carb', 'fat', 'pcos', 'pcod', 'diabetes', 'hormone', 'thyroid', 'iron', 'calcium', 'magnesium', 'bloating', 'digest', 'immunity', 'skin', 'hair', 'metabolism', 'detox', 'supplement', 'vegetarian', 'vegan', 'millet', 'breakfast', 'snack', 'hydration', 'water', 'electrolyte', 'cholesterol', 'inflammation', 'glucose', 'menopause', 'pregnancy', 'muscle', 'energy', 'detox'];

function norm(s) { return String(s || '').toLowerCase().trim(); }

function guessNiche(topic) {
  const t = norm(topic);
  for (const k of NUTRITION_KEYWORDS) if (t.indexOf(k) !== -1) return 'nutrition';
  return 'lifestyle';
}

function getSubtopics(topic) {
  const key = norm(topic);
  const curated = TAXONOMY[key];
  if (curated) {
    return { niche: curated.niche, subtopics: curated.subs.slice(), related: Object.keys(TAXONOMY).filter(function (k) { return k !== key && TAXONOMY[k].niche === curated.niche; }).slice(0, 12) };
  }
  const niche = guessNiche(topic);
  const generic = niche === 'nutrition' ? NUTRITION_GENERIC : LIFESTYLE_GENERIC;
  const subtopics = generic.map(function (d) { return d.split('{topic}').join(topic); });
  return { niche: niche, subtopics: subtopics, related: [] };
}

module.exports = { getSubtopics, guessNiche, TAXONOMY };
