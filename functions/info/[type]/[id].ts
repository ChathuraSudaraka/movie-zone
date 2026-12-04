import { imageUrl, PagesContext, renderPage, shorten, tmdb } from "../../_shared/page";

interface Person {
  id: number;
  name: string;
  job?: string;
}

interface Details {
  title?: string;
  name?: string;
  overview?: string;
  backdrop_path?: string | null;
  poster_path?: string | null;
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  runtime?: number;
  number_of_seasons?: number;
  number_of_episodes?: number;
  genres?: { name: string }[];
  created_by?: Person[];
  credits?: { cast: Person[]; crew: Person[] };
  external_ids?: { imdb_id?: string | null };
}

interface Part {
  name?: string;
  overview?: string;
  still_path?: string | null;
}

const numberParam = (value: string | null) =>
  value && /^\d{1,4}$/.test(value) ? Number(value) : null;

export function onRequestGet(context: PagesContext): Promise<Response> {
  const { origin, searchParams } = new URL(context.request.url);
  const { type, id } = context.params;

  return renderPage(context, async () => {
    if ((type !== "movie" && type !== "tv") || !/^\d+$/.test(id ?? "")) return null;

    const season = type === "tv" ? numberParam(searchParams.get("season")) : null;
    const episode = season ? numberParam(searchParams.get("episode")) : null;

    const [details, part] = await Promise.all([
      tmdb<Details>(context, `/${type}/${id}`, {
        append_to_response: "credits,external_ids",
      }),
      season
        ? tmdb<Part>(
            context,
            `/tv/${id}/season/${season}${episode ? `/episode/${episode}` : ""}`
          ).catch(() => null) // a wrong episode number still previews the show
        : null,
    ]);

    const name = details.title || details.name;
    if (!name) return null;

    const isTv = type === "tv";
    const date = details.release_date || details.first_air_date;
    const genres = (details.genres ?? []).map((genre) => genre.name);
    const path = `/info/${type}/${id}`;

    let heading = `${name}${date ? ` (${date.slice(0, 4)})` : ""}`;
    let sharePath = path;
    if (part && season) {
      heading = episode
        ? `${name} S${season} E${episode}${part.name ? `: ${part.name}` : ""}`
        : `${name}: Season ${season}`;
      sharePath += `?season=${season}${episode ? `&episode=${episode}` : ""}`;
    }

    const facts = [
      details.vote_average ? `★ ${details.vote_average.toFixed(1)}` : "",
      isTv ? "TV series" : "Movie",
      genres.slice(0, 2).join(", "),
    ].filter(Boolean);
    const overview =
      part?.overview || details.overview || `Watch ${name} on MovieZone.`;

    const toPerson = (person: Person) => ({
      "@type": "Person",
      name: person.name,
      url: `${origin}/person/${person.id}`,
    });
    const makers = isTv
      ? details.created_by ?? []
      : (details.credits?.crew ?? []).filter(({ job }) => job === "Director");

    return {
      title: `${heading} - MovieZone`,
      description: shorten(`${facts.join(" · ")} — ${overview}`),
      image:
        imageUrl(part?.still_path) ||
        imageUrl(details.backdrop_path) ||
        imageUrl(details.poster_path, "w780"),
      path: sharePath,
      canonicalPath: path,
      type: isTv ? "video.tv_show" : "video.movie",
      jsonLd: [
        {
          "@type": isTv ? "TVSeries" : "Movie",
          name,
          url: origin + path,
          description: details.overview || undefined,
          image: imageUrl(details.poster_path, "w780") || undefined,
          genre: genres,
          [isTv ? "startDate" : "datePublished"]: date || undefined,
          duration: details.runtime ? `PT${details.runtime}M` : undefined,
          numberOfSeasons: details.number_of_seasons,
          numberOfEpisodes: details.number_of_episodes,
          [isTv ? "creator" : "director"]: makers.map(toPerson),
          actor: (details.credits?.cast ?? []).slice(0, 5).map(toPerson),
          sameAs: details.external_ids?.imdb_id
            ? `https://www.imdb.com/title/${details.external_ids.imdb_id}/`
            : undefined,
          // No aggregateRating: Google forbids ratings collected by other sites (TMDB)
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: isTv ? "TV Series" : "Movies",
              item: `${origin}/${isTv ? "tv" : "movies"}`,
            },
            { "@type": "ListItem", position: 2, name },
          ],
        },
      ],
    };
  });
}
