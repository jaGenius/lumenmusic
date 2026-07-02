import { supabase } from "./supabase";
import type { Track } from "./types";

const api = (window as any).electronAPI;

async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

/** Тянет id всех треков, лайкнутых текущим юзером (для гидратации после логина). */
export async function fetchLikedIds(): Promise<number[]> {
  const userId = await currentUserId();
  if (!userId) return [];
  const res = await api?.getLikedTracks?.({ userId });
  if (!res?.success) {
    if (res?.error) console.error("[likes] fetch failed:", res.error);
    return [];
  }
  return (res.data ?? []).map((row: any) => row.track_id);
}

/** Апсертит трек в liked_tracks через IPC (обходит CORS). */
export async function likeTrackRemote(track: Track): Promise<void> {
  const userId = await currentUserId();
  if (!userId) return; // не залогинен — просто останется локальным лайком
  const res = await api?.saveTracksToSupabase?.({
    userId,
    chunk: [
      {
        user_id: userId,
        track_id: track.id,
        title: track.title,
        artist: track.artist,
        artwork_url: track.artwork,
        duration_ms: track.durationMs,
        permalink: track.permalink,
      },
    ],
  });
  if (!res?.success) throw new Error(res?.error ?? "unknown error");
}

/** Удаляет трек из liked_tracks через IPC. */
export async function unlikeTrackRemote(trackId: number): Promise<void> {
  const userId = await currentUserId();
  if (!userId) return;
  const res = await api?.deleteLikedTrack?.({ userId, trackId });
  if (!res?.success) throw new Error(res?.error ?? "unknown error");
}
