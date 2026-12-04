import { GENRES, MediaType } from "../src/utils/discover";
import { PagesContext, tmdb } from "./_shared/page";

// 20 requests in total. Cloudflare's free plan allows 50 per visit, and little CPU time.
const PAGES_PER_LIST = 5;

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { origin } = new URL(context.request.url);
  const types: MediaType[] = ["movie", "tv"];

  const lists = await Promise.allSettled(
    types.flatMap((type) =>
      ["popular", "top_rated"].flatMap((list) =>
        Array.from({ length: PAGES_PER_LIST }, async (_, i) => {
          const { results } = await tmdb<{ results: { id: number }[] }>(
            context,
            `/${type}/${list}`,
            { page: i + 1 }
          );
          return results.map(({ id }) => `/info/${type}/${id}`);
        })
      )
    )
  );

  const paths = new Set([
    "/",
    "/movies",
    "/tv",
    "/upcoming",
    ...GENRES.movie.map(({ slug }) => `/movies?genre=${slug}`),
    ...GENRES.tv.map(({ slug }) => `/tv?genre=${slug}`),
    ...lists.flatMap((list) => (list.status === "fulfilled" ? list.value : [])),
  ]);

  const urls = [...paths].map((path) => `<url><loc>${origin}${path}</loc></url>`);
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
    {
      headers: {
        "Content-Type": "application/xml",
        "Cache-Control": "public, max-age=86400",
      },
    }
  );
}
