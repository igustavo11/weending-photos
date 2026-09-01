import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSaveSettings } from "@/hooks/use-admin";
import { useConfig } from "@/hooks/use-config";
import { useCountdown } from "@/hooks/use-countdown";
import { toLocalInput } from "@/lib/format";

interface FormValues {
  coupleNames: string;
  eventDate: string;
  releaseAt: string;
}

export function SettingsForm() {
  const { data: config } = useConfig();
  const save = useSaveSettings();
  const [form, setForm] = useState<FormValues | null>(null);
  const [saved, setSaved] = useState(false);
  const countdown = useCountdown(config && !config.released ? config.releaseAt : null);

  const values =
    form ??
    (config
      ? {
          coupleNames: config.coupleNames,
          eventDate: config.eventDate,
          releaseAt: toLocalInput(config.releaseAt),
        }
      : null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!values) return;
    await save.mutateAsync({
      coupleNames: values.coupleNames,
      eventDate: values.eventDate,
      releaseAt: values.releaseAt ? new Date(values.releaseAt).toISOString() : "",
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  if (!values || !config) return null;

  return (
    <div className="flex flex-col gap-4.5 border border-secondary bg-card p-6">
      <h2 className="text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
        Configurações
      </h2>
      <form onSubmit={onSubmit} className="flex flex-col gap-4.5">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="names" className="text-xs text-muted-foreground">
            Nomes dos noivos
          </Label>
          <Input
            id="names"
            value={values.coupleNames}
            onChange={(e) => setForm({ ...values, coupleNames: e.target.value })}
            className="h-auto py-3"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="edate" className="text-xs text-muted-foreground">
            Data do evento
          </Label>
          <Input
            id="edate"
            placeholder="15/08/2026"
            value={values.eventDate}
            onChange={(e) => setForm({ ...values, eventDate: e.target.value })}
            className="h-auto py-3"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="release" className="text-xs text-muted-foreground">
            Data de liberação
          </Label>
          <Input
            id="release"
            type="datetime-local"
            value={values.releaseAt}
            onChange={(e) => setForm({ ...values, releaseAt: e.target.value })}
            className="h-auto py-3"
          />
        </div>
        <Button type="submit" className="h-auto w-full py-3.5 tracking-[0.16em] uppercase">
          {saved ? "Salvo ✓" : "Salvar"}
        </Button>
        {save.isError && (
          <p className="text-center text-sm text-destructive">
            {save.error instanceof Error ? save.error.message : "erro"}
          </p>
        )}
      </form>
      <p className="bg-secondary px-4 py-3.5 text-sm leading-relaxed text-muted-foreground">
        {config.released
          ? "O álbum está liberado: todos os convidados já podem ver as fotos."
          : `Cofre fechado. Faltam ${countdown.days} dias, ${String(countdown.hours).padStart(2, "0")}h ${String(countdown.minutes).padStart(2, "0")}min para a liberação.`}
      </p>
    </div>
  );
}
