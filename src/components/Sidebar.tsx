import { Music2, Heart, Search, Home, Radio, ListMusic, Plus } from "lucide-react";

type View = "home" | "search" | "liked" | "library";

const NAV = [
  { id: "home" as View,    icon: Home,      label: "Главная" },
  { id: "search" as View,  icon: Search,    label: "Поиск" },
  { id: "liked" as View,   icon: Heart,     label: "Любимые" },
  { id: "library" as View, icon: ListMusic, label: "Библиотека" },
];

export function Sidebar({ view, onView }: { view: View; onView: (v: View) => void }) {
  return (
    <aside
      className="glass flex flex-col gap-2 rounded-3xl p-4"
      style={{ width: 220, flexShrink: 0, height: "100%" }}
    >
      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 4px 16px" }}>
        <div style={{
          width: 36, height: 36, borderRadius: 12,
          background: "var(--primary)", display: "grid", placeItems: "center",
        }}>
          <Music2 size={18} color="var(--primary-fg)" />
        </div>
        <span style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 800, fontSize: 18 }}>
          Lumen Music
        </span>
      </div>

      {/* Nav */}
      <nav style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {NAV.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => onView(id)}
            style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "10px 12px", borderRadius: 12,
              border: "none", cursor: "pointer", textAlign: "left",
              fontWeight: 500, fontSize: 14,
              background: view === id ? "var(--primary)" : "transparent",
              color: view === id ? "var(--primary-fg)" : "var(--muted-fg)",
              transition: "all 0.15s",
            }}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
      </nav>

      <div style={{ height: 1, background: "var(--border)", margin: "8px 0" }} />

      {/* Playlists placeholder */}
      <div style={{ fontSize: 11, fontWeight: 600, color: "var(--muted-fg)", padding: "0 4px", textTransform: "uppercase", letterSpacing: "0.08em" }}>
        Плейлисты
      </div>
      <button
        style={{
          display: "flex", alignItems: "center", gap: 8,
          padding: "8px 12px", borderRadius: 12,
          border: "none", cursor: "pointer",
          background: "var(--secondary)", color: "var(--foreground)",
          fontSize: 13, fontWeight: 500,
        }}
      >
        <Plus size={16} /> Новый плейлист
      </button>
    </aside>
  );
}
