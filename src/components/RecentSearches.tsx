import { useState } from "react";
import { History } from "lucide-react";
import { Link } from "react-router-dom";
import { clearRecentSearches, getRecentSearches } from "../utils/recentSearches";

export default function RecentSearches({ onSelect }: { onSelect?: () => void }) {
  const [searches, setSearches] = useState(getRecentSearches);
  if (searches.length === 0) return null;

  return (
    <div className="mt-4">
      <div className="mb-2 flex items-center justify-between px-1 text-xs text-neutral-400">
        <span>Recent searches</span>
        <button
          type="button"
          onClick={() => {
            clearRecentSearches();
            setSearches([]);
          }}
          className="rounded-full px-2 py-1 hover:text-white"
        >
          Clear
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {searches.map((query) => (
          <Link
            key={query}
            to={`/search?q=${encodeURIComponent(query)}`}
            onClick={onSelect}
            className="glass-chip flex max-w-full items-center gap-2 rounded-full px-3.5 py-2 text-sm text-neutral-200 hover:border-white/30 hover:text-white"
          >
            <History className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
            <span className="truncate">{query}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
