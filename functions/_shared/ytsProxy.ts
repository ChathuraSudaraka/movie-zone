const YTS_MIRROR_BASES: Record<string, string> = {
  yts: "https://yts.ag",
  yts2: "https://yts.lt",
  yts3: "https://yts.rs",
  yts4: "https://yts.am",
  yts5: "https://yts1.mx",
  yts6: "https://yts-official.app",
  yts7: "https://yts.ninjaproxy1.com",
  yts8: "https://yts.proxyninja.org",
};

interface YtsProxyContext {
  request: Request;
  params: Record<string, string | undefined>;
}

export async function proxyYts(
  context: YtsProxyContext,
  mirror: keyof typeof YTS_MIRROR_BASES
): Promise<Response> {
  const incoming = new URL(context.request.url);
  const path = context.params.path ? `/${context.params.path}` : "";
  const target = new URL(`/api/v2${path}`, YTS_MIRROR_BASES[mirror]);
  target.search = incoming.search;

  try {
    const upstream = await fetch(target, {
      headers: {
        Accept: "application/json, text/plain, */*",
        "Accept-Language": "en-US,en;q=0.9",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36",
        Referer: YTS_MIRROR_BASES[mirror],
      },
    });

    const headers = new Headers(upstream.headers);
    headers.set("Access-Control-Allow-Origin", "*");
    headers.set("Cache-Control", "public, max-age=300");
    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers,
    });
  } catch {
    return new Response(
      JSON.stringify({ status: "error", status_message: "YTS mirror unavailable" }),
      {
        status: 502,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "no-store",
        },
      }
    );
  }
}
