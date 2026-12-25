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
    "Artist Name": string;
    slug: string;
  } | null;
};

type EventRow = {
  id: number;
  slug: string | null;
  Name: string;
  Date: string | null;
  Venue: string | null;
  Horaires: string | null;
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
      Name,
      Date,
      Venue,
      Horaires,
      cover_image,
      link_shotgun,
      link_instagram,
      attendee_count,
      event_artists (
        artist_id,
        artists_events!event_artists_artist_id_fkey (
          "Artist Name",
          slug
        )
      )
    `)
    .eq("is_public", true)
    .order("Date", { ascending: false, nullsFirst: false })
    .returns<EventRow[]>();

  if (error) {
    throw new Error(`Chargement des événements : ${error.message}`);
  }

  return (data ?? []).map((row) => {
    

    const lineup = (row.event_artists ?? [])
      .map((entry) => ({
        name: entry.artists_events?.["Artist Name"]?.trim() ?? "",
        slug: entry.artists_events?.slug ?? "",
      }))
      .filter((artist) => artist.name.length > 0 && artist.slug.length > 0);

    return {
      id: row.id,
      slug: row.slug,
      name: row.Name,
      date: row.Date,
      venue: row.Venue,
      time: row.Horaires,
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
      Name,
      Date,
      Venue,
      Horaires,
      description,
      cover_image,
      link_shotgun,
      link_instagram,
      photos_url,
      attendee_count,
      event_artists (
        artist_id,
        artists_events!event_artists_artist_id_fkey (
          "Artist Name",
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
      name: entry.artists_events?.["Artist Name"]?.trim() ?? "",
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
    name: data.Name,
    date: data.Date,
    venue: data.Venue,
    time: data.Horaires,
    description: data.description,
    coverImage: data.cover_image,
    lineup,
    linkShotgun: data.link_shotgun,
    linkInstagram: data.link_instagram,
    photosUrl: data.photos_url ?? null,
    attendeeCount: data.attendee_count ?? null,
  };
}
