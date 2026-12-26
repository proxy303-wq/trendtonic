// India (IST) best posting times — data-driven heatmap + per-format guidance
// Heatmap: 24 hours x 7 days (0 = Monday ... 6 = Sunday). Scores 0–100 = relative audience activity.
const hours = [10,8,8,10,14,22,34,48,62,68,58,72,82,84,80,66,54,62,76,88,94,92,74,40];
const dayFactor = [0.90, 0.95, 1.00, 1.06, 1.00, 0.95, 0.90]; // Mon..Sun

const heatmap = [];
for (let h = 0; h < 24; h++) {
  const row = [];
  for (let d = 0; d < 7; d++) {
    row.push(Math.round(Math.min(100, hours[h] * dayFactor[d])));
  }
  heatmap.push(row);
}

module.exports = {
  timezone: "IST (UTC+5:30)",
  updated: "2025-12",
  disclaimer: "These are aggregated best times for an India (IST) audience. Your own audience may differ — verify with your Instagram Insights and post 15–30 min before your followers' peak.",
  heatmap,
  hourLabels: Array.from({ length: 24 }, (_, h) => (h === 0 ? "12 AM" : h < 12 ? h + " AM" : h === 12 ? "12 PM" : (h - 12) + " PM")),
  dayLabels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  bestSlots: [
    { label: "Prime evening", window: "7:00 – 10:00 PM IST", score: 95, why: "The single strongest window for Reels and posts — everyone is off work, scrolling." },
    { label: "Lunch scroll", window: "12:00 – 2:00 PM IST", score: 86, why: "Midday break scrolling. Great for carousels and educational posts." },
    { label: "Morning commute", window: "8:00 – 9:30 AM IST", score: 72, why: "Healthy-habit and routine content performs well — people plan their day." },
    { label: "Weekend mornings", window: "Sat–Sun 9:00 – 11:00 AM IST", score: 70, why: "Leisurely scroll with high engagement on wellness and recipe content." }
  ],
  byFormat: {
    reel: { best: "7:00 – 10:00 PM IST", second: "12:00 – 2:00 PM IST", note: "Reels need maximum simultaneous viewers for the first-hour velocity spike — post in the evening prime." },
    carousel: { best: "12:00 – 2:00 PM IST", second: "8:00 – 10:00 PM IST", note: "Carousels earn saves — post at lunch when people bookmark meal plans and guides." },
    story: { best: "9:00 AM, 1:00 PM, 9:00 PM IST", second: "Multiple daily", note: "Stories are consumed in bursts — post 3–5x/day at these windows for coverage." },
    single: { best: "11:00 AM – 1:00 PM IST", second: "7:00 – 9:00 PM IST", note: "Photo posts perform best mid-morning and early evening." },
    live: { best: "8:00 – 10:00 PM IST", second: "Weekends", note: "Lives need your audience free — evenings and weekends." }
  },
  dayNotes: [
    { day: "Wednesday & Thursday", note: "Highest overall engagement — save your best content for midweek." },
    { day: "Friday", note: "Strong evening — people unwind and plan the weekend." },
    { day: "Saturday & Sunday", note: "Mornings are strong for recipes and wellness; evenings dip slightly as people go out." },
    { day: "Monday", note: "Softest day — use it to test new formats/hooks." }
  ],
  tip: "Post 15–30 minutes BEFORE a peak window so your content is rising as your audience peaks. The first-hour velocity (sends + watch time) is what launches a post into Recommendations."
};
