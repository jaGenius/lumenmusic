import { create } from "zustand";
import { getAudioEngine, EQ_PRESETS } from "./audio-engine";
import type { Track } from "./types";
import { fetchLikedIds, likeTrackRemote, unlikeTrackRemote } from "./likes";
import { supabase } from "./supabase";

export type RepeatMode = "off" | "all" | "one";

// Access Electron IPC exposed via preload
const api = (window as any).electronAPI;

export async function resolveStream(transcodingUrl: string): Promise<string> {
  const { url } = await api.resolveStream(transcodingUrl);
  return url;
}

type State = {
  queue: Track[];
  currentIndex: number;
  isPlaying: boolean;
  isLoading: boolean;
  position: number;
  duration: number;
  volume: number;
  shuffle: boolean;
  repeat: RepeatMode;
  crossfadeMs: number;
  eqGains: number[];
  eqPresetName: string;
  liked: Set<number>;
  library: Track[];
};

type Actions = {
  playQueue: (tracks: Track[], startIndex?: number) => Promise<void>;
  playTrackNow: (t: Track) => Promise<void>;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (sec: number) => void;
  setVolume: (v: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setCrossfadeMs: (ms: number) => void;
  setEqGain: (band: number, gainDb: number) => void;
  applyEqPreset: (name: string) => void;
  toggleLike: (id: number) => void;
  hydrateLikes: () => Promise<void>;
  importTracks: (tracks: Track[]) => Promise<{ added: number }>;
  clearLibrary: () => void;
  _tick: () => void;
};

export const usePlayer = create<State & Actions>((set, get) => ({
  queue: [],
  currentIndex: -1,
  isPlaying: false,
  isLoading: false,
  position: 0,
  duration: 0,
  volume: 0.85,
  shuffle: false,
  repeat: "off",
  crossfadeMs: 4000,
  eqGains: [...EQ_PRESETS[0].gains],
  eqPresetName: "Flat",
  liked: new Set<number>(),
  library: [],

  async playTrackNow(t) { await get().playQueue([t], 0); },

  async playQueue(tracks, startIndex = 0) {
    set({ queue: tracks, currentIndex: startIndex, isLoading: true });
    await playIndex(get, set, startIndex);
  },

  toggle() {
    const eng = getAudioEngine();
    if (get().isPlaying) { eng.pause(); set({ isPlaying: false }); }
    else { eng.resumePlayback(); set({ isPlaying: true }); }
  },

  next() {
    const { queue, currentIndex, repeat, shuffle } = get();
    if (!queue.length) return;
    let nextIdx = shuffle ? Math.floor(Math.random() * queue.length) : currentIndex + 1;
    if (nextIdx >= queue.length) {
      if (repeat === "all") nextIdx = 0;
      else return;
    }
    playIndex(get, set, nextIdx);
  },

  prev() {
    const { queue, currentIndex } = get();
    if (!queue.length) return;
    if (get().position > 3) { getAudioEngine().seek(0); return; }
    playIndex(get, set, Math.max(0, currentIndex - 1));
  },

  seek(sec) { getAudioEngine().seek(sec); set({ position: sec }); },
  setVolume(v) { getAudioEngine().setVolume(v); set({ volume: v }); },
  toggleShuffle() { set({ shuffle: !get().shuffle }); },
  cycleRepeat() {
    const order: RepeatMode[] = ["off", "all", "one"];
    const i = order.indexOf(get().repeat);
    set({ repeat: order[(i + 1) % order.length] });
  },
  setCrossfadeMs(ms) { getAudioEngine().setCrossfadeMs(ms); set({ crossfadeMs: ms }); },
  setEqGain(band, gainDb) {
    getAudioEngine().setEqGain(band, gainDb);
    const next = [...get().eqGains]; next[band] = gainDb;
    set({ eqGains: next, eqPresetName: "Custom" });
  },
  applyEqPreset(name) {
    const p = EQ_PRESETS.find((x) => x.name === name);
    if (!p) return;
    getAudioEngine().setEqPreset(p.gains);
    set({ eqGains: [...p.gains], eqPresetName: name });
  },
  toggleLike(id) {
    const next = new Set(get().liked);
    const wasLiked = next.has(id);
    if (wasLiked) next.delete(id); else next.add(id);
    set({ liked: next });
    localStorage.setItem("liked-tracks", JSON.stringify([...next]));
    // Sync with Supabase
    const track = get().queue.find((t) => t.id === id);
    if (wasLiked) {
      unlikeTrackRemote(id).catch(console.error);
    } else if (track) {
      likeTrackRemote(track).catch(console.error);
    }
  },
  async hydrateLikes() {
    try {
      const ids = await fetchLikedIds();
      if (ids.length) {
        const merged = new Set<number>([...get().liked, ...ids]);
        set({ liked: merged });
        localStorage.setItem("liked-tracks", JSON.stringify([...merged]));
      }
    } catch (e) { console.error("[likes] hydrate", e); }
  },
  async importTracks(tracks) {
    // Дедуп с уже имеющейся библиотекой
    const map = new Map(get().library.map((t) => [t.id, t]));
    let added = 0;
    for (const t of tracks) {
      if (!map.has(t.id)) added++;
      map.set(t.id, t);
    }
    const library = [...map.values()];
    set({ library });
    localStorage.setItem("library-tracks", JSON.stringify(library));

    // Импортированные треки считаем "лайкнутыми" — так они попадают
    // и во вкладку "Любимые", и синкаются в Supabase одним запросом.
    const likedNext = new Set(get().liked);
    tracks.forEach((t) => likedNext.add(t.id));
    set({ liked: likedNext });
    localStorage.setItem("liked-tracks", JSON.stringify([...likedNext]));

    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user?.id;
    if (userId && tracks.length) {
      const chunk = tracks.map((t) => ({
        user_id: userId,
        track_id: t.id,
        title: t.title,
        artist: t.artist,
        artwork_url: t.artwork,
        duration_ms: t.durationMs,
        permalink: t.permalink,
      }));
      try {
        await api.saveTracksToSupabase({ userId, chunk });
      } catch (e) {
        console.error("[library] bulk sync to supabase failed", e);
      }
    }
    return { added };
  },
  clearLibrary() {
    set({ library: [] });
    localStorage.removeItem("library-tracks");
  },
  _tick() {
    const eng = getAudioEngine();
    const pos = eng.getCurrentTime();
    const dur = eng.getDuration();
    set({ position: pos, duration: dur });
    if (get().isPlaying && eng.shouldStartCrossfade() && !(get() as any)._crossfadeArmed) {
      (get() as any)._crossfadeArmed = true;
      if (get().repeat === "one") eng.seek(0);
      else get().next();
    }
    if (dur && pos < dur - get().crossfadeMs / 1000 - 0.5) {
      (get() as any)._crossfadeArmed = false;
    }
  },
}));

async function playIndex(
  get: () => State & Actions,
  set: (u: Partial<State>) => void,
  index: number,
) {
  const track = get().queue[index];
  if (!track) return;
  set({ currentIndex: index, isLoading: true });

  const progressive = track.streamables.find((s) => s.protocol === "progressive");
  const hls = track.streamables.find((s) => s.protocol === "hls");
  const chosen = progressive ?? hls;
  if (!chosen) { set({ isLoading: false }); return; }

  try {
    const url = await resolveStream(chosen.url);
    await getAudioEngine().playUrl(url);
    set({ isPlaying: true, isLoading: false });
  } catch (e) {
    console.error("play failed", e);
    set({ isLoading: false });
  }
}

// Hydrate liked + library + start ticker
try {
  const raw = localStorage.getItem("liked-tracks");
  if (raw) usePlayer.setState({ liked: new Set(JSON.parse(raw) as number[]) });
} catch {}
try {
  const rawLib = localStorage.getItem("library-tracks");
  if (rawLib) usePlayer.setState({ library: JSON.parse(rawLib) as Track[] });
} catch {}
setInterval(() => usePlayer.getState()._tick(), 250);


// Подтягиваем лайки из Supabase при логине и при загрузке (если уже залогинен)
supabase.auth.getSession().then(({ data }) => {
  if (data.session) usePlayer.getState().hydrateLikes();
});
supabase.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
    usePlayer.getState().hydrateLikes();
  }
  if (event === "SIGNED_OUT") {
    usePlayer.setState({ liked: new Set() });
    localStorage.removeItem("liked-tracks");
  }
});
