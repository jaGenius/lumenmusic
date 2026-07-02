export type Track = {
  id: number;
  title: string;
  artist: string;
  artwork: string | null;
  durationMs: number;
  permalink: string;
  streamables: { url: string; protocol: string; mimeType: string }[];
};

export type SearchArtist = {
  id: number;
  username: string;
  avatar: string | null;
  followers: number;
  permalink: string;
};

export type SearchPlaylist = {
  id: number;
  title: string;
  artwork: string | null;
  trackCount: number;
  username: string;
  permalink: string;
};
