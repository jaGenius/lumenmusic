import { useState } from "react";
import { X, Mail, Lock, User as UserIcon, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

type Mode = "signin" | "signup";

export function AuthModal({ onClose }: { onClose: () => void }) {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      if (mode === "signin") {
        const { error } = await signIn(email, password);
        if (error) setError(error);
        else onClose();
      } else {
        if (!username.trim()) { setError("Введите никнейм"); return; }
        const { error } = await signUp(email, password, username.trim());
        if (error) setError(error);
        else setInfo("Готово! Проверьте почту, чтобы подтвердить регистрацию.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 60,
        display: "grid", placeItems: "center",
        background: "rgba(0,0,0,0.25)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="glass animate-fade-in"
        style={{
          width: "100%", maxWidth: 380, borderRadius: 24, padding: 28,
          boxShadow: "0 24px 64px rgba(0,0,0,0.2)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div>
            <h3 style={{ fontFamily: "var(--font-display,'Plus Jakarta Sans')", fontSize: 20, fontWeight: 700 }}>
              {mode === "signin" ? "С возвращением" : "Создать аккаунт"}
            </h3>
            <p style={{ fontSize: 12, color: "var(--muted-fg)", marginTop: 4 }}>
              {mode === "signin" ? "Войдите, чтобы синхронизировать лайки" : "Пара полей — и вы внутри"}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              display: "grid", placeItems: "center", width: 32, height: 32, borderRadius: "50%",
              border: "none", background: "transparent", cursor: "pointer", color: "var(--muted-fg)",
              flexShrink: 0,
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Mode switch */}
        <div className="glass-soft" style={{ display: "flex", borderRadius: 14, padding: 4, marginBottom: 20 }}>
          {(["signin", "signup"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => { setMode(m); setError(null); setInfo(null); }}
              style={{
                flex: 1, padding: "8px 0", borderRadius: 10, border: "none", cursor: "pointer",
                fontSize: 13, fontWeight: 600,
                background: mode === m ? "var(--primary)" : "transparent",
                color: mode === m ? "var(--primary-fg)" : "var(--muted-fg)",
                transition: "all 0.15s",
              }}
            >
              {m === "signin" ? "Вход" : "Регистрация"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {mode === "signup" && (
            <Field icon={<UserIcon size={15} />}>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Никнейм"
                required
                style={inputStyle}
              />
            </Field>
          )}
          <Field icon={<Mail size={15} />}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              style={inputStyle}
            />
          </Field>
          <Field icon={<Lock size={15} />}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Пароль"
              minLength={6}
              required
              style={inputStyle}
            />
          </Field>

          {error && (
            <div style={{ fontSize: 12, color: "#ef4444", background: "rgba(239,68,68,0.1)", borderRadius: 10, padding: "8px 12px" }}>
              {error}
            </div>
          )}
          {info && (
            <div style={{ fontSize: 12, color: "var(--primary)", background: "var(--secondary)", borderRadius: 10, padding: "8px 12px" }}>
              {info}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: 4, padding: "12px 0", borderRadius: 14, border: "none",
              background: "var(--primary)", color: "var(--primary-fg)",
              fontSize: 14, fontWeight: 700, cursor: loading ? "default" : "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              opacity: loading ? 0.7 : 1,
              boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
            }}
          >
            {loading && <Loader2 size={15} className="animate-spin" />}
            {mode === "signin" ? "Войти" : "Зарегистрироваться"}
          </button>
        </form>
      </div>
    </div>
  );
}

function Field({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ position: "relative" }}>
      <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--muted-fg)" }}>
        {icon}
      </span>
      {children}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "11px 14px 11px 40px",
  borderRadius: 14, border: "1px solid var(--border)",
  background: "var(--surface)", fontSize: 14, color: "var(--foreground)",
  outline: "none",
};
