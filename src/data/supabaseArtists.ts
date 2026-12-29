import { supabase } from "../lib/supabase";

export type SupabaseArtistEvent = {
  id: number;
  name: string;
  date: string | null;
  venue: string | null;
};

export type SupabaseArtist = {
  name: string;
  slug: string;
  soundcloud: string | null;
  instagram: string | null;
  events: SupabaseArtistEvent[];
};

export async function fetchArtistBySlug(
  slug: string
): Promise<SupabaseArtist | null> {
  const { data, error } = await supabase
    .from("artists_events")
    .select(`
      name,
      slug,
      soundcloud_url,
      instagram_url,
      event_artists!event_artists_artist_id_fkey (
        events (
          id,
          name,
          date,
          venue
        )
      )
    `)
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    throw new Error(`Chargement de l'artiste : ${error.message}`);
  }

  if (!data) {
    return null;
  }

  return {
    name: data.name,
    slug: data.slug,
    soundcloud: data.soundcloud_url,
    instagram: data.instagram_url,
    events: (data.event_artists ?? [])
      .flatMap((entry) => entry.events ?? [])
      .map((event) => ({
        id: event.id,
        name: event.name,
        date: event.date,
        venue: event.venue,
      })),
  };
}