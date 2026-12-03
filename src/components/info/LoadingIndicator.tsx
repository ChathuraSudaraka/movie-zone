import React from "react";

interface LoadingIndicatorProps {
  variant?: "movie" | "tv";
  statusText?: string;
  subText?: string;
  rows?: number;
}

const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  variant = "movie",
  statusText,
  subText,
  rows = 4,
}) => {
  const defaultStatus =
    variant === "movie"
      ? "Scanning fastest release mirrors"
      : "Loading season episodes & links";
  const defaultSub =
    variant === "movie"
      ? "Checking available qualities and active seed counts..."
      : "Preparing stream servers and download mirrors...";

  return (
    <div
      className="w-full space-y-4"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      {/* Live Status + Shimmer Controls Bar */}
      <div className="glass-chip flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 p-3.5 sm:p-4 rounded-[22px]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative flex items-center justify-center w-8 h-8 rounded-full bg-white/[0.06] border border-white/15 shrink-0">
            <span className="h-4 w-4 rounded-full border-2 border-white/15 border-t-white animate-spin" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-white truncate">
              {statusText || defaultStatus}
            </p>
            <p className="text-[11px] sm:text-xs text-neutral-400 truncate">
              {subText || defaultSub}
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-1.5">
          {[56, 48, 56, 48].map((w, idx) => (
            <div
              key={idx}
              style={{ width: w }}
              className="h-7 rounded-full skeleton-shimmer"
            />
          ))}
        </div>
      </div>

      {/* Layout-Matched Skeleton Rows */}
      <div className="space-y-2.5 sm:space-y-3">
        {Array.from({ length: rows }).map((_, idx) =>
          variant === "movie" ? (
            <div
              key={idx}
              className="glass-chip flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 sm:px-5 sm:py-4 rounded-[20px]"
            >
              {/* Quality & Format badges */}
              <div className="flex items-center gap-2.5">
                <div className="h-7 w-20 rounded-full skeleton-shimmer" />
                <div className="h-6 w-16 rounded-full skeleton-shimmer" />
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-3 sm:flex items-center gap-3 sm:gap-6">
                <div className="h-4 w-16 rounded-md skeleton-shimmer" />
                <div className="h-4 w-24 rounded-md skeleton-shimmer" />
                <div className="h-4 w-16 rounded-md skeleton-shimmer" />
              </div>

              {/* Action pills */}
              <div className="flex items-center gap-2 w-full md:w-auto">
                <div className="h-9 flex-1 md:flex-initial md:w-24 rounded-full skeleton-shimmer" />
                <div className="h-9 flex-1 md:flex-initial md:w-24 rounded-full skeleton-shimmer" />
                <div className="h-9 w-9 rounded-full skeleton-shimmer shrink-0" />
              </div>
            </div>
          ) : (
            <div
              key={idx}
              className="glass-chip flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 sm:p-5 rounded-[22px]"
            >
              <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                <div className="shrink-0 w-28 sm:w-32 aspect-video rounded-[14px] skeleton-shimmer" />
                <div className="flex-1 space-y-2.5 min-w-0">
                  <div className="h-4 sm:h-5 w-3/4 max-w-[240px] rounded-lg skeleton-shimmer" />
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="h-3.5 w-10 rounded-md skeleton-shimmer" />
                    <div className="h-3.5 w-12 rounded-md skeleton-shimmer" />
                    <div className="h-3.5 w-20 rounded-md skeleton-shimmer" />
                    <div className="h-3.5 w-24 rounded-md skeleton-shimmer" />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="h-9 w-28 rounded-full skeleton-shimmer" />
                <div className="h-9 w-28 rounded-full skeleton-shimmer" />
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default React.memo(LoadingIndicator);
