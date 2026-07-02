import { usePlayer } from "@/lib/player-store";
import { fmtTime, cn } from "@/lib/utils";
import { Play, Heart, MoreHorizontal } from "lucide-react";
import type { Track } from "@/lib/types";

export function TrackRow({ track, index, queue }: { track: Track; index: number; queue: Track[] }) {
  const { playQueue, currentIndex, queue: q, isPlaying, toggleLike, liked } = usePlayer();
  const isActive = q[currentIndex]?.id === track.id;
  const isLiked = liked.has(track.id);

  return (
    <div
      onClick={() => playQueue(queue, index)}
      style={{
        display: "flex", alignItems: "center", gap: 12,
        padding: "8px 12px", borderRadius: 12, cursor: "pointer",
        background: isActive ? "var(--secondary)" : "transparent",
        transition: "background 0.15s",
      }}
      onMouseEnter={(e) => { if (!isActive) (e.currentTarget as HTMLDivElement).style.background = "var(--muted)"; }}
      onMouseLeave={(e) => { if (!isActive) (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}
    >
      {/* Number / play indicator */}
      <div style={{ width: 24, textAlign: "center", flexShrink: 0 }}>
        {isActive && isPlaying ? (
          <span style={{ color: "var(--primary)", fontSize: 14 }}>▶</span>
        ) : (
          <span style={{ fontSize: 13, color: "var(--muted-fg)" }}>{index + 1}</span>
        )}
      </div>

      {/* Artwork */}
      <div style={{
        width: 40, height: 40, borderRadius: 8, overflow: "hidden",
        background: "var(--secondary)", flexShrink: 0,
      }}>
        {track.artwork
          ? <img src={track.artwork} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          : <div style={{ display: "grid", placeItems: "center", height: "100%", fontSize: 16 }}>♪</div>
        }
      </div>

      {/* Info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: 14, fontWeight: 500,
          color: isActive ? "var(--primary)" : "var(--foreground)",
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        }}>
          {track.title}
        </div>
        <div style={{ fontSize: 12, color: "var(--muted-fg)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {track.artist}
        </div>
      </div>

      {/* Duration + like */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
        <button
          onClick={(e) => { e.stopPropagation(); toggleLike(track.id); }}
          style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}
        >
          <Heart size={14} style={{
            fill: isLiked ? "var(--primary)" : "none",
            color: isLiked ? "var(--primary)" : "var(--muted-fg)",
          }} />
        </button>
        <span style={{ fontFamily: "monospace", fontSize: 12, color: "var(--muted-fg)" }}>
          {fmtTime(track.durationMs / 1000)}
        </span>
      </div>
    </div>
  );
}
