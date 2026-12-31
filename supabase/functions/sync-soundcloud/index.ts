import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

interface SoundCloudTrack {
  urn?: string | null;
  title?: string | null;
  release_date?: string | null;
  created_at?: string | null;
  permalink_url?: string | null;
  artwork_url?: string | null;
  duration?: number | null;

  publisher_metadata?: {
    artist?: string | null;
  } | null;

  user?: {
    username?: string | null;
    avatar_url?: string | null;
  } | null;

  playback_count?: number | null;
  likes_count?: number | null;
  favoritings_count?: number | null;
  reposts_count?: number | null;
  comment_count?: number | null;
  download_count?: number | null;
}

interface SoundCloudTrackPage {
  collection?: SoundCloudTrack[];
  next_href?: string | null;
}

function hasTrackUrn(
  track: SoundCloudTrack,
): track is SoundCloudTrack & { urn: string } {
  return typeof track.urn === "string" && track.urn.length > 0;
}

export default {
  fetch: withSupabase(
    { auth: ["secret"] },
    async (req, ctx) => {
      try {
        if (req.method !== "POST") {
          return Response.json(
            { error: "Method not allowed" },
            { status: 405 },
          );
        }

        const body = await req.json().catch(() => ({}));
        const apply = body.mode === "apply";

        if (apply && body.confirm !== "SYNC_SOUNDCLOUD") {
          return Response.json(
            { error: "Explicit confirmation required" },
            { status: 400 },
          );
        }
        // =========================
        // 1. Load SoundCloud secrets
        // =========================

        const soundcloudClientId = Deno.env.get("SOUNDCLOUD_CLIENT_ID")?.trim();

        const soundcloudClientSecret = Deno.env.get("SOUNDCLOUD_CLIENT_SECRET")
          ?.trim();

        if (!soundcloudClientId || !soundcloudClientSecret) {
          return Response.json(
            {
              error: "Missing SoundCloud credentials",
            },
            { status: 500 },
          );
        }

        // =========================
        // 2. Get SoundCloud OAuth token
        // =========================

        const credentials = btoa(
          `${soundcloudClientId}:${soundcloudClientSecret}`,
        );

        const tokenResponse = await fetch(
          "https://secure.soundcloud.com/oauth/token",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
              Accept: "application/json",
              Authorization: `Basic ${credentials}`,
            },
            body: new URLSearchParams({
              grant_type: "client_credentials",
            }),
          },
        );

        if (!tokenResponse.ok) {
          const details = await tokenResponse.text();

          return Response.json(
            {
              error: "Could not get SoundCloud token",
              details,
            },
            { status: tokenResponse.status },
          );
        }

        const tokenData = await tokenResponse.json();
        const accessToken = tokenData.access_token;

        if (!accessToken) {
          return Response.json(
            {
              error: "SoundCloud returned no access token",
            },
            { status: 500 },
          );
        }

        // =========================
        // 3. Resolve UFO.recordz profile
        // =========================

        const soundcloudProfileUrl = "https://soundcloud.com/uforecordz";

        const resolveUrl = "https://api.soundcloud.com/resolve?url=" +
          encodeURIComponent(soundcloudProfileUrl);

        const userResponse = await fetch(resolveUrl, {
          headers: {
            Accept: "application/json; charset=utf-8",
            Authorization: `OAuth ${accessToken}`,
          },
        });

        if (!userResponse.ok) {
          const details = await userResponse.text();

          return Response.json(
            {
              error: "Could not resolve UFO.recordz SoundCloud profile",
              details,
            },
            { status: userResponse.status },
          );
        }

        const user = await userResponse.json();

        if (!user.urn) {
          return Response.json(
            {
              error: "SoundCloud profile has no URN",
            },
            { status: 500 },
          );
        }

        // =========================
        // 4. Fetch ALL tracks
        // =========================

        const tracks: SoundCloudTrack[] = [];

        let nextUrl: string | null = `https://api.soundcloud.com/users/${
          encodeURIComponent(
            user.urn,
          )
        }/tracks?limit=100&linked_partitioning=true`;

        while (nextUrl) {
          const tracksResponse: Response = await fetch(nextUrl, {
            headers: {
              Accept: "application/json; charset=utf-8",
              Authorization: `OAuth ${accessToken}`,
            },
          });

          if (!tracksResponse.ok) {
            const details = await tracksResponse.text();

            return Response.json(
              {
                error: "Could not fetch SoundCloud tracks",
                details,
              },
              { status: tracksResponse.status },
            );
          }

          const tracksData: SoundCloudTrack[] | SoundCloudTrackPage =
            await tracksResponse.json();

          if (Array.isArray(tracksData)) {
            tracks.push(...tracksData);

            // Non-paginated response
            nextUrl = null;
          } else {
            tracks.push(...(tracksData.collection ?? []));

            // Follow SoundCloud pagination
            nextUrl = tracksData.next_href ?? null;
          }
        }

        // =========================
        // 5. Transform SoundCloud data
        // =========================
        // =========================
        // Inspect SoundCloud statistics
        // =========================

        if (body.mode === "inspect_stats") {
          const fields = [
            "playback_count",
            "likes_count",
            "reposts_count",
            "comment_count",
            "download_count",
            "favoritings_count",
          ] as const;

          const coverage = Object.fromEntries(
            fields.map((field) => [
              field,
              {
                available: tracks.filter(
                  (track) =>
                    typeof track[field] === "number" &&
                    Number.isSafeInteger(track[field]) &&
                    track[field] >= 0,
                ).length,

                missing: tracks.filter(
                  (track) => track[field] == null,
                ).length,
              },
            ]),
          );

          return Response.json({
            success: true,
            mode: "inspect_stats",
            tracks_found: tracks.length,

            available_fields: [
              ...new Set(
                tracks.flatMap((track) => Object.keys(track)),
              ),
            ].sort(),

            statistics_coverage: coverage,

            sample: tracks.slice(0, 5).map((track) => ({
              track_id: track.urn,
              title: track.title,

              ...Object.fromEntries(
                fields.map((field) => [
                  field,
                  track[field] ?? null,
                ]),
              ),
            })),
          });
        }
        const releases = tracks
          .filter(hasTrackUrn)
          .map((track) => {
            const artist = track.publisher_metadata?.artist ??
              track.user?.username ??
              "UFO.recordz";

            const releaseDate = (track.release_date ?? track.created_at)
              ?.split("T")[0] ?? null;
            const title = track.title ?? "Untitled";

            const catalogMatch = title.match(
              /\[(UFO(?:VA|EP)?(\d{3}))\]/i,
            );

            const catalogCode = catalogMatch
              ? catalogMatch[1].toUpperCase()
              : null;

            const catalogNumber = catalogMatch ? Number(catalogMatch[2]) : null;

            const releaseType = catalogCode?.startsWith("UFOVA")
              ? "va"
              : catalogCode?.startsWith("UFOEP")
              ? "ep"
              : catalogCode
              ? "single"
              : /^UFO Podcast \d+/i.test(title)
              ? "podcast"
              : "unknown";

            // Metadata quality indicators — not stored in Supabase.

            return {
              has_artist: Boolean(track.publisher_metadata?.artist?.trim()),
              has_title: Boolean(track.title?.trim()),
              has_artwork: Boolean(track.artwork_url),
              has_release_date: Boolean(track.release_date),
              "track_id": track.urn,

              "catalog_code": catalogCode,
              "catalog_number": catalogNumber,
              "artist": artist,

              "track_name": track.title ?? "Untitled",

              "track_url": track.permalink_url ?? null,

              "release_date": releaseDate,

              // SoundCloud duration is in milliseconds.
              // Store length in seconds.
              "duration_seconds": typeof track.duration === "number"
                ? track.duration / 1000
                : null,

              "soundcloud_url": track.permalink_url ?? null,

              // Artwork from SoundCloud.
              // Fallback to the profile image if no track artwork exists.
              "artwork_url": track.artwork_url ??
                track.user?.avatar_url ??
                null,
              "release_type": releaseType,
              // Manual fields
            };
          });

        // =========================
        // 6. Synchronize releases
        // =========================

        type IncomingRelease = (typeof releases)[number];

        type Release = Omit<
          IncomingRelease,
          "has_artist" | "has_title" | "has_artwork" | "has_release_date"
        >;

        type ReleasePatch = Partial<Omit<Release, "track_id">>;

        type PendingUpdate = {
          track_id: string;
          title: string;
          updates: ReleasePatch;
          changes: Record<string, {
            before: unknown;
            after: unknown;
          }>;
        };

        const { data: existing, error: readError } = await ctx.supabaseAdmin
          .from("releases")
          .select(`
              track_id,
              catalog_code,
              catalog_number,
              artist,
              track_name,
              track_url,
              release_date,
              duration_seconds,
              soundcloud_url,
              artwork_url,
              release_type
            `);

        if (readError) throw readError;

        const existingById = new Map(
          (existing ?? []).map((row) => [row.track_id, row]),
        );

        const toInsert: Release[] = [];
        const toUpdate: PendingUpdate[] = [];

        let unchanged = 0;

        for (const incoming of releases) {
          const {
            has_artist,
            has_title,
            has_artwork,
            has_release_date,
            ...release
          } = incoming;

          const current = existingById.get(release.track_id);

          // New track.
          if (!current) {
            toInsert.push(release);
            continue;
          }

          const { track_id, ...candidate } = release;

          const updates: ReleasePatch = {};
          const changes: PendingUpdate["changes"] = {};

          // Compare synchronized fields only.
          for (
            const field of Object.keys(candidate) as (keyof ReleasePatch)[]
          ) {
            const nextValue = candidate[field];
            const currentValue = current[field];

            // Never overwrite existing data with missing values.
            if (
              nextValue === null ||
              nextValue === undefined ||
              nextValue === ""
            ) {
              continue;
            }

            // Preserve valid metadata when SoundCloud
            // only provides fallback values.
            if (currentValue != null && currentValue !== "") {
              if (field === "artist" && !has_artist) continue;
              if (field === "track_name" && !has_title) continue;
              if (field === "artwork_url" && !has_artwork) continue;
              if (field === "release_date" && !has_release_date) continue;
            }

            // Do not downgrade an existing classification.
            if (
              field === "release_type" &&
              nextValue === "unknown" &&
              currentValue !== null
            ) {
              continue;
            }

            // Only update genuinely changed values.
            if (nextValue !== currentValue) {
              Object.assign(updates, {
                [field]: nextValue,
              });

              changes[field] = {
                before: currentValue,
                after: nextValue,
              };
            }
          }

          if (Object.keys(updates).length === 0) {
            unchanged++;
            continue;
          }

          toUpdate.push({
            track_id,
            title: release.track_name,
            updates,
            changes,
          });
        }

        const missingCatalog = releases
          .filter((release) => release.catalog_number === null)
          .map((release) => release.track_name);

        // Preview only — no database writes.
        // =========================
        // Prepare daily analytics snapshots
        // =========================

        const collectedAt = new Date().toISOString();
        const snapshotDate = collectedAt.slice(0, 10);

        const normalizeCount = (value: unknown): number | null => {
          return typeof value === "number" &&
              Number.isSafeInteger(value) &&
              value >= 0
            ? value
            : null;
        };

        const snapshots = tracks
          .filter(hasTrackUrn)
          .map((track) => ({
            track_id: track.urn,
            snapshot_date: snapshotDate,

            playback_count: normalizeCount(track.playback_count),
            likes_count: normalizeCount(track.favoritings_count),
            reposts_count: normalizeCount(track.reposts_count),
            comment_count: normalizeCount(track.comment_count),
            download_count: normalizeCount(track.download_count),

            collected_at: collectedAt,
          }));
        if (!apply) {
          return Response.json({
            success: true,
            mode: "dry_run",
            tracks_found: tracks.length,
            to_insert: toInsert.length,
            to_update: toUpdate.length,
            unchanged,
            missing_catalog_count: missingCatalog.length,
            missing_catalog: missingCatalog,
            changes: toUpdate.map((release) => ({
              track_id: release.track_id,
              title: release.title,
              changes: release.changes,
            })),
            sample: releases.slice(0, 5).map((release) => ({
              title: release.track_name,
              catalog_code: release.catalog_code,
              catalog_number: release.catalog_number,
            })),
            snapshot_date: snapshotDate,
            snapshots_prepared: snapshots.length,
            snapshot_sample: snapshots.slice(0, 3),
          });
        }

        // Insert new releases.
        if (toInsert.length > 0) {
          const { error } = await ctx.supabaseAdmin
            .from("releases")
            .insert(toInsert);

          if (error) throw error;
        }

        // Update changed fields only.
        for (const release of toUpdate) {
          const { error } = await ctx.supabaseAdmin
            .from("releases")
            .update(release.updates)
            .eq("track_id", release.track_id);

          if (error) throw error;
        }
        // =========================
        // Store daily analytics snapshots
        // =========================

        let snapshotsInserted = 0;
        let intradaySnapshotsInserted = 0;

        if (snapshots.length > 0) {
          // Store daily snapshots
          const { data: insertedSnapshots, error: snapshotError } = await ctx
            .supabaseAdmin
            .from("soundcloud_track_daily")
            .upsert(snapshots, {
              onConflict: "track_id,snapshot_date",
              ignoreDuplicates: true,
            })
            .select("track_id");

          if (snapshotError) throw snapshotError;

          snapshotsInserted = insertedSnapshots?.length ?? 0;

          // Store intraday snapshots
          const { data: insertedIntraday, error: intradayError } = await ctx
            .supabaseAdmin
            .from("soundcloud_track_intraday")
            .upsert(snapshots, {
              onConflict: "track_id,snapshot_slot",
              ignoreDuplicates: true,
            })
            .select("track_id");

          if (intradayError) throw intradayError;

          intradaySnapshotsInserted = insertedIntraday?.length ?? 0;
        }
        // =========================
        // 7. Success
        // =========================

        return Response.json({
          success: true,
          mode: "apply",
          soundcloud_user: user.username,
          tracks_found: tracks.length,
          inserted: toInsert.length,
          updated: toUpdate.length,
          unchanged,
          snapshot_date: snapshotDate,
          snapshots_prepared: snapshots.length,
          snapshots_inserted: snapshotsInserted,
          snapshots_skipped: snapshots.length - snapshotsInserted,
          intraday_snapshots_inserted: intradaySnapshotsInserted,
          intraday_snapshots_skipped: snapshots.length -
            intradaySnapshotsInserted,
        });
      } catch (error) {
        console.error("SoundCloud sync error:", error);

        return Response.json(
          {
            error: "Unexpected error",
            details: error instanceof Error ? error.message : String(error),
          },
          { status: 500 },
        );
      }
    },
  ),
};
