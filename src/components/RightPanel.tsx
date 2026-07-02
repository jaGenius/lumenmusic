import { usePlayer } from "@/lib/player-store";

const FRIENDS = [
  { name: "Sofi",    sub: "Lil Peep",        color: "#ffb6c1", online: true },
  { name: "Daniel",  sub: "Travis Scott",     color: "#a78bfa", online: true },
  { name: "Naomi",   sub: "3 часа назад",     color: "#fcd34d", online: false },
  { name: "Kostia",  sub: "8 часов назад",    color: "#93c5fd", online: false },
  { name: "Dima V.", sub: "15 часов назад",   color: "#fda4af", online: false },
];

export function RightPanel() {
  return (
    <aside
      className="glass"
      style={{ width: 256, flexShrink: 0, height: "100%", borderRadius: 24, display: "flex", flexDirection: "column", padding: 16, overflow: "hidden" }}
    >
      <div style={{ fontSize: 11, fontWeight: 600, color: "var(--muted-fg)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 14 }}>
        Активность друзей
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, overflowY: "auto" }}>
        {FRIENDS.map((f) => (
          <div key={f.name} style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 38, height: 38, borderRadius: "50%", flexShrink: 0,
              background: f.color, display: "grid", placeItems: "center",
              fontSize: 14, fontWeight: 700, color: "#333", position: "relative",
            }}>
              {f.name[0]}
              {f.online && (
                <div style={{
                  position: "absolute", bottom: 0, right: 0,
                  width: 10, height: 10, borderRadius: "50%",
                  background: "#22c55e", border: "2px solid var(--background)",
                }} />
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</div>
              <div style={{ fontSize: 11, color: "var(--muted-fg)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.sub}</div>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}

// LikedView остаётся здесь
import { Heart } from "lucide-react";
import type { Track } from "@/lib/types";
import { TrackRow } from "./TrackRow";

export function LikedView() {
  const { queue, liked } = usePlayer();
  const likedTracks = queue.filter((t) => liked.has(t.id));

  if (likedTracks.length === 0) {
    return (
      <div style={{ display: "grid", placeItems: "center", height: "100%" }}>
        <div style={{ textAlign: "center" }}>
          <Heart size={56} style={{ opacity: 0.2, marginBottom: 12 }} />
          <div style={{ color: "var(--muted-fg)", fontSize: 16 }}>Нет любимых треков</div>
          <div style={{ color: "var(--muted-fg)", fontSize: 13, marginTop: 4 }}>Нажмите ♥ на треке чтобы добавить</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "0 8px", height: "100%", overflowY: "auto" }}>
      <h2 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 700, fontSize: 20, marginBottom: 16 }}>
        Любимые треки
      </h2>
      <div className="glass-soft" style={{ borderRadius: 20, padding: 8 }}>
        {likedTracks.map((t, i) => (
          <TrackRow key={t.id} track={t} index={i} queue={likedTracks} />
        ))}
      </div>
    </div>
  );
}
