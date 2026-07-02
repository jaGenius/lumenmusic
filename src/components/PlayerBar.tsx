import { usePlayer } from "@/lib/player-store";
import { fmtTime } from "@/lib/utils";
import {
  Play, Pause, SkipBack, SkipForward,
  Shuffle, Repeat, Repeat2, Heart,
  Volume2, Volume1, VolumeX, Sliders,
} from "lucide-react";

export function PlayerBar({ onOpenEq, onOpenNowPlaying }: { onOpenEq: () => void; onOpenNowPlaying: () => void }) {
  const s = usePlayer();
  const track = s.currentIndex >= 0 ? s.queue[s.currentIndex] : null;
  const liked = track ? s.liked.has(track.id) : false;
  const VolIcon = s.volume === 0 ? VolumeX : s.volume < 0.5 ? Volume1 : Volume2;

  return (
    <div className="glass mx-2 mb-2 flex items-center gap-4 rounded-3xl px-4 py-3" style={{ flexShrink: 0 }}>
      {/* Track info — кликабельная область */}
      <div className="flex items-center gap-3 min-w-0" style={{ flex: 1 }}>
        <div
          onClick={() => track && onOpenNowPlaying()}
          className="rounded-xl overflow-hidden flex-shrink-0"
          style={{
            width: 48, height: 48,
            background: "var(--secondary)",
            cursor: track ? "pointer" : "default",
            transition: "transform 0.18s, box-shadow 0.18s",
            boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
          }}
          onMouseEnter={(e) => { if (track) { const d = e.currentTarget as HTMLDivElement; d.style.transform = "scale(1.1)"; d.style.boxShadow = "0 6px 20px rgba(0,0,0,0.3)"; } }}
          onMouseLeave={(e) => { const d = e.currentTarget as HTMLDivElement; d.style.transform = ""; d.style.boxShadow = "0 2px 8px rgba(0,0,0,0.15)"; }}
        >
          {track?.artwork
            ? <img src={track.artwork} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            : <div style={{ display: "grid", placeItems: "center", height: "100%", fontSize: 18 }}>♪</div>
          }
        </div>

        <div
          className="min-w-0"
          style={{ cursor: track ? "pointer" : "default" }}
          onClick={() => track && onOpenNowPlaying()}
        >
          <div
            className="truncate text-sm font-semibold"
            style={{ transition: "color 0.15s" }}
            onMouseEnter={(e) => { if (track) (e.currentTarget as HTMLDivElement).style.color = "var(--primary)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.color = ""; }}
          >
            {track?.title ?? "Ничего не играет"}
          </div>
          <div className="truncate text-xs" style={{ color: "var(--muted-fg)" }}>
            {track?.artist ?? "—"}
          </div>
        </div>

        {track && (
          <button
            onClick={() => s.toggleLike(track.id)}
            style={{
              display: "grid", placeItems: "center",
              width: 32, height: 32, borderRadius: "50%",
              border: "none", background: "transparent",
              cursor: "pointer", flexShrink: 0, marginLeft: 4,
            }}
          >
            <Heart
              size={16}
              style={{ fill: liked ? "var(--primary)" : "none", color: liked ? "var(--primary)" : "var(--muted-fg)" }}
            />
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-col items-center gap-1.5" style={{ flex: 1.4 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <IconBtn onClick={s.toggleShuffle} active={s.shuffle} title="Перемешать"><Shuffle size={15} /></IconBtn>
          <IconBtn onClick={s.prev} title="Предыдущий"><SkipBack size={18} /></IconBtn>
          <button
            onClick={s.toggle}
            style={{
              display: "grid", placeItems: "center",
              width: 40, height: 40, borderRadius: "50%",
              background: "var(--primary)", color: "var(--primary-fg)",
              border: "none", cursor: "pointer",
              boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
              transition: "transform 0.15s ease",
            }}
          >
            {s.isPlaying ? <Pause size={18} /> : <Play size={18} style={{ marginLeft: 2 }} />}
          </button>
          <IconBtn onClick={s.next} title="Следующий"><SkipForward size={18} /></IconBtn>
          <IconBtn onClick={s.cycleRepeat} active={s.repeat !== "off"} title="Повтор">
            {s.repeat === "one" ? <Repeat size={15} /> : <Repeat2 size={15} />}
          </IconBtn>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, width: "100%" }}>
          <span style={{ fontFamily: "monospace", fontSize: 10, color: "var(--muted-fg)", minWidth: 36, textAlign: "right" }}>
            {fmtTime(s.position)}
          </span>
          <ProgressBar value={s.duration ? s.position / s.duration : 0} onChange={(p) => s.seek(p * (s.duration || 0))} />
          <span style={{ fontFamily: "monospace", fontSize: 10, color: "var(--muted-fg)", minWidth: 36 }}>
            {fmtTime(s.duration)}
          </span>
        </div>
      </div>

      {/* Right */}
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 8 }}>
        <button
          onClick={onOpenEq}
          className="glass-soft hover-lift"
          style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            height: 36, borderRadius: 9999, padding: "0 12px",
            fontSize: 12, fontWeight: 500, border: "none", cursor: "pointer",
            color: "var(--foreground)", background: "var(--surface)",
          }}
        >
          <Sliders size={14} /> EQ
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <VolIcon size={16} style={{ color: "var(--muted-fg)" }} />
          <div style={{ width: 96 }}>
            <ProgressBar value={s.volume} onChange={(v) => s.setVolume(v)} />
          </div>
        </div>
      </div>
    </div>
  );
}

function IconBtn({ children, onClick, active, title }: {
  children: React.ReactNode; onClick: () => void; active?: boolean; title?: string;
}) {
  return (
    <button onClick={onClick} title={title} style={{
      display: "grid", placeItems: "center",
      width: 32, height: 32, borderRadius: "50%",
      border: "none", background: "transparent", cursor: "pointer",
      color: active ? "var(--primary)" : "var(--muted-fg)",
      transition: "color 0.15s",
    }}>
      {children}
    </button>
  );
}

export function ProgressBar({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const v = Math.max(0, Math.min(1, value || 0));
  return (
    <div
      style={{ position: "relative", height: 6, width: "100%", background: "var(--secondary)", borderRadius: 9999, cursor: "pointer" }}
      onMouseDown={(e) => {
        const target = e.currentTarget;
        const handle = (ev: MouseEvent | React.MouseEvent) => {
          const rect = target.getBoundingClientRect();
          onChange(Math.max(0, Math.min(1, ((ev as MouseEvent).clientX - rect.left) / rect.width)));
        };
        handle(e);
        const move = (ev: MouseEvent) => handle(ev);
        const up = () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", up);
      }}
    >
      <div style={{ height: "100%", borderRadius: 9999, background: "linear-gradient(90deg, var(--primary), var(--accent, var(--primary)))", width: `${v * 100}%` }} />
      <div style={{ position: "absolute", top: "50%", left: `${v * 100}%`, width: 12, height: 12, borderRadius: "50%", background: "var(--primary)", transform: "translate(-50%, -50%)", boxShadow: "0 2px 6px rgba(0,0,0,0.2)" }} />
    </div>
  );
}
