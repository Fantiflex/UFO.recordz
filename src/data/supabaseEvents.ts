import { supabase } from "../lib/supabase";

export type SupabaseEvent = {
  id: number;
  slug: string | null;
  name: string;
  date: string | null;
  venue: string | null;
  time: string | null;
  coverImage: string | null;
  attendeeCount: number | null;
  lineup: {
    name: string;
    slug: string;
  }[];
  linkShotgun: string | null;
  linkInstagram: string | null;
};

type EventArtistRow = {
  artist_id: number;
  artists_events: {
    name: string;
    slug: string;
  } | null;
};

type EventRow = {
  id: number;
  slug: string | null;
  name: string;
  date: string | null;
  venue: string | null;
  start_time: string | null;
  link_shotgun: string | null;
  link_instagram: string | null;
  event_artists: EventArtistRow[];
  cover_image: string | null;
  attendee_count: number | null;
};

export async function fetchEvents(): Promise<SupabaseEvent[]> {
  const { data, error } = await supabase
    .from("events")
    .select(`
      id,
      slug,
      name,
      date,
      venue,
      start_time,
      cover_image,
      link_shotgun,
      link_instagram,
      attendee_count,
      event_artists (
        artist_id,
        artists_events!event_artists_artist_id_fkey (
          name,
          slug
        )
      )
    `)
    .eq("is_public", true)
    .order("date", { ascending: false, nullsFirst: false })
    .returns<EventRow[]>();

  if (error) {
    throw new Error(`Chargement des événements : ${error.message}`);
  }

  return (data ?? []).map((row) => {
    

    const lineup = (row.event_artists ?? [])
      .map((entry) => ({
        name: entry.artists_events?.name?.trim() ?? "",
        slug: entry.artists_events?.slug ?? "",
      }))
      .filter((artist) => artist.name.length > 0 && artist.slug.length > 0);

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      date: row.date,
      venue: row.venue,
      time: row.start_time,
      coverImage: row.cover_image,
      lineup,
      linkShotgun: row.link_shotgun,
      linkInstagram: row.link_instagram,
      attendeeCount: row.attendee_count ?? null,
      
    };
  });
}


export type EventDetail = SupabaseEvent & {
  slug: string;
  description: string | null;
  photosUrl: string | null;
};

type EventDetailRow = EventRow & {
  slug: string;
  description: string | null;
  cover_image: string | null;
  photos_url: string | null;
};

export async function fetchEventBySlug(
  slug: string
): Promise<EventDetail | null> {
  const { data, error } = await supabase
    .from("events")
    .select(`
      id,
      slug,
      name,
      date,
      venue,
      start_time,
      description,
      cover_image,
      link_shotgun,
      link_instagram,
      photos_url,
      attendee_count,
      event_artists (
        artist_id,
        artists_events!event_artists_artist_id_fkey (
          name,
          slug
        )
      )
    `)
    .eq("slug", slug)
    .eq("is_public", true)
    .maybeSingle()
    .returns<EventDetailRow>();

  if (error) {
    throw new Error(
      `Chargement de l'événement : ${error.message}`
    );
  }

  if (!data) return null;

    const lineup = (data.event_artists ?? [])
    .map((entry) => ({
      name: entry.artists_events?.name?.trim() ?? "",
      slug: entry.artists_events?.slug ?? "",
    }))
    .filter(
      (artist) =>
        artist.name.length > 0 &&
        artist.slug.length > 0
    );

  return {
    id: data.id,
    slug: data.slug,
    name: data.name,
    date: data.date,
    venue: data.venue,
    time: data.start_time,
    description: data.description,
    coverImage: data.cover_image,
    lineup,
    linkShotgun: data.link_shotgun,
    linkInstagram: data.link_instagram,
    photosUrl: data.photos_url ?? null,
    attendeeCount: data.attendee_count ?? null,
  };
}
