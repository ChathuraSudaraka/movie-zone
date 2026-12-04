import { imageUrl, PagesContext, renderPage, shorten, tmdb } from "../_shared/page";

interface Person {
  name: string;
  biography?: string;
  birthday?: string | null;
  place_of_birth?: string | null;
  profile_path?: string | null;
  known_for_department?: string;
}

export function onRequestGet(context: PagesContext): Promise<Response> {
  const { origin } = new URL(context.request.url);
  const { id } = context.params;

  return renderPage(context, async () => {
    if (!/^\d+$/.test(id ?? "")) return null;
    const person = await tmdb<Person>(context, `/person/${id}`);
    const path = `/person/${id}`;
    const image = imageUrl(person.profile_path, "h632");

    return {
      title: `${person.name}: Movies and TV Shows - MovieZone`,
      description: shorten(
        person.biography || `Every movie and TV show with ${person.name}.`
      ),
      image,
      path,
      type: "profile",
      jsonLd: [
        {
          "@type": "Person",
          name: person.name,
          url: origin + path,
          image: image || undefined,
          birthDate: person.birthday || undefined,
          birthPlace: person.place_of_birth || undefined,
          description: person.biography ? shorten(person.biography, 500) : undefined,
        },
      ],
    };
  });
}
