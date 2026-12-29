import { useAuth } from "../../contexts/AuthContext";

export default function DashboardPage() {
  const { session, role, signOut } = useAuth();

  const metrics = [
    "Événements",
    "Artistes",
    "Releases",
    "Participants",
  ];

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
          className="border border-white/20 px-4 py-2 text-xs hover:border-[#f8ff33] hover:text-[#f8ff33] transition-colors"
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

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.map((metric) => (
            <div
              key={metric}
              className="border border-white/10 p-6"
            >
              <p className="text-xs text-white/50">
                {metric}
              </p>

              <p className="text-4xl text-[#f8ff33] mt-4">
                —
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 border border-white/10 p-6">
          <h3 className="text-xl mb-6">
            Outils internes
          </h3>

          <div className="space-y-4 text-sm text-white/60">
            <p>Analytics</p>

            {role === "admin" && (
              <>
                <p>Gestion des événements</p>
                <p>Gestion des artistes</p>
                <p>Gestion des releases</p>
              </>
            )}
          </div>
        </div>

      </section>
    </main>
  );
}