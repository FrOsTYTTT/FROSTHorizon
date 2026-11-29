const MAX_QUERY_LENGTH = 400;
const MAX_BODY_LENGTH = 8_000;
const MAX_RESULTS = 8;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

export async function onRequestPost({ request, env }) {
  if (!env.TAVILY_API_KEY) {
    return json({ error: "Search is not configured yet." }, 503);
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_LENGTH) {
    return json({ error: "Search request is too large." }, 413);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Please send a valid search request." }, 400);
  }

  const query = typeof body?.query === "string" ? body.query.trim() : "";
  if (!query) {
    return json({ error: "Enter something to search for." }, 400);
  }
  if (query.length > MAX_QUERY_LENGTH) {
    return json({ error: `Searches must be ${MAX_QUERY_LENGTH} characters or fewer.` }, 400);
  }

  let upstream;
  try {
    upstream = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.TAVILY_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        query,
        search_depth: "basic",
        topic: "general",
        max_results: MAX_RESULTS,
        include_answer: false,
        include_raw_content: false
      })
    });
  } catch {
    return json({ error: "The search service could not be reached. Please try again." }, 502);
  }

  if (!upstream.ok) {
    if (upstream.status === 429 || upstream.status === 432 || upstream.status === 433) {
      return json({ error: "Search is temporarily rate-limited or its available quota has been reached." }, 429);
    }
    return json({ error: "The search provider returned an error. Please try again later." }, 502);
  }

  let data;
  try {
    data = await upstream.json();
  } catch {
    return json({ error: "The search provider returned an unreadable response." }, 502);
  }

  const results = Array.isArray(data.results)
    ? data.results.slice(0, MAX_RESULTS).map((item) => ({
        title: typeof item.title === "string" ? item.title : "Untitled result",
        url: typeof item.url === "string" ? item.url : "",
        content: typeof item.content === "string" ? item.content : ""
      })).filter((item) => {
        try {
          const url = new URL(item.url);
          return url.protocol === "https:" || url.protocol === "http:";
        } catch {
          return false;
        }
      })
    : [];

  return json({ query, results });
}
