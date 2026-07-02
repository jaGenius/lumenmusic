import { usePlayer } from "@/lib/player-store";
import { EQ_BANDS, EQ_PRESETS } from "@/lib/audio-engine";
import { X } from "lucide-react";

export function EqualizerPanel({ onClose }: { onClose: () => void }) {
  const s = usePlayer();

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 50,
        display: "grid", placeItems: "center",
        background: "rgba(0,0,0,0.2)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="glass"
        style={{ width: "100%", maxWidth: 680, borderRadius: 24, padding: 24, boxShadow: "0 24px 64px rgba(0,0,0,0.18)" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div>
            <h3 style={{ fontFamily: "var(--font-display,'Plus Jakarta Sans')", fontSize: 20, fontWeight: 700 }}>
              Эквалайзер
            </h3>
            <p style={{ fontSize: 12, color: "var(--muted-fg)", marginTop: 2 }}>
              10 полос • кроссфейд между треками
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              display: "grid", placeItems: "center",
              width: 36, height: 36, borderRadius: "50%",
              border: "none", background: "transparent",
              cursor: "pointer", color: "var(--muted-fg)",
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Presets */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 24 }}>
          {EQ_PRESETS.map((p) => (
            <button
              key={p.name}
              onClick={() => s.applyEqPreset(p.name)}
              style={{
                borderRadius: 9999, padding: "6px 14px",
                fontSize: 12, fontWeight: 500, cursor: "pointer",
                border: "none", transition: "all 0.15s",
                background: s.eqPresetName === p.name ? "var(--primary)" : "var(--secondary)",
                color: s.eqPresetName === p.name ? "var(--primary-fg)" : "var(--foreground)",
                boxShadow: s.eqPresetName === p.name ? "0 4px 12px rgba(0,0,0,0.2)" : "none",
              }}
            >
              {p.name}
            </button>
          ))}
        </div>

        {/* Bands */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(10, 1fr)", gap: 8 }}>
          {EQ_BANDS.map((freq, i) => (
            <Band
              key={freq}
              freq={freq}
              gain={s.eqGains[i] ?? 0}
              onChange={(g) => s.setEqGain(i, g)}
            />
          ))}
        </div>

        {/* Crossfade */}
        <div
          style={{
            marginTop: 24, borderRadius: 16,
            background: "var(--secondary)", padding: 16,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, fontSize: 14 }}>
            <span style={{ fontWeight: 500 }}>Плавный переход (кроссфейд)</span>
            <span style={{ fontFamily: "monospace", fontSize: 12, color: "var(--muted-fg)" }}>
              {(s.crossfadeMs / 1000).toFixed(1)} с
            </span>
          </div>
          <input
            type="range" min={0} max={12000} step={100}
            value={s.crossfadeMs}
            onChange={(e) => s.setCrossfadeMs(parseInt(e.target.value, 10))}
            style={{ width: "100%" }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "var(--muted-fg)", marginTop: 4 }}>
            <span>выкл</span><span>12 сек</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Band({ freq, gain, onChange }: { freq: number; gain: number; onChange: (g: number) => void }) {
  const label = freq >= 1000 ? `${(freq / 1000).toFixed(freq % 1000 ? 1 : 0)}K` : `${freq}`;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <div style={{ fontFamily: "monospace", fontSize: 10, color: "var(--muted-fg)", minHeight: 14 }}>
        {gain > 0 ? "+" : ""}{gain.toFixed(0)}
      </div>
      <input
        type="range"
        min={-12} max={12} step={0.5}
        value={gain}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="vertical-slider"
      />
      <div style={{ fontFamily: "monospace", fontSize: 10, fontWeight: 600 }}>{label}</div>
    </div>
  );
}
