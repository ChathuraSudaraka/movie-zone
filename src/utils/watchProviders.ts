import axios from "./axios";
import { MediaType } from "./discover";

export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
  display_priorities?: Record<string, number>;
}

const cache = new Map<string, Promise<WatchProvider[]>>();

/** The most prominent streaming services in a region (empty where TMDB has no data). */
export function getWatchProviders(type: MediaType, region: string) {
  const key = `${type}:${region}`;
  let request = cache.get(key);
  if (!request) {
    request = axios
      .get<{ results: WatchProvider[] }>(`/watch/providers/${type}`, {
        params: { watch_region: region },
      })
      .then(({ data }) =>
        data.results
          .filter((provider) => !/Channel/i.test(provider.provider_name))
          .sort(
            (a, b) =>
              (a.display_priorities?.[region] ?? 999) -
              (b.display_priorities?.[region] ?? 999)
          )
          .slice(0, 12)
      );
    request.catch(() => cache.delete(key));
    cache.set(key, request);
  }
  return request;
}
