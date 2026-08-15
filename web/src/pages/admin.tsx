import { LogOut } from "lucide-react";
import { AdminLogin } from "@/components/admin/admin-login";
import { AdminPhotosSection } from "@/components/admin/admin-photos-section";
import { QrCard } from "@/components/admin/qr-card";
import { SettingsForm } from "@/components/admin/settings-form";
import { Button } from "@/components/ui/button";
import { useAdminSession } from "@/hooks/use-admin";
import { api } from "@/lib/api";

export default function AdminView() {
  const { data: session, isLoading } = useAdminSession();
  const authed = session?.ok ?? false;

  if (isLoading) return <p className="text-muted-foreground text-center">carregando…</p>;
  if (!authed) return <AdminLogin />;

  return (
    <div className="mx-auto max-w-md px-4 pt-8 pb-16">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Painel dos noivos</h1>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => api.logout().then(() => (window.location.href = "/"))}
        >
          <LogOut /> Sair
        </Button>
      </div>

      <div className="mt-6">
        <SettingsForm />
      </div>

      <QrCard />
      <AdminPhotosSection authed={authed} />
    </div>
  );
}
