export const clean = (s: string, max = 600) =>
  s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#8217;/g, "’").replace(/\s+/g, " ").trim().slice(0, max);
/** Stable short key for a URL; used for saved items so keys survive moving between live and database mode. */
export const urlKey = (url: string) => { let h = 5381; for (let i = 0; i < url.length; i++) h = ((h << 5) + h + url.charCodeAt(i)) >>> 0; return h.toString(36); };
