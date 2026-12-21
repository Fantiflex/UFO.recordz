import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  fetchEventBySlug,
  type EventDetail,
} from "../data/supabaseEvents";

export default function EventDetailPage() {
    const { slug } = useParams<{ slug: string }>();
    const [event, setEvent] = useState<EventDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
    if (!slug) {
        setEvent(null);
        setLoading(false);
        return;
    }

    let cancelled = false;

    setLoading(true);
    setError(null);
    setEvent(null);

    fetchEventBySlug(slug)
        .then((data) => {
        if (!cancelled) {
            setEvent(data);
        }
        })
        .catch((err) => {
        if (!cancelled) {
            setError(
            err instanceof Error
                ? err.message
                : "Impossible de charger l'événement."
            );
        }
        })
        .finally(() => {
        if (!cancelled) {
            setLoading(false);
        }
        });

    return () => {
        cancelled = true;
    };
    }, [slug]);
    return (
        <main className="min-h-screen px-6 pt-32 pb-20 md:px-12 lg:px-24 max-w-7xl mx-auto">

        <Link
            to="/events"
            className="text-xs uppercase tracking-widest text-[#f8ff33] hover:underline"
        >
            ← Tous les événements
        </Link>

        <section className="mt-12">

            {loading ? (
            <p className="text-neutral-400">
                Chargement de l'événement...
            </p>

            ) : error ? (
            <p role="alert" className="text-red-400">
                {error}
            </p>

            ) : !event ? (
            <h1 className="text-3xl font-bold uppercase">
                Événement introuvable
            </h1>

            ) : (
            <>
                <div
                className={`grid grid-cols-1 gap-10 lg:gap-16 items-start ${
                    event.coverImage
                    ? "md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]"
                    : ""
                }`}
                >

                {/* AFFICHE */}
                {event.coverImage && (
                    <div className="flex justify-center">
                    <img
                        src={event.coverImage}
                        alt={`Affiche de ${event.name}`}
                        className="
                        w-full max-w-[380px]
                        max-h-[500px]
                        object-contain
                        "
                    />
                    </div>
                )}

                {/* CONTENU */}
                <div className="min-w-0">

                    {/* TITRE */}

                    <h1 className="font-condensed text-5xl md:text-6xl lg:text-7xl font-bold uppercase leading-none">
                    {event.name}
                    </h1>

                    {/* INFORMATIONS */}
                    <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-6 border-y border-white/10 py-8">

                    {event.date && (
                        <div>
                        <dt className="font-mono text-xs uppercase tracking-widest text-white/40 mb-2">
                            Date
                        </dt>
                        <dd className="text-lg text-white/90">
                            {event.date}
                        </dd>
                        </div>
                    )}

                    {event.venue && (
                        <div>
                        <dt className="font-mono text-xs uppercase tracking-widest text-white/40 mb-2">
                            Lieu
                        </dt>
                        <dd className="text-lg text-white/90">
                            {event.venue}
                        </dd>
                        </div>
                    )}

                    {event.attendeeCount != null && (
                        <div>
                        <dt className="font-mono text-xs uppercase tracking-widest text-white/40 mb-2">
                            Participant·es
                        </dt>
                        <dd className="font-condensed text-4xl font-bold text-[#f8ff33]">
                            {event.attendeeCount.toLocaleString("fr-FR")}
                        </dd>
                        </div>
                    )}

                    </dl>


                    {/* LIENS */}
                    <div className="mt-8 flex flex-wrap gap-3">

                    {event.linkShotgun && (
                        <a
                        href={event.linkShotgun}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-[#f8ff33] px-6 py-3 font-condensed text-sm font-semibold uppercase tracking-widest text-black transition-opacity hover:opacity-80"
                        >
                        Billetterie ↗
                        </a>
                    )}

                    {event.linkInstagram && (
                        <a
                        href={event.linkInstagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="border border-[#f8ff33]/60 px-6 py-3 font-condensed text-sm uppercase tracking-widest text-[#f8ff33] transition-colors hover:bg-[#f8ff33] hover:text-black"
                        >
                        Instagram ↗
                        </a>
                    )}

                    {event.photosUrl && (
                        <a
                        href={event.photosUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="border border-[#f8ff33]/60 px-6 py-3 font-condensed text-sm uppercase tracking-widest text-[#f8ff33] transition-colors hover:bg-[#f8ff33] hover:text-black"
                        >
                        Voir les photos ↗
                        </a>
                    )}

                    </div>
                </div>
                </div>

                {/* LINEUP */}
                {event.lineup.length > 0 && (
                <section className="mt-16 border-t border-white/10 pt-10">

                    <h2 className="mb-6 font-condensed text-4xl font-bold uppercase">
                    Lineup
                    </h2>

                    <div className="flex flex-wrap gap-3">
                    {event.lineup.map((artist) => (
                        <Link
                        key={artist.slug}
                        to={`/artists/${artist.slug}`}
                        className="border border-neutral-700 px-6 py-3 font-condensed text-xl uppercase transition-colors hover:border-[#f8ff33] hover:text-[#f8ff33]"
                        >
                        {artist.name}
                        </Link>
                    ))}
                    </div>

                </section>
                )}
            </>
            )}

        </section>
        </main>
    );
}