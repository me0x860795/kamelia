import { ensureSchema } from "./wishes.js";

const IMAGE_EXT_RE = /\.(jpe?g|png|webp|avif|gif)$/i;
const GITHUB_API_BASE = "https://api.github.com/repos/me0x860795/kamelia/contents";

const DEFAULT_ALBUMS = {
  sarbatori: { id: "sarbatori", title: "Sărbători & Iarnă" },
  aniversari: { id: "aniversari", title: "Aniversări & Ținute" },
  natura: { id: "natura", title: "Copilărie & Tradiții" },
  familie: { id: "familie", title: "Momente în Familie" },
  noi: { id: "noi", title: "Momente noi" }
};

function formatTitle(slug) {
  const clean = slug.replace(/[-_]+/g, " ").trim().replace(/\s+/g, " ");
  if (!clean) return "Amintiri";
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function formatAutoCaption(filename) {
  const base = filename.replace(/\.[^.]+$/, "");
  const numbered = base.match(/^kamelia[-_ ]?0*(\d+)$/i);
  if (numbered) return `Amintirea #${numbered[1]}`;
  if (/^(img|pxl|dsc|photo|wa)[-_ ]?\d+/i.test(base)) return "Moment prețios cu Kamelia";
  return formatTitle(base);
}

async function fetchGitHubDir(path) {
  const res = await fetch(`${GITHUB_API_BASE}/${path}`, {
    headers: {
      "Accept": "application/vnd.github+json",
      "User-Agent": "kamelia-md-albums"
    },
    cf: { cacheEverything: true, cacheTtl: 120 }
  });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

async function assetExists(context, relPath) {
  if (!context.env?.ASSETS) return true;
  try {
    const url = new URL("/" + relPath.replace(/^\/+/, ""), context.request.url);
    const res = await context.env.ASSETS.fetch(new Request(url.toString(), { method: "HEAD" }));
    return res.ok;
  } catch {
    return true;
  }
}

export async function onRequestGet(context) {
  let manifestPhotos = [];
  let customAlbums = {};

  try {
    if (context.env?.ASSETS) {
      const manifestUrl = new URL("/images/photos.json", context.request.url);
      const res = await context.env.ASSETS.fetch(manifestUrl.toString());
      if (res.ok) {
        const parsed = await res.json();
        if (Array.isArray(parsed)) {
          manifestPhotos = parsed;
        } else if (parsed && typeof parsed === "object") {
          manifestPhotos = Array.isArray(parsed.photos) ? parsed.photos : [];
          if (Array.isArray(parsed.albums)) {
            for (const a of parsed.albums) {
              if (a?.id) customAlbums[a.id] = a;
            }
          }
        }
      }
    }
  } catch {
    manifestPhotos = [];
  }

  const bySrc = new Map();
  for (const item of manifestPhotos) {
    if (item && typeof item.src === "string") {
      bySrc.set(item.src, {
        album: item.album || "natura",
        ...item
      });
    }
  }

  // Scan GitHub images/ root + any album subfolders (e.g. images/aniversari/, images/sarbatori/)
  try {
    const rootEntries = await fetchGitHubDir("images");
    const rootFiles = rootEntries
      .filter((e) => e?.type === "file" && IMAGE_EXT_RE.test(e.name))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

    for (const f of rootFiles) {
      const src = `images/${f.name}`;
      if (!bySrc.has(src)) {
        const caption = formatAutoCaption(f.name);
        bySrc.set(src, {
          src,
          album: "noi",
          caption,
          alt: `Kamelia — ${caption}`,
          position: "center 20%",
          orientation: "portrait"
        });
      }
    }

    const subdirs = rootEntries.filter((e) => e?.type === "dir");
    const subResults = await Promise.all(
      subdirs.map(async (dir) => {
        const entries = await fetchGitHubDir(`images/${encodeURIComponent(dir.name)}`);
        return { albumId: dir.name.toLowerCase(), dirName: dir.name, entries };
      })
    );

    for (const sub of subResults) {
      const files = sub.entries
        .filter((e) => e?.type === "file" && IMAGE_EXT_RE.test(e.name))
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

      for (const f of files) {
        const src = `images/${sub.dirName}/${f.name}`;
        if (!bySrc.has(src)) {
          const caption = formatAutoCaption(f.name);
          bySrc.set(src, {
            src,
            album: sub.albumId,
            caption,
            alt: `Kamelia — ${caption}`,
            position: "center 20%",
            orientation: "portrait"
          });
        }
      }
    }
  } catch {
    // Fall back silently to manifestPhotos
  }

  // Merge admin-uploaded photos stored in D1 (newest first)
  try {
    if (context.env?.DB) {
      await ensureSchema(context.env.DB);
      const { results } = await context.env.DB
        .prepare("SELECT id, album, caption, alt, orientation, position FROM site_photos ORDER BY id DESC")
        .all();
      for (const row of results || []) {
        const src = `api/media?id=${row.id}`;
        bySrc.set(src, {
          src,
          album: row.album || "noi",
          caption: row.caption || "Moment prețios cu Kamelia",
          alt: row.alt || row.caption || "Kamelia",
          position: row.position || "center 20%",
          orientation: row.orientation === "landscape" ? "landscape" : "portrait",
          uploaded: true
        });
      }
    }
  } catch {
    // Continue gracefully with static/GitHub photos
  }

  const photos = [];
  for (const photo of bySrc.values()) {
    if (photo.src.startsWith("api/media?") || (await assetExists(context, photo.src))) {
      const albumMeta = customAlbums[photo.album] || DEFAULT_ALBUMS[photo.album] || {
        id: photo.album,
        title: formatTitle(photo.album)
      };
      photos.push({
        ...photo,
        album: albumMeta.id,
        albumTitle: albumMeta.title
      });
    }
  }

  const albumMap = new Map();
  for (const p of photos) {
    if (!albumMap.has(p.album)) {
      albumMap.set(p.album, { id: p.album, title: p.albumTitle, count: 0 });
    }
    albumMap.get(p.album).count += 1;
  }

  return Response.json(
    {
      albums: Array.from(albumMap.values()),
      photos
    },
    { headers: { "Cache-Control": "public, max-age=15" } }
  );
}
