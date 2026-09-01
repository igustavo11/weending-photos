import { useState } from "react";
import { Monogram } from "@/components/monogram";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLogin } from "@/hooks/use-admin";
import { useConfig } from "@/hooks/use-config";

export function AdminLogin() {
  const { data: config } = useConfig();
  const login = useLogin();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await login.mutateAsync(password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "erro");
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-6 bg-card px-6 text-center md:max-w-2xl md:border-x md:border-border">
      <Monogram names={config?.coupleNames ?? ""} size={96} />
      <h1 className="font-heading text-3xl font-light text-foreground">Painel dos noivos</h1>
      <p className="text-sm tracking-wide text-muted-foreground">Senha única do casal</p>
      <form onSubmit={submit} className="flex w-full max-w-xs flex-col gap-3">
        <Input
          type="password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
          className="h-auto py-4 text-center tracking-[0.3em]"
        />
        <Button type="submit" className="h-auto w-full py-4 tracking-[0.16em] uppercase">
          Entrar
        </Button>
        {error && <p className="text-center text-sm text-destructive">{error}</p>}
      </form>
    </div>
  );
}
