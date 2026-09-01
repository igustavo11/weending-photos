import { LogOut } from "lucide-react";
import { AdminLogin } from "@/components/admin/admin-login";
import { AdminPhotosSection } from "@/components/admin/admin-photos-section";
import { AdminStats } from "@/components/admin/admin-stats";
import { QrCard } from "@/components/admin/qr-card";
import { SettingsForm } from "@/components/admin/settings-form";
import { Monogram } from "@/components/monogram";
import { useAdminSession } from "@/hooks/use-admin";
import { useConfig } from "@/hooks/use-config";
import { api } from "@/lib/api";

export default function AdminView() {
  const { data: session, isLoading } = useAdminSession();
  const { data: config } = useConfig();
  const authed = session?.ok ?? false;

  if (isLoading) return <p className="text-muted-foreground text-center">carregando…</p>;
  if (!authed) return <AdminLogin />;

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-card md:max-w-5xl md:border-x md:border-border">
      <div className="flex items-center justify-between gap-4 border-b border-secondary px-5 py-5">
        <div className="flex min-w-0 items-center gap-3.5">
          <Monogram names={config?.coupleNames ?? ""} size={44} />
          <div className="truncate font-heading text-xl font-light tracking-[0.16em] text-foreground uppercase">
            {config?.coupleNames}
          </div>
        </div>
        <button
          type="button"
          onClick={() => api.logout().then(() => (window.location.href = "/"))}
          className="flex shrink-0 items-center gap-1.5 text-[11px] tracking-[0.14em] text-muted-foreground uppercase hover:text-foreground"
        >
          <LogOut className="h-3.5 w-3.5" /> Sair
        </button>
      </div>

      <div className="grid gap-6 px-5 py-6 lg:grid-cols-[380px_1fr] lg:gap-8 lg:px-8 lg:py-8">
        <div className="flex flex-col gap-6">
          <AdminStats authed={authed} />
          <SettingsForm />
          <QrCard />
        </div>
        <AdminPhotosSection authed={authed} />
      </div>
    </div>
  );
}
