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

    const rows = results || [];
    const pending = rows.filter((r) => Number(r.approved) === 0);
    const approved = rows.filter((r) => Number(r.approved) === 1);

    return jsonNoStore({
      configured: true,
      pending,
      approved,
      stats: {
        pendingCount: pending.length,
        approvedCount: approved.length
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

    if (!Number.isInteger(id) || id <= 0) {
      return jsonNoStore({ error: "ID invalid" }, 400);
    }

    if (action === "approve") {
      await db.prepare("UPDATE wishes SET approved = 1 WHERE id = ?1").bind(id).run();
    } else if (action === "hide") {
      await db.prepare("UPDATE wishes SET approved = 0 WHERE id = ?1").bind(id).run();
    } else if (action === "delete") {
      await db.prepare("DELETE FROM wishes WHERE id = ?1").bind(id).run();
    } else {
      return jsonNoStore({ error: "Acțiune necunoscută" }, 400);
    }

    return jsonNoStore({ success: true });
  } catch {
    return jsonNoStore({ error: "Eroare la actualizarea felicitării" }, 500);
  }
}
