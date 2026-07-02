const { app, BrowserWindow, ipcMain, session } = require("electron");
const path = require("path");
// Надёжный признак dev-режима: не зависит от переменной окружения NODE_ENV
// (в скрипте "dev" из package.json она нигде не задаётся, поэтому
// process.env.NODE_ENV === "development" всегда было false, и приложение
// вместо живого Vite-сервера грузило старую сборку из dist/index.html —
// отсюда и рассинхрон между actual main.js/preload.js и тем, что вызывал фронт).
const isDev = !app.isPackaged;

// ── SoundCloud client_id cache ──────────────────────────────────────────────
let cachedClientId = null;
let cachedTs = 0;
const CLIENT_ID_TTL_MS = 60 * 60 * 1000; // 1h

async function getClientId() {
  if (cachedClientId && Date.now() - cachedTs < CLIENT_ID_TTL_MS) {
    return cachedClientId;
  }
  const res = await fetch("https://soundcloud.com/", {
    headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
  });
  const html = await res.text();
  const scriptUrls = Array.from(
    html.matchAll(/<script[^>]+src="(https:\/\/a-v2\.sndcdn\.com\/[^"]+\.js)"/g)
  ).map((m) => m[1]);
  for (const url of scriptUrls.reverse()) {
    try {
      const js = await fetch(url).then((r) => r.text());
      const m = js.match(/client_id\s*[:=]\s*["']([a-zA-Z0-9]{20,40})["']/);
      if (m) {
        cachedClientId = m[1];
        cachedTs = Date.now();
        return m[1];
      }
    } catch {}
  }
  throw new Error("Could not extract SoundCloud client_id");
}

async function scApi(path, params = {}) {
  const cid = await getClientId();
  const url = new URL(`https://api-v2.soundcloud.com${path}`);
  url.searchParams.set("client_id", cid);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const res = await fetch(url.toString(), {
    headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
  });
  if (res.status === 401 || res.status === 403) {
    cachedClientId = null;
    const cid2 = await getClientId();
    url.searchParams.set("client_id", cid2);
    const res2 = await fetch(url.toString());
    if (!res2.ok) throw new Error(`SC ${res2.status}`);
    return res2.json();
  }
  if (!res.ok) throw new Error(`SC ${res.status}: ${url.toString()}`);
  return res.json();
}

function pickArtwork(url) {
  if (!url) return null;
  return url.replace("-large.", "-t500x500.");
}

function mapTrack(t) {
  return {
    id: t.id,
    title: t.title,
    artist: t.user?.username ?? "Unknown",
    artwork: pickArtwork(t.artwork_url ?? t.user?.avatar_url),
    durationMs: t.duration ?? 0,
    permalink: t.permalink_url,
    streamables: (t.media?.transcodings ?? []).map((tc) => ({
      url: tc.url,
      protocol: tc.format?.protocol,
      mimeType: tc.format?.mime_type,
    })),
  };
}

function mapUser(u) {
  return {
    id: u.id,
    username: u.username,
    avatar: pickArtwork(u.avatar_url),
    followers: u.followers_count ?? 0,
    permalink: u.permalink_url,
  };
}

function mapPlaylist(p) {
  return {
    id: p.id,
    title: p.title,
    artwork: pickArtwork(p.artwork_url ?? p.tracks?.[0]?.artwork_url ?? p.user?.avatar_url),
    trackCount: p.track_count ?? (p.tracks ? p.tracks.length : 0),
    username: p.user?.username ?? "Unknown",
    permalink: p.permalink_url,
  };
}

// ── IPC Handlers ────────────────────────────────────────────────────────────
// offset позволяет фронту делать бесконечный скролл (пагинация постранично)
ipcMain.handle("sc:search", async (_, { q, limit = 20, offset = 0 }) => {
  const json = await scApi("/search/tracks", { q, limit, offset });
  const items = (json.collection ?? []).filter((t) => t?.kind === "track").map(mapTrack);
  return { items, hasMore: Boolean(json.next_href) && items.length > 0 };
});

ipcMain.handle("sc:search-users", async (_, { q, limit = 20, offset = 0 }) => {
  const json = await scApi("/search/users", { q, limit, offset });
  const items = (json.collection ?? []).filter((u) => u?.kind === "user").map(mapUser);
  return { items, hasMore: Boolean(json.next_href) && items.length > 0 };
});

ipcMain.handle("sc:search-playlists", async (_, { q, limit = 20, offset = 0 }) => {
  const json = await scApi("/search/playlists_without_albums", { q, limit, offset });
  const items = (json.collection ?? []).filter((p) => p?.kind === "playlist").map(mapPlaylist);
  return { items, hasMore: Boolean(json.next_href) && items.length > 0 };
});

ipcMain.handle("sc:trending", async (_, { genre = "all-music", limit = 24 } = {}) => {
  const queries = {
    "all-music": "top hits 2024",
    pop: "pop hits",
    hiphoprap: "hip hop",
    electronic: "electronic dance",
    rock: "rock anthems",
    rnbsoul: "r&b soul",
    indie: "indie",
  };
  const q = queries[genre] ?? genre;
  try {
    const json = await scApi("/charts", {
      kind: "top",
      genre: `soundcloud:genres:${genre}`,
      limit,
    });
    const list = (json.collection ?? []).map((c) => mapTrack(c.track));
    if (list.length) return list;
  } catch {}
  const json = await scApi("/search/tracks", { q, limit });
  return (json.collection ?? []).filter((t) => t?.kind === "track").map(mapTrack);
});

ipcMain.handle("sc:user-likes", async (_, { username, limit = 200 }) => {
  const userResolve = await scApi("/resolve", {
    url: `https://soundcloud.com/${username}`,
  }).catch(() => null);
  if (!userResolve || userResolve.kind !== "user") {
    throw new Error(`SoundCloud user "${username}" not found`);
  }
  const userId = userResolve.id;
  const out = [];
  let nextHref = null;
  let firstUrl = `https://api-v2.soundcloud.com/users/${userId}/likes?limit=50`;
  const cid = await getClientId();
  let url = `${firstUrl}&client_id=${cid}`;
  while (url && out.length < limit) {
    const res = await fetch(url, {
      headers: { "user-agent": "Mozilla/5.0" },
    });
    if (!res.ok) break;
    const j = await res.json();
    for (const item of j.collection ?? []) {
      const t = item.track ?? item;
      if (t && t.kind === "track") out.push(mapTrack(t));
      if (out.length >= limit) break;
    }
    nextHref = j.next_href;
    if (!nextHref) break;
    url = nextHref.includes("client_id=") ? nextHref : `${nextHref}&client_id=${cid}`;
  }
  return out;
});

ipcMain.handle("sc:resolve-stream", async (_, { transcodingUrl }) => {
  const cid = await getClientId();
  const u = new URL(transcodingUrl);
  u.searchParams.set("client_id", cid);
  const res = await fetch(u.toString());
  if (!res.ok) throw new Error(`SC stream ${res.status}`);
  const j = await res.json();
  return { url: j.url };
});

ipcMain.handle("lyrics:fetch", async (_, { title, artist, durationSec }) => {
  const url = new URL("https://lrclib.net/api/get");
  url.searchParams.set("track_name", title);
  url.searchParams.set("artist_name", artist);
  if (durationSec) url.searchParams.set("duration", String(Math.round(durationSec)));
  try {
    const res = await fetch(url.toString());
    if (!res.ok) return { synced: null, plain: null };
    const j = await res.json();
    return { synced: j.syncedLyrics ?? null, plain: j.plainLyrics ?? null };
  } catch {
    return { synced: null, plain: null };
  }
});

// ── Supabase REST Configuration ─────────────────────────────────────────────
const SUPABASE_URL = "https://diiuclbbezzfhshlshac.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRpaXVjbGJiZXp6ZmhzaGxzaGFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIzODI1MjAsImV4cCI6MjA5Nzk1ODUyMH0.wW9ELvE4Ma8dQh8935zc_KS8UkNcbVYTRiun1FCp-ys";

// Фикс сохранения пачек треков
ipcMain.handle("save-tracks-to-supabase", async (event, { userId, chunk }) => {
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/liked_tracks`, {
      method: "POST",
      headers: {
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates"
      },
      body: JSON.stringify(chunk)
    });
    if (!response.ok) {
      const errText = await response.text();
      return { success: false, error: `Код ${response.status}: ${errText}` };
    }
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// НОВЫЙ ХЕНДЛЕР: Получение профиля пользователя без ошибки 406
ipcMain.handle("get-user-profile", async (event, { userId }) => {
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/user_profiles?id=eq.${userId}&select=*`, {
      method: "GET",
      headers: {
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
        "Accept": "application/json"
      }
    });

    if (!response.ok) {
      const errText = await response.text();
      return { success: false, error: `Код ${response.status}: ${errText}` };
    }

    const data = await response.json();
    return { success: true, data: data[0] || null };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// НОВЫЙ ХЕНДЛЕР: создание/обновление строки в user_profiles (upsert по id)
ipcMain.handle("update-user-profile", async (event, { userId, patch }) => {
  try {
    const body = { id: userId, ...patch, updated_at: new Date().toISOString() };
    const response = await fetch(`${SUPABASE_URL}/rest/v1/user_profiles`, {
      method: "POST",
      headers: {
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates,return=representation",
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const errText = await response.text();
      return { success: false, error: `Код ${response.status}: ${errText}` };
    }
    const data = await response.json();
    return { success: true, data: data[0] ?? null };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// НОВЫЙ ХЕНДЛЕР: загрузка аватарки/баннера в Supabase Storage (бакет "profiles")
// и запись публичной ссылки обратно в user_profiles.
ipcMain.handle("upload-profile-image", async (event, { userId, kind, base64Data, ext, contentType }) => {
  try {
    if (kind !== "avatar" && kind !== "banner") {
      return { success: false, error: `Неизвестный тип изображения: ${kind}` };
    }
    const buffer = Buffer.from(base64Data, "base64");
    const objectPath = `${userId}/${kind}.${ext}`;
    const uploadRes = await fetch(`${SUPABASE_URL}/storage/v1/object/profiles/${objectPath}`, {
      method: "POST",
      headers: {
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": contentType || "application/octet-stream",
        "x-upsert": "true",
      },
      body: buffer,
    });
    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      return { success: false, error: `Код ${uploadRes.status}: ${errText}` };
    }
    // cache-buster, чтобы <img> не показывал старую версию из кеша
    const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/profiles/${objectPath}?t=${Date.now()}`;

    const field = kind === "avatar" ? "avatar_url" : "banner_url";
    const patchRes = await fetch(`${SUPABASE_URL}/rest/v1/user_profiles`, {
      method: "POST",
      headers: {
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates",
      },
      body: JSON.stringify({ id: userId, [field]: publicUrl, updated_at: new Date().toISOString() }),
    });
    if (!patchRes.ok) {
      const errText = await patchRes.text();
      return { success: false, error: `Файл загружен, но профиль не обновлён (${patchRes.status}): ${errText}` };
    }
    return { success: true, url: publicUrl };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// НОВЫЙ ХЕНДЛЕР: список id лайкнутых треков пользователя (для гидратации при логине)
ipcMain.handle("get-liked-tracks", async (event, { userId }) => {
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/liked_tracks?user_id=eq.${userId}&select=track_id`, {
      method: "GET",
      headers: {
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
        "Accept": "application/json",
      },
    });
    if (!response.ok) {
      const errText = await response.text();
      return { success: false, error: `Код ${response.status}: ${errText}` };
    }
    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// НОВЫЙ ХЕНДЛЕР: удаление трека из liked_tracks (дизлайк)
ipcMain.handle("delete-liked-track", async (event, { userId, trackId }) => {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/liked_tracks?user_id=eq.${userId}&track_id=eq.${trackId}`,
      {
        method: "DELETE",
        headers: {
          "apikey": SUPABASE_ANON_KEY,
          "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
        },
      }
    );
    if (!response.ok) {
      const errText = await response.text();
      return { success: false, error: `Код ${response.status}: ${errText}` };
    }
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// ── Window ───────────────────────────────────────────────────────────────────
function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    titleBarStyle: "hidden",
    trafficLightPosition: { x: 16, y: 16 },
    backgroundColor: "#f0edf8",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
    icon: path.join(__dirname, "../public/icon.png"),
  });

  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        "Content-Security-Policy": ["default-src * 'unsafe-inline' 'unsafe-eval' data: blob:"],
      },
    });
  });

  if (isDev) {
    win.loadURL("http://localhost:5173");
    win.webContents.openDevTools();
  } else {
    win.loadFile(path.join(__dirname, "../dist/index.html"));
  }
}

app.whenReady().then(createWindow);
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });