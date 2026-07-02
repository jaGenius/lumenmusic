import { useEffect, useState } from "react";
import { X, Play, Pause, SkipBack, SkipForward, Heart } from "lucide-react";
import { usePlayer } from "@/lib/player-store";
import { ProgressBar } from "./PlayerBar";
import { fmtTime } from "@/lib/utils";

const api = (window as any).electronAPI;

export function NowPlayingModal({ onClose }: { onClose: () => void }) {
  const s = usePlayer();
  const track = s.currentIndex >= 0 ? s.queue[s.currentIndex] : null;
  const liked = track ? s.liked.has(track.id) : false;
  const [lyrics, setLyrics] = useState<string | null>(null);

  useEffect(() => {
    setLyrics(null);
    if (!track) return;
    api?.fetchLyrics?.(track.title, track.artist, track.durationMs / 1000)
      .then((r: any) => setLyrics(r?.plain ?? null))
      .catch(() => setLyrics(null));
  }, [track?.id]);

  if (!track) return null;

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 50,
        display: "grid", placeItems: "center",
        background: "rgba(0,0,0,0.25)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="glass animate-fade-in"
        style={{
          position: "relative",
          width: "100%", maxWidth: 760, maxHeight: "85vh", borderRadius: 28, padding: 28,
          boxShadow: "0 24px 64px rgba(0,0,0,0.2)", display: "flex", gap: 28,
        }}
      >
        <button
          onClick={onClose}
          style={{
            position: "absolute", right: 16, top: 16,
            display: "grid", placeItems: "center", width: 36, height: 36, borderRadius: "50%",
            border: "none", background: "rgba(0,0,0,0.08)", cursor: "pointer", color: "var(--muted-fg)",
          }}
        >
          <X size={16} />
        </button>

        {/* Artwork + controls */}
        <div style={{ flexShrink: 0, width: 260, display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ width: 260, height: 260, borderRadius: 20, overflow: "hidden", background: "var(--secondary)", boxShadow: "0 12px 32px rgba(0,0,0,0.25)" }}>
            {track.artwork
              ? <img src={track.artwork} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : <div style={{ display: "grid", placeItems: "center", height: "100%", fontSize: 48 }}>♪</div>
            }
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <h3 style={{ fontSize: 18, fontWeight: 700, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {track.title}
              </h3>
              <button
                onClick={() => s.toggleLike(track.id)}
                style={{ border: "none", background: "transparent", cursor: "pointer", padding: 4, flexShrink: 0 }}
              >
                <Heart size={16} style={{ fill: liked ? "var(--primary)" : "none", color: liked ? "var(--primary)" : "var(--muted-fg)" }} />
              </button>
            </div>
            <p style={{ fontSize: 13, color: "var(--muted-fg)", marginTop: 2 }}>{track.artist}</p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <ProgressBar value={s.duration ? s.position / s.duration : 0} onChange={(p) => s.seek(p * (s.duration || 0))} />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontFamily: "monospace", color: "var(--muted-fg)" }}>
              <span>{fmtTime(s.position)}</span>
              <span>{fmtTime(s.duration)}</span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16 }}>
            <button onClick={s.prev} style={iconBtnStyle}><SkipBack size={20} /></button>
            <button
              onClick={s.toggle}
              style={{
                display: "grid", placeItems: "center", width: 52, height: 52, borderRadius: "50%",
                background: "var(--primary)", color: "var(--primary-fg)", border: "none", cursor: "pointer",
                boxShadow: "0 6px 16px rgba(0,0,0,0.2)",
              }}
            >
              {s.isPlaying ? <Pause size={22} /> : <Play size={22} style={{ marginLeft: 2 }} />}
            </button>
            <button onClick={s.next} style={iconBtnStyle}><SkipForward size={20} /></button>
          </div>
        </div>

        {/* Lyrics */}
        <div style={{ flex: 1, minWidth: 0, overflowY: "auto", paddingRight: 4 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "var(--muted-fg)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>
            Текст песни
          </div>
          {lyrics ? (
            <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: 14, lineHeight: 1.8, color: "var(--foreground)" }}>
              {lyrics}
            </pre>
          ) : (
            <div style={{ color: "var(--muted-fg)", fontSize: 13 }}>Текст не найден для этого трека.</div>
          )}
        </div>
      </div>
    </div>
  );
}

const iconBtnStyle: React.CSSProperties = {
  display: "grid", placeItems: "center", width: 36, height: 36, borderRadius: "50%",
  border: "none", background: "transparent", cursor: "pointer", color: "var(--muted-fg)",
};
