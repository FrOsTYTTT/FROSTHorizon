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

function isFrostProjectQuery(query) {
  return /\\bfrost\\s*(?:gpt|ai)\\b|\\bfrostgpt\\b|\\bfrostai\\b/i.test(query);
}

function officialProjectResults() {
  return [
    {
      title: "FROSTGPT™ — Official AI Workspace",
      url: "https://frostgptai.pages.dev/",
      content: "Official FROSTGPT™ website. Explore the independently developed FROSTGPT AI workspace and its conversational AI features."
    },
    {
      title: "FROSTAI — Official Website",
      url: "https://www.frostai.fs.kg/",
      content: "FROSTAI's official website and project home."
    },
    {
      title: "FROSTGPT — GitHub",
      url: "https://github.com/FrOsTYTTT/FROSTGPT",
      content: "The public source-code repository for the FROSTGPT project."
    }
  ];
}

export async function onRequestPost({ request, env }) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_LENGTH) return json({ error: "Search request is too large." }, 413);

  let body;
  try { body = await request.json(); }
  catch { return json({ error: "Please send a valid search request." }, 400); }

  const query = typeof body?.query === "string" ? body.query.trim() : "";
  if (!query) return json({ error: "Enter something to search for." }, 400);
  if (query.length > MAX_QUERY_LENGTH) {
    return json({ error: `Searches must be ${MAX_QUERY_LENGTH} characters or fewer.` }, 400);
  }

  let providerResults = [];
  let providerNotice = "";
  if (env.TAVILY_API_KEY) {
    try {
      const upstream = await fetch("https://api.tavily.com/search", {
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
      if (!upstream.ok) {
        if (upstream.status === 429 || upstream.status === 432 || upstream.status === 433) {
          providerNotice = "The web provider is temporarily rate-limited; showing official FROST project information where relevant.";
        } else {
          providerNotice = "The web provider is temporarily unavailable; showing official FROST project information where relevant.";
        }
      } else {
        const data = await upstream.json();
        providerResults = Array.isArray(data.results)
          ? data.results.slice(0, MAX_RESULTS).map((item) => ({
              title: typeof item.title === "string" ? item.title : "Untitled result",
              url: typeof item.url === "string" ? item.url : "",
              content: typeof item.content === "string" ? item.content : ""
            })).filter((item) => {
              try {
                const url = new URL(item.url);
                return url.protocol === "https:" || url.protocol === "http:";
              } catch { return false; }
            })
          : [];
      }
    } catch {
      providerNotice = "The web provider could not be reached; showing official FROST project information where relevant.";
    }
  } else {
    providerNotice = "Web search is not configured yet. Official FROST project information is available for matching searches.";
  }

  const projectResults = isFrostProjectQuery(query) ? officialProjectResults() : [];
  const projectHosts = new Set(projectResults.map((item) => new URL(item.url).hostname));
  const deduplicatedProviderResults = providerResults.filter((item) => {
    try { return !projectHosts.has(new URL(item.url).hostname); }
    catch { return false; }
  });
  const results = [...projectResults, ...deduplicatedProviderResults].slice(0, MAX_RESULTS);
  return json({ query, results, notice: providerNotice || null });
}