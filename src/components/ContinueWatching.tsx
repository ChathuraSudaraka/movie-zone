import { Link } from "react-router-dom";
import { XIcon } from "lucide-react";
import { removeFromWatchHistory, useWatchHistory } from "../hooks/useWatchHistory";
import { tmdbImage } from "../utils/requests";

/** Home row of recently played titles. Info reopens each show at the last episode. */
export default function ContinueWatching() {
  const { watchHistory } = useWatchHistory();
  if (watchHistory.length === 0) return null;

  return (
    <div className="mb-10 md:mb-12">
      <h2 className="mb-1 px-4 font-display text-xl font-semibold tracking-tight text-white md:px-8 md:text-2xl lg:px-16 lg:text-[1.65rem]">
        Continue Watching
      </h2>
      <ul className="flex gap-4 overflow-x-auto overscroll-x-contain scrollbar-hide px-4 py-4 md:px-8 lg:px-16">
        {watchHistory.slice(0, 20).map((item) => (
          <li
            key={`${item.mediaType}-${item.id}`}
            className="group relative w-[130px] flex-none sm:w-[160px] md:w-[180px]"
          >
            <Link
              to={`/info/${item.mediaType}/${item.id}`}
              className="block rounded-[20px] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <div className="relative aspect-[2/3] overflow-hidden rounded-[20px] bg-ink-900 ring-1 ring-white/10 transition-shadow group-hover:ring-white/30">
                {item.posterPath && (
                  <img
                    src={tmdbImage(item.posterPath, "w342")}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                )}
                {item.season && (
                  <span className="absolute bottom-2 left-2 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-white">
                    S{item.season} E{item.episode}
                  </span>
                )}
              </div>
              <p className="mt-2 truncate text-sm font-medium text-neutral-200">
                {item.title}
              </p>
            </Link>
            <button
              type="button"
              onClick={() => removeFromWatchHistory(item)}
              aria-label={`Remove ${item.title} from Continue Watching`}
              title="Remove"
              className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white transition-opacity hover:bg-black/90 focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
            >
              <XIcon className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
