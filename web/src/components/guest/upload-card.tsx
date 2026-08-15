import { useQueryClient } from "@tanstack/react-query";
import { Camera } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { uploadPhotos } from "@/lib/api";

export function UploadCard({ maxPhotos }: { maxPhotos: number }) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [status, setStatus] = useState<"idle" | "uploading" | "done">("idle");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setStatus("uploading");
    setError("");
    try {
      await uploadPhotos(files, name);
      setStatus("done");
      qc.invalidateQueries({ queryKey: ["album"] });
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : "erro no envio");
    }
    e.target.value = "";
  }

  return (
    <>
      {status === "done" && (
        <p className="mt-4 rounded-lg bg-emerald-50 py-3 text-center font-medium text-emerald-700">
          Fotos recebidas! Obrigado 🎉
        </p>
      )}

      <Card className="mt-6">
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Seu nome (opcional)</Label>
            <Input
              id="name"
              placeholder="Como quer aparecer no álbum"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            multiple
            onChange={onFiles}
            className="hidden"
          />
          <Button
            className="w-full"
            size="lg"
            onClick={() => fileRef.current?.click()}
            disabled={status === "uploading"}
          >
            <Camera />
            {status === "uploading" ? "Enviando…" : "Tirar foto / Enviar da galeria"}
          </Button>
          {error && <p className="text-destructive text-center text-sm">{error}</p>}
          <p className="text-muted-foreground text-center text-sm">
            Podem sair várias de uma vez (até {maxPhotos}).
          </p>
        </CardContent>
      </Card>
    </>
  );
}
