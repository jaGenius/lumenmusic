import { create } from "zustand";

export type Theme = "lavender" | "peach" | "mint" | "rose" | "midnight";

export const THEMES: { id: Theme; name: string; color: string }[] = [
  { id: "lavender", name: "Лаванда", color: "#a78bfa" },
  { id: "peach",    name: "Персик",  color: "#fb923c" },
  { id: "mint",     name: "Мята",    color: "#34d399" },
  { id: "rose",     name: "Роза",    color: "#fb7185" },
  { id: "midnight", name: "Ночь",    color: "#6366f1" },
];

type ThemeState = { theme: Theme; setTheme: (t: Theme) => void };

export const useTheme = create<ThemeState>((set) => ({
  theme: (localStorage.getItem("theme") as Theme) || "lavender",
  setTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    localStorage.setItem("theme", t);
    set({ theme: t });
  },
}));

// Apply on load
const saved = (localStorage.getItem("theme") as Theme) || "lavender";
document.documentElement.setAttribute("data-theme", saved);
