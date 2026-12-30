import { supabase } from "../../lib/supabase";

export async function getDashboardData() {
  const [events, artists, releases] = await Promise.all([
    supabase
      .from("events")
      .select(
        "id, name, date, venue, attendee_count, is_public",
        { count: "exact" }
      )
      .order("date", { ascending: false }),

    supabase
      .from("artists_events")
      .select("id", { count: "exact", head: true }),

    supabase
      .from("releases")
      .select(
        "track_id, catalog_code, release_type",
        { count: "exact" }
      ),
  ]);

  if (events.error) throw events.error;
  if (artists.error) throw artists.error;
  if (releases.error) throw releases.error;

  const eventRows = events.data ?? [];
  const releaseRows = releases.data ?? [];

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const pastEvents = eventRows.filter(
    (event) => event.date && event.date < today
  );

  const upcomingEvents = eventRows.filter(
    (event) => event.date && event.date >= today
  );

  const attendance = pastEvents.filter(
    (event) => event.attendee_count !== null
  );

  const totalAttendance = attendance.reduce(
    (sum, event) => sum + Number(event.attendee_count),
    0
  );

  const catalog = new Set(
    releaseRows
      .filter((release) => release.catalog_code)
      .map((release) => release.catalog_code)
  );

  const podcastCount = releaseRows.filter(
    (release) => release.release_type === "podcast"
  ).length;

  return {
    totalEvents: events.count ?? 0,
    pastEvents: pastEvents.length,
    upcomingEvents: upcomingEvents.length,

    totalArtists: artists.count ?? 0,

    totalTracks: releases.count ?? 0,
    totalReleases: catalog.size + podcastCount,
    podcastCount,

    totalAttendance,
    attendanceCoverage: attendance.length,

    averageAttendance:
      attendance.length > 0
        ? Math.round(totalAttendance / attendance.length)
        : null,

    events: eventRows,
  };
}

export type DashboardData = Awaited<
  ReturnType<typeof getDashboardData>
>;
