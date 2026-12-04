import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Dices, Share2 } from "lucide-react";
import toast from "react-hot-toast";
import axios from "../utils/axios";
import Thumbnail from "../components/Thumbnail";
import { Movie } from "../types/movie";
import ViewMode from "../components/common/ViewMode";
import Pagination from "../components/common/Pagination";
import FilterLayout from "../components/layout/FilterLayout";
import { LiquidSegmentedControl } from "../components/common/LiquidGlassControls";
import NoResults from "../components/common/NoResults";
import {
  buildDiscoverQuery,
  describeFilters,
  EMPTY_FILTERS,
  FilterOptions,
  filtersToParams,
  MediaType,
  parseFilters,
} from "../utils/discover";
import { shareLink } from "../utils/share";

const COPY = {
  movie: {
    path: "/movies",
    heading: "Movies",
    allTab: "All Movies",
    blurb: "Browse films by genre, year, rating, language or streaming service.",
  },
  tv: {
    path: "/tv",
    heading: "TV Series",
    allTab: "All Shows",
    blurb: "Explore trending series, complete season guides, and episode downloads.",
  },
};

const ITEMS_PER_PAGE = 20;
const SURPRISE_MAX_PAGES = 25; // the 500 most relevant matches; deeper pages are mostly obscure
const MAX_CACHE_ENTRIES = 30;

interface PageData {
  results: Movie[];
  totalResults: number;
}

const pageCache = new Map<string, PageData>();

async function fetchPage(
  type: MediaType,
  page: number,
  filters: FilterOptions,
  signal?: AbortSignal
): Promise<PageData> {
  const { endpoint, params } = buildDiscoverQuery(type, page, filters);
  const { data } = await axios.get(endpoint, { params, signal });
  return {
    results: (data.results || [])
      .filter((item: Movie) => item.backdrop_path && item.poster_path)
      .map((item: Movie) => ({
        ...item,
        media_type: type,
        title: item.title || item.name,
        release_date: item.release_date || item.first_air_date,
      })),
    totalResults: Math.min(data.total_results || 0, 500 * ITEMS_PER_PAGE),
  };
}

function Browse({ type }: { type: MediaType }) {
  const copy = COPY[type];
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const currentPage = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const viewMode = searchParams.get("view") === "list" ? "list" : "grid";

  // Keyed by string so unrelated URL changes (grid/list) don't refetch
  const filterKey = filtersToParams(parseFilters(searchParams)).toString();
  const filters = useMemo(
    () => parseFilters(new URLSearchParams(filterKey)),
    [filterKey]
  );
  const cacheKey = `${type}:${currentPage}:${filterKey}`;

  const [data, setData] = useState<PageData | undefined>(() =>
    pageCache.get(cacheKey)
  );
  const [loading, setLoading] = useState(!data);
  const [error, setError] = useState<string | null>(null);
  const [isPicking, setIsPicking] = useState(false);

  const description = describeFilters(type, filters);
  const shareTitle = [copy.heading, description || filters.tag]
    .filter(Boolean)
    .join(" · ");

  useEffect(() => {
    document.title = `${shareTitle} - MovieZone`;
  }, [shareTitle]);

  useEffect(() => {
    const cached = pageCache.get(cacheKey);
    setError(null);
    if (cached) {
      setData(cached);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    fetchPage(type, currentPage, filters, controller.signal)
      .then((next) => {
        if (pageCache.size >= MAX_CACHE_ENTRIES) {
          pageCache.delete(pageCache.keys().next().value!);
        }
        pageCache.set(cacheKey, next);
        setData(next);
        setLoading(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setData(undefined);
        setError(`Failed to load ${copy.heading}. Please try again later.`);
        setLoading(false);
      });
    return () => controller.abort();
  }, [cacheKey, type, currentPage, filters, copy.heading]);

  const applyFilters = (next: FilterOptions) => {
    const params = filtersToParams(next);
    if (viewMode === "list") params.set("view", "list");
    setSearchParams(params);
  };

  const handleViewModeChange = (mode: "grid" | "list") => {
    setSearchParams(
      (prev) => {
        prev.set("view", mode);
        return prev;
      },
      { replace: true }
    );
  };

  const handlePageChange = (page: number) => {
    setSearchParams((prev) => {
      prev.set("page", String(page));
      return prev;
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSurprise = async () => {
    setIsPicking(true);
    try {
      const pages = Math.min(
        Math.ceil((data?.totalResults ?? 0) / ITEMS_PER_PAGE),
        SURPRISE_MAX_PAGES
      );
      const page = 1 + Math.floor(Math.random() * pages);
      const { results } = await fetchPage(type, page, filters);
      // A page can be empty once titles without artwork are removed
      const pool = results.length ? results : data?.results ?? [];
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick) navigate(`/info/${type}/${pick.id}`);
    } catch {
      toast.error("Couldn't pick a title, try again");
    } finally {
      setIsPicking(false);
    }
  };

  const results = data?.results ?? [];
  const gridClass =
    viewMode === "grid"
      ? "grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4"
      : "flex flex-col gap-4";

  return (
    <div className="mt-[68px] min-h-screen">
      <FilterLayout type={type} filters={filters} onFilterChange={applyFilters}>
        <div className="space-y-6 pb-8">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="pr-14 md:pr-0">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {copy.heading}
              </h1>
              <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                {description || copy.blurb}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSurprise}
                disabled={isPicking || loading || results.length === 0}
                className="btn-glass h-10 px-4 text-xs sm:text-sm disabled:opacity-50"
              >
                <Dices className={`h-4 w-4 ${isPicking ? "animate-spin" : ""}`} />
                Surprise me
              </button>
              <button
                type="button"
                onClick={() =>
                  shareLink(
                    `${shareTitle} - MovieZone`,
                    `${copy.path}${filterKey && `?${filterKey}`}`
                  )
                }
                className="btn-glass h-10 px-4 text-xs sm:text-sm"
              >
                <Share2 className="h-4 w-4" />
                Share
              </button>
              <ViewMode viewMode={viewMode} onViewChange={handleViewModeChange} />
            </div>
          </div>

          <div className="overflow-x-auto scrollbar-none -mx-1 px-1">
            <LiquidSegmentedControl<string>
              layoutId={`${type}-discovery-tag-lens`}
              value={filters.tag}
              onChange={(tag) => applyFilters({ ...filters, tag })}
              options={[
                { value: "", label: copy.allTab },
                { value: "Trending Now", label: "Trending" },
                { value: "New Releases", label: "New Releases" },
                { value: "Popular", label: "Popular" },
                { value: "Award Winners", label: "Top Rated" },
              ]}
              className="w-max"
            />
          </div>

          <div className="min-h-[420px]">
            {loading ? (
              <div className={gridClass}>
                {[...Array(12)].map((_, index) => (
                  <div
                    key={index}
                    className={`glass-chip animate-pulse w-full rounded-[22px] ${
                      viewMode === "grid" ? "aspect-[2/3]" : "h-[200px]"
                    }`}
                  />
                ))}
              </div>
            ) : error ? (
              <div className="glass-chip border-amber-400/30 text-amber-200 px-4 py-3 rounded-[18px] text-sm">
                {error}
              </div>
            ) : results.length > 0 ? (
              <div className={gridClass}>
                {results.map((item) => (
                  <Thumbnail key={item.id} movie={item} viewMode={viewMode} />
                ))}
              </div>
            ) : (
              <NoResults
                description={description}
                onReset={() => applyFilters(EMPTY_FILTERS)}
              />
            )}
          </div>

          {!loading && results.length > 0 && (
            <Pagination
              currentPage={currentPage}
              totalItems={data?.totalResults ?? 0}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={handlePageChange}
            />
          )}
        </div>
      </FilterLayout>
    </div>
  );
}

export default Browse;
