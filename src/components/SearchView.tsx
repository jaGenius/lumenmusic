import { useEffect, useRef, useState, useCallback } from "react";
import { Search, Loader2, Users, ListMusic, Music4 } from "lucide-react";
import { TrackRow } from "./TrackRow";
import type { Track, SearchArtist, SearchPlaylist } from "@/lib/types";

const api = (window as any).electronAPI;
const PAGE_SIZE = 30;

type Tab = "tracks" | "artists" | "playlists";

const TABS: { id: Tab; label: string; icon: any }[] = [
  { id: "tracks", label: "Треки", icon: Music4 },
  { id: "artists", label: "Артисты", icon: Users },
  { id: "playlists", label: "Плейлисты", icon: ListMusic },
];

type PageState<T> = { items: T[]; offset: number; hasMore: boolean; loading: boolean; loadedFor: string };

const emptyState = <T,>(): PageState<T> => ({ items: [], offset: 0, hasMore: true, loading: false, loadedFor: "" });

export function SearchView() {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("tracks");
  const debounceTimer = useRef<ReturnType<typeof setTimeout>>();
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [tracks, setTracks] = useState<PageState<Track>>(emptyState);
  const [artists, setArtists] = useState<PageState<SearchArtist>>(emptyState);
  const [playlists, setPlaylists] = useState<PageState<SearchPlaylist>>(emptyState);

  const scrollRef = useRef<HTMLDivElement>(null);

  // debounce ввода
  useEffect(() => {
    clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => setDebouncedQuery(query.trim()), 400);
    return () => clearTimeout(debounceTimer.current);
  }, [query]);

  // сброс всех вкладок при новом запросе
  useEffect(() => {
    setTracks(emptyState());
    setArtists(emptyState());
    setPlaylists(emptyState());
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [debouncedQuery]);

  const loadMore = useCallback(async (targetTab: Tab) => {
    if (!debouncedQuery) return;

    const getState = targetTab === "tracks" ? tracks : targetTab === "artists" ? artists : playlists;
    const setState = (targetTab === "tracks" ? setTracks : targetTab === "artists" ? setArtists : setPlaylists) as any;

    if (getState.loading || !getState.hasMore || getState.loadedFor === `${debouncedQuery}:${getState.offset}`) return;

    setState((s: PageState<any>) => ({ ...s, loading: true }));
    try {
      const fn = targetTab === "tracks" ? api.searchTracks : targetTab === "artists" ? api.searchUsers : api.searchPlaylists;
      const res = await fn(debouncedQuery, PAGE_SIZE, getState.offset);
      const items = res?.items ?? [];
      const hasMore = res?.hasMore ?? false;
      setState((s: PageState<any>) => ({
        items: getState.offset === 0 ? items : [...s.items, ...items],
        offset: s.offset + items.length,
        hasMore,
        loading: false,
        loadedFor: `${debouncedQuery}:${s.offset}`,
      }));
    } catch (e) {
      console.error(`[search:${targetTab}] failed`, e);
      setState((s: PageState<any>) => ({ ...s, loading: false, hasMore: false }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, tracks, artists, playlists]);

  // первая загрузка активной вкладки при смене запроса/таба
  useEffect(() => {
    const state = tab === "tracks" ? tracks : tab === "artists" ? artists : playlists;
    if (debouncedQuery && state.items.length === 0 && state.hasMore && !state.loading) {
      loadMore(tab);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, tab]);

  function handleScroll(e: React.UIEvent<HTMLDivElement>) {
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 200) {
      loadMore(tab);
    }
  }

  const activeState = tab === "tracks" ? tracks : tab === "artists" ? artists : playlists;

  return (
    <div style={{ padding: "0 8px", height: "100%", display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Search input */}
      <div style={{ position: "relative" }}>
        <Search size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--muted-fg)" }} />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск треков, артистов, плейлистов..."
          autoFocus
          style={{
            width: "100%", padding: "12px 16px 12px 42px",
            borderRadius: 16, border: "1px solid var(--border)",
            background: "var(--glass)", backdropFilter: "blur(12px)",
            fontSize: 15, color: "var(--foreground)", outline: "none",
          }}
        />
      </div>

      {/* Tabs */}
      {query && (
        <div className="glass-soft" style={{ display: "flex", borderRadius: 14, padding: 4, gap: 4, width: "fit-content" }}>
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              style={{
                display: "flex", alignItems: "center", gap: 6,
                padding: "8px 14px", borderRadius: 10, border: "none", cursor: "pointer",
                fontSize: 13, fontWeight: 600,
                background: tab === id ? "var(--primary)" : "transparent",
                color: tab === id ? "var(--primary-fg)" : "var(--muted-fg)",
                transition: "all 0.15s",
              }}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Results */}
      <div ref={scrollRef} onScroll={handleScroll} style={{ flex: 1, overflowY: "auto" }} className="animate-fade-in" key={tab}>
        {!query && (
          <div style={{ textAlign: "center", padding: 48, color: "var(--muted-fg)" }}>
            <Search size={48} style={{ opacity: 0.3, marginBottom: 12 }} />
            <div style={{ fontSize: 16 }}>Начните вводить запрос</div>
          </div>
        )}

        {query && activeState.items.length === 0 && !activeState.loading && (
          <div style={{ textAlign: "center", padding: 32, color: "var(--muted-fg)" }}>
            Ничего не найдено по запросу «{query}»
          </div>
        )}

        {tab === "tracks" && tracks.items.length > 0 && (
          <div className="glass-soft" style={{ borderRadius: 20, padding: 8 }}>
            {tracks.items.map((t, i) => (
              <TrackRow key={`${t.id}-${i}`} track={t} index={i} queue={tracks.items} />
            ))}
          </div>
        )}

        {tab === "artists" && artists.items.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12 }}>
            {artists.items.map((a, i) => (
              <a
                key={`${a.id}-${i}`}
                href={a.permalink}
                onClick={(e) => e.preventDefault()}
                className="glass-soft hover-lift"
                style={{ borderRadius: 18, padding: 16, display: "flex", flexDirection: "column", alignItems: "center", gap: 10, textDecoration: "none", cursor: "default" }}
              >
                <div style={{ width: 72, height: 72, borderRadius: "50%", overflow: "hidden", background: "var(--secondary)" }}>
                  {a.avatar
                    ? <img src={a.avatar} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : <div style={{ display: "grid", placeItems: "center", height: "100%", fontSize: 24, fontWeight: 700, color: "var(--primary)" }}>{a.username?.[0]?.toUpperCase()}</div>
                  }
                </div>
                <div style={{ textAlign: "center", minWidth: 0, width: "100%" }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--foreground)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {a.username}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--muted-fg)", marginTop: 2 }}>
                    {a.followers.toLocaleString("ru-RU")} подписчиков
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}

        {tab === "playlists" && playlists.items.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12 }}>
            {playlists.items.map((p, i) => (
              <a
                key={`${p.id}-${i}`}
                href={p.permalink}
                onClick={(e) => e.preventDefault()}
                className="glass-soft hover-lift"
                style={{ borderRadius: 18, padding: 12, display: "flex", flexDirection: "column", gap: 10, textDecoration: "none", cursor: "default" }}
              >
                <div style={{ width: "100%", aspectRatio: "1", borderRadius: 12, overflow: "hidden", background: "var(--secondary)" }}>
                  {p.artwork
                    ? <img src={p.artwork} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : <div style={{ display: "grid", placeItems: "center", height: "100%", fontSize: 28 }}>♪</div>
                  }
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--foreground)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {p.title}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--muted-fg)", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {p.username} · {p.trackCount} треков
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}

        {activeState.loading && (
          <div style={{ display: "flex", justifyContent: "center", padding: 20 }}>
            <Loader2 size={22} className="animate-spin" style={{ color: "var(--muted-fg)" }} />
          </div>
        )}
      </div>
    </div>
  );
}
