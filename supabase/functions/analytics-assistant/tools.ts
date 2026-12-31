import type { SupabaseContext } from "@supabase/server";

type DatabaseClient = SupabaseContext["supabase"];

export class ToolInputError extends Error {}

export const TOOL_DEFINITIONS = [
  {
    name: "get_overview",
    description:
      "Returns cumulative SoundCloud statistics for the entire label at a given snapshot date. Uses the latest available snapshot if no date is provided.",
    parameters: {
      type: "object",
      properties: {
        date: {
          type: "string",
          description: "Optional snapshot date in YYYY-MM-DD format.",
        },
      },
      required: [],
    },
  },
  {
    name: "get_top_tracks",
    description:
      "Returns the highest-ranking SoundCloud tracks for a selected metric at a given snapshot date.",
    parameters: {
      type: "object",
      properties: {
        metric: {
          type: "string",
          enum: [
            "plays",
            "likes",
            "reposts",
            "comments",
            "downloads",
          ],
          description: "Metric used to rank tracks.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 20,
          description: "Number of tracks to return.",
        },
        date: {
          type: "string",
          description: "Optional snapshot date in YYYY-MM-DD format.",
        },
      },
      required: [],
    },
  },
  {
    name: "get_top_artists",
    description:
      "Returns the highest-ranking credited SoundCloud artists or collaborations for a selected cumulative metric at a given snapshot date. Uses the latest snapshot if no date is provided.",
    parameters: {
      type: "object",
      properties: {
        metric: {
          type: "string",
          enum: ["plays", "likes", "reposts", "comments"],
          description: "Metric used to rank artists.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 20,
          description: "Number of artist credits to return.",
        },
        date: {
          type: "string",
          description: "Optional snapshot date in YYYY-MM-DD format.",
        },
      },
      required: [],
    },
  },
  {
    name: "get_top_releases",
    description:
      "Ranks SoundCloud releases by a selected metric and optionally filters by release type. Defaults to catalog releases and the latest available snapshot.",
    parameters: {
      type: "object",
      properties: {
        metric: {
          type: "string",
          enum: [
            "plays",
            "likes",
            "reposts",
            "comments",
            "avg_plays",
          ],
          description: "Metric used to rank releases.",
        },
        release_type: {
          type: "string",
          enum: [
            "catalog",
            "all",
            "single",
            "ep",
            "va",
            "podcast",
            "unknown",
          ],
          description: "Release type filter. Defaults to catalog releases.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 20,
          description: "Number of releases to return.",
        },
        date: {
          type: "string",
          description: "Optional snapshot date in YYYY-MM-DD format.",
        },
      },
      required: [],
    },
  },
];

function validateDate(value: unknown): string {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    throw new ToolInputError("Expected a date in YYYY-MM-DD format");
  }

  const parsed = new Date(value);

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== value
  ) {
    throw new ToolInputError("Invalid calendar date");
  }

  return value;
}

export async function getOverview(
  supabase: DatabaseClient,
  args: Record<string, unknown> = {},
) {
  let query = supabase
    .from("analytics_soundcloud_daily")
    .select(`
      snapshot_date,
      total_tracks,
      tracks_with_plays,
      total_plays,
      total_likes,
      total_reposts,
      total_comments,
      total_downloads,
      engagement_rate
    `);

  if (args.date !== undefined) {
    query = query.eq("snapshot_date", validateDate(args.date));
  }

  const { data, error } = await query
    .order("snapshot_date", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error("Unable to retrieve SoundCloud overview");
  }

  return {
    source: "analytics_soundcloud_daily",
    metric_type: "cumulative",
    data,
    status: data ? "ok" : "no_data",
  };
}

const TRACK_METRICS = {
  plays: "playback_count",
  likes: "likes_count",
  reposts: "reposts_count",
  comments: "comment_count",
  downloads: "download_count",
} as const;

export async function getTopTracks(
  supabase: DatabaseClient,
  args: Record<string, unknown> = {},
) {
  const metric = args.metric ?? "plays";
  const limit = args.limit ?? 5;

  if (
    typeof metric !== "string" ||
    !Object.hasOwn(TRACK_METRICS, metric)
  ) {
    throw new ToolInputError("Invalid track metric");
  }

  if (
    typeof limit !== "number" ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 20
  ) {
    throw new ToolInputError("Limit must be between 1 and 20");
  }

  const column = TRACK_METRICS[metric as keyof typeof TRACK_METRICS];

  const overview = await getOverview(supabase, {
    date: args.date,
  });

  const snapshotDate = overview.data?.snapshot_date;

  if (!snapshotDate) {
    return {
      source: "analytics_soundcloud_tracks",
      status: "no_data",
      data: [],
    };
  }

  const { data, error } = await supabase
    .from("analytics_soundcloud_tracks")
    .select(`
      track_id,
      track_name,
      artist,
      catalog_code,
      playback_count,
      likes_count,
      reposts_count,
      comment_count,
      download_count,
      engagement_rate
    `)
    .eq("snapshot_date", snapshotDate)
    .not(column, "is", null)
    .order(column, { ascending: false })
    .order("track_id", { ascending: true })
    .limit(limit);

  if (error) {
    throw new Error("Unable to retrieve top tracks");
  }

  return {
    source: "analytics_soundcloud_tracks",
    snapshot_date: snapshotDate,
    metric_type: "cumulative",
    metric,
    limit,
    status: data?.length ? "ok" : "no_data",
    data: data ?? [],
  };
}

const ARTIST_METRICS = {
  plays: "total_plays",
  likes: "total_likes",
  reposts: "total_reposts",
  comments: "total_comments",
} as const;

export async function getTopArtists(
  supabase: DatabaseClient,
  args: Record<string, unknown> = {},
) {
  const metric = args.metric ?? "plays";
  const limit = args.limit ?? 5;

  if (
    typeof metric !== "string" ||
    !Object.hasOwn(ARTIST_METRICS, metric)
  ) {
    throw new ToolInputError("Invalid artist metric");
  }

  if (
    typeof limit !== "number" ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 20
  ) {
    throw new ToolInputError("Limit must be between 1 and 20");
  }

  const column = ARTIST_METRICS[
    metric as keyof typeof ARTIST_METRICS
  ];

  const overview = await getOverview(supabase, {
    date: args.date,
  });

  const snapshotDate = overview.data?.snapshot_date;

  if (!snapshotDate) {
    return {
      source: "analytics_soundcloud_artists",
      status: "no_data",
      data: [],
    };
  }

  const { data, error } = await supabase
    .from("analytics_soundcloud_artists")
    .select(`
      artist,
      total_tracks,
      tracks_with_plays,
      total_plays,
      total_likes,
      total_reposts,
      total_comments,
      avg_plays_per_track
    `)
    .eq("snapshot_date", snapshotDate)
    .not(column, "is", null)
    .order(column, { ascending: false })
    .order("artist", { ascending: true })
    .limit(limit);

  if (error) {
    throw new Error("Unable to retrieve top artists");
  }

  return {
    source: "analytics_soundcloud_artists",
    snapshot_date: snapshotDate,
    metric_type: "cumulative",
    attribution_type: "artist_credit",
    metric,
    limit,
    status: data?.length ? "ok" : "no_data",
    data: data ?? [],
  };
}
const RELEASE_METRICS = {
  plays: "total_plays",
  likes: "total_likes",
  reposts: "total_reposts",
  comments: "total_comments",
  avg_plays: "avg_plays_per_track",
} as const;

const RELEASE_TYPES = [
  "catalog",
  "all",
  "single",
  "ep",
  "va",
  "podcast",
  "unknown",
];

export async function getTopReleases(
  supabase: DatabaseClient,
  args: Record<string, unknown> = {},
) {
  const metric = args.metric ?? "plays";
  const limit = args.limit ?? 5;
  const releaseType = args.release_type ?? "catalog";

  if (
    typeof metric !== "string" ||
    !Object.hasOwn(RELEASE_METRICS, metric)
  ) {
    throw new ToolInputError("Invalid release metric");
  }

  if (
    typeof releaseType !== "string" ||
    !RELEASE_TYPES.includes(releaseType)
  ) {
    throw new ToolInputError("Invalid release type");
  }

  if (
    typeof limit !== "number" ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 20
  ) {
    throw new ToolInputError("Limit must be between 1 and 20");
  }

  const column = RELEASE_METRICS[
    metric as keyof typeof RELEASE_METRICS
  ];

  const overview = await getOverview(supabase, {
    date: args.date,
  });

  const snapshotDate = overview.data?.snapshot_date;

  if (!snapshotDate) {
    return {
      source: "analytics_soundcloud_releases",
      status: "no_data",
      data: [],
    };
  }

  let query = supabase
    .from("analytics_soundcloud_releases")
    .select(`
      release_key,
      catalog_code,
      release_name,
      release_type,
      total_tracks,
      tracks_with_plays,
      total_plays,
      total_likes,
      total_reposts,
      total_comments,
      avg_plays_per_track
    `)
    .eq("snapshot_date", snapshotDate);

  if (releaseType === "catalog") {
    query = query.like("release_key", "catalog:%");
  } else if (releaseType !== "all") {
    query = query.eq("release_type", releaseType);
  }

  const { data, error } = await query
    .not(column, "is", null)
    .order(column, { ascending: false })
    .order("release_key", { ascending: true })
    .limit(limit);

  if (error) {
    throw new Error("Unable to retrieve top releases");
  }

  return {
    source: "analytics_soundcloud_releases",
    snapshot_date: snapshotDate,
    metric_type: metric === "avg_plays"
      ? "average_cumulative_plays_per_track"
      : "cumulative",
    metric,
    release_type: releaseType,
    limit,
    status: data?.length ? "ok" : "no_data",
    data: data ?? [],
  };
}

export async function executeTool(
  supabase: DatabaseClient,
  name: string,
  args: unknown = {},
) {
  if (
    typeof args !== "object" ||
    args === null ||
    Array.isArray(args)
  ) {
    throw new ToolInputError("Tool arguments must be an object");
  }

  const params = args as Record<string, unknown>;

  switch (name) {
    case "get_overview": {
      if (Object.keys(params).some((key) => key !== "date")) {
        throw new ToolInputError("Unsupported argument");
      }

      return await getOverview(supabase, params);
    }
    case "get_top_tracks": {
      if (
        Object.keys(params).some(
          (key) => !["metric", "limit", "date"].includes(key),
        )
      ) {
        throw new ToolInputError("Unsupported argument");
      }

      return await getTopTracks(supabase, params);
    }
    case "get_top_artists": {
      if (
        Object.keys(params).some(
          (key) => !["metric", "limit", "date"].includes(key),
        )
      ) {
        throw new ToolInputError("Unsupported argument");
      }

      return await getTopArtists(supabase, params);
    }
    case "get_top_releases": {
      if (
        Object.keys(params).some(
          (key) => !["metric", "release_type", "limit", "date"].includes(key),
        )
      ) {
        throw new ToolInputError("Unsupported argument");
      }

      return await getTopReleases(supabase, params);
    }
    default:
      throw new ToolInputError("Unknown tool");
  }
}
