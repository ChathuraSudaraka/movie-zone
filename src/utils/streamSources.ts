import { VideoSourceOption } from "../context/VideoModalContext";

/** The first server is the default. Both refuse to play in a sandboxed iframe. */
export const STREAM_SERVERS = [
  {
    key: "vidlink",
    name: "VidLink",
    description: "Fewer popups",
    baseUrl: "https://vidlink.pro",
  },
  {
    key: "vidsrc",
    name: "VidSrc",
    description: "Try this if a title is missing",
    baseUrl: "https://vidsrc.to/embed",
  },
];

/** Player links for a movie, or for one episode when season and episode are given. */
export function getStreamSources(
  tmdbId: number | string,
  episode?: { season: number; episode: number }
): VideoSourceOption[] {
  const path = episode
    ? `tv/${tmdbId}/${episode.season}/${episode.episode}`
    : `movie/${tmdbId}`;
  return STREAM_SERVERS.map(({ key, name, baseUrl }) => ({
    key,
    name,
    url: `${baseUrl}/${path}`,
  }));
}
