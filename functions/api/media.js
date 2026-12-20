import { ensureSchema } from "./wishes.js";

const DATA_URL_RE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const id = Number(url.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return new Response("Not found", { status: 404 });
  }

  try {
    await ensureSchema(context.env.DB);
    const row = await context.env.DB
      .prepare("SELECT mime, data_url FROM site_photos WHERE id = ?1")
      .bind(id)
      .first();

    if (!row?.data_url) {
      return new Response("Not found", { status: 404 });
    }

    const match = DATA_URL_RE.exec(row.data_url);
    if (!match) {
      return new Response("Invalid media", { status: 500 });
    }

    const binaryStr = atob(match[2]);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i += 1) {
      bytes[i] = binaryStr.charCodeAt(i);
    }

    return new Response(bytes, {
      headers: {
        "Content-Type": match[1],
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch {
    return new Response("Error loading media", { status: 500 });
  }
}
