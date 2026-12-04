import { buildListPath, parseListItems } from "../src/utils/sharedList";
import { imageUrl, PagesContext, renderPage, tmdb } from "./_shared/page";

interface Title {
  title?: string;
  name?: string;
  backdrop_path: string | null;
}

export function onRequestGet(context: PagesContext): Promise<Response> {
  const { searchParams } = new URL(context.request.url);

  return renderPage(context, async () => {
    const items = parseListItems(searchParams.get("items"));
    if (items.length === 0) return null;

    const titles = (
      await Promise.all(
        items
          .slice(0, 3)
          .map(({ type, id }) =>
            tmdb<Title>(context, `/${type}/${id}`).catch(() => null)
          )
      )
    ).filter((title) => title !== null);
    const names = titles.map((title) => title.title || title.name).join(", ");
    const more = items.length - titles.length;

    return {
      title: `Watchlist: ${items.length} ${items.length === 1 ? "title" : "titles"} - MovieZone`,
      description: `${names}${more > 0 ? ` and ${more} more` : ""}. Open the list and save it to your own.`,
      image: imageUrl(titles.find((title) => title.backdrop_path)?.backdrop_path),
      path: buildListPath(items),
      noindex: true,
    };
  });
}
