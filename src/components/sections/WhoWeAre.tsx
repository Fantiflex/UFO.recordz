import SoundManifestive from "../../data/images/ufo-recordz/SoundManifestive.jpg";
import SDRAVEfoule from "../../data/images/ufo-recordz/SDRAVEfoule.jpg";
import SDRAVEfoule2 from "../../data/images/ufo-recordz/SDRAVEfoule2.JPG";
import TerminusFoule from "../../data/images/ufo-recordz/TerminusFoule.JPG";

export default function WhoWeAre() {
  return (
    <section className="py-24 px-6 md:px-12 lg:px-24 max-w-6xl mx-auto">

      {/* INTRO */}
      <div className="mb-16">
        <p
          className="font-mono text-xs uppercase mb-5 tracking-[0.3em]"
          style={{ color: "rgba(240, 255, 76, 0.55)" }}
        >
          À propos
        </p>

        <h2 className="flex flex-wrap gap-x-6 gap-y-2 font-condensed text-5xl md:text-7xl uppercase">
          <span className="text-[#e4e4e2]">
            Collectif,
          </span>

          <span className="text-[#e3de50]">
            Label,
          </span>

          <span className="text-[#e4e4e2]">
            Soundsystem.
          </span>
        </h2>

        <div className="mt-6 w-16 h-px bg-[#e3e050]" />

        <p className="mt-8 max-w-2xl font-mono text-sm md:text-base leading-relaxed text-[#e4e4e2]/50">
          UFO.recordz réunit artistes, organisateur·ices et passionné·es
          autour d'une même vision : créer des espaces de fête pour toustes,
          produire de la musique et faire vivre une culture électronique
          libre, collective et indépendante.
        </p>
      </div>

      {/* GALLERY */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <div className="md:col-span-2">
          <img
            src={SoundManifestive}
            alt="Soundsystem UFO.recordz à Manifestive"
            loading="lazy"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex flex-col gap-4">
          <img
            src={SDRAVEfoule}
            alt="Public de SDRAVE"
            loading="lazy"
            className="w-full object-cover"
          />

          <img
            src={TerminusFoule}
            alt="Public de Terminus"
            loading="lazy"
            className="w-full object-cover"
          />

          <img
            src={SDRAVEfoule2}
            alt="Public de SDRAVE, seconde photographie"
            loading="lazy"
            className="w-full object-cover"
          />
        </div>

      </div>

    </section>
  );
}