import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import TrackAnalyticsTable from "../../components/analytics/TrackAnalyticsTable";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import {
  getSoundcloudAnalytics,
  type SoundcloudAnalyticsData,
} from "../../data/admin/soundcloudAnalytics";

const formatNumber = (value: number | null) =>
  value === null
    ? "—"
    : new Intl.NumberFormat("fr-FR").format(value);

const tooltipStyle = {
  backgroundColor: "#171717",
  border: "1px solid #333333",
  color: "#ffffff",
};

export default function SoundCloudAnalyticsPage() {
  const [data, setData] =
    useState<SoundcloudAnalyticsData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    getSoundcloudAnalytics()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        console.error(err);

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

  const latest = data?.latest;

  const metrics = latest
    ? [
        { label: "ÉCOUTES", value: formatNumber(latest.plays) },
        { label: "LIKES", value: formatNumber(latest.likes) },
        { label: "REPOSTS", value: formatNumber(latest.reposts) },
        { label: "COMMENTAIRES", value: formatNumber(latest.comments) },
        { label: "DOWNLOADS", value: formatNumber(latest.downloads) },
        {
          label: "ENGAGEMENT",
          value:
            latest.engagement === null
              ? "—"
              : `${latest.engagement.toFixed(2)} %`,
        },
      ]
    : [];

  return (
    <main className="min-h-screen bg-[#090909] text-white font-mono">
      <section className="max-w-7xl mx-auto p-6 md:p-12">

        <Link
          to="/admin"
          className="text-xs text-white/50 hover:text-[#f8ff33]"
        >
          ← DASHBOARD
        </Link>

        <h1 className="text-3xl md:text-4xl text-[#f8ff33] mt-6 mb-2">
          SoundCloud Analytics
        </h1>

        {latest && (
          <p className="text-xs text-white/40 mb-8">
            Dernière collecte : {latest.date} · {latest.tracks} tracks
          </p>
        )}

        {loading && (
          <p className="text-white/50 mt-8">
            Chargement des données...
          </p>
        )}

        {error && (
          <p role="alert" className="text-red-400 mt-8">
            {error}
          </p>
        )}

        {!loading && !error && !latest && (
          <p className="text-white/50 mt-8">
            Aucune donnée analytique accessible.
          </p>
        )}

        {data && latest && (
          <>
            {/* KPI */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="border border-white/10 p-5"
                >
                  <p className="text-xs text-white/50">
                    {metric.label}
                  </p>

                  <p className="text-2xl md:text-4xl text-[#f8ff33] mt-4">
                    {metric.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Historique */}
            <div className="border border-white/10 p-6 mt-8">
              <h2 className="text-xl mb-6">
                Évolution des écoutes
              </h2>

              {data.history.length < 2 ? (
                <div className="py-16 text-center text-white/40 text-sm">
                  Historique en cours de constitution.
                  <p className="mt-2">
                    Le prochain snapshot permettra de mesurer
                    l'évolution.
                  </p>
                </div>
              ) : (
                <div className="w-full h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.history}>
                      <CartesianGrid stroke="#222" strokeDasharray="3 3" />
                      <XAxis dataKey="date" stroke="#888" fontSize={11} />
                      <YAxis stroke="#888" fontSize={11} />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        labelStyle={{ color: "#fff" }}
                        itemStyle={{ color: "#f8ff33" }}
                      />
                      <Line
                        type="linear"
                        dataKey="plays"
                        name="Écoutes"
                        stroke="#f8ff33"
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Classement */}
            <div className="border border-white/10 p-6 mt-8">
              <h2 className="text-xl mb-6">
                Top 10 — Tracks les plus écoutées
              </h2>

              <div className="w-full h-[450px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.topTracks}
                    layout="vertical"
                    margin={{ right: 15 }}
                  >
                    <CartesianGrid
                      stroke="#222"
                      strokeDasharray="3 3"
                    />
                    <XAxis
                      type="number"
                      stroke="#888"
                      fontSize={11}
                    />
                    <YAxis
                      type="category"
                      dataKey="title"
                      width={120}
                      stroke="#aaa"
                      fontSize={10}
                      tickFormatter={(value: string) =>
                        value.length > 22
                          ? `${value.slice(0, 22)}…`
                          : value
                      }
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      labelStyle={{ color: "#fff" }}
                      itemStyle={{ color: "#f8ff33" }}
                      cursor={{ fill: "#ffffff08" }}
                    />
                    <Bar
                      dataKey="plays"
                      name="Écoutes"
                      fill="#f8ff33"
                      radius={[0, 3, 3, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
                <TrackAnalyticsTable tracks={data.allTracks} />
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}