import { Monogram } from "@/components/monogram";
import { PhotoGrid } from "@/components/photo-grid";
import { useCountdown } from "@/hooks/use-countdown";
import type { AppConfig, Photo } from "@/lib/api";
import { fmtDate } from "@/lib/format";

const VEIL_DELAYS = [0, 0.18, 0.36, 0.54, 0.72, 0.9, 1.08, 1.26, 1.44];

export function GuestVault({
  config,
  photos,
  onHome,
}: {
  config: AppConfig;
  photos: Photo[];
  onHome: () => void;
}) {
  const countdown = useCountdown(config.released ? null : config.releaseAt);

  if (!config.released) {
    const units = [
      { value: String(countdown.days), label: "dias" },
      { value: String(countdown.hours).padStart(2, "0"), label: "horas" },
      { value: String(countdown.minutes).padStart(2, "0"), label: "min" },
      { value: String(countdown.seconds).padStart(2, "0"), label: "seg" },
    ];

    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 bg-secondary px-6 py-16 text-center">
        <div className="grid grid-cols-3 gap-1.5 opacity-50">
          {VEIL_DELAYS.map((delay) => (
            <div
              key={delay}
              className="aspect-square h-3.5 w-3.5 animate-[am-pulse_3.4s_ease-in-out_infinite] bg-border"
              style={{ animationDelay: `${delay}s` }}
            />
          ))}
        </div>
        <p className="font-heading text-2xl font-light text-foreground">Ainda é segredo</p>
        <p className="max-w-[32ch] text-sm leading-relaxed text-foreground/80">
          São {photos.length} fotos guardadas até agora. O álbum abre em{" "}
          {fmtDate(config.releaseAt) || "breve"}.
        </p>
        <div className="flex justify-center gap-3">
          {units.map((u) => (
            <div key={u.label} className="min-w-16">
              <div className="font-heading text-3xl text-foreground">{u.value}</div>
              <div className="mt-1.5 text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
                {u.label}
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={onHome}
          className="border-b border-border pb-1 text-xs tracking-[0.14em] text-muted-foreground uppercase hover:text-foreground"
        >
          Tirar mais fotos
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center justify-between gap-4 border-b border-secondary px-5 py-5">
        <div className="flex min-w-0 items-center gap-3.5">
          <Monogram names={config.coupleNames} size={44} />
          <div className="truncate font-heading text-xl font-light tracking-[0.16em] text-foreground uppercase">
            {config.coupleNames}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
            Álbum liberado
          </div>
          <div className="font-heading text-lg text-foreground">{photos.length} fotos</div>
        </div>
      </div>
      <PhotoGrid photos={photos} />
      <div className="flex justify-center px-5 py-10">
        <button
          type="button"
          onClick={onHome}
          className="border-b border-border pb-1 text-xs tracking-[0.14em] text-muted-foreground uppercase hover:text-foreground"
        >
          Adicionar uma foto
        </button>
      </div>
    </div>
  );
}
