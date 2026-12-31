import { useMemo, useState } from "react";

import type {
  SoundcloudTrack,
} from "../../data/admin/soundcloudAnalytics";

type SortKey =
  | "plays"
  | "likes"
  | "reposts"
  | "comments"
  | "downloads"
  | "engagement";

const columns: { key: SortKey; label: string }[] = [
  { key: "plays", label: "Écoutes" },
  { key: "likes", label: "Likes" },
  { key: "reposts", label: "Reposts" },
  { key: "comments", label: "Commentaires" },
  { key: "downloads", label: "Downloads" },
  { key: "engagement", label: "Engagement" },
];

const formatNumber = (value: number | null) =>
  value === null ? "—" : value.toLocaleString("fr-FR");

const releaseLabels: Record<string, string> = {
  single: "Single",
  va: "VA",
  ep: "EP",
  podcast: "Podcast",
  unknown: "Non classé",
};

export default function TrackAnalyticsTable({
  tracks,
}: {
  tracks: SoundcloudTrack[];
}) {
  const [search, setSearch] = useState("");
  const [releaseType, setReleaseType] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("plays");
  const [descending, setDescending] = useState(true);

  const filteredTracks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tracks
      .filter((track) => {
        const text = [
          track.title,
          track.artist,
          track.catalogCode,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return (
          text.includes(query) &&
          (releaseType === "all" ||
            track.releaseType === releaseType)
        );
      })
      .sort((a, b) => {
        const x = a[sortKey];
        const y = b[sortKey];

        if (x === null && y === null) return 0;
        if (x === null) return 1;
        if (y === null) return -1;

        return descending ? y - x : x - y;
      });
  }, [tracks, search, releaseType, sortKey, descending]);

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setDescending((previous) => !previous);
    } else {
      setSortKey(key);
      setDescending(true);
    }
  }

  return (
    <section className="border border-white/10 p-4 md:p-6 mt-8">

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h2 className="text-xl">Track Explorer</h2>

        <span className="text-xs text-white/40">
          {filteredTracks.length} / {tracks.length} tracks
        </span>
      </div>

      {/* Filtres */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">

        <input
          aria-label="Rechercher dans le catalogue"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Rechercher un titre, artiste, catalogue..."
          className="flex-1 min-w-0 bg-white/5 border border-white/10
                     px-4 py-3 text-sm outline-none
                     focus:border-[#f8ff33]"
        />

        <select
          aria-label="Type de sortie"
          value={releaseType}
          onChange={(event) =>
            setReleaseType(event.target.value)
          }
          className="bg-[#171717] border border-white/10
                     px-4 py-3 text-sm outline-none
                     focus:border-[#f8ff33]"
        >
          <option value="all">Tous les types</option>
          <option value="single">Singles</option>
          <option value="va">VA</option>
          <option value="ep">EP</option>
          <option value="podcast">Podcasts</option>
          <option value="unknown">Non classés</option>
        </select>

      </div>

      {/* Tableau */}
      <div className="overflow-auto max-h-[650px]">
        <table className="w-full text-sm text-left">

          <thead className="sticky top-0 bg-[#090909] text-white/50">
            <tr>
              <th className="p-3">TRACK</th>
              <th className="p-3">TYPE</th>

              {columns.map((column) => (
                <th
                  key={column.key}
                  className="p-3 text-right whitespace-nowrap"
                  aria-sort={
                    sortKey === column.key
                      ? descending
                        ? "descending"
                        : "ascending"
                      : "none"
                  }
                >
                  <button
                    onClick={() => handleSort(column.key)}
                    className={
                      sortKey === column.key
                        ? "text-[#f8ff33]"
                        : "hover:text-white"
                    }
                  >
                    {column.label}

                    {sortKey === column.key &&
                      (descending ? " ↓" : " ↑")}
                  </button>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {filteredTracks.map((track) => (
              <tr
                key={track.id}
                className="border-t border-white/10
                           hover:bg-white/5"
              >
                <td className="p-3 min-w-[220px]">
                  <div>{track.title}</div>

                  <div className="text-xs text-white/40 mt-1">
                    {track.catalogCode ?? "—"}
                  </div>
                </td>

                <td className="p-3 text-white/50">
                  {releaseLabels[track.releaseType] ??
                    track.releaseType}
                </td>

                {columns.map(({ key }) => (
                  <td
                    key={key}
                    className={`p-3 text-right tabular-nums
                      whitespace-nowrap ${
                        sortKey === key
                          ? "text-[#f8ff33]"
                          : "text-white/70"
                      }`}
                  >
                    {key === "engagement"
                      ? track.engagement === null
                        ? "—"
                        : `${track.engagement.toFixed(2)} %`
                      : formatNumber(track[key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>

        </table>
      </div>

      {filteredTracks.length === 0 && (
        <p className="text-white/40 text-center py-12">
          Aucune track ne correspond aux filtres.
        </p>
      )}
    </section>
  );
}