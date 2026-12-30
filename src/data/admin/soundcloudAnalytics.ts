import { supabase } from "../../lib/supabase";

type NumericValue = number | string | null;

const toNumber = (value: NumericValue): number | null => {
  if (value == null) return null;

  const result = Number(value);

  return Number.isFinite(result) ? result : null;
};

export async function getSoundcloudAnalytics() {
  const [daily, tracks] = await Promise.all([
    supabase
      .from("analytics_soundcloud_daily")
      .select("*")
      .order("snapshot_date", { ascending: false })
      .limit(90),

    supabase
      .from("analytics_soundcloud_tracks")
      .select("*")
      .order("playback_count", {
        ascending: false,
        nullsFirst: false,
      })
      .limit(10),
  ]);

  if (daily.error) throw daily.error;
  if (tracks.error) throw tracks.error;

  const history = (daily.data ?? [])
    .map((row) => ({
      date: row.snapshot_date,
      tracks: Number(row.total_tracks),
      plays: toNumber(row.total_plays),
      likes: toNumber(row.total_likes),
      reposts: toNumber(row.total_reposts),
      comments: toNumber(row.total_comments),
      downloads: toNumber(row.total_downloads),
      engagement: toNumber(row.engagement_rate),
    }))
    .reverse();

  const topTracks = (tracks.data ?? []).map((row) => ({
    id: row.track_id,
    title: row.track_name,
    artist: row.artist,
    releaseType: row.release_type,
    plays: toNumber(row.playback_count),
    likes: toNumber(row.likes_count),
    engagement: toNumber(row.engagement_rate),
    artwork: row.artwork_url,
  }));

  return {
    latest: history.at(-1) ?? null,
    history,
    topTracks,
  };
}

export type SoundcloudAnalyticsData = Awaited<
  ReturnType<typeof getSoundcloudAnalytics>
>;
