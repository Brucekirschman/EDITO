// Static file server and small family bulletin board for the Piano family site.
// The board uses the D1 database binding env.DB (table: board).
const MAX_NAME = 60;
const MAX_TEXT = 8000;
const KEEP_ROWS = 200;
const LIST_LIMIT = 60;

let schemaReady = false;

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

async function ensureSchema(db) {
  if (schemaReady) return;
  await db.prepare(
    "CREATE TABLE IF NOT EXISTS board (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, text TEXT NOT NULL, ts INTEGER NOT NULL)"
  ).run();
  schemaReady = true;
}

function isSameOriginOrNoOrigin(request, url) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host === url.host;
    } catch (e) {
      return false;
    }
  }
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  return true;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "");

    if (path === "/api/board") {
      if (!env.DB) return json({ error: "The board is not ready yet." }, 503);
      try {
        await ensureSchema(env.DB);

        if (request.method === "GET") {
          const res = await env.DB.prepare(
            "SELECT id, name, text, ts FROM board ORDER BY id DESC LIMIT ?"
          ).bind(LIST_LIMIT).all();
          return json({ messages: res.results || [] });
        }

        if (request.method === "POST") {
          if (!isSameOriginOrNoOrigin(request, url)) {
            return json({ error: "Posts must come from this web page." }, 403);
          }
          let body;
          try {
            body = await request.json();
          } catch (e) {
            return json({ error: "The message could not be read." }, 400);
          }
          const name = String((body && body.name) || "").replace(/\u0000/g, "").trim().slice(0, MAX_NAME) || "Family";
          const text = String((body && body.text) || "").replace(/\u0000/g, "").trim();
          if (!text) return json({ error: "Write a message first." }, 400);
          if (text.length > MAX_TEXT) {
            return json({ error: "The message is too long. The limit is " + MAX_TEXT + " characters." }, 413);
          }
          const ts = Date.now();
          const ins = await env.DB.prepare(
            "INSERT INTO board (name, text, ts) VALUES (?, ?, ?)"
          ).bind(name, text, ts).run();
          await env.DB.prepare(
            "DELETE FROM board WHERE id NOT IN (SELECT id FROM board ORDER BY id DESC LIMIT ?)"
          ).bind(KEEP_ROWS).run();
          return json({ ok: true, id: ins.meta && ins.meta.last_row_id, ts: ts }, 201);
        }

        return json({ error: "Method not allowed." }, 405);
      } catch (e) {
        return json({ error: "The board could not be reached. Try again." }, 500);
      }
    }

    return env.ASSETS.fetch(request);
  }
};
