// Social apps and search engines read the HTML before any JavaScript runs, so
// these functions put each page's title, preview and structured data into index.html.

export interface PagesContext {
  request: Request;
  env: {
    ASSETS: { fetch: (input: URL) => Promise<Response> };
    TMDB_API_KEY?: string;
    VITE_TMDB_API_KEY?: string;
  };
  params: Record<string, string | undefined>;
}

interface PageMeta {
  title: string;
  description: string;
  image: string | null;
  /** Path of the page being shared. */
  path: string;
  /** Path search engines should index, when it isn't the same one. */
  canonicalPath?: string;
  type?: string;
  noindex?: boolean;
  jsonLd?: object[];
}

interface RewriterElement {
  remove(): void;
  setInnerContent(content: string): void;
  append(content: string, options: { html: boolean }): void;
}

declare const HTMLRewriter: new () => {
  on(
    selector: string,
    handler: { element(element: RewriterElement): void }
  ): InstanceType<typeof HTMLRewriter>;
  transform(response: Response): Response;
};

export class TmdbError extends Error {
  constructor(readonly status: number) {
    super(`TMDB responded with ${status}`);
  }
}

export async function tmdb<T>(
  { env }: PagesContext,
  path: string,
  params: Record<string, string | number | boolean> = {}
): Promise<T> {
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  url.searchParams.set("api_key", env.TMDB_API_KEY || env.VITE_TMDB_API_KEY || "");
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new TmdbError(response.status);
  return response.json();
}

// Link previews drop images that are too large, so never use "original"
export const imageUrl = (path: string | null | undefined, size = "w1280") =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null;

export const shorten = (text: string, max = 200) =>
  text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

function buildHead(meta: PageMeta, origin: string): string {
  const image = meta.image || `${origin}/movie-zone.png`;
  const tags: [attribute: "name" | "property", key: string, value: string][] = [
    ["name", "description", meta.description],
    ["property", "og:site_name", "MovieZone"],
    ["property", "og:type", meta.type || "website"],
    ["property", "og:title", meta.title],
    ["property", "og:description", meta.description],
    ["property", "og:url", origin + meta.path],
    ["property", "og:image", image],
    ["name", "twitter:card", "summary_large_image"],
    ["name", "twitter:title", meta.title],
    ["name", "twitter:description", meta.description],
    ["name", "twitter:image", image],
  ];
  if (meta.noindex) tags.push(["name", "robots", "noindex"]);

  return [
    ...tags.map(
      ([attribute, key, value]) =>
        `<meta ${attribute}="${key}" content="${escapeHtml(value)}">`
    ),
    `<link rel="canonical" href="${escapeHtml(origin + (meta.canonicalPath ?? meta.path))}">`,
    ...(meta.jsonLd ?? []).map(
      (data) =>
        // "<" is escaped so a title can never close the script tag
        `<script type="application/ld+json">${JSON.stringify({
          "@context": "https://schema.org",
          ...data,
        }).replace(/</g, "\\u003c")}</script>`
    ),
  ].join("\n");
}

/** Serve the app with this page's metadata, or the plain app if the metadata can't be built. */
export async function renderPage(
  context: PagesContext,
  getMeta: () => Promise<PageMeta | null>
): Promise<Response> {
  const { origin } = new URL(context.request.url);
  const shell = await context.env.ASSETS.fetch(new URL("/index.html", origin));

  let meta: PageMeta | null;
  try {
    meta = await getMeta();
  } catch (error) {
    if (error instanceof TmdbError && error.status === 404) {
      return new Response(shell.body, { status: 404, headers: shell.headers });
    }
    console.error("Could not build page metadata:", error);
    return shell;
  }
  if (!meta) return shell;

  const { title } = meta;
  const head = buildHead(meta, origin);
  const remove = { element: (element: RewriterElement) => element.remove() };
  const page = new HTMLRewriter()
    .on("title", { element: (element) => element.setInnerContent(title) })
    .on('meta[name="description"]', remove)
    .on('meta[property^="og:"]', remove)
    .on('meta[name^="twitter:"]', remove)
    .on("head", { element: (element) => element.append(head, { html: true }) })
    .transform(shell);

  const headers = new Headers(page.headers);
  headers.set("Cache-Control", "public, max-age=1800");
  return new Response(page.body, { status: page.status, headers });
}
