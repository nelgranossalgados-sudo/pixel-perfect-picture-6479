import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Acesso da equipe — Nelgrano" },
      {
        name: "description",
        content: "Acesso privado da equipe Nelgrano para gerenciar cardápio e encomendas.",
      },
      { property: "og:title", content: "Equipe Nelgrano" },
      { property: "og:description", content: "Painel privado de encomendas Nelgrano." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Auth,
});
function Auth() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user) void navigate({ to: "/admin" });
    });
  }, [navigate]);
  async function submit() {
    setMessage("");
    setBusy(true);
    try {
      if (mode === "forgot") {
        const r = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + "/reset-password",
        });
        if (r.error) throw r.error;
        setMessage("Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha.");
      } else if (mode === "signup") {
        const r = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/auth" },
        });
        if (r.error) throw r.error;
        setMessage(
          "Confira seu e-mail para confirmar o cadastro. O painel é restrito aos e-mails autorizados.",
        );
      } else {
        const r = await supabase.auth.signInWithPassword({ email, password });
        if (r.error) throw r.error;
        void navigate({ to: "/admin" });
      }
    } catch {
      setMessage("Não foi possível concluir. Confira os dados e tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  async function social(provider: "google" | "lovable") {
    const r = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin + "/auth",
    });
    if (r.error) setMessage("Não foi possível entrar. Tente novamente.");
    else if (!r.redirected) void navigate({ to: "/admin" });
  }
  return (
    <main className="auth-page">
      <div className="auth-box">
        <Link to="/" className="wordmark text-primary">
          NELGRANO
        </Link>
        <h1>{mode === "forgot" ? "Recuperar acesso" : "Área da equipe"}</h1>
        <p>Um cantinho reservado para cuidar do cardápio e das encomendas.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <label className="field">
            E-mail
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {mode !== "forgot" && (
            <label className="field">
              Senha
              <input
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          )}
          {message && <p role="status">{message}</p>}
          <Button className="w-full h-11" disabled={busy}>
            {busy
              ? "Aguarde…"
              : mode === "login"
                ? "Entrar"
                : mode === "signup"
                  ? "Criar acesso"
                  : "Enviar link"}
          </Button>
        </form>
        {mode === "login" && (
          <>
            <Button
              variant="outline"
              className="auth-provider google-auth"
              onClick={() => void social("google")}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              Continuar com Google
            </Button>
            <Button
              variant="outline"
              className="auth-provider"
              onClick={() => void social("lovable")}
            >
              <LovableMark />
              Continuar com Lovable
            </Button>
          </>
        )}
        <div className="flex justify-between mt-4 gap-2">
          <Button
            variant="link"
            size="sm"
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setMessage("");
            }}
          >
            {mode === "login" ? "Primeiro acesso" : "Voltar para entrar"}
          </Button>
          {mode === "login" && (
            <Button variant="link" size="sm" onClick={() => setMode("forgot")}>
              Esqueci minha senha
            </Button>
          )}
        </div>
        <div className="text-center mt-6 text-xs text-muted-foreground">
          <Link to="/">← Voltar ao cardápio</Link>
        </div>
      </div>
    </main>
  );
}
