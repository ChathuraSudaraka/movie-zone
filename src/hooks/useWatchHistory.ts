import { useState, useEffect } from 'react';

// v2: the first version also stored titles that were only opened, never played
const HISTORY_KEY = 'moviezone_watch_history_v2';

export interface WatchItem {
  id: string;
  title: string;
  posterPath: string;
  mediaType: 'movie' | 'tv';
  watchedAt: string;
  /** The last episode played, TV only. */
  season?: number;
  episode?: number;
}

let cachedHistory: WatchItem[] | null = null;
const historyListeners = new Set<() => void>();

function getHistory(): WatchItem[] {
  if (cachedHistory !== null) return cachedHistory;
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    cachedHistory = raw ? (JSON.parse(raw) as WatchItem[]) : [];
  } catch {
    cachedHistory = [];
  }
  return cachedHistory;
}

function notifyHistoryListeners() {
  historyListeners.forEach((fn) => fn());
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === HISTORY_KEY || e.key === null) {
      cachedHistory = null;
      notifyHistoryListeners();
    }
  });
}

function saveHistory(history: WatchItem[]) {
  cachedHistory = history;
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Ignore storage errors
  }
  notifyHistoryListeners();
}

// Movie and TV ids overlap on TMDB, so both fields identify a title
const isSameTitle = (a: WatchItem, b: Pick<WatchItem, 'id' | 'mediaType'>) =>
  a.id === b.id && a.mediaType === b.mediaType;

export function addToWatchHistory(item: {
  id: number;
  title: string;
  poster_path: string;
  media_type: 'movie' | 'tv';
  season?: number;
  episode?: number;
}) {
  const entry: WatchItem = {
    id: String(item.id),
    title: item.title,
    posterPath: item.poster_path,
    mediaType: item.media_type,
    watchedAt: new Date().toISOString(),
    season: item.season,
    episode: item.episode,
  };
  saveHistory(
    [entry, ...getHistory().filter((h) => !isSameTitle(h, entry))].slice(0, 100)
  );
}

export function removeFromWatchHistory(item: WatchItem) {
  saveHistory(getHistory().filter((h) => !isSameTitle(h, item)));
}

export function useWatchHistory() {
  const [watchHistory, setWatchHistory] = useState<WatchItem[]>(() => getHistory());

  useEffect(() => {
    const listener = () => setWatchHistory(getHistory());
    historyListeners.add(listener);
    return () => {
      historyListeners.delete(listener);
    };
  }, []);

  return { watchHistory, addToWatchHistory };
}
