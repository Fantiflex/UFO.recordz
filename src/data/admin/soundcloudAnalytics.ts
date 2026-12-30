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
        .order("track_id", { ascending: true }),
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

  const allTracks = (tracks.data ?? []).map((row) => ({
    id: row.track_id,
    title: row.track_name,
    artist: row.artist,
    catalogCode: row.catalog_code,
    releaseType: row.release_type ?? "unknown",
    plays: toNumber(row.playback_count),
    likes: toNumber(row.likes_count),
    reposts: toNumber(row.reposts_count),
    comments: toNumber(row.comment_count),
    downloads: toNumber(row.download_count),
    engagement: toNumber(row.engagement_rate),
    artwork: row.artwork_url,
    }));

  return {
    latest: history.at(-1) ?? null,
    history,
    topTracks: allTracks.slice(0, 10),
    allTracks,
    };
}

export type SoundcloudAnalyticsData = Awaited<
  ReturnType<typeof getSoundcloudAnalytics>
>;

export type SoundcloudTrack =
  SoundcloudAnalyticsData["allTracks"][number];