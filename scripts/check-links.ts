// Checks the rules behind shareable links. Run with: npx tsx scripts/check-links.ts
import assert from "node:assert/strict";
import {
  buildDiscoverQuery,
  describeFilters,
  EMPTY_FILTERS,
  filtersToParams,
  parseFilters,
} from "../src/utils/discover";
import { buildListPath, MAX_LIST_ITEMS, parseListItems } from "../src/utils/sharedList";

const parse = (query: string) => parseFilters(new URLSearchParams(query));

// Filters survive the round trip through a URL, and defaults stay out of it
const query =
  "genre=comedy%2Cdrama&from=2010&to=2020&rating=7&runtime=-90&language=ko&country=KR&provider=8%2C9&region=US&sort=vote_average.desc";
assert.equal(filtersToParams(parse(query)).toString(), query);
assert.equal(filtersToParams(EMPTY_FILTERS).toString(), "");

// Old links, swapped years and junk values
assert.deepEqual([parse("year=2019").from, parse("year=2019").to], ["2019", "2019"]);
assert.deepEqual([parse("from=2020&to=2010").from, parse("from=2020&to=2010").to], ["2010", "2020"]);
assert.deepEqual(parse("from=abc&rating=99x&provider=8;9&country=usa"), EMPTY_FILTERS);

// The TMDB request
const movie = buildDiscoverQuery("movie", 1, parse(query));
assert.equal(movie.endpoint, "/discover/movie");
assert.equal(movie.params.with_genres, "35,18");
assert.equal(movie.params["primary_release_date.gte"], "2010-01-01");
assert.equal(movie.params["with_runtime.lte"], "90");
assert.equal(movie.params["with_runtime.gte"], undefined);
assert.equal(movie.params.with_watch_providers, "8|9");
assert.equal(movie.params["vote_count.gte"], 200);
assert.equal(buildDiscoverQuery("tv", 9999, EMPTY_FILTERS).params.page, 500);
assert.equal(buildDiscoverQuery("tv", 1, parse("genre=horror")).params.with_genres, undefined);
assert.equal(buildDiscoverQuery("tv", 1, parse("tag=Trending Now")).endpoint, "/trending/tv/day");
assert.equal(
  buildDiscoverQuery("tv", 1, parse("tag=Trending Now&genre=crime")).endpoint,
  "/discover/tv"
);
assert.equal(
  describeFilters("movie", parse("genre=comedy,drama&from=2010&to=2020&rating=7")),
  "Comedy, Drama · 2010–2020 · Rated 7+"
);

// Shared watchlists
assert.deepEqual(parseListItems("m27205,t1399,m27205,x1,m,<b>"), [
  { type: "movie", id: 27205 },
  { type: "tv", id: 1399 },
]);
assert.equal(buildListPath(parseListItems("m27205,t1399")), "/list?items=m27205,t1399");
assert.deepEqual(parseListItems(null), []);
const long = Array.from({ length: 150 }, (_, i) => `m${i + 1}`).join(",");
assert.equal(parseListItems(long).length, MAX_LIST_ITEMS);

console.log("Link checks passed");
