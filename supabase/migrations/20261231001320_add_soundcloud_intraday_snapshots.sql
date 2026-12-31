CREATE TABLE public.soundcloud_track_intraday (
    track_id text NOT NULL
        REFERENCES public.releases(track_id),

    snapshot_date date NOT NULL,

    collected_at timestamptz NOT NULL DEFAULT now(),

    snapshot_slot timestamptz GENERATED ALWAYS AS (
        date_bin(
            INTERVAL '6 hours',
            collected_at,
            TIMESTAMPTZ '1970-01-01 00:00:00+00'
        )
    ) STORED,

    playback_count bigint CHECK (playback_count >= 0),
    likes_count bigint CHECK (likes_count >= 0),
    reposts_count bigint CHECK (reposts_count >= 0),
    comment_count bigint CHECK (comment_count >= 0),
    download_count bigint CHECK (download_count >= 0),

    PRIMARY KEY (track_id, snapshot_slot)
);

CREATE INDEX soundcloud_intraday_slot_idx
ON public.soundcloud_track_intraday (snapshot_slot);

-- Security
ALTER TABLE public.soundcloud_track_intraday
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.soundcloud_track_intraday
FROM PUBLIC, anon, authenticated;

GRANT SELECT
ON public.soundcloud_track_intraday
TO authenticated;

GRANT SELECT, INSERT, UPDATE
ON public.soundcloud_track_intraday
TO service_role;

CREATE POLICY "Internal users can read SoundCloud intraday analytics"
ON public.soundcloud_track_intraday
FOR SELECT
TO authenticated
USING (public.can_view_analytics());

-- Preserve existing historical observations
INSERT INTO public.soundcloud_track_intraday (
    track_id,
    snapshot_date,
    collected_at,
    playback_count,
    likes_count,
    reposts_count,
    comment_count,
    download_count
)
SELECT
    track_id,
    snapshot_date,
    collected_at,
    playback_count,
    likes_count,
    reposts_count,
    comment_count,
    download_count
FROM public.soundcloud_track_daily
ON CONFLICT (track_id, snapshot_slot) DO NOTHING;