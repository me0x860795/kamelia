export async function ensureSchema(db) {
  try {
    await db.prepare("SELECT approved, likes FROM wishes LIMIT 1").first();
  } catch {
    try {
      await db.prepare("ALTER TABLE wishes ADD COLUMN approved INTEGER NOT NULL DEFAULT 1").run();
    } catch {
      // Ignore if column already exists concurrently
    }
    try {
      await db.prepare("ALTER TABLE wishes ADD COLUMN likes INTEGER NOT NULL DEFAULT 0").run();
    } catch {
      // Ignore if column already exists concurrently
    }
  }

  try {
    await db.prepare(
      `CREATE TABLE IF NOT EXISTS photo_likes (
        photo_src TEXT PRIMARY KEY,
        likes INTEGER NOT NULL DEFAULT 0
      )`
    ).run();
  } catch {
    // Ignore if table exists
  }
}

export async function onRequestGet(context) {
  const db = context.env.DB;
  try {
    await ensureSchema(db);
    const { results } = await db
      .prepare(
        `SELECT id, name, message, created_at, COALESCE(likes, 0) AS likes
         FROM wishes
         WHERE COALESCE(approved, 1) = 1
         ORDER BY created_at DESC, id DESC`
      )
      .all();

    return Response.json(results);
  } catch {
    return Response.json({ error: "Eroare la citirea felicitărilor" }, { status: 500 });
  }
}

export async function onRequestPost(context) {
  const db = context.env.DB;
  let body;
  try {
    body = await context.request.json();
  } catch {
    return Response.json({ error: "Date JSON invalide" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "Date invalide" }, { status: 400 });
  }

  try {
    await ensureSchema(db);

    if (body.action === "like") {
      const id = Number(body.id);
      if (!Number.isInteger(id) || id <= 0) {
        return Response.json({ error: "ID invalid" }, { status: 400 });
      }
      await db
        .prepare(
          `UPDATE wishes
           SET likes = COALESCE(likes, 0) + 1
           WHERE id = ?1 AND COALESCE(approved, 1) = 1`
        )
        .bind(id)
        .run();

      const row = await db
        .prepare("SELECT COALESCE(likes, 0) AS likes FROM wishes WHERE id = ?1")
        .bind(id)
        .first();

      return Response.json({ success: true, likes: row?.likes ?? 0 });
    }

    const rawName = typeof body.name === "string" ? body.name.trim() : "";
    const name = rawName || "Anonim";
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!message) {
      return Response.json({ error: "Mesaj lipsă" }, { status: 400 });
    }
    if (message.length > 500) {
      return Response.json({ error: "Mesaj prea lung" }, { status: 400 });
    }
    if (name.length > 50) {
      return Response.json({ error: "Nume prea lung" }, { status: 400 });
    }
    if (body.website) {
      return Response.json({ error: "Spam detectat" }, { status: 400 });
    }

    await db
      .prepare(
        `INSERT INTO wishes (name, message, approved, likes)
         VALUES (?1, ?2, 0, 0)`
      )
      .bind(name, message)
      .run();

    return Response.json({
      success: true,
      pending: true,
      message: "Felicitarea ta a fost trimisă și va apărea după confirmare!"
    });
  } catch {
    return Response.json({ error: "Eroare la salvarea în baza de date" }, { status: 500 });
  }
}
