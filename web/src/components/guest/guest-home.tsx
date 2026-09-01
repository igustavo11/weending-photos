import { useRef } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AppConfig } from "@/lib/api";
import { cn } from "@/lib/utils";

export function GuestHome({
  config,
  name,
  onNameChange,
  onFiles,
  onViewAlbum,
}: {
  config: AppConfig;
  name: string;
  onNameChange: (v: string) => void;
  onFiles: (files: File[]) => void;
  onViewAlbum: () => void;
}) {
  const galleryRef = useRef<HTMLInputElement>(null);

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    onFiles(Array.from(e.target.files || []));
    e.target.value = "";
  }

  return (
    <div className="flex flex-1 flex-col items-center gap-6 px-6 py-12 text-center">
      <div>
        <img
          src="/assets/am-lockup.png"
          alt={config.coupleNames}
          className="mx-auto w-64 max-w-full object-contain"
        />
        <p className="mt-2.5 text-xs tracking-[0.24em] text-muted-foreground uppercase">
          {config.eventDate}
        </p>
      </div>

      <p className="max-w-[34ch] text-base leading-relaxed text-foreground/80">
        Que bom te ver aqui! Fotografe o que você quiser da festa: a foto fica guardadinha e a gente
        abre tudo junto depois.
      </p>

      <Input
        placeholder="Seu nome (opcional)"
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
        className="h-auto max-w-xs py-3 text-center"
      />

      <div className="flex w-full max-w-xs flex-col gap-3">
        <label
          className={cn(
            buttonVariants({ size: "lg" }),
            "h-auto w-full cursor-pointer py-4 tracking-[0.16em] uppercase",
          )}
        >
          Tirar foto
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={pick}
            className="hidden"
          />
        </label>
        <label
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "h-auto w-full cursor-pointer py-4 tracking-[0.16em] uppercase",
          )}
        >
          Enviar da galeria
          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            multiple
            onChange={pick}
            className="hidden"
          />
        </label>
      </div>

      <button
        type="button"
        onClick={onViewAlbum}
        className="border-b border-border pb-1 text-xs tracking-[0.14em] text-muted-foreground uppercase hover:text-foreground"
      >
        Ver o álbum
      </button>
    </div>
  );
}
