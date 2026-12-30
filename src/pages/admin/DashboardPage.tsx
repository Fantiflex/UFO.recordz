import { useEffect, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import AnalyticsAssistant from "../../components/admin/AnalyticsAssistant";
import {
  getDashboardData,
  type DashboardData,
} from "../../data/admin/dashboard";

import { Link } from "react-router-dom";


const formatNumber = (value: number) =>
  new Intl.NumberFormat("fr-FR").format(value);

export default function DashboardPage() {
  const { session, role, signOut } = useAuth();

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    getDashboardData()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((error) => {
        console.error(error);

        if (!cancelled) {
          setError("Impossible de récupérer les données.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const metrics = data
    ? [
        {
          label: "ÉVÉNEMENTS",
          value: data.totalEvents,
          detail: `${data.upcomingEvents} à venir`,
        },
        {
          label: "ARTISTES",
          value: data.totalArtists,
          detail: "Base artistes",
        },
        {
          label: "SORTIES",
          value: data.totalReleases,
          detail: `${data.totalTracks} tracks`,
        },
        {
          label: "FRÉQUENTATION",
          value: data.totalAttendance,
          detail: `${data.attendanceCoverage} événements renseignés`,
        },
      ]
    : [];

  return (
    <main className="min-h-screen bg-[#090909] text-white font-mono">

      <header className="border-b border-white/10 px-6 py-5 flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#f8ff33]">
            UFO.recordz
          </h1>

          <p className="text-xs text-white/40 tracking-widest">
            {role?.toUpperCase()} DASHBOARD
          </p>
        </div>

        <button
          onClick={() => {
            void signOut().catch(console.error);
          }}
          className="border border-white/20 px-4 py-2 text-xs hover:border-[#f8ff33] hover:text-[#f8ff33]"
        >
          DÉCONNEXION
        </button>
      </header>

      <section className="max-w-7xl mx-auto p-6 md:p-12">

        <p className="text-xs text-white/40 mb-2">
          {session?.user.email}
        </p>

        <h2 className="text-3xl mb-8">
          Vue d'ensemble
        </h2>
        
        <Link
            to="/admin/analytics/soundcloud"
            className="inline-block border border-[#f8ff33]/50
                        text-[#f8ff33] px-5 py-3 text-xs mb-8
                        hover:bg-[#f8ff33] hover:text-black
                        transition-colors"
            >
            SOUNDCLOUD ANALYTICS →
            </Link>
    

        {loading && (
          <p className="text-white/50">
            Chargement des données...
          </p>
        )}

        {error && (
          <p role="alert" className="text-red-400">
            {error}
          </p>
        )}

        {data && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

              {metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="border border-white/10 p-5"
                >
                  <p className="text-xs text-white/50">
                    {metric.label}
                  </p>

                  <p className="text-3xl md:text-4xl text-[#f8ff33] mt-4">
                    {formatNumber(metric.value)}
                  </p>

                  <p className="text-xs text-white/40 mt-3">
                    {metric.detail}
                  </p>
                </div>
              ))}

            </div>
            {/* AI Analytics Assistant */}
            <div className="mt-10">
              <AnalyticsAssistant />
            </div>

            <div className="mt-10 border border-white/10 p-6">
              <h3 className="text-xl mb-6">
                Fréquentation
              </h3>

              <p className="text-3xl text-[#f8ff33]">
                {data.averageAttendance !== null
                  ? formatNumber(data.averageAttendance)
                  : "—"}
              </p>

              <p className="text-xs text-white/50 mt-2">
                Moyenne par événement renseigné
              </p>

              <p className="text-xs text-white/40 mt-4">
                Données disponibles pour{" "}
                {data.attendanceCoverage} / {data.pastEvents}
                {" "}événements passés.
              </p>
            </div>

            <div className="mt-10 border border-white/10 p-6">

              <h3 className="text-xl mb-6">
                Événements
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">

                  <thead className="text-xs text-white/40">
                    <tr>
                      <th className="pb-4 pr-6">DATE</th>
                      <th className="pb-4 pr-6">ÉVÉNEMENT</th>
                      <th className="pb-4 pr-6">LIEU</th>
                      <th className="pb-4 pr-6">PUBLIC</th>
                      <th className="pb-4">PARTICIPANTS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {data.events.map((event) => (
                      <tr
                        key={event.id}
                        className="border-t border-white/10"
                      >
                        <td className="py-4 pr-6 whitespace-nowrap">
                          {event.date ?? "—"}
                        </td>

                        <td className="py-4 pr-6">
                          {event.name}
                        </td>

                        <td className="py-4 pr-6 text-white/60">
                          {event.venue ?? "—"}
                        </td>

                        <td className="py-4 pr-6">
                          <span
                            className={
                              event.is_public
                                ? "text-[#f8ff33]"
                                : "text-white/30"
                            }
                          >
                            {event.is_public ? "OUI" : "NON"}
                          </span>
                        </td>

                        <td className="py-4">
                          {event.attendee_count !== null
                            ? formatNumber(event.attendee_count)
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>

                </table>
              </div>
            </div>
          </>
        )}

      </section>
    </main>
  );
}
