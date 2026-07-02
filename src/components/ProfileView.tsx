import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, Check, Pencil, Music2, Heart, LogIn } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { usePlayer } from "@/lib/player-store";

const api = (window as any).electronAPI;

type Profile = {
  id: string;
  username: string | null;
  bio: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  updated_at?: string;
};

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function ProfileView() {
  const { user } = useAuth();
  const { liked, queue } = usePlayer();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<"avatar" | "banner" | null>(null);
  const [editing, setEditing] = useState(false);
  const [usernameDraft, setUsernameDraft] = useState("");
  const [bioDraft, setBioDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const avatarInput = useRef<HTMLInputElement>(null);
  const bannerInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    api?.getUserProfile?.({ userId: user.id }).then((res: any) => {
      if (cancelled) return;
      if (res?.success) {
        const p: Profile = res.data ?? { id: user.id, username: null, bio: null, avatar_url: null, banner_url: null };
        setProfile(p);
        setUsernameDraft(p.username ?? "");
        setBioDraft(p.bio ?? "");
      }
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [user?.id]);

  async function handleUpload(kind: "avatar" | "banner", file: File) {
    if (!user) return;
    setUploading(kind);
    try {
      const base64Data = await fileToBase64(file);
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const res = await api?.uploadProfileImage?.({ userId: user.id, kind, base64Data, ext, contentType: file.type });
      if (!res?.success) throw new Error(res?.error ?? "Не удалось загрузить файл");
      const field = kind === "avatar" ? "avatar_url" : "banner_url";
      setProfile((p) => (p ? { ...p, [field]: res.url } : p));
    } catch (e: any) {
      console.error(`[profile] ${kind} upload failed`, e);
      alert(`Не удалось загрузить ${kind === "avatar" ? "аватар" : "баннер"}: ${e.message ?? e}`);
    } finally {
      setUploading(null);
    }
  }

  async function saveProfileInfo() {
    if (!user) return;
    setSaving(true);
    try {
      const res = await api?.updateUserProfile?.({
        userId: user.id,
        patch: { id: user.id, username: usernameDraft.trim(), bio: bioDraft.trim() },
      });
      if (!res?.success) throw new Error(res?.error);
      setProfile((p) => (p ? { ...p, username: usernameDraft.trim(), bio: bioDraft.trim() } : p));
      setEditing(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 1800);
    } catch (e: any) {
      alert(`Не удалось сохранить профиль: ${e.message ?? e}`);
    } finally {
      setSaving(false);
    }
  }

  if (!user) {
    return (
      <div style={{ display: "grid", placeItems: "center", height: "100%" }}>
        <div style={{ textAlign: "center", color: "var(--muted-fg)" }}>
          <LogIn size={40} style={{ opacity: 0.35, marginBottom: 12 }} />
          <div style={{ fontSize: 15 }}>Войдите, чтобы увидеть профиль</div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ display: "grid", placeItems: "center", height: "100%" }}>
        <Loader2 className="animate-spin" size={28} style={{ color: "var(--muted-fg)" }} />
      </div>
    );
  }

  const likedCount = queue.filter((t) => liked.has(t.id)).length || liked.size;

  return (
    <div className="animate-fade-in" style={{ height: "100%", overflowY: "auto", paddingBottom: 24 }}>
      {/* Banner */}
      <div
        style={{
          position: "relative", height: 200, borderRadius: 24, overflow: "hidden",
          background: profile?.banner_url
            ? undefined
            : "linear-gradient(135deg, var(--primary), var(--accent, var(--primary)))",
        }}
      >
        {profile?.banner_url && (
          <img src={profile.banner_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        )}
        <UploadButton
          label="Баннер"
          uploading={uploading === "banner"}
          onClick={() => bannerInput.current?.click()}
          style={{ position: "absolute", right: 12, top: 12 }}
        />
        <input
          ref={bannerInput}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload("banner", f); e.target.value = ""; }}
        />

        {/* Avatar overlapping banner */}
        <div style={{ position: "absolute", left: 24, bottom: -40 }}>
          <div style={{ position: "relative" }}>
            <div
              className="glass"
              style={{
                width: 96, height: 96, borderRadius: "50%", overflow: "hidden",
                border: "3px solid var(--background)", background: "var(--secondary)",
                display: "grid", placeItems: "center", boxShadow: "0 8px 24px rgba(0,0,0,0.2)",
              }}
            >
              {profile?.avatar_url
                ? <img src={profile.avatar_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                : <span style={{ fontSize: 32, fontWeight: 700, color: "var(--primary)" }}>
                    {(profile?.username ?? user.email ?? "?")[0]?.toUpperCase()}
                  </span>
              }
            </div>
            <button
              onClick={() => avatarInput.current?.click()}
              className="glass-soft hover-lift"
              style={{
                position: "absolute", right: -2, bottom: -2,
                width: 30, height: 30, borderRadius: "50%", border: "none", cursor: "pointer",
                display: "grid", placeItems: "center", color: "var(--foreground)",
              }}
              title="Сменить аватар"
            >
              {uploading === "avatar" ? <Loader2 size={13} className="animate-spin" /> : <Camera size={13} />}
            </button>
            <input
              ref={avatarInput}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload("avatar", f); e.target.value = ""; }}
            />
          </div>
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: "56px 24px 0" }}>
        {!editing ? (
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ fontFamily: "var(--font-display,'Plus Jakarta Sans')", fontSize: 22, fontWeight: 800 }}>
                {profile?.username || "Без имени"}
              </h2>
              <p style={{ fontSize: 13, color: "var(--muted-fg)", marginTop: 2 }}>{user.email}</p>
              {profile?.bio && (
                <p style={{ fontSize: 14, marginTop: 10, maxWidth: 480, lineHeight: 1.5 }}>{profile.bio}</p>
              )}
            </div>
            <button
              onClick={() => setEditing(true)}
              className="glass-soft hover-lift"
              style={{
                display: "flex", alignItems: "center", gap: 6, flexShrink: 0,
                border: "none", padding: "8px 14px", borderRadius: 12, cursor: "pointer",
                fontSize: 12, fontWeight: 600, color: "var(--foreground)",
              }}
            >
              {saved ? <Check size={13} /> : <Pencil size={13} />}
              {saved ? "Сохранено" : "Редактировать"}
            </button>
          </div>
        ) : (
          <div className="glass-soft" style={{ borderRadius: 20, padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: "var(--muted-fg)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Никнейм
              </label>
              <input
                value={usernameDraft}
                onChange={(e) => setUsernameDraft(e.target.value)}
                style={{ width: "100%", marginTop: 6, padding: "10px 12px", borderRadius: 12, border: "1px solid var(--border)", background: "var(--surface)", fontSize: 14, color: "var(--foreground)", outline: "none" }}
              />
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: "var(--muted-fg)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                О себе
              </label>
              <textarea
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value)}
                rows={3}
                style={{ width: "100%", marginTop: 6, padding: "10px 12px", borderRadius: 12, border: "1px solid var(--border)", background: "var(--surface)", fontSize: 14, color: "var(--foreground)", outline: "none", resize: "none", fontFamily: "inherit" }}
              />
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button
                onClick={() => setEditing(false)}
                style={{ border: "none", background: "transparent", color: "var(--muted-fg)", fontSize: 13, fontWeight: 600, cursor: "pointer", padding: "8px 12px" }}
              >
                Отмена
              </button>
              <button
                onClick={saveProfileInfo}
                disabled={saving}
                style={{ border: "none", background: "var(--primary)", color: "var(--primary-fg)", fontSize: 13, fontWeight: 700, cursor: "pointer", padding: "8px 16px", borderRadius: 12, display: "flex", alignItems: "center", gap: 6 }}
              >
                {saving && <Loader2 size={13} className="animate-spin" />}
                Сохранить
              </button>
            </div>
          </div>
        )}

        {/* Stats */}
        <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
          <StatCard icon={<Heart size={16} />} label="Лайкнутых треков" value={likedCount} />
          <StatCard icon={<Music2 size={16} />} label="В очереди" value={queue.length} />
        </div>
      </div>
    </div>
  );
}

function UploadButton({ label, uploading, onClick, style }: { label: string; uploading: boolean; onClick: () => void; style?: React.CSSProperties }) {
  return (
    <button
      onClick={onClick}
      className="glass-soft hover-lift"
      style={{
        display: "flex", alignItems: "center", gap: 6,
        border: "none", padding: "7px 12px", borderRadius: 12, cursor: "pointer",
        fontSize: 12, fontWeight: 600, color: "var(--foreground)", ...style,
      }}
    >
      {uploading ? <Loader2 size={13} className="animate-spin" /> : <Camera size={13} />}
      {label}
    </button>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="glass-soft" style={{ flex: 1, borderRadius: 18, padding: "16px 18px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--primary)" }}>
        {icon}
        <span style={{ fontSize: 22, fontWeight: 800, color: "var(--foreground)" }}>{value}</span>
      </div>
      <div style={{ fontSize: 12, color: "var(--muted-fg)", marginTop: 4 }}>{label}</div>
    </div>
  );
}
