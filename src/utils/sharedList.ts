// Shared watchlists live entirely in the link: /list?items=m27205,t1399
// Also used by the Cloudflare preview functions, so no DOM or "@/" imports here.

export interface ListItem {
  type: "movie" | "tv";
  id: number;
}

/** Keeps links short enough for chat apps and limits the lookups one link can cause. */
export const MAX_LIST_ITEMS = 100;

export function parseListItems(value: string | null): ListItem[] {
  const codes = (value ?? "").split(",").filter((code) => /^[mt]\d{1,9}$/.test(code));
  return [...new Set(codes)].slice(0, MAX_LIST_ITEMS).map((code) => ({
    type: code[0] === "m" ? "movie" : "tv",
    id: Number(code.slice(1)),
  }));
}

export function buildListPath(items: ListItem[]): string {
  const codes = items
    .slice(0, MAX_LIST_ITEMS)
    .map(({ type, id }) => `${type === "movie" ? "m" : "t"}${id}`);
  return `/list?items=${codes.join(",")}`;
}
