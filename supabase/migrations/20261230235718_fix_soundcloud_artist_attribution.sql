CREATE OR REPLACE VIEW public.analytics_soundcloud_artists
WITH (security_invoker = true)
AS
WITH attributed_tracks AS (
    SELECT
        *,
        COALESCE(
            CASE
                WHEN track_name ~* '^UFO Podcast [0-9]+ */'
                THEN NULLIF(TRIM(split_part(track_name, '/', 2)), '')

                WHEN track_name LIKE '% - %'
                THEN NULLIF(TRIM(split_part(track_name, ' - ', 1)), '')

                ELSE NULL
            END,
            'Artiste non renseigné'
        ) AS credited_artist
    FROM public.analytics_soundcloud_tracks
)
SELECT
    snapshot_date,
    credited_artist AS artist,
    COUNT(*) AS total_tracks,
    COUNT(playback_count) AS tracks_with_plays,
    SUM(playback_count) AS total_plays,
    SUM(likes_count) AS total_likes,
    SUM(reposts_count) AS total_reposts,
    SUM(comment_count) AS total_comments,
    ROUND(AVG(playback_count), 2) AS avg_plays_per_track
FROM attributed_tracks
GROUP BY snapshot_date, credited_artist;