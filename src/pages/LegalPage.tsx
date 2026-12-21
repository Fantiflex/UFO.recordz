import { useEffect } from "react";

export default function LegalPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <main className="min-h-screen pt-32 pb-24 px-6 md:px-12 lg:px-24 max-w-6xl mx-auto">

      <h1 className="font-condensed text-5xl md:text-7xl uppercase text-[#e4e4e2]">
        Mentions légales
      </h1>

      <div className="mt-6 w-16 h-px bg-[#f8ff33]" />

      <div className="mt-12 max-w-3xl font-mono text-sm leading-relaxed text-white/60">

        <p className="mb-8">
          Le site uforecordz.fr est opéré par l'association UFO6TEM
          (opérant sous le nom d'usage et label{" "}
          <span className="text-[#f8ff33]">UFO.recordz</span>).
        </p>

        <ul className="space-y-5">
          <li>
            <span className="text-white">Statut juridique :</span>{" "}
            Association loi 1901 à but non lucratif
          </li>

          <li>
            <span className="text-white">Numéro RNA :</span>{" "}
            W784011328
          </li>

          <li>
            <span className="text-white">SIREN :</span>{" "}
            928 192 129
          </li>

          <li>
            <span className="text-white">SIRET du siège :</span>{" "}
            928 192 129 00015
          </li>

          <li>
            <span className="text-white">Adresse du siège social :</span>{" "}
            17 rue Pierre Bonnard, 78370 Plaisir
          </li>

          <li>
            <span className="text-white">Courriel :</span>{" "}
            <a
              href="mailto:contact@uforecordz.fr"
              className="text-[#f8ff33] hover:text-white transition-colors"
            >
              contact@uforecordz.fr
            </a>
          </li>

          <li>
            <span className="text-white">Objet :</span>{" "}
            Promotion et diffusion de la culture free party, organisation
            d'événements culturels inclusifs, mise à disposition de matériel
            scénique et accompagnement artistique gratuit pour les producteurs
            émergents.
          </li>
        </ul>

      </div>
    </main>
  );
}