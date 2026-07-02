import { useEffect, useState } from "react";
import { TrackRow } from "./TrackRow";
import { usePlayer } from "@/lib/player-store";
import { Play } from "lucide-react";
import type { Track } from "@/lib/types";

const api = (window as any).electronAPI;

const GENRES = [
  { id: "all-music", name: "Всё" },
  { id: "pop", name: "Pop" },
  { id: "hiphoprap", name: "Hip-Hop" },
  { id: "electronic", name: "Electronic" },
  { id: "rock", name: "Rock" },
  { id: "rnbsoul", name: "R&B / Soul" },
  { id: "indie", name: "Indie" },
];

export function HomeView() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [genre, setGenre] = useState("all-music");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.trendingTracks(genre, 24)
      .then((t: Track[]) => { setTracks(t); setLoading(false); })
      .catch(() => setLoading(false));
  }, [genre]);

  const featured = tracks[0];
  const playQueue = usePlayer((s) => s.playQueue);

  return (
    <div style={{ padding: "0 8px", overflowY: "auto", height: "100%" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 28, paddingBottom: 16 }}>
        
        {/* Hero */}
        {loading ? (
          <div className="glass animate-pulse" style={{ height: 200, borderRadius: 24 }} />
        ) : featured ? (
          <div
            className="glass"
            style={{ position: "relative", overflow: "hidden", borderRadius: 24, padding: 24 }}
          >
            {featured.artwork && (
              <div style={{
                position: "absolute", inset: 0, zIndex: 0,
                backgroundImage: `url(${featured.artwork})`,
                backgroundSize: "cover", backgroundPosition: "center",
                filter: "blur(40px) saturate(140%)",
                transform: "scale(1.2)", opacity: 0.5,
              }} />
            )}
            <div style={{ position: "relative", zIndex: 1, display: "flex", gap: 20, alignItems: "center" }}>
              <img
                src={featured.artwork ?? ""}
                alt=""
                style={{ width: 120, height: 120, borderRadius: 16, objectFit: "cover", boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}
              />
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--muted-fg)", marginBottom: 6 }}>
                  Сейчас в топе
                </div>
                <div style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontSize: 22, fontWeight: 800, marginBottom: 4 }}>
                  {featured.title}
                </div>
                <div style={{ fontSize: 14, color: "var(--muted-fg)", marginBottom: 16 }}>{featured.artist}</div>
                <button
                  onClick={() => playQueue(tracks, 0)}
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 8,
                    padding: "10px 20px", borderRadius: 9999,
                    background: "var(--primary)", color: "var(--primary-fg)",
                    border: "none", cursor: "pointer", fontWeight: 600, fontSize: 14,
                    boxShadow: "0 4px 16px rgba(0,0,0,0.2)",
                  }}
                >
                  <Play size={16} style={{ marginLeft: 2 }} /> Слушать
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* Genres */}
        <section>
          <SectionHeader title="Жанры" />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {GENRES.map((g) => (
              <button
                key={g.id}
                onClick={() => setGenre(g.id)}
                style={{
                  padding: "6px 16px", borderRadius: 9999,
                  border: "none", cursor: "pointer",
                  fontWeight: 500, fontSize: 13,
                  background: genre === g.id ? "var(--primary)" : "var(--secondary)",
                  color: genre === g.id ? "var(--primary-fg)" : "var(--foreground)",
                  transition: "all 0.15s",
                }}
              >
                {g.name}
              </button>
            ))}
          </div>
        </section>

        {/* Charts */}
        <section>
          <SectionHeader title="Чарты SoundCloud" subtitle="Что слушают прямо сейчас" />
          <div className="glass-soft" style={{ borderRadius: 20, padding: 8 }}>
            {loading
              ? Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)
              : tracks.slice(0, 10).map((t, i) => (
                  <TrackRow key={t.id} track={t} index={i} queue={tracks} />
                ))
            }
          </div>
        </section>

        {/* Recently Played grid */}
        {tracks.length > 10 && (
          <section>
            <SectionHeader title="Ещё треки" />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 12 }}>
              {tracks.slice(10, 22).map((t) => (
                <AlbumCard key={t.id} track={t} all={tracks} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 700, fontSize: 18 }}>{title}</div>
      {subtitle && <div style={{ fontSize: 13, color: "var(--muted-fg)", marginTop: 2 }}>{subtitle}</div>}
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="animate-pulse" style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 12px", borderRadius: 12 }}>
      <div style={{ width: 24, height: 14, background: "var(--secondary)", borderRadius: 4 }} />
      <div style={{ width: 40, height: 40, background: "var(--secondary)", borderRadius: 8, flexShrink: 0 }} />
      <div style={{ flex: 1 }}>
        <div style={{ width: "60%", height: 12, background: "var(--secondary)", borderRadius: 4, marginBottom: 6 }} />
        <div style={{ width: "40%", height: 10, background: "var(--secondary)", borderRadius: 4 }} />
      </div>
    </div>
  );
}

function AlbumCard({ track, all }: { track: Track; all: Track[] }) {
  const playQueue = usePlayer((s) => s.playQueue);
  const idx = all.indexOf(track);
  return (
    <div
      className="hover-lift"
      onClick={() => playQueue(all, idx)}
      style={{ cursor: "pointer", borderRadius: 16, overflow: "hidden", background: "var(--card)" }}
    >
      <div style={{ aspectRatio: "1", overflow: "hidden", background: "var(--secondary)" }}>
        {track.artwork
          ? <img src={track.artwork} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          : <div style={{ display: "grid", placeItems: "center", height: "100%", fontSize: 32 }}>♪</div>
        }
      </div>
      <div style={{ padding: "10px 12px 12px" }}>
        <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {track.title}
        </div>
        <div style={{ fontSize: 12, color: "var(--muted-fg)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {track.artist}
        </div>
      </div>
    </div>
  );
}
