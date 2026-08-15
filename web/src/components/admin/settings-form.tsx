import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSaveSettings } from "@/hooks/use-admin";
import { useConfig } from "@/hooks/use-config";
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

  if (!values) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Configurações</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="names">Nomes dos noivos</Label>
            <Input
              id="names"
              value={values.coupleNames}
              onChange={(e) => setForm({ ...values, coupleNames: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edate">Data do evento</Label>
            <Input
              id="edate"
              placeholder="15/08/2026"
              value={values.eventDate}
              onChange={(e) => setForm({ ...values, eventDate: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="release">Data de liberação do álbum</Label>
            <Input
              id="release"
              type="datetime-local"
              value={values.releaseAt}
              onChange={(e) => setForm({ ...values, releaseAt: e.target.value })}
            />
          </div>
          <Button type="submit" className="w-full">
            {saved ? "Salvo ✓" : "Salvar"}
          </Button>
          {save.isError && (
            <p className="text-destructive text-center text-sm">
              {save.error instanceof Error ? save.error.message : "erro"}
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
