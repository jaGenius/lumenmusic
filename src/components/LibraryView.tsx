import { useState } from "react";
import { Download, Loader2, Music2, Play, Trash2, AlertCircle, CheckCircle2 } from "lucide-react";
import { usePlayer } from "@/lib/player-store";
import { TrackRow } from "./TrackRow";

const api = (window as any).electronAPI;

function parseUsername(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    // Поддержка полной ссылки: https://soundcloud.com/username(/...)
    const u = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    if (u.hostname.includes("soundcloud.com")) {
      return u.pathname.split("/").filter(Boolean)[0] ?? "";
    }
  } catch {
    // не URL — считаем что это просто ник
  }
  return trimmed.replace(/^@/, "");
}

export function LibraryView() {
  const { library, importTracks, clearLibrary, playQueue } = usePlayer();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    const username = parseUsername(input);
    if (!username) { setError("Введите ник или ссылку на профиль SoundCloud"); return; }

    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const tracks = await api.userLikes(username, 200);
      if (!tracks?.length) {
        setError(`У пользователя «${username}» не найдено лайкнутых треков`);
        return;
      }
      const { added } = await importTracks(tracks);
      setSuccessMsg(
        added > 0
          ? `Импортировано ${added} новых треков из ${tracks.length} лайков «${username}»`
          : `Все ${tracks.length} треков «${username}» уже были в библиотеке`
      );
      setInput("");
    } catch (err: any) {
      setError(err?.message ?? "Не удалось импортировать — попробуйте ещё раз");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ padding: "0 8px", height: "100%", display: "flex", flexDirection: "column", gap: 16, overflow: "hidden" }}>
      {/* Import form */}
      <form
        onSubmit={handleImport}
        className="glass-soft"
        style={{ borderRadius: 20, padding: 16, display: "flex", flexDirection: "column", gap: 10, flexShrink: 0 }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Download size={15} style={{ color: "var(--primary)" }} />
          <span style={{ fontSize: 13, fontWeight: 700 }}>Импорт лайков из SoundCloud</span>
        </div>
        <p style={{ fontSize: 12, color: "var(--muted-fg)", marginTop: -4 }}>
          Вставьте ник или ссылку на профиль — подтянем список «Мне нравится» и добавим в вашу библиотеку.
        </p>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="например, soundcloud.com/username или username"
            style={{
              flex: 1, padding: "10px 14px", borderRadius: 12,
              border: "1px solid var(--border)", background: "var(--surface)",
              fontSize: 13, color: "var(--foreground)", outline: "none",
            }}
          />
          <button
            type="submit"
            disabled={loading}
            style={{
              display: "flex", alignItems: "center", gap: 6, flexShrink: 0,
              padding: "0 18px", borderRadius: 12, border: "none",
              background: "var(--primary)", color: "var(--primary-fg)",
              fontSize: 13, fontWeight: 700, cursor: loading ? "default" : "pointer",
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            Импортировать
          </button>
        </div>
        {error && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#ef4444" }}>
            <AlertCircle size={13} /> {error}
          </div>
        )}
        {successMsg && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--primary)" }}>
            <CheckCircle2 size={13} /> {successMsg}
          </div>
        )}
      </form>

      {/* Library contents */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        {library.length === 0 ? (
          <div style={{ display: "grid", placeItems: "center", height: "100%", color: "var(--muted-fg)" }}>
            <div style={{ textAlign: "center" }}>
              <Music2 size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
              <div style={{ fontSize: 15 }}>Библиотека пуста</div>
              <div style={{ fontSize: 12, marginTop: 4 }}>Импортируйте лайки из SoundCloud, чтобы начать</div>
            </div>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <div style={{ fontSize: 13, color: "var(--muted-fg)" }}>{library.length} треков в библиотеке</div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => playQueue(library, 0)}
                  className="glass-soft hover-lift"
                  style={{ display: "flex", alignItems: "center", gap: 6, border: "none", padding: "6px 12px", borderRadius: 10, cursor: "pointer", fontSize: 12, fontWeight: 600, color: "var(--foreground)" }}
                >
                  <Play size={12} /> Слушать всё
                </button>
                <button
                  onClick={() => { if (confirm("Очистить библиотеку? Это не затронет лайки на SoundCloud.")) clearLibrary(); }}
                  className="glass-soft hover-lift"
                  style={{ display: "flex", alignItems: "center", gap: 6, border: "none", padding: "6px 12px", borderRadius: 10, cursor: "pointer", fontSize: 12, fontWeight: 600, color: "var(--muted-fg)" }}
                >
                  <Trash2 size={12} /> Очистить
                </button>
              </div>
            </div>
            <div className="glass-soft" style={{ borderRadius: 20, padding: 8 }}>
              {library.map((t, i) => (
                <TrackRow key={`${t.id}-${i}`} track={t} index={i} queue={library} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
