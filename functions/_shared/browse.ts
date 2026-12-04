import {
  buildDiscoverQuery,
  describeFilters,
  filtersToParams,
  MediaType,
  parseFilters,
} from "../../src/utils/discover";
import { imageUrl, PagesContext, renderPage, tmdb } from "./page";

interface Results {
  results: {
    id: number;
    title?: string;
    name?: string;
    backdrop_path: string | null;
    poster_path: string | null;
  }[];
}

/** Preview for /movies and /tv, including whatever filters are in the link. */
export function renderBrowse(context: PagesContext, type: MediaType, basePath: string) {
  const { origin, searchParams } = new URL(context.request.url);

  return renderPage(context, async () => {
    const filters = parseFilters(searchParams);
    const { endpoint, params } = buildDiscoverQuery(type, 1, filters);
    const { results } = await tmdb<Results>(context, endpoint, params);
    // The same rule the page itself uses
    const titles = results.filter((item) => item.backdrop_path && item.poster_path);

    const noun = type === "movie" ? "Movies" : "TV Series";
    const heading = [noun, describeFilters(type, filters) || filters.tag]
      .filter(Boolean)
      .join(" · ");
    const names = titles.slice(0, 3).map((item) => item.title || item.name);
    const query = filtersToParams(filters).toString();
    // Only single genres are worth indexing; other filter combinations are near endless
    const isGenrePage = /^genre=[a-z-]+$/.test(query);

    return {
      title: `${heading} - MovieZone`,
      description: names.length
        ? `${names.join(", ")} and more. Find something to watch on MovieZone.`
        : "Find something to watch on MovieZone.",
      image: imageUrl(titles[0]?.backdrop_path),
      path: basePath + (query && `?${query}`),
      canonicalPath: basePath + (isGenrePage ? `?${query}` : ""),
      jsonLd: [
        {
          "@type": "ItemList",
          itemListElement: titles.slice(0, 10).map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            url: `${origin}/info/${type}/${item.id}`,
          })),
        },
      ],
    };
  });
}
