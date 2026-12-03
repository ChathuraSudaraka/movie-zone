import { TMDBEpisode } from "@/types/movie";
import { MovieDetails, TorrentInfo } from "@/types/torrent";

interface TimedEntry<T> {
  value: T;
  expiresAt: number;
}

class BoundedSessionCache<T> {
  private memory = new Map<string, TimedEntry<T>>();
  private readonly storageKey: string;
  private readonly maxEntries: number;
  private readonly ttlMs: number;
  private hydrated = false;

  constructor(storageKey: string, maxEntries: number, ttlMs: number) {
    this.storageKey = storageKey;
    this.maxEntries = maxEntries;
    this.ttlMs = ttlMs;
  }

  private hydrate() {
    if (this.hydrated || typeof window === "undefined") return;
    this.hydrated = true;
    try {
      const raw = window.sessionStorage.getItem(this.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as [string, TimedEntry<T>][];
      if (!Array.isArray(parsed)) return;
      const now = Date.now();
      for (const [k, entry] of parsed) {
        if (entry && typeof entry.expiresAt === "number" && entry.expiresAt > now) {
          this.memory.set(k, entry);
        }
      }
    } catch {
      // Ignore storage read/parse errors (private mode, corrupted data, etc.)
    }
  }

  private persist() {
    if (typeof window === "undefined") return;
    try {
      const entries = Array.from(this.memory.entries()).slice(-this.maxEntries);
      window.sessionStorage.setItem(this.storageKey, JSON.stringify(entries));
    } catch {
      // Quota exceeded or sessionStorage disabled — fall back to memory only
    }
  }

  get(key: string): T | undefined {
    this.hydrate();
    const entry = this.memory.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= Date.now()) {
      this.memory.delete(key);
      return undefined;
    }
    // Refresh LRU order
    this.memory.delete(key);
    this.memory.set(key, entry);
    return entry.value;
  }

  has(key: string): boolean {
    return this.get(key) !== undefined;
  }

  set(key: string, value: T, customTtlMs?: number): void {
    this.hydrate();
    if (this.memory.has(key)) {
      this.memory.delete(key);
    } else if (this.memory.size >= this.maxEntries) {
      const oldestKey = this.memory.keys().next().value;
      if (oldestKey !== undefined) {
        this.memory.delete(oldestKey);
      }
    }
    this.memory.set(key, {
      value,
      expiresAt: Date.now() + (customTtlMs ?? this.ttlMs),
    });
    this.persist();
  }
}

export interface CachedYtsEntry {
  status: "ok" | "not_found";
  ytsMovie: MovieDetails | null;
  torrents: TorrentInfo[];
}

export type GroupedShowTorrents = {
  [season: number]: { [ep: number]: TorrentInfo[] };
};

export interface CachedEztvEntry {
  grouped: GroupedShowTorrents;
  complete: boolean;
}

const TEN_MINUTES = 10 * 60 * 1000;
const THIRTY_MINUTES = 30 * 60 * 1000;
const PREFERRED_ROUTE_KEY = "mz:yts:preferred_route:v1";

export const ytsMovieCache = new BoundedSessionCache<CachedYtsEntry>(
  "mz:yts:movies:v1",
  40,
  THIRTY_MINUTES
);

export const eztvShowCache = new BoundedSessionCache<CachedEztvEntry>(
  "mz:eztv:shows:v1",
  25,
  THIRTY_MINUTES
);

export const seasonEpisodesCache = new BoundedSessionCache<TMDBEpisode[]>(
  "mz:tmdb:seasons:v1",
  45,
  THIRTY_MINUTES
);

let preferredYtsRouteMem: { route: string; expiresAt: number } | null = null;

export function getPreferredYtsRoute(): string | null {
  const now = Date.now();
  if (preferredYtsRouteMem) {
    if (preferredYtsRouteMem.expiresAt > now) {
      return preferredYtsRouteMem.route;
    }
    preferredYtsRouteMem = null;
  }

  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PREFERRED_ROUTE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { route: string; expiresAt: number };
    if (parsed?.route && parsed.expiresAt > now) {
      preferredYtsRouteMem = parsed;
      return parsed.route;
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

export function setPreferredYtsRoute(route: string | null): void {
  if (!route) {
    preferredYtsRouteMem = null;
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(PREFERRED_ROUTE_KEY);
      } catch {
        // Ignore
      }
    }
    return;
  }

  const entry = { route, expiresAt: Date.now() + TEN_MINUTES };
  preferredYtsRouteMem = entry;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(PREFERRED_ROUTE_KEY, JSON.stringify(entry));
    } catch {
      // Ignore
    }
  }
}

export function isLowRamOrReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  if (document.documentElement.dataset.lowRam === "true") return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}
