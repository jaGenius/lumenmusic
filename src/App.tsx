import { useState, useEffect } from "react";
import { Sidebar } from "./components/Sidebar";
import { HomeView } from "./components/HomeView";
import { LibraryView } from "./components/LibraryView";
import { SearchView } from "./components/SearchView";
import { ProfileView } from "./components/ProfileView";
import { LikedView, RightPanel } from "./components/RightPanel";
import { PlayerBar } from "./components/PlayerBar";
import { EqualizerPanel } from "./components/EqualizerPanel";
import { NowPlayingModal } from "./components/NowPlayingModal";
import { ThemeSwitcher } from "./components/ThemeSwitcher";
import { AuthModal } from "./components/auth/AuthModal";
import { useAuth } from "./context/AuthContext";
import { usePlayer } from "./lib/player-store";
import { Search, LogIn, LogOut, User } from "lucide-react";

// Расширяем доступные экраны профилем
type View = "home" | "search" | "liked" | "library" | "profile";

export default function App() {
  const [view, setView]               = useState<View>("home");
  const [eqOpen, setEqOpen]           = useState(false);
  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);
  const [authOpen, setAuthOpen]       = useState(false);

  const { user, signOut } = useAuth();

  // Глобальный Space = play/pause, кроме случаев когда фокус в инпуте/textarea
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.code !== "Space") return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isEditable = tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable;
      if (isEditable) return;
      e.preventDefault();
      usePlayer.getState().toggle();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div style={{ width: "100vw", height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* Titlebar */}
      <div
        className="titlebar-drag"
        style={{
          height: 40,
          flexShrink: 0,
          background: "transparent",
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          padding: "0 12px",
          gap: 12,
        }}
      >
        <div className="titlebar-no-drag" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <ThemeSwitcher />

          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {/* Кнопка на базе Вашего "foto1" (Аватарка пользователя) */}
              <button
                onClick={() => setView("profile")}
                className="hover-lift"
                style={{
                  width: 32, height: 32, borderRadius: "50%",
                  background: "var(--primary)", border: "none", cursor: "pointer",
                  display: "grid", placeItems: "center", color: "var(--primary-fg)",
                  fontWeight: 600, fontSize: 13
                }}
                title="Ваш профиль и статистика"
              >
                {user.user_metadata?.username?.[0]?.toUpperCase() || <User size={14} />}
              </button>
              
              <button
                onClick={() => { signOut(); setView("home"); }}
                className="glass-soft"
                style={{
                  border: "none", padding: "6px 12px", borderRadius: 12,
                  cursor: "pointer", display: "flex", alignItems: "center",
                  gap: 6, fontSize: 12, color: "var(--muted-fg)"
                }}
              >
                <LogOut size={12} />
                Выйти
              </button>
            </div>
          ) : (
            <button
              onClick={() => setAuthOpen(true)}
              className="glass"
              style={{
                border: "none", padding: "8px 16px", borderRadius: 14,
                cursor: "pointer", color: "var(--foreground)", fontWeight: 600,
                fontSize: 13, display: "flex", alignItems: "center", gap: 8,
                boxShadow: "0 4px 12px rgba(0,0,0,0.05)"
              }}
            >
              <LogIn size={14} />
              Войти
            </button>
          )}
        </div>
      </div>

      {/* Main area */}
      <div style={{ flex: 1, display: "flex", gap: 8, padding: "0 8px", overflow: "hidden" }}>
        <Sidebar view={view === "profile" ? "home" : view} onView={setView} />
        <main style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <div style={{ flex: 1, overflow: "hidden" }}>
            <div key={view} className="view-transition">
              {view === "home"    && <HomeView />}
              {view === "search"  && <SearchView />}
              {view === "liked"   && <LikedView />}
              {view === "profile" && <ProfileView />}
              {view === "library" && <LibraryView />}
            </div>
          </div>
        </main>
        <RightPanel />
      </div>

      {/* Player */}
      <PlayerBar onOpenEq={() => setEqOpen(true)} onOpenNowPlaying={() => setNowPlayingOpen(true)} />

      {/* Оверлеи и модальные окна (при клике на оверлей они закрываются) */}
      {eqOpen && (
        <EqualizerPanel onClose={() => setEqOpen(false)} />
      )}
      {nowPlayingOpen && (
        <NowPlayingModal onClose={() => setNowPlayingOpen(false)} />
      )}
      {authOpen && (
        <AuthModal onClose={() => setAuthOpen(false)} />
      )}
    </div>
  );
}