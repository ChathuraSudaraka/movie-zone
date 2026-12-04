import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Share2 } from "lucide-react";
import axios from "../utils/axios";
import Thumbnail from "../components/Thumbnail";
import { LiquidSegmentedControl } from "../components/common/LiquidGlassControls";
import { Movie } from "../types/movie";
import { tmdbImage } from "../utils/requests";
import { shareLink } from "../utils/share";

type Credit = Movie & { job?: string };

interface PersonDetails {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  place_of_birth: string | null;
  profile_path: string | null;
  combined_credits: { cast: Credit[]; crew: Credit[] };
}

const TALK_AND_NEWS = [10767, 10763]; // guest appearances would bury the real work
const PAGE_SIZE = 24;

/** One entry per title (people often have several jobs on it), best known first. */
function prepareCredits(credits: Credit[]): Credit[] {
  const unique = new Map<string, Credit>();
  for (const credit of credits) {
    if (!credit.poster_path) continue;
    if (credit.genre_ids?.some((id) => TALK_AND_NEWS.includes(id))) continue;
    unique.set(`${credit.media_type}:${credit.id}`, {
      ...credit,
      title: credit.title || credit.name || "Untitled",
    });
  }
  return [...unique.values()].sort((a, b) => b.vote_count - a.vote_count);
}

// TMDB dates have no time zone, so read them as UTC to avoid showing the day before
const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

function Person() {
  const { id } = useParams();
  const [person, setPerson] = useState<PersonDetails | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<string | null>(null);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [showFullBio, setShowFullBio] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    axios
      .get<PersonDetails>(`/person/${id}`, {
        params: { append_to_response: "combined_credits" },
        signal: controller.signal,
      })
      .then(({ data }) => {
        setPerson(data);
        document.title = `${data.name} - MovieZone`;
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [id]);

  const groups = useMemo(() => {
    if (!person) return [];
    const { cast, crew } = person.combined_credits;
    const isDirecting = ({ job }: Credit) => job === "Director" || job === "Creator";
    return [
      { label: "Acting", credits: prepareCredits(cast) },
      { label: "Directing", credits: prepareCredits(crew.filter(isDirecting)) },
      {
        label: "Other work",
        credits: prepareCredits(crew.filter((credit) => !isDirecting(credit))),
      },
    ].filter(({ credits }) => credits.length > 0);
  }, [person]);

  if (failed) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 text-center">
        <h1 className="font-display text-xl font-semibold text-white">
          We couldn't load this person. Please try again later.
        </h1>
      </div>
    );
  }

  if (!person) {
    return (
      <div className="mx-auto mt-[68px] flex min-h-screen max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row md:px-8">
        <div className="aspect-[2/3] w-40 shrink-0 animate-pulse rounded-[22px] bg-white/[0.05] sm:w-52" />
        <div className="h-40 flex-1 animate-pulse rounded-[22px] bg-white/[0.05]" />
      </div>
    );
  }

  // Open on whatever the person is best known for
  const best = groups.reduce<(typeof groups)[number] | undefined>(
    (top, group) =>
      !top || group.credits[0].vote_count > top.credits[0].vote_count ? group : top,
    undefined
  );
  const active = groups.find(({ label }) => label === tab) ?? best;

  const facts = [
    person.birthday && `Born ${formatDate(person.birthday)}`,
    person.deathday && `Died ${formatDate(person.deathday)}`,
    person.place_of_birth,
  ].filter(Boolean);

  return (
    <div className="mx-auto mt-[68px] min-h-screen max-w-6xl space-y-10 px-4 py-8 md:px-8">
      <section className="flex flex-col gap-6 sm:flex-row lg:gap-10">
        {person.profile_path && (
          <img
            src={tmdbImage(person.profile_path, "w500")}
            alt={person.name}
            className="aspect-[2/3] w-40 shrink-0 self-start rounded-[22px] object-cover ring-1 ring-white/15 sm:w-52"
          />
        )}
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {person.name}
          </h1>
          <p className="mt-2 text-sm text-neutral-400">{facts.join(" · ")}</p>
          {person.biography && (
            <>
              <p
                className={`mt-4 whitespace-pre-line text-sm leading-relaxed text-neutral-300 sm:text-base ${
                  showFullBio ? "" : "line-clamp-5"
                }`}
              >
                {person.biography}
              </p>
              {person.biography.length > 400 && (
                <button
                  type="button"
                  onClick={() => setShowFullBio(!showFullBio)}
                  className="mt-2 text-sm font-medium text-white hover:underline"
                >
                  {showFullBio ? "Show less" : "Read more"}
                </button>
              )}
            </>
          )}
          <div className="mt-5">
            <button
              type="button"
              onClick={() => shareLink(`${person.name} - MovieZone`, `/person/${id}`)}
              className="btn-glass h-10 px-4 text-sm"
            >
              <Share2 className="h-4 w-4" />
              Share
            </button>
          </div>
        </div>
      </section>

      {active && (
        <section className="space-y-6">
          {groups.length > 1 && (
            <LiquidSegmentedControl<string>
              layoutId="person-credits-lens"
              value={active.label}
              onChange={(label) => {
                setTab(label);
                setVisible(PAGE_SIZE);
              }}
              options={groups.map(({ label }) => ({ value: label, label }))}
            />
          )}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {active.credits.slice(0, visible).map((credit) => (
              <Thumbnail
                key={`${credit.media_type}-${credit.id}`}
                movie={credit}
                viewMode="grid"
              />
            ))}
          </div>
          {active.credits.length > visible && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setVisible(visible + PAGE_SIZE)}
                className="btn-glass px-7 py-3 text-sm"
              >
                Load More
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default Person;
