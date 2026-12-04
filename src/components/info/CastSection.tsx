import React from "react";
import PersonCard from "../PersonCard";
import { Movie } from "../../types/movie";

interface CastSectionProps {
  cast: NonNullable<Movie["credits"]>["cast"];
}

export const CastSection: React.FC<CastSectionProps> = React.memo(({ cast }) => {
  return (
    <section className="row-perf">
      <h2 className="font-display text-xl sm:text-2xl font-semibold text-white mb-6">
        Top Cast
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        {cast.slice(0, 6).map((person) => (
          <PersonCard key={person.id} person={person} subtitle={person.character} />
        ))}
      </div>
    </section>
  );
});
