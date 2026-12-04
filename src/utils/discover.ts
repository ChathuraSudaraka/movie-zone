// Filters live in the URL. This file is shared by the app and the Cloudflare
// preview functions, so keep it free of DOM, import.meta and "@/" imports.

export type MediaType = "movie" | "tv";

const FILTER_KEYS = [
  "genre", // comma-separated slugs, all must match
  "from",
  "to",
  "rating",
  "runtime", // "min-max" in minutes, either side may be empty
  "language",
  "country",
  "provider", // comma-separated TMDB ids, any may match
  "region", // where the providers are available
  "sort",
  "tag",
] as const;

export type FilterOptions = Record<(typeof FILTER_KEYS)[number], string>;

export const DEFAULT_SORT = "popularity.desc";

export const EMPTY_FILTERS: FilterOptions = {
  genre: "",
  from: "",
  to: "",
  rating: "",
  runtime: "",
  language: "",
  country: "",
  provider: "",
  region: "",
  sort: DEFAULT_SORT,
  tag: "",
};

interface GenreOption {
  slug: string;
  id: number;
  name: string;
}

/** TMDB uses different genres for movies and TV (TV has no horror, thriller or romance). */
export const GENRES: Record<MediaType, GenreOption[]> = {
  movie: [
    { slug: "action", id: 28, name: "Action" },
    { slug: "adventure", id: 12, name: "Adventure" },
    { slug: "animation", id: 16, name: "Animation" },
    { slug: "comedy", id: 35, name: "Comedy" },
    { slug: "crime", id: 80, name: "Crime" },
    { slug: "documentary", id: 99, name: "Documentary" },
    { slug: "drama", id: 18, name: "Drama" },
    { slug: "family", id: 10751, name: "Family" },
    { slug: "fantasy", id: 14, name: "Fantasy" },
    { slug: "history", id: 36, name: "History" },
    { slug: "horror", id: 27, name: "Horror" },
    { slug: "music", id: 10402, name: "Music" },
    { slug: "mystery", id: 9648, name: "Mystery" },
    { slug: "romance", id: 10749, name: "Romance" },
    { slug: "sci-fi", id: 878, name: "Sci-Fi" },
    { slug: "thriller", id: 53, name: "Thriller" },
    { slug: "war", id: 10752, name: "War" },
    { slug: "western", id: 37, name: "Western" },
  ],
  tv: [
    { slug: "action", id: 10759, name: "Action & Adventure" },
    { slug: "animation", id: 16, name: "Animation" },
    { slug: "comedy", id: 35, name: "Comedy" },
    { slug: "crime", id: 80, name: "Crime" },
    { slug: "documentary", id: 99, name: "Documentary" },
    { slug: "drama", id: 18, name: "Drama" },
    { slug: "family", id: 10751, name: "Family" },
    { slug: "kids", id: 10762, name: "Kids" },
    { slug: "mystery", id: 9648, name: "Mystery" },
    { slug: "reality", id: 10764, name: "Reality" },
    { slug: "sci-fi", id: 10765, name: "Sci-Fi & Fantasy" },
    { slug: "soap", id: 10766, name: "Soap" },
    { slug: "talk", id: 10767, name: "Talk" },
    { slug: "war", id: 10768, name: "War & Politics" },
    { slug: "western", id: 37, name: "Western" },
  ],
};

export const RUNTIMES: Record<MediaType, { value: string; label: string }[]> = {
  movie: [
    { value: "-90", label: "Under 1h 30m" },
    { value: "90-120", label: "1h 30m – 2h" },
    { value: "120-", label: "Over 2h" },
  ],
  tv: [
    { value: "-30", label: "Under 30m" },
    { value: "30-50", label: "30 – 50m" },
    { value: "50-", label: "Over 50m" },
  ],
};

const PATTERNS: Partial<Record<keyof FilterOptions, RegExp>> = {
  from: /^\d{4}$/,
  to: /^\d{4}$/,
  rating: /^\d(\.\d)?$/,
  runtime: /^\d*-\d*$/,
  language: /^[a-z]{2}$/,
  country: /^[A-Z]{2}$/,
  region: /^[A-Z]{2}$/,
  provider: /^\d+(,\d+)*$/,
};

/** Read filters from a URL, ignoring anything malformed. */
export function parseFilters(params: URLSearchParams): FilterOptions {
  const filters = { ...EMPTY_FILTERS };
  for (const key of FILTER_KEYS) {
    const value = params.get(key);
    if (value && (PATTERNS[key]?.test(value) ?? true)) filters[key] = value;
  }
  // Links shared before year ranges existed used a single ?year=
  const year = params.get("year");
  if (year && /^\d{4}$/.test(year) && !filters.from && !filters.to) {
    filters.from = filters.to = year;
  }
  if (filters.from && filters.to && filters.from > filters.to) {
    [filters.from, filters.to] = [filters.to, filters.from];
  }
  return filters;
}

/** The shortest URL params that describe these filters (defaults are left out). */
export function filtersToParams(filters: FilterOptions): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    if (filters[key] && filters[key] !== EMPTY_FILTERS[key]) {
      params.set(key, filters[key]);
    }
  }
  return params;
}

/** How many filters are narrowing the list (sort, tab and region don't narrow anything). */
export function countActiveFilters(filters: FilterOptions): number {
  const { genre, from, to, rating, runtime, language, country, provider } =
    filters;
  return [genre, from || to, rating, runtime, language, country, provider].filter(
    Boolean
  ).length;
}

export function buildDiscoverQuery(
  type: MediaType,
  page: number,
  filters: FilterOptions,
  now = new Date()
) {
  const date = type === "movie" ? "primary_release_date" : "first_air_date";
  let endpoint = `/discover/${type}`;
  const params: Record<string, string | number | boolean> = {
    page: Math.min(Math.max(1, page), 500), // TMDB rejects pages above 500
    include_adult: false,
    sort_by: DEFAULT_SORT,
  };
  let minRating = Number(filters.rating) || 0;
  let minVotes = minRating ? 50 : 0; // a single 10/10 vote should not top the list

  if (filters.sort === "vote_average.desc") {
    params.sort_by = filters.sort;
    minVotes = 200;
  } else if (filters.sort === "release_date.desc") {
    params.sort_by = `${date}.desc`;
  } else if (filters.sort === "release_date.asc") {
    params.sort_by = `${date}.asc`;
  }

  const genreIds = filters.genre
    .split(",")
    .map((slug) => GENRES[type].find((genre) => genre.slug === slug)?.id)
    .filter(Boolean);
  if (genreIds.length) params.with_genres = genreIds.join(",");

  if (filters.from) params[`${date}.gte`] = `${filters.from}-01-01`;
  if (filters.to) params[`${date}.lte`] = `${filters.to}-12-31`;

  const [minRuntime, maxRuntime] = filters.runtime.split("-");
  if (minRuntime) params["with_runtime.gte"] = minRuntime;
  if (maxRuntime) params["with_runtime.lte"] = maxRuntime;

  if (filters.language) params.with_original_language = filters.language;
  if (filters.country) params.with_origin_country = filters.country;
  if (filters.provider) {
    params.with_watch_providers = filters.provider.replace(/,/g, "|");
    params.watch_region = filters.region || "US";
  }

  switch (filters.tag) {
    case "New Releases": {
      const threeMonthsAgo = new Date(now);
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
      params.sort_by = `${date}.desc`;
      params[`${date}.gte`] = threeMonthsAgo.toISOString().slice(0, 10);
      params[`${date}.lte`] = now.toISOString().slice(0, 10);
      break;
    }
    case "Trending Now":
      // The trending endpoint takes no filters, so filtered trending means most popular
      if (countActiveFilters(filters) === 0) endpoint = `/trending/${type}/day`;
      break;
    case "Popular":
      minVotes = Math.max(minVotes, 100);
      break;
    case "Award Winners":
      params.sort_by = "vote_average.desc";
      minVotes = 200;
      minRating = Math.max(minRating, 8);
      break;
  }

  if (minRating) params["vote_average.gte"] = minRating;
  if (minVotes) params["vote_count.gte"] = minVotes;

  return { endpoint, params };
}

export function languageName(code: string) {
  return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
}

export function countryName(code: string) {
  return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
}

/** Human summary used for headings and share previews, e.g. "Comedy, Drama · 2010–2020 · Rated 7+". */
export function describeFilters(type: MediaType, filters: FilterOptions): string {
  const { from, to } = filters;
  return [
    filters.genre
      .split(",")
      .map((slug) => GENRES[type].find((genre) => genre.slug === slug)?.name)
      .filter(Boolean)
      .join(", "),
    from && to ? (from === to ? from : `${from}–${to}`) : "",
    from && !to ? `${from} onwards` : "",
    to && !from ? `Up to ${to}` : "",
    filters.rating && `Rated ${filters.rating}+`,
    RUNTIMES[type].find(({ value }) => value === filters.runtime)?.label,
    filters.language && languageName(filters.language),
    filters.country && countryName(filters.country),
  ]
    .filter(Boolean)
    .join(" · ");
}
