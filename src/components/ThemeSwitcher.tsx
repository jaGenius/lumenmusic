import { useTheme, THEMES } from "@/lib/theme-store";
import { useState } from "react";
import { Palette } from "lucide-react";

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="glass-soft"
        style={{
          display: "grid", placeItems: "center",
          width: 36, height: 36, borderRadius: "50%",
          border: "none", cursor: "pointer",
          color: "var(--muted-fg)",
        }}
        title="Сменить тему"
      >
        <Palette size={16} />
      </button>

      {open && (
        <>
          <div style={{ position: "fixed", inset: 0, zIndex: 40 }} onClick={() => setOpen(false)} />
          <div
            className="glass"
            style={{
              position: "absolute", top: "calc(100% + 8px)", right: 0,
              borderRadius: 16, padding: 8, zIndex: 50,
              display: "flex", flexDirection: "column", gap: 4, minWidth: 160,
              boxShadow: "0 8px 32px rgba(0,0,0,0.15)",
            }}
          >
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => { setTheme(t.id); setOpen(false); }}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "8px 12px", borderRadius: 10,
                  border: "none", cursor: "pointer", textAlign: "left",
                  background: theme === t.id ? "var(--secondary)" : "transparent",
                  color: "var(--foreground)", fontSize: 13, fontWeight: 500,
                  transition: "background 0.15s",
                }}
              >
                <div style={{ width: 16, height: 16, borderRadius: "50%", background: t.color, flexShrink: 0 }} />
                {t.name}
                {theme === t.id && <span style={{ marginLeft: "auto", color: "var(--primary)" }}>✓</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
