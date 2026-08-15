import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useLogin } from "@/hooks/use-admin";

export function AdminLogin() {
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
    <div className="mx-auto max-w-xs px-4 pt-24">
      <Card>
        <CardHeader>
          <CardTitle>Painel dos noivos</CardTitle>
          <CardDescription>Digite a senha para gerenciar o álbum</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <Input
              type="password"
              placeholder="Senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
            <Button type="submit" className="w-full">
              Entrar
            </Button>
            {error && <p className="text-destructive text-center text-sm">{error}</p>}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
