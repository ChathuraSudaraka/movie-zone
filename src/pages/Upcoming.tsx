import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import axios from "../utils/axios";
import { MovieCard } from "../components/MovieCard";
import { Movie } from "../types/movie";
import { getList } from "../utils/localList";
import { tmdbImage } from "../utils/requests";

interface ShowDetails {
  id: number;
  name: string;
  poster_path: string | null;
  next_episode_to_air: {
    air_date: string;
    name: string;
    season_number: number;
    episode_number: number;
  } | null;
}

const MONTHS_AHEAD = 12;
const PAGES_PER_MONTH = 3;

// Dates are handled as plain YYYY-MM-DD strings so time zones can't move them a day
const today = () => new Date().toLocaleDateString("en-CA");

const formatDay = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

const shiftMonth = (month: string, by: number) => {
  const date = new Date(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + by);
  return date.toISOString().slice(0, 7);
};

function YourShows() {
  const [shows, setShows] = useState<ShowDetails[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    const listed = getList().filter(
      (item) => (item.media_type || (item.first_air_date ? "tv" : "movie")) === "tv"
    );
    // shortcut: checks the 40 most recently added shows, page through them if lists get longer
    Promise.allSettled(
      listed
        .slice(0, 40)
        .map(({ id }) =>
          axios.get<ShowDetails>(`/tv/${id}`, { signal: controller.signal })
        )
    ).then((responses) => {
      if (controller.signal.aborted) return;
      setShows(
        responses
          .flatMap((response) =>
            response.status === "fulfilled" ? [response.value.data] : []
          )
          .filter((show) => show.next_episode_to_air?.air_date)
          .sort((a, b) =>
            a.next_episode_to_air!.air_date.localeCompare(
              b.next_episode_to_air!.air_date
            )
          )
      );
    });
    return () => controller.abort();
  }, []);

  if (shows.length === 0) return null;

  return (
    <section>
      <h2 className="mb-4 font-display text-xl font-semibold text-white">
        Next episodes from My List
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shows.map((show) => {
          const episode = show.next_episode_to_air!;
          return (
            <li key={show.id}>
              <Link
                to={`/info/tv/${show.id}?season=${episode.season_number}&episode=${episode.episode_number}`}
                className="glass-chip flex items-center gap-3.5 rounded-[20px] p-3 hover:border-white/30"
              >
                {show.poster_path && (
                  <img
                    src={tmdbImage(show.poster_path, "w185")}
                    alt=""
                    loading="lazy"
                    className="h-20 w-14 shrink-0 rounded-[12px] object-cover"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-amber-300">
                    {formatDay(episode.air_date, {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                  <p className="truncate text-sm font-semibold text-white">{show.name}</p>
                  <p className="truncate text-xs text-neutral-400">
                    S{episode.season_number} E{episode.episode_number}
                    {episode.name && ` · ${episode.name}`}
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Upcoming() {
  const [searchParams, setSearchParams] = useSearchParams();
  const firstMonth = today().slice(0, 7);
  const lastMonth = shiftMonth(firstMonth, MONTHS_AHEAD);
  const requested = searchParams.get("month") || "";
  const month =
    /^\d{4}-(0[1-9]|1[0-2])$/.test(requested) &&
    requested > firstMonth &&
    requested <= lastMonth
      ? requested
      : firstMonth;

  const [movies, setMovies] = useState<Movie[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    document.title = "Coming Soon - MovieZone";
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setMovies(null);
    setFailed(false);

    const nextMonth = new Date(`${shiftMonth(month, 1)}-01`);
    const lastDay = new Date(nextMonth.getTime() - 86_400_000)
      .toISOString()
      .slice(0, 10);
    const getPage = (page: number) =>
      axios.get("/discover/movie", {
        params: {
          page,
          include_adult: false,
          sort_by: "popularity.desc",
          "primary_release_date.gte": month === firstMonth ? today() : `${month}-01`,
          "primary_release_date.lte": lastDay,
        },
        signal: controller.signal,
      });

    Promise.all(Array.from({ length: PAGES_PER_MONTH }, (_, i) => getPage(i + 1)))
      .then((pages) => {
        const unique = new Map<number, Movie>();
        for (const { data } of pages) {
          for (const movie of data.results as Movie[]) {
            if (movie.poster_path) unique.set(movie.id, { ...movie, media_type: "movie" });
          }
        }
        setMovies([...unique.values()]);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [month, firstMonth]);

  const byDate = new Map<string, Movie[]>();
  for (const movie of movies ?? []) {
    byDate.set(movie.release_date, [...(byDate.get(movie.release_date) ?? []), movie]);
  }
  const days = [...byDate].sort(([a], [b]) => a.localeCompare(b));

  const goTo = (by: number) =>
    setSearchParams({ month: shiftMonth(month, by) }, { replace: true });

  return (
    <div className="mx-auto mt-[68px] min-h-screen max-w-7xl space-y-10 px-4 py-6 md:px-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Coming Soon
        </h1>
        <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
          Upcoming movies, and new episodes of the shows in My List.
        </p>
      </div>

      <YourShows />

      <section className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-white">
            {formatDay(`${month}-01`, { month: "long", year: "numeric" })}
          </h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => goTo(-1)}
              disabled={month === firstMonth}
              aria-label="Previous month"
              className="btn-glass h-10 w-10 p-0 disabled:opacity-40"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => goTo(1)}
              disabled={month === lastMonth}
              aria-label="Next month"
              className="btn-glass h-10 w-10 p-0 disabled:opacity-40"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {failed ? (
          <p className="text-sm text-amber-200">
            Couldn't load this month. Please try again later.
          </p>
        ) : !movies ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 12 }, (_, index) => (
              <div
                key={index}
                className="aspect-[2/3] animate-pulse rounded-[20px] bg-white/[0.04]"
              />
            ))}
          </div>
        ) : days.length === 0 ? (
          <p className="text-sm text-neutral-400">No releases announced yet.</p>
        ) : (
          days.map(([date, dayMovies]) => (
            <div
              key={date}
              className="flex flex-col gap-3 border-t border-white/10 pt-5 md:flex-row md:gap-6"
            >
              <h3 className="flex shrink-0 items-baseline gap-2 md:w-20 md:flex-col md:gap-0">
                <span className="font-display text-2xl font-bold text-white md:text-3xl">
                  {formatDay(date, { day: "numeric" })}
                </span>
                <span className="text-sm text-neutral-400">
                  {formatDay(date, { weekday: "long" })}
                </span>
              </h3>
              <div className="grid flex-1 grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {dayMovies.map((movie) => (
                  <MovieCard key={movie.id} movie={movie} />
                ))}
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

export default Upcoming;
