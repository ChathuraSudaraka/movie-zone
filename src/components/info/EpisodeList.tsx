import React, { useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { SlidersHorizontal, Info, Loader2 } from "lucide-react";
import EpisodeItem from "./EpisodeItem";
import Pagination from "../common/Pagination";
import { LiquidSegmentedControl } from "../common/LiquidGlassControls";
import { TMDBEpisode } from "@/types/movie";
import { TorrentInfo } from "@/types/torrent";
import { isLowRamOrReducedMotion } from "../../utils/downloadCache";

interface EpisodeListProps {
  episodes: TMDBEpisode[];
  selectedSeason: number;
  onWatch: (episode: TMDBEpisode) => void;
  torrents: { [key: string]: TorrentInfo[] };
  selectedQuality: string;
  setSelectedQuality: (quality: string) => void;
  /** null opens the page that contains the active episode. */
  currentPage: number | null;
  setCurrentPage: (page: number) => void;
  itemsPerPage: number;
  activeEpisode: number;
  showTitle: string;
  tmdbId?: string;
  loadingTorrents?: number[];
  isFetchingTorrents?: boolean;
}

const QUALITY_OPTIONS = [
  { value: "All", label: "All Qualities" },
  { value: "2160p", label: "4K" },
  { value: "1080p", label: "1080p" },
  { value: "720p", label: "720p" },
  { value: "480p", label: "480p" },
];

const EMPTY_TORRENTS: TorrentInfo[] = [];
const NOOP = () => {};

const EpisodeList = React.memo(
  ({
    episodes,
    selectedSeason,
    onWatch,
    torrents,
    selectedQuality,
    setSelectedQuality,
    currentPage: requestedPage,
    setCurrentPage,
    itemsPerPage,
    activeEpisode,
    showTitle,
    tmdbId,
    loadingTorrents = [],
    isFetchingTorrents = false,
  }: EpisodeListProps) => {
    const activeRef = useRef<HTMLDivElement>(null);
    const [searchParams] = useSearchParams();
    const linkedEpisode = searchParams.get("episode");
    const reduceMotion = isLowRamOrReducedMotion();

    // Searched rather than divided: some seasons don't number from 1
    const activeIndex = episodes.findIndex(
      (episode) => episode.episode_number === activeEpisode
    );
    const currentPage =
      requestedPage ?? Math.floor(Math.max(0, activeIndex) / itemsPerPage) + 1;

    useEffect(() => {
      if (linkedEpisode) activeRef.current?.scrollIntoView({ block: "center" });
    }, [linkedEpisode]);

    const currentEpisodes = useMemo(() => {
      if (!Array.isArray(episodes)) return [];
      const startIndex = (currentPage - 1) * itemsPerPage;
      return episodes.slice(startIndex, startIndex + itemsPerPage);
    }, [episodes, currentPage, itemsPerPage]);

    const loadingTorrentsSet = useMemo(
      () => new Set(loadingTorrents),
      [loadingTorrents]
    );

    const filteredTorrentsByEpisode = useMemo(() => {
      const result: Record<number, TorrentInfo[]> = {};
      for (const episode of currentEpisodes) {
        const episodeTorrents = torrents[`${episode.episode_number}`];
        if (!episodeTorrents || episodeTorrents.length === 0) {
          result[episode.episode_number] = EMPTY_TORRENTS;
          continue;
        }

        if (selectedQuality === "All") {
          const qualityGroups: Record<string, TorrentInfo> = {};
          for (const torrent of episodeTorrents) {
            if (!qualityGroups[torrent.quality]) {
              qualityGroups[torrent.quality] = torrent;
            }
          }
          result[episode.episode_number] = Object.values(qualityGroups);
        } else {
          result[episode.episode_number] = episodeTorrents
            .filter((t) => t.quality === selectedQuality)
            .slice(0, 3);
        }
      }
      return result;
    }, [currentEpisodes, torrents, selectedQuality]);

    const watchHandlers = useMemo(() => {
      const handlers = new Map<number, () => void>();
      for (const episode of currentEpisodes) {
        handlers.set(episode.id, () => onWatch(episode));
      }
      return handlers;
    }, [currentEpisodes, onWatch]);

    const listTransitionKey = `${selectedSeason}-${selectedQuality}-${currentPage}`;

    return (
      <div className="space-y-4">
        {/* Frosted Quality Bar + Count */}
        <div className="glass-chip flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-[20px]">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-neutral-400 text-xs sm:text-sm font-medium">
              <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-300" />
              <span>Quality</span>
            </div>
            <LiquidSegmentedControl<string>
              layoutId="tv-episode-quality-lens"
              value={selectedQuality}
              onChange={setSelectedQuality}
              options={QUALITY_OPTIONS}
            />
          </div>

          <div className="flex items-center gap-2.5 text-xs text-neutral-400">
            {isFetchingTorrents && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/10 text-neutral-200">
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Syncing links...</span>
              </span>
            )}
            <span>
              Season {selectedSeason} • {episodes.length}{" "}
              {episodes.length === 1 ? "episode" : "episodes"}
            </span>
          </div>
        </div>

        {/* Episodes List */}
        {!Array.isArray(episodes) || episodes.length === 0 ? (
          <div className="glass-chip flex items-center gap-3.5 p-6 rounded-[20px]">
            <Info className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-white">
                No Episodes Available
              </p>
              <p className="text-xs sm:text-sm text-neutral-400">
                {selectedQuality === "All"
                  ? "No episodes found for this season."
                  : `No episodes matched ${selectedQuality}. Try selecting All Qualities.`}
              </p>
            </div>
          </div>
        ) : (
          <motion.div
            key={listTransitionKey}
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
            className="space-y-3"
          >
            {currentEpisodes.map((episode, index) => (
              <motion.div
                key={episode.id}
                ref={
                  episode.episode_number === activeEpisode ? activeRef : undefined
                }
                initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.2,
                  delay: reduceMotion ? 0 : Math.min(index * 0.03, 0.12),
                  ease: [0.32, 0.72, 0, 1],
                }}
              >
                <EpisodeItem
                  episode={episode}
                  isActive={episode.episode_number === activeEpisode}
                  showTitle={showTitle}
                  onWatch={watchHandlers.get(episode.id) ?? NOOP}
                  torrents={
                    filteredTorrentsByEpisode[episode.episode_number] ??
                    EMPTY_TORRENTS
                  }
                  selectedQuality={selectedQuality}
                  tmdbId={tmdbId}
                  isLoadingTorrents={
                    isFetchingTorrents ||
                    loadingTorrentsSet.has(episode.episode_number)
                  }
                />
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* Pagination */}
        {episodes.length > itemsPerPage && (
          <div className="pt-2">
            <Pagination
              currentPage={currentPage}
              totalItems={episodes.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </div>
    );
  }
);

export default EpisodeList;
