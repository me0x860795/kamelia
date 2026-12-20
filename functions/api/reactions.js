import { ensureSchema } from "./wishes.js";

export async function onRequestGet(context) {
  const db = context.env.DB;
  try {
    await ensureSchema(db);
    const { results } = await db
      .prepare("SELECT photo_src, likes FROM photo_likes")
      .all();

    const photos = {};
    let totalPhotoLikes = 0;
    for (const row of results || []) {
      photos[row.photo_src] = Number(row.likes || 0);
      totalPhotoLikes += Number(row.likes || 0);
    }

    const wishStats = await db
      .prepare(
        `SELECT COALESCE(SUM(COALESCE(likes, 0)), 0) AS totalWishLikes
         FROM wishes
         WHERE COALESCE(approved, 1) = 1`
      )
      .first();

    return Response.json({
      photos,
      totalLikes: totalPhotoLikes + Number(wishStats?.totalWishLikes || 0)
    });
  } catch {
    return Response.json({ photos: {}, totalLikes: 0 }, { status: 500 });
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

  const target = typeof body?.target === "string" ? body.target.trim() : "";
  const isLocalImage = /^images\/[a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+)*$/.test(target) && !target.includes("..");
  const isUploadedMedia = /^api\/media\?id=[1-9]\d{0,9}$/.test(target);
  if ((!isLocalImage && !isUploadedMedia) || target.length > 200) {
    return Response.json({ error: "Fotografie invalidă" }, { status: 400 });
  }

  try {
    await ensureSchema(db);
    await db
      .prepare(
        `INSERT INTO photo_likes (photo_src, likes)
         VALUES (?1, 1)
         ON CONFLICT(photo_src) DO UPDATE SET likes = likes + 1`
      )
      .bind(target)
      .run();

    const row = await db
      .prepare("SELECT likes FROM photo_likes WHERE photo_src = ?1")
      .bind(target)
      .first();

    return Response.json({ success: true, target, likes: Number(row?.likes || 1) });
  } catch {
    return Response.json({ error: "Eroare la salvarea aprecierii" }, { status: 500 });
  }
}
