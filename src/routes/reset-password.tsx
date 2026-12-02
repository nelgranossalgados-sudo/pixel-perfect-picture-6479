import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Redefinir senha — Nelgrano" },
      { name: "description", content: "Redefina a senha do acesso privado à equipe Nelgrano." },
      { property: "og:title", content: "Redefinir senha — Nelgrano" },
      { property: "og:description", content: "Recuperação segura do acesso da equipe." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Reset,
});
function Reset() {
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    setValid(window.location.hash.includes("type=recovery"));
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setValid(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <main className="auth-page">
      <div className="auth-box">
        <h1>Nova senha</h1>
        {valid ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await supabase.auth.updateUser({ password });
              setMessage(
                r.error
                  ? "Não foi possível atualizar a senha."
                  : "Senha atualizada. Você já pode entrar.",
              );
            }}
          >
            <label className="field">
              Nova senha
              <input
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <Button>Salvar nova senha</Button>
          </form>
        ) : (
          <p>Abra o link de recuperação enviado ao seu e-mail.</p>
        )}
        <p className="mt-4">{message}</p>
        <Link to="/auth">Voltar ao acesso</Link>
      </div>
    </main>
  );
}
