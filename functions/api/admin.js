import { ensureSchema } from "./wishes.js";

async function verifySecret(provided, expected) {
  if (!provided || !expected) return false;
  const encoder = new TextEncoder();
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected))
  ]);
  return crypto.subtle.timingSafeEqual(providedHash, expectedHash);
}

/** Return a JSON response with Cache-Control: no-store so admin secrets and moderation data are never cached. */
function jsonNoStore(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" }
  });
}

function extractToken(request) {
  const auth = request.headers.get("Authorization") || "";
  if (auth.startsWith("Bearer ")) {
    return auth.slice(7).trim();
  }
  return (request.headers.get("X-Admin-Key") || "").trim();
}

async function authorize(context) {
  const rawExpected = context.env.ADMIN_SECRET;
  const expected = rawExpected !== undefined && rawExpected !== null ? String(rawExpected).trim() : "";
  if (!expected) {
    return {
      ok: false,
      response: jsonNoStore(
        {
          configured: false,
          error: "Variabila ADMIN_SECRET nu este setată încă în Cloudflare Pages."
        },
        503
      )
    };
  }

  const provided = extractToken(context.request);
  const valid = await verifySecret(provided, expected);
  if (!valid) {
    await new Promise((r) => setTimeout(r, 450));
    return {
      ok: false,
      response: jsonNoStore({ configured: true, error: "Parolă incorectă." }, 401)
    };
  }

  return { ok: true };
}

export async function onRequestGet(context) {
  const auth = await authorize(context);
  if (!auth.ok) return auth.response;

  const db = context.env.DB;
  try {
    await ensureSchema(db);
    const { results } = await db
      .prepare(
        `SELECT id, name, message, created_at, COALESCE(approved, 1) AS approved, COALESCE(likes, 0) AS likes
         FROM wishes
         ORDER BY COALESCE(approved, 1) ASC, created_at DESC, id DESC`
      )
      .all();

    const { results: photoRows } = await db
      .prepare(
        `SELECT id, album, caption, alt, orientation, created_at
         FROM site_photos
         ORDER BY id DESC`
      )
      .all();

    const rows = results || [];
    const pending = rows.filter((r) => Number(r.approved) === 0);
    const approved = rows.filter((r) => Number(r.approved) === 1);
    const photos = (photoRows || []).map((p) => ({
      ...p,
      src: `api/media?id=${p.id}`
    }));

    return jsonNoStore({
      configured: true,
      pending,
      approved,
      photos,
      stats: {
        pendingCount: pending.length,
        approvedCount: approved.length,
        uploadedPhotosCount: photos.length
      }
    });
  } catch {
    return jsonNoStore({ error: "Eroare la citirea bazei de date" }, 500);
  }
}

export async function onRequestPost(context) {
  const auth = await authorize(context);
  if (!auth.ok) return auth.response;

  const db = context.env.DB;
  let body;
  try {
    body = await context.request.json();
  } catch {
    return jsonNoStore({ error: "Date JSON invalide" }, 400);
  }

  const action = body?.action;
  const id = Number(body?.id);

  try {
    await ensureSchema(db);

    if (action === "approve_all") {
      await db.prepare("UPDATE wishes SET approved = 1 WHERE COALESCE(approved, 1) = 0").run();
      return jsonNoStore({ success: true });
    }

    if (action === "upload_photo") {
      const rawAlbum = typeof body?.album === "string" ? body.album.trim().toLowerCase() : "noi";
      const album = /^[a-z0-9_-]{1,32}$/.test(rawAlbum) ? rawAlbum : "noi";
      const caption = typeof body?.caption === "string" ? body.caption.trim().slice(0, 120) : "";
      const orientation = body?.orientation === "landscape" ? "landscape" : "portrait";
      const dataUrl = typeof body?.dataUrl === "string" ? body.dataUrl.trim() : "";

      if (!caption) {
        return jsonNoStore({ error: "Te rugăm să scrii o descriere pentru fotografie." }, 400);
      }

      const dataMatch = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!dataMatch || dataUrl.length > 480000) {
        return jsonNoStore({ error: "Imagine invalidă sau prea mare (maxim ~350 KB optimizat)." }, 400);
      }

      const mime = dataMatch[1];
      const alt = `Kamelia — ${caption}`;
      const insertRes = await db
        .prepare(
          `INSERT INTO site_photos (album, caption, alt, orientation, position, mime, data_url)
           VALUES (?1, ?2, ?3, ?4, 'center 20%', ?5, ?6)`
        )
        .bind(album, caption, alt, orientation, mime, dataUrl)
        .run();

      const photoId = insertRes?.meta?.last_row_id || null;
      return jsonNoStore({
        success: true,
        photo: {
          id: photoId,
          src: photoId ? `api/media?id=${photoId}` : null,
          album,
          caption,
          orientation
        }
      });
    }

    if (!Number.isInteger(id) || id <= 0) {
      return jsonNoStore({ error: "ID invalid" }, 400);
    }

    if (action === "approve") {
      await db.prepare("UPDATE wishes SET approved = 1 WHERE id = ?1").bind(id).run();
    } else if (action === "hide") {
      await db.prepare("UPDATE wishes SET approved = 0 WHERE id = ?1").bind(id).run();
    } else if (action === "delete") {
      await db.prepare("DELETE FROM wishes WHERE id = ?1").bind(id).run();
    } else if (action === "delete_photo") {
      await db.prepare("DELETE FROM site_photos WHERE id = ?1").bind(id).run();
      await db.prepare("DELETE FROM photo_likes WHERE photo_src = ?1").bind(`api/media?id=${id}`).run();
    } else {
      return jsonNoStore({ error: "Acțiune necunoscută" }, 400);
    }

    return jsonNoStore({ success: true });
  } catch {
    return jsonNoStore({ error: "Eroare la actualizarea felicitării" }, 500);
  }
}
