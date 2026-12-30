import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../contexts/AuthContext";

export default function LoginPage() {
  const { session, role, loading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setError("Identifiants incorrects ou connexion impossible.");
      }
    } catch {
      setError("Connexion impossible. Réessaie plus tard.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!loading && session && role) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <main className="min-h-screen bg-[#090909] text-white flex items-center justify-center px-6 font-mono">
      <div className="w-full max-w-md">

        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-[#f8ff33]">
            UFO.recordz
          </h1>
          <p className="text-xs tracking-widest text-white/40 mt-3">
            INTERNAL ACCESS ◈
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="border border-white/10 p-8 space-y-6"
        >
          <h2 className="text-xl">Connexion</h2>

          <div>
            <label htmlFor="email" className="block text-xs mb-2">
              EMAIL
            </label>

            <input
              id="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-transparent border border-white/20 p-3 outline-none focus:border-[#f8ff33]"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs mb-2">
              MOT DE PASSE
            </label>

            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-transparent border border-white/20 p-3 outline-none focus:border-[#f8ff33]"
            />
          </div>

          {error && (
            <p role="alert" className="text-red-400 text-sm">
              {error}
            </p>
          )}

          {!loading && session && !role && (
            <p role="alert" className="text-red-400 text-sm">
              Aucun rôle autorisé associé à ce compte.
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || loading}
            className="w-full bg-[#f8ff33] text-black p-3 font-bold hover:bg-white transition-colors disabled:opacity-50"
          >
            {submitting ? "CONNEXION..." : "SE CONNECTER"}
          </button>
        </form>

        <p className="text-center text-[10px] text-white/30 mt-6 tracking-widest">
          RESTRICTED AREA — AUTHORIZED MEMBERS ONLY
        </p>

      </div>
    </main>
  );
}