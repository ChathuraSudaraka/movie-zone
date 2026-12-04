import React, { useEffect, useState } from "react";
import { FiFilter, FiChevronDown, FiRefreshCw } from "react-icons/fi";
import {
  MdLanguage,
  MdLocalFireDepartment,
  MdOutlineCategory,
  MdOutlineTv,
} from "react-icons/md";
import { BsCalendar3, BsClock, BsStar, BsStarFill } from "react-icons/bs";
import { TbArrowsSort } from "react-icons/tb";
import { XIcon } from "lucide-react";
import {
  countryName,
  DEFAULT_SORT,
  EMPTY_FILTERS,
  FilterOptions,
  GENRES,
  languageName,
  MediaType,
  RUNTIMES,
} from "@/utils/discover";
import { getWatchProviders, WatchProvider } from "@/utils/watchProviders";

interface FilterProps {
  type: MediaType;
  filters: FilterOptions;
  onChange: (filters: FilterOptions) => void;
  onClose?: () => void;
  onApply?: () => void;
  isMobile?: boolean;
}

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 1919 }, (_, i) =>
  String(CURRENT_YEAR - i)
);
const RATINGS = ["9", "8", "7", "6", "5"];

const byName =
  (name: (code: string) => string) =>
  (a: string, b: string) =>
    name(a).localeCompare(name(b));

const LANGUAGES = [
  "ar", "cn", "da", "de", "en", "es", "fr", "hi", "id", "it", "ja", "ko", "ml",
  "nl", "no", "pl", "pt", "ru", "si", "sv", "ta", "te", "th", "tr", "zh",
].sort(byName(nameLanguage));
const COUNTRIES = [
  "AR", "AU", "BE", "BR", "CA", "CN", "DE", "DK", "ES", "FR", "GB", "HK", "ID",
  "IE", "IN", "IT", "JP", "KR", "LK", "MX", "NL", "NO", "NZ", "PL", "SE", "TH",
  "TR", "TW", "US", "ZA",
].sort(byName(countryName));

// TMDB files Cantonese under "cn", which is not a real language code
function nameLanguage(code: string) {
  return code === "cn" ? "Cantonese" : languageName(code);
}

const SORT_OPTIONS = [
  { value: DEFAULT_SORT, label: "Popular", icon: MdLocalFireDepartment },
  { value: "vote_average.desc", label: "Top Rated", icon: BsStarFill },
  { value: "release_date.desc", label: "Newest", icon: BsCalendar3 },
  { value: "release_date.asc", label: "Oldest", icon: BsCalendar3 },
];

function guessRegion() {
  const region = navigator.language.split("-")[1]?.toUpperCase() ?? "";
  return COUNTRIES.includes(region) ? region : "US";
}

const toggle = (list: string, value: string) => {
  const values = list ? list.split(",") : [];
  return (
    values.includes(value)
      ? values.filter((item) => item !== value)
      : [...values, value]
  ).join(",");
};

const FilterSection: React.FC<{
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
}> = ({ title, icon: Icon, children }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className="border-b border-white/10 last:border-0">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
        className="w-full flex items-center justify-between p-3.5 sm:p-4 hover:bg-white/[0.04] transition-colors duration-200 group"
      >
        <div className="flex items-center gap-3 text-neutral-200">
          <Icon className="w-4 h-4 text-neutral-300" />
          <span className="text-sm font-medium group-hover:text-white transition-colors">
            {title}
          </span>
        </div>
        <FiChevronDown
          className={`w-4 h-4 text-neutral-400 transition-transform duration-300 group-hover:text-white ${
            isExpanded ? "rotate-180" : "rotate-0"
          }`}
        />
      </button>
      {isExpanded && (
        <div className="px-3.5 pb-4 pt-1 sm:px-4">{children}</div>
      )}
    </div>
  );
};

const Chip: React.FC<{
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}> = ({ active, onClick, children, className = "" }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={`flex items-center justify-center gap-2 px-2.5 py-2 text-xs sm:text-[13px] rounded-[14px] border transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
      active
        ? "bg-white/[0.14] text-white border-white/20 font-semibold"
        : "bg-white/[0.04] text-neutral-300 border-white/10 hover:bg-white/10 hover:text-white"
    } ${className}`}
  >
    {children}
  </button>
);

const Select: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}> = ({ label, value, onChange, children }) => (
  <label className="block min-w-0">
    <span className="mb-1.5 block text-[11px] text-neutral-500">{label}</span>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-[14px] border border-white/10 bg-ink-800 px-2.5 py-2 text-xs sm:text-[13px] text-neutral-200 focus:border-white/30 focus:outline-none"
    >
      {children}
    </select>
  </label>
);

export default function Filter({
  type,
  filters,
  onChange,
  onClose,
  onApply,
  isMobile,
}: FilterProps) {
  const [providers, setProviders] = useState<WatchProvider[]>([]);
  const region = filters.region || guessRegion();

  useEffect(() => {
    let cancelled = false;
    getWatchProviders(type, region)
      .then((list) => !cancelled && setProviders(list))
      .catch(() => !cancelled && setProviders([]));
    return () => {
      cancelled = true;
    };
  }, [type, region]);

  const update = (changes: Partial<FilterOptions>) =>
    onChange({ ...filters, ...changes });
  const set = (key: keyof FilterOptions) => (value: string) =>
    update({ [key]: value });

  const genres = filters.genre.split(",");
  const selectedProviders = filters.provider.split(",");

  return (
    <div
      className={`w-full flex flex-col bg-transparent ${
        isMobile ? "h-dvh" : "h-full"
      }`}
    >
      <div className="z-20 shrink-0 p-4 border-b border-white/10 bg-ink-900/95 flex items-center justify-between">
        <h3 className="text-base font-semibold text-white flex items-center gap-2.5">
          <FiFilter className="w-4 h-4 text-neutral-300" />
          <span>Filters</span>
        </h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChange({ ...EMPTY_FILTERS, tag: filters.tag })}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-neutral-300 hover:text-white hover:bg-white/10 transition-colors group"
          >
            <FiRefreshCw className="w-3.5 h-3.5 group-hover:rotate-180 transition-transform duration-500" />
            <span className="text-xs font-medium">Reset</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close filters"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-neutral-300 hover:bg-white/15 hover:text-white transition-colors"
            >
              <XIcon className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain">
        <FilterSection title="Genres" icon={MdOutlineCategory}>
          <div className="grid grid-cols-2 gap-2">
            {GENRES[type].map(({ slug, name }) => (
              <Chip
                key={slug}
                active={genres.includes(slug)}
                onClick={() => update({ genre: toggle(filters.genre, slug) })}
              >
                {name}
              </Chip>
            ))}
          </div>
        </FilterSection>

        <FilterSection title="Year" icon={BsCalendar3}>
          <div className="grid grid-cols-2 gap-2">
            <Select label="From" value={filters.from} onChange={set("from")}>
              <option value="">Any</option>
              {YEARS.filter((year) => !filters.to || year <= filters.to).map(
                (year) => (
                  <option key={year}>{year}</option>
                )
              )}
            </Select>
            <Select label="To" value={filters.to} onChange={set("to")}>
              <option value="">Any</option>
              {YEARS.filter((year) => !filters.from || year >= filters.from).map(
                (year) => (
                  <option key={year}>{year}</option>
                )
              )}
            </Select>
          </div>
        </FilterSection>

        <FilterSection title="Minimum rating" icon={BsStar}>
          <div className="grid grid-cols-5 gap-1.5">
            {RATINGS.map((rating) => (
              <Chip
                key={rating}
                active={filters.rating === rating}
                onClick={() =>
                  update({ rating: filters.rating === rating ? "" : rating })
                }
              >
                {rating}+
              </Chip>
            ))}
          </div>
        </FilterSection>

        <FilterSection
          title={type === "tv" ? "Episode length" : "Length"}
          icon={BsClock}
        >
          <div className="grid grid-cols-1 gap-2">
            {RUNTIMES[type].map(({ value, label }) => (
              <Chip
                key={value}
                active={filters.runtime === value}
                onClick={() =>
                  update({ runtime: filters.runtime === value ? "" : value })
                }
              >
                {label}
              </Chip>
            ))}
          </div>
        </FilterSection>

        <FilterSection title="Language & country" icon={MdLanguage}>
          <div className="grid grid-cols-2 gap-2">
            <Select
              label="Original language"
              value={filters.language}
              onChange={set("language")}
            >
              <option value="">Any</option>
              {LANGUAGES.map((code) => (
                <option key={code} value={code}>
                  {nameLanguage(code)}
                </option>
              ))}
            </Select>
            <Select
              label="Made in"
              value={filters.country}
              onChange={set("country")}
            >
              <option value="">Any</option>
              {COUNTRIES.map((code) => (
                <option key={code} value={code}>
                  {countryName(code)}
                </option>
              ))}
            </Select>
          </div>
        </FilterSection>

        <FilterSection title="Streaming on" icon={MdOutlineTv}>
          <Select
            label="Available in"
            value={region}
            onChange={(value) => update({ region: value, provider: "" })}
          >
            {COUNTRIES.map((code) => (
              <option key={code} value={code}>
                {countryName(code)}
              </option>
            ))}
          </Select>
          {providers.length > 0 ? (
            <div className="mt-3 grid grid-cols-6 gap-2">
              {providers.map((provider) => {
                const id = String(provider.provider_id);
                const active = selectedProviders.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    title={provider.provider_name}
                    aria-label={provider.provider_name}
                    aria-pressed={active}
                    onClick={() =>
                      update({ provider: toggle(filters.provider, id), region })
                    }
                    className={`aspect-square overflow-hidden rounded-[10px] transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                      active
                        ? "ring-2 ring-white"
                        : "opacity-60 ring-1 ring-white/10 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={`https://image.tmdb.org/t/p/w92${provider.logo_path}`}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 text-xs text-neutral-500">
              No streaming data for this country.
            </p>
          )}
          <p className="mt-3 text-[11px] text-neutral-500">
            Streaming data by JustWatch
          </p>
        </FilterSection>

        <FilterSection title="Sort by" icon={TbArrowsSort}>
          <div className="grid grid-cols-2 gap-2">
            {SORT_OPTIONS.map(({ value, label, icon: Icon }) => (
              <Chip
                key={value}
                active={filters.sort === value}
                onClick={() => update({ sort: value })}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </Chip>
            ))}
          </div>
        </FilterSection>
      </div>

      {isMobile && (
        <div className="shrink-0 p-4 border-t border-white/10 bg-ink-900/95">
          <button
            type="button"
            onClick={onApply}
            className="btn-primary w-full py-3 px-4 text-sm"
          >
            Show results
          </button>
        </div>
      )}
    </div>
  );
}
