import React from "react";
import { Link } from "react-router-dom";
import { Movie } from "../../types/movie";

interface InfoDetailsProps {
  content: Movie;
}

export const InfoDetails: React.FC<InfoDetailsProps> = React.memo(({ content }) => {
  const directors =
    content.credits?.crew.filter(({ job }) => job === "Director") ?? [];
  const makers = content.created_by?.length ? content.created_by : directors;

  return (
    <section className="row-perf grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Details Card */}
      <div className="glass-panel rounded-[28px] p-6 sm:p-7 text-white space-y-5">
        <h3 className="font-display text-lg font-semibold text-white">About</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          {content.release_date && (
            <div className="glass-chip rounded-2xl p-3.5">
              <div className="text-neutral-400 text-xs mb-1">Release Date</div>
              <div className="font-medium text-white">
                {new Date(content.release_date).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </div>
            </div>
          )}
          {!!content.runtime && content.runtime > 0 && (
            <div className="glass-chip rounded-2xl p-3.5">
              <div className="text-neutral-400 text-xs mb-1">Runtime</div>
              <div className="font-medium text-white">
                {Math.floor(content.runtime / 60)}h {content.runtime % 60}m
              </div>
            </div>
          )}
          {content.vote_average > 0 && (
            <div className="glass-chip rounded-2xl p-3.5 sm:col-span-2">
              <div className="text-neutral-400 text-xs mb-1">Audience Score</div>
              <div className="font-medium text-white">
                {Math.round(content.vote_average * 10)}%
                <span className="text-neutral-400 text-xs ml-2">
                  ({content.vote_count.toLocaleString()} votes)
                </span>
              </div>
            </div>
          )}
        </div>
        {makers.length > 0 && (
          <div>
            <div className="text-neutral-400 text-xs mb-2">
              {content.created_by?.length ? "Created by" : "Directed by"}
            </div>
            <div className="flex flex-wrap gap-2">
              {makers.map(({ id, name }) => (
                <Link
                  key={id}
                  to={`/person/${id}`}
                  className="glass-chip px-3.5 py-1 rounded-full text-xs sm:text-sm font-medium text-neutral-200 hover:text-white hover:border-white/30"
                >
                  {name}
                </Link>
              ))}
            </div>
          </div>
        )}
        {content.genres && content.genres.length > 0 && (
          <div>
            <div className="text-neutral-400 text-xs mb-2">Genres</div>
            <div className="flex flex-wrap gap-2">
              {content.genres.map((genre) => (
                <span
                  key={genre.id}
                  className="glass-chip px-3.5 py-1 rounded-full text-xs sm:text-sm font-medium text-neutral-200"
                >
                  {genre.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Production Companies Card */}
      {content.production_companies &&
        content.production_companies.length > 0 && (
          <div className="glass-panel rounded-[28px] p-6 sm:p-7 text-white">
            <h3 className="font-display text-lg font-semibold mb-5">Production</h3>
            <div className="flex flex-wrap gap-3">
              {content.production_companies.map((company) => (
                <div
                  key={company.id}
                  className="glass-chip flex items-center gap-3 rounded-2xl px-4 py-3"
                >
                  {company.logo_path ? (
                    <div className="relative h-7 flex items-center">
                      <img
                        src={`https://image.tmdb.org/t/p/w200${company.logo_path}`}
                        alt={company.name}
                        loading="lazy"
                        decoding="async"
                        className="h-7 object-contain brightness-0 invert opacity-85"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = "none";
                        }}
                      />
                    </div>
                  ) : (
                    <span className="text-sm text-neutral-200 font-medium">
                      {company.name}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
    </section>
  );
});
