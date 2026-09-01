import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function QrCard() {
  return (
    <div className="flex flex-col gap-4 border border-secondary bg-card p-6">
      <h2 className="text-[11px] tracking-[0.18em] text-muted-foreground uppercase">QR da festa</h2>
      <div className="flex items-center gap-5">
        <img
          src="/api/qr.png"
          alt="QR code do álbum"
          className="h-32 w-32 border border-border bg-card p-2"
        />
        <p className="flex-1 text-sm leading-relaxed text-muted-foreground">
          Imprima nas mesas. Abre direto na câmera do álbum, sem instalar nada.
        </p>
      </div>
      <a
        href="/api/qr.png"
        download="qr-convite.png"
        className={cn(
          buttonVariants({ variant: "outline" }),
          "h-auto w-full py-3.5 tracking-[0.14em] uppercase",
        )}
      >
        Baixar PNG do QR
      </a>
    </div>
  );
}
