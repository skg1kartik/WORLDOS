// Curated feeds. Feed availability has not been verified from this repo's CI;
// failures are recorded per-feed by the ingest route, never hidden.
export const CATEGORIES = [
  "AI & Technology", "Semiconductors", "Computer Science",
  "Cybersecurity", "Science", "Space", "Climate & Energy", "World & Economy",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const FEEDS: ReadonlyArray<{ name: string; url: string; category: Category }> = [
  { name: "Hacker News", url: "https://hnrss.org/frontpage", category: "Computer Science" },
  { name: "MIT Technology Review", url: "https://www.technologyreview.com/feed/", category: "AI & Technology" },
  { name: "NASA", url: "https://www.nasa.gov/feed/", category: "Space" },
  { name: "ScienceDaily", url: "https://www.sciencedaily.com/rss/all.xml", category: "Science" },
  { name: "arXiv cs.AI", url: "https://export.arxiv.org/rss/cs.AI", category: "AI & Technology" },
  { name: "arXiv cs.LG", url: "https://export.arxiv.org/rss/cs.LG", category: "AI & Technology" },
  { name: "CISA", url: "https://www.cisa.gov/news.xml", category: "Cybersecurity" },
];

export const CATEGORY_COLOR: Record<string, string> = {
  "AI & Technology": "#5cc8e0", Semiconductors: "#e0b04f", "Computer Science": "#a596ff", Cybersecurity: "#e5675f",
  Science: "#52c48a", Space: "#7aa2ff", "Climate & Energy": "#9bd35f", "World & Economy": "#d1a97b",
};
