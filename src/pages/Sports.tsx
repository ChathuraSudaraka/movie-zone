import React, { useEffect, useState, useMemo, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Radio,
  Tv,
  CalendarDays,
  Play,
  Search,
  RefreshCw,
  Trophy,
  Clock,
  Link2,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  SportsChannel,
  SportsEvent,
  FEATURED_SPORTS,
  fetchSportsChannels,
  fetchTodaysSportsEvents,
  isLiveMatchStatus,
} from "../utils/sportsApi";
import { useVideoModal } from "../context/VideoModalContext";
import { LiquidSegmentedControl } from "../components/common/LiquidGlassControls";
import { isLowRamOrReducedMotion } from "../utils/downloadCache";
import { preconnectOrigin } from "../utils/streamPreconnect";

type SportsTab = "channels" | "matches";

const MATCH_FILTERS = ["All", ...FEATURED_SPORTS] as const;

function TeamLogo({ name, src }: { name: string; src?: string | null }) {
  const [failed, setFailed] = useState(false);

  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/[0.06] text-xs font-bold text-neutral-200">
      {src && !failed ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain p-1"
          onError={() => setFailed(true)}
        />
      ) : (
        name.slice(0, 1).toUpperCase() || "?"
      )}
    </span>
  );
}

function EventMatchup({ event }: { event: SportsEvent }) {
  const hasScore =
    event.intHomeScore != null && event.intAwayScore != null;

  if (!event.strHomeTeam && !event.strAwayTeam) {
    return (
      <div className="flex min-w-0 items-center justify-between gap-3">
        <h3 className="min-w-0 text-sm sm:text-base font-semibold leading-snug text-white">
          {event.strEvent}
        </h3>
        {hasScore && (
          <span className="shrink-0 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-xs sm:text-sm font-bold text-white">
            {event.intHomeScore} - {event.intAwayScore}
          </span>
        )}
      </div>
    );
  }

  const home = event.strHomeTeam || event.strEvent;
  const away = event.strAwayTeam || "TBD";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <TeamLogo name={home} src={event.strHomeTeamBadge} />
        <span className="truncate text-xs sm:text-sm font-semibold text-white">
          {home}
        </span>
      </div>
      <span className="rounded-lg border border-white/10 bg-white/[0.06] px-2.5 py-1.5 text-xs sm:text-sm font-bold tabular-nums text-white">
        {hasScore ? `${event.intHomeScore} - ${event.intAwayScore}` : "VS"}
      </span>
      <div className="flex min-w-0 items-center justify-end gap-2">
        <span className="truncate text-right text-xs sm:text-sm font-semibold text-white">
          {away}
        </span>
        <TeamLogo name={away} src={event.strAwayTeamBadge} />
      </div>
    </div>
  );
}

function Sports() {
  const { openModal } = useVideoModal();
  const reduceMotion = isLowRamOrReducedMotion();

  const [activeTab, setActiveTab] = useState<SportsTab>("channels");
  const [channels, setChannels] = useState<SportsChannel[]>([]);
  const [channelsLoading, setChannelsLoading] = useState(true);
  const [channelsError, setChannelsError] = useState(false);

  const [events, setEvents] = useState<SportsEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [selectedSport, setSelectedSport] = useState<string>("All");

  const [searchQuery, setSearchQuery] = useState("");
  const [customStreamUrl, setCustomStreamUrl] = useState("");
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});
  const [refreshNonce, setRefreshNonce] = useState(0);

  useEffect(() => {
    document.title = "Sports Live - MovieZone";
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setChannelsLoading(true);
    setChannelsError(false);

    fetchSportsChannels(controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) {
          setChannels(list);
          setChannelsLoading(false);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.name === "AbortError") return;
        console.error("Failed to fetch sports channels:", err);
        setChannelsError(true);
        setChannelsLoading(false);
      });

    return () => controller.abort();
  }, [refreshNonce]);

  useEffect(() => {
    const controller = new AbortController();
    setEventsLoading(true);

    fetchTodaysSportsEvents(controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) {
          setEvents(list);
          setEventsLoading(false);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.name === "AbortError") return;
        console.error("Failed to fetch sports events:", err);
        setEventsLoading(false);
      });

    return () => controller.abort();
  }, [refreshNonce]);

  const filteredChannels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return channels;
    return channels.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.group && c.group.toLowerCase().includes(q))
    );
  }, [channels, searchQuery]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (selectedSport !== "All" && ev.strSport !== selectedSport) {
        return false;
      }
      if (!q) return true;
      return (
        ev.strEvent.toLowerCase().includes(q) ||
        ev.strLeague.toLowerCase().includes(q) ||
        (ev.strHomeTeam?.toLowerCase().includes(q) ?? false) ||
        (ev.strAwayTeam?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [events, selectedSport, searchQuery]);

  const liveMatchCount = useMemo(
    () => events.filter((e) => isLiveMatchStatus(e.strStatus)).length,
    [events]
  );
  const liveEvents = useMemo(
    () => events.filter((event) => isLiveMatchStatus(event.strStatus)).slice(0, 4),
    [events]
  );

  const handleWatchChannel = useCallback(
    (channel: SportsChannel) => {
      const backupChannels = filteredChannels
        .slice(0, 6)
        .map((ch, idx) => ({
          key: `ch-${idx}`,
          name: ch.name.length > 18 ? `${ch.name.slice(0, 16)}…` : ch.name,
          url: ch.url,
        }));

      const hasCurrent = backupChannels.some((b) => b.url === channel.url);
      const sources = hasCurrent
        ? backupChannels
        : [
            {
              key: "ch-current",
              name:
                channel.name.length > 18
                  ? `${channel.name.slice(0, 16)}…`
                  : channel.name,
              url: channel.url,
            },
            ...backupChannels.slice(0, 5),
          ];

      const activeKey =
        sources.find((s) => s.url === channel.url)?.key || sources[0]?.key;

      openModal(channel.url, {
        title: channel.name,
        kind: "live",
        sources,
        activeSourceKey: activeKey,
      });
    },
    [filteredChannels, openModal]
  );

  const handleCustomStreamSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = customStreamUrl.trim();
      if (!trimmed) {
        toast.error("Paste an .m3u8 live stream URL first");
        return;
      }
      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
          toast.error("Enter a valid http/https stream URL");
          return;
        }
        openModal(trimmed, {
          title: parsed.hostname || "Custom Live Stream",
          kind: "live",
        });
      } catch {
        toast.error("Please enter a valid stream URL");
      }
    },
    [customStreamUrl, openModal]
  );

  const handleWatchHighlight = useCallback(
    (ev: SportsEvent) => {
      if (!ev.strVideo) return;
      openModal(ev.strVideo, {
        title: `${ev.strEvent} · Highlights`,
        kind: "trailer",
      });
    },
    [openModal]
  );

  return (
    <div className="relative min-h-screen pt-24 sm:pt-28 pb-24 px-4 md:px-8 lg:px-16">
      <div className="relative z-10 max-w-6xl mx-auto space-y-8">
        {/* Hero Header */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
          className="liquid-glass relative isolate overflow-hidden rounded-[28px] p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-28 -z-10 h-72 w-72 rounded-full bg-rose-500/10 blur-3xl"
          />
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="glass-chip inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-200 border-rose-400/25">
                <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                Live Hub
              </span>
              <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium text-neutral-300">
                <Tv className="w-3 h-3 text-neutral-300" />
                {channelsLoading ? "Loading channels" : `${channels.length} Channels`}
              </span>
              <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium text-neutral-300">
                <Trophy className="w-3 h-3 text-amber-300" />
                {eventsLoading
                  ? "Updating fixtures"
                  : liveMatchCount > 0
                    ? `${liveMatchCount} Live Now`
                    : `${events.length} Today's Events`}
              </span>
            </div>

            <h1 className="font-display text-gradient text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight">
              Sports Live
            </h1>

            <p className="max-w-xl text-sm sm:text-base text-neutral-300 leading-relaxed">
              Live channels, today&apos;s fixtures, and real-time scores in one
              place.
            </p>
          </div>

          {/* Custom HLS Stream Launcher */}
          <form
            onSubmit={handleCustomStreamSubmit}
            className="glass-chip rounded-[22px] p-3.5 sm:p-4 w-full lg:w-[360px] shrink-0 space-y-2.5"
          >
            <div className="flex items-center justify-between text-xs font-medium text-neutral-300">
              <span className="inline-flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-neutral-300" />
                Play Custom HLS (.m3u8)
              </span>
              <span className="text-[11px] text-neutral-500">PiP Ready</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="url"
                placeholder="https://.../stream.m3u8"
                value={customStreamUrl}
                onChange={(e) => setCustomStreamUrl(e.target.value)}
                className="flex-1 min-w-0 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs text-white placeholder-neutral-500 outline-none focus:border-white/35 focus:bg-white/[0.10]"
              />
              <button
                type="submit"
                className="btn-primary px-4 py-2 text-xs shrink-0"
              >
                <Play className="w-3 h-3 fill-neutral-950" />
                <span>Play</span>
              </button>
            </div>
          </form>
        </motion.div>

        {/* Controls Bar: Tab Switcher + Search */}
        <div className="glass-chip rounded-[22px] p-3 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
          <LiquidSegmentedControl<SportsTab>
            layoutId="sports-main-tab-lens"
            value={activeTab}
            onChange={setActiveTab}
            className="w-full justify-between md:w-auto"
            options={[
              {
                value: "channels",
                label: "Channels",
                count: channels.length,
                icon: <Radio className="w-3.5 h-3.5" />,
              },
              {
                value: "matches",
                label: "Matches",
                count: events.length,
                icon: <CalendarDays className="w-3.5 h-3.5" />,
              },
            ]}
          />

          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
              <input
                type="text"
                placeholder={
                  activeTab === "channels"
                    ? "Search channels..."
                    : "Search teams or leagues..."
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-full border border-white/15 bg-white/[0.05] pl-9 pr-4 py-2 text-xs sm:text-sm text-white placeholder-neutral-500 outline-none focus:border-white/35 focus:bg-white/[0.09]"
              />
            </div>

            <button
              type="button"
              onClick={() => setRefreshNonce((n) => n + 1)}
              title="Refresh live data"
              aria-label="Refresh live data"
              className="btn-glass h-9 w-9 p-0 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait" initial={false}>
          {activeTab === "channels" ? (
            <motion.div
              key="sports-channels-tab"
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
              className="space-y-4"
            >
              {!channelsLoading && liveEvents.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-60" />
                        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
                      </span>
                      <h2 className="font-display text-lg font-bold text-white">
                        Live right now
                      </h2>
                      <span className="text-xs text-neutral-500">
                        {liveMatchCount} {liveMatchCount === 1 ? "event" : "events"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("matches")}
                      className="text-xs font-medium text-neutral-300 hover:text-white transition-colors"
                    >
                      All matches <span aria-hidden="true">→</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {liveEvents.map((event) => {
                      return (
                        <article
                          key={event.idEvent}
                          className="glass-chip rounded-[20px] p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="min-w-0 truncate text-[11px] font-medium text-neutral-400">
                              {event.strSport} <span className="text-neutral-600">/</span>{" "}
                              {event.strLeague}
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-rose-400/25 bg-rose-500/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-rose-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-rose-400 animate-pulse" />
                              Live
                            </span>
                          </div>

                          <EventMatchup event={event} />
                        </article>
                      );
                    })}
                  </div>
                </section>
              )}

              {channelsLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="glass-chip rounded-[22px] p-4 flex items-center gap-4"
                    >
                      <div className="w-14 h-14 rounded-2xl skeleton-shimmer shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-3/4 rounded skeleton-shimmer" />
                        <div className="h-3 w-1/2 rounded skeleton-shimmer" />
                      </div>
                      <div className="h-9 w-20 rounded-full skeleton-shimmer shrink-0" />
                    </div>
                  ))}
                </div>
              ) : channelsError ? (
                <div className="glass-chip rounded-[24px] p-8 text-center flex flex-col items-center gap-3">
                  <AlertCircle className="w-8 h-8 text-amber-400" />
                  <p className="text-sm font-semibold text-white">
                    Couldn&apos;t load public sports channels
                  </p>
                  <p className="text-xs text-neutral-400 max-w-sm">
                    The public channel directory may be temporarily unreachable.
                    You can retry or paste any `.m3u8` stream URL above.
                  </p>
                  <button
                    type="button"
                    onClick={() => setRefreshNonce((n) => n + 1)}
                    className="btn-glass px-4 py-2 text-xs mt-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retry
                  </button>
                </div>
              ) : filteredChannels.length === 0 ? (
                <div className="glass-chip rounded-[24px] p-8 text-center">
                  <p className="text-sm font-medium text-neutral-200">
                    No matching sports channels found
                  </p>
                  <p className="text-xs text-neutral-400 mt-1">
                    Try clearing your search filter.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                  {filteredChannels.map((channel) => (
                    <div
                      key={channel.id}
                      className="glass-chip group flex items-center justify-between gap-3.5 p-4 rounded-[22px] hover:border-white/25 transition-colors duration-200"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-12 h-12 rounded-[14px] bg-white/[0.06] border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                          {channel.logo && !failedLogos[channel.id] ? (
                            <img
                              src={channel.logo}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-contain p-1.5"
                              onError={() =>
                                setFailedLogos((prev) => ({
                                  ...prev,
                                  [channel.id]: true,
                                }))
                              }
                            />
                          ) : (
                            <Tv className="w-5 h-5 text-neutral-400" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <h2 className="text-sm font-semibold text-white truncate">
                            {channel.name}
                          </h2>
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-neutral-400">
                            <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                              HLS Live
                            </span>
                            {channel.quality && (
                              <span className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10 text-[10px] text-neutral-200">
                                {channel.quality}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleWatchChannel(channel)}
                        onMouseEnter={() => preconnectOrigin(channel.url)}
                        className="btn-primary px-3.5 py-2 text-xs shrink-0"
                      >
                        <Play className="w-3 h-3 fill-neutral-950" />
                        <span>Watch</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="sports-matches-tab"
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
              className="space-y-4"
            >
              {/* Sport Filter Pills */}
              <div className="max-w-full overflow-x-auto scrollbar-hide">
                <LiquidSegmentedControl<string>
                  layoutId="sports-filter-lens"
                  value={selectedSport}
                  onChange={setSelectedSport}
                  className="min-w-max flex-nowrap"
                  options={MATCH_FILTERS.map((sport) => ({
                    value: sport,
                    label: sport,
                  }))}
                />
              </div>

              {eventsLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="glass-chip rounded-[22px] p-5 space-y-3"
                    >
                      <div className="h-3.5 w-1/3 rounded skeleton-shimmer" />
                      <div className="h-5 w-3/4 rounded skeleton-shimmer" />
                      <div className="h-4 w-1/2 rounded skeleton-shimmer" />
                    </div>
                  ))}
                </div>
              ) : filteredEvents.length === 0 ? (
                <div className="glass-chip rounded-[24px] p-8 text-center">
                  <p className="text-sm font-medium text-neutral-200">
                    No matches listed for this filter today
                  </p>
                  <p className="text-xs text-neutral-400 mt-1">
                    Try selecting &ldquo;All&rdquo; sports or switch to Live
                    Channels.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                  {filteredEvents.map((ev) => {
                    const live = isLiveMatchStatus(ev.strStatus);

                    return (
                      <div
                        key={ev.idEvent}
                        className="glass-chip rounded-[22px] p-5 flex flex-col justify-between gap-4 hover:border-white/25 transition-colors"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1.5 text-neutral-400 font-medium truncate">
                              <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                              <span className="truncate">
                                {ev.strSport} · {ev.strLeague}
                              </span>
                            </span>

                            {live ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/35 text-rose-200 font-semibold shrink-0">
                                <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                                {ev.strStatus || "LIVE"}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-neutral-400 shrink-0">
                                <Clock className="w-3 h-3" />
                                {ev.strStatus ||
                                  ev.strTime?.slice(0, 5) ||
                                  ev.dateEvent}
                              </span>
                            )}
                          </div>

                          <EventMatchup event={ev} />

                          {ev.strVenue && (
                            <p className="text-xs text-neutral-400 truncate">
                              {ev.strVenue}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                          <span className="text-[11px] text-neutral-400">
                            {ev.dateEvent}
                          </span>
                          {ev.strVideo ? (
                            <button
                              type="button"
                              onClick={() => handleWatchHighlight(ev)}
                              className="btn-glass px-3.5 py-1.5 text-xs"
                            >
                              <Play className="w-3 h-3" />
                              <span>Highlights</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setActiveTab("channels")}
                              className="text-xs text-neutral-300 hover:text-white transition-colors"
                            >
                              Browse Live TV →
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default Sports;
