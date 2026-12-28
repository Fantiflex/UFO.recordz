import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import SectionHeader from "../ui/SectionHeader";

type Artist = {
  name: string;
  soundcloud_url: string | null;
  instagram_url: string | null;
};

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

function PlayedWithUs() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchArtists() {
      const { data, error } = await supabase
        .from("artists_events")
        .select('name, soundcloud_url, instagram_url')

      if (error) {
        console.error(
          "SUPABASE ARTISTS ERROR:",
          JSON.stringify(error, null, 2)
        );

        setLoading(false);
        return;
      }

      setArtists(shuffleArray(data ?? []));
      setLoading(false);
    }

    fetchArtists();
  }, []);

  if (loading || artists.length === 0) {
    return null;
  }

  const repeatedArtists = [...artists, ...artists];

  return (
    <section className="py-10">
      <div className="px-6 md:px-10 lg:px-15 max-w-6xl mx-auto">
        <SectionHeader
          label=""
          title="IELLES VOUS ONT FAIT DANSÉ"
        />
      </div>

      <div
        className="overflow-hidden border-y"
        style={{
          borderColor: "rgba(255,255,255,0.08)",
          background: "var(--card)",
        }}
      >
        <div className="artist-marquee flex w-max items-center">
          {repeatedArtists.map((artist, index) => (
            <div
              key={`${artist.name}-${index}`}
              className="group flex shrink-0 items-center gap-4 px-8 py-5"
            >
              <span
                className="font-condensed text-xl md:text-2xl uppercase whitespace-nowrap transition-colors duration-300"
                style={{
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  color: "#e3e4e2",
                }}
              >
                {artist.name}
              </span>

              <span
                className="font-mono text-xs"
                style={{
                  color: "#e3cf50",
                  opacity: 0.7,
                }}
              >
                ✦
              </span>

                <div className="flex items-center gap-3 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300">                {artist.soundcloud_url && (
                  <a
                    href={artist.soundcloud_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs md:text-[10px] inline-flex items-center min-h-11"
                    style={{
                      color: "#e3dc50",
                      letterSpacing: "0.12em",
                    }}
                  >
                    SC ↗
                  </a>
                )}

                {artist.instagram_url && (
                  <a
                    href={artist.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs md:text-[10px] inline-flex items-center min-h-11"
                    style={{
                      color: "#c8e350",
                      letterSpacing: "0.12em",
                    }}
                  >
                    IG ↗
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default PlayedWithUs;