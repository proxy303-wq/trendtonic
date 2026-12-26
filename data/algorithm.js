// Instagram algorithm encyclopedia (current as of late 2025)
module.exports = {
  updated: "2025-12",
  title: "How the Instagram Algorithm Actually Works",
  intro: "Instagram has no single algorithm. It is a collection of ranking systems — one for each surface (Feed, Stories, Explore, Reels, Search). What they all share: each predicts what YOU are most likely to engage with — watch to the end, send to a friend, save, or comment. Growth comes from the Recommendations engine (showing your content to NON-followers), so optimising for shares and watch time is how you break out of your own audience.",
  rankingSignals: [
    { name: "Sends / Shares (DMs)", weight: 100, why: "The strongest signal. A share means 'this is so good I'd send it to a friend.' Instagram's head Adam Mosseri has repeatedly named sends-per-reach as the #1 metric to chase.", tip: "End every post with a reason to share: 'Send this to someone who skips breakfast.'" },
    { name: "Watch time & completion rate", weight: 92, why: "Especially for Reels. Longer watch time + replays + finishing the video tell Instagram your content holds attention.", tip: "Hook in the first 0–3 seconds, keep a visual change every 1.5–2s, and build a loopable ending." },
    { name: "Saves", weight: 80, why: "'Save for later' is high-intent — people bookmark useful, educational, or reference content. Saves power Explore and long-tail reach.", tip: "Carousels are save magnets: 'Save this 7-day high-protein meal plan.'" },
    { name: "Comments", weight: 70, why: "Conversation signals community value. Reply fast (first hour) to multiply the comment count.", tip: "End with a low-friction question: 'Comment your go-to breakfast and I'll rate it.'" },
    { name: "Likes", weight: 55, why: "Still counts, but it is the weakest of the major signals. Don't chase likes alone.", tip: "Treat likes as a byproduct of watch time + shares, not the goal." },
    { name: "Relationship / interaction history", weight: 60, why: "Instagram shows you more from accounts you interact with regularly. Consistency builds a returning audience.", tip: "Reply to DMs and comments daily — it literally re-ranks you for those users." }
  ],
  surfaces: [
    { name: "Feed (Home)", how: "Ranks posts from accounts you follow plus recommended posts, using your interaction history, engagement, post info (format/topic/time), and who posted it." },
    { name: "Reels", how: "Ranked almost entirely on entertainment value: watch time, completion, replays, and sends. Content from accounts you don't follow competes equally — this is the growth engine." },
    { name: "Stories", how: "Ordered by who you interact with most — replies, taps, and views. Consistent story presence keeps you top-of-feed." },
    { name: "Explore", how: "Powered by saves + popularity + the topics you already engage with. Educational and save-worthy content wins here." },
    { name: "Search", how: "Now keyword-driven: it matches text in your caption, bio, name, hashtags, alt-text, and on-screen text. SEO your captions like a blog post." }
  ],
  changes: [
    { year: "2024–2025", title: "Original content gets boosted", detail: "Instagram now deprioritises reposted, aggregated, and watermarked (e.g. TikTok) content. Shoot original clips and add your own voice." },
    { year: "2024–2025", title: "Trial Reels", detail: "Publish a Reel that first shows ONLY to non-followers, so you can test hooks without your audience seeing a flop." },
    { year: "2024–2025", title: "Reels chaining", detail: "Related Reels are queued back-to-back. Nail a niche and Instagram will chain your content for a binge." },
    { year: "2024–2025", title: "Sends-per-reach is the north star", detail: "Instagram now measures success by how often a Reel is shared relative to how many saw it — not just views." },
    { year: "2024–2025", title: "Carousel push", detail: "Multi-image posts get re-shown when someone only swiped partway, and they earn high saves — Instagram is actively pushing them." },
    { year: "2024–2025", title: "Captions are search text", detail: "Instagram Search is a search engine now. Put keywords in captions, not just hashtags." }
  ],
  myths: [
    { myth: "Hashtags are dead", truth: "Not dead, just weaker. They still aid discovery and categorise content. Use 5–15 highly relevant hashtags, not 30 spammy ones." },
    { myth: "You must post every single day", truth: "Consistency (3–5 solid Reels/week) beats daily low-effort posting. Quality and watch time matter more than volume." },
    { myth: "Shadowban is everywhere", truth: "There's no official 'shadowban'. Reach drops usually come from weak engagement, guideline strikes, or over-using banned hashtags." },
    { myth: "Engagement pods help", truth: "Fake engagement distorts your signal and doesn't help real reach — it can actively hurt by training the algorithm on the wrong audience." },
    { myth: "Editing a post kills its reach", truth: "Minor edits (typos, alt-text) are fine. Re-uploading or deleting/reposting frequently is what wastes momentum." },
    { myth: "The first hour decides everything", truth: "The first hour matters, but content with strong saves/shares keeps getting pushed for days — even weeks." }
  ],
  formula: [
    { step: 1, name: "Hook (0–3s)", how: "A bold claim, question, or visual that stops the scroll. On-screen text in the first frame." },
    { step: 2, name: "Retain", how: "Deliver value fast, change visuals every 1.5–2s, use captions + progress cues to hold watch time." },
    { step: 3, name: "Convert", how: "Earn a share, save, or comment — give people a concrete reason for the action you want." },
    { step: 4, name: "Respond", how: "Reply to comments and DMs in the first hour. Interaction history re-ranks you for that person." }
  ],
  keyMetrics: [
    { metric: "Sends per reach", why: "The #1 reach signal — track shares relative to views." },
    { metric: "Average watch time", why: "For Reels — how long people actually watch." },
    { metric: "Saves", why: "Powers Explore + long-tail growth." },
    { metric: "Reach from non-followers", why: "The % of views from people who don't follow you — your true growth rate." },
    { metric: "Follows per 1k reach", why: "The conversion rate that turns views into audience." }
  ],
  sources: [
    { label: "Instagram Creators — 'Helping creators of all sizes break through'", url: "https://creators.instagram.com/blog/helping-creators-of-all-sizes-break-through" },
    { label: "Meta Transparency — How Instagram ranks content", url: "https://transparency.meta.com/features/explaining-ranking/" },
    { label: "Hootsuite — Instagram algorithm guide", url: "https://blog.hootsuite.com/instagram-algorithm/" },
    { label: "Emplifi — What drives Instagram reach", url: "https://emplifi.io/resources/blog/ways-you-can-beat-the-instagram-algorithm/" }
  ]
};
