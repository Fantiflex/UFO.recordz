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
          description:
            "Optional snapshot date in YYYY-MM-DD format.",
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

    default:
      throw new ToolInputError("Unknown tool");
  }
}