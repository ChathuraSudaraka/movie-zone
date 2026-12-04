import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ListPlus } from "lucide-react";
import toast from "react-hot-toast";
import axios from "../utils/axios";
import { MovieCard } from "../components/MovieCard";
import { Movie } from "../types/movie";
import { addToList, isInList } from "../utils/localList";
import { ListItem, parseListItems } from "../utils/sharedList";

const CHUNK = 20;

async function fetchTitle({ type, id }: ListItem, signal: AbortSignal): Promise<Movie | null> {
  try {
    const { data } = await axios.get(`/${type}/${id}`, { signal });
    return {
      ...data,
      media_type: type,
      title: data.title || data.name,
      release_date: data.release_date || data.first_air_date,
    };
  } catch {
    return null; // titles do get removed from TMDB
  }
}

function SharedList() {
  const [searchParams] = useSearchParams();
  const itemsParam = searchParams.get("items");
  const linked = parseListItems(itemsParam).length;
  const [titles, setTitles] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(linked > 0);
  const total = loading ? linked : titles.length;

  useEffect(() => {
    document.title = "Shared watchlist - MovieZone";
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const items = parseListItems(itemsParam);
    setTitles([]);
    setLoading(items.length > 0);

    (async () => {
      // In chunks so a long list shows up quickly and stays under TMDB's rate limit
      for (let start = 0; start < items.length; start += CHUNK) {
        const chunk = await Promise.all(
          items
            .slice(start, start + CHUNK)
            .map((item) => fetchTitle(item, controller.signal))
        );
        if (controller.signal.aborted) return;
        setTitles((prev) => [...prev, ...chunk.filter((title) => title !== null)]);
      }
      setLoading(false);
    })();
    return () => controller.abort();
  }, [itemsParam]);

  const handleSaveAll = () => {
    const missing = titles.filter(({ id }) => !isInList(id));
    // Added last to first, because the newest entry goes on top of My List
    [...missing].reverse().forEach(addToList);
    toast.success(
      missing.length
        ? `Added ${missing.length} ${missing.length === 1 ? "title" : "titles"} to My List`
        : "These are already in My List"
    );
  };

  if (!loading && titles.length === 0) {
    return (
      <div className="flex min-h-[80vh] flex-col items-center justify-center gap-5 px-4 text-center">
        <h1 className="font-display text-xl font-semibold text-white">
          This watchlist link is empty or broken
        </h1>
        <Link to="/" className="btn-primary px-6 py-3 text-sm">
          Browse MovieZone
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-[68px] min-h-screen px-4 py-6 md:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Shared watchlist
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            {total} {total === 1 ? "title" : "titles"} someone picked for you
          </p>
        </div>
        <button
          type="button"
          onClick={handleSaveAll}
          disabled={loading}
          className="btn-primary h-11 px-5 text-sm disabled:opacity-50"
        >
          <ListPlus className="h-4 w-4" />
          Add all to My List
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {titles.map((title) => (
          <MovieCard key={`${title.media_type}-${title.id}`} movie={title} />
        ))}
        {loading &&
          Array.from({ length: Math.min(10, total - titles.length) }, (_, index) => (
            <div
              key={index}
              className="aspect-[2/3] animate-pulse rounded-[20px] bg-white/[0.05]"
            />
          ))}
      </div>
    </div>
  );
}

export default SharedList;
