import { Monogram } from "@/components/monogram";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function GuestPreview({
  coupleNames,
  previews,
  sending,
  onConfirm,
  onAddMore,
  onDiscard,
}: {
  coupleNames: string;
  previews: string[];
  sending: boolean;
  onConfirm: () => void;
  onAddMore: (files: File[]) => void;
  onDiscard: () => void;
}) {
  if (sending) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-8 bg-secondary px-8 py-16 text-center">
        <div className="relative flex h-40 w-40 items-center justify-center">
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 h-full w-full animate-[spin_7s_linear_infinite]"
            aria-hidden="true"
          >
            <circle cx="50" cy="50" r="46" fill="none" stroke="#d0c3af" strokeWidth="0.7" />
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="#5d5b45"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeDasharray="300"
              className="animate-[am-trace_2.6s_ease-in-out_infinite]"
            />
          </svg>
          <div className="animate-[am-breathe_2.6s_ease-in-out_infinite]">
            <Monogram names={coupleNames} size={104} />
          </div>
        </div>
        <p className="font-heading text-2xl font-light text-foreground">Guardando no cofre</p>
        <div className="flex gap-2">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-foreground animate-[am-dot_1.2s_ease-in-out_infinite]"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center gap-6 px-6 py-12 text-center">
      <p className="font-heading text-2xl font-light text-foreground italic">
        {previews.length > 1 ? `Gostou das ${previews.length} fotos?` : "Gostou dessa?"}
      </p>

      <div
        className={cn(
          "grid w-full max-w-xs gap-2.5",
          previews.length > 1 ? "grid-cols-2" : "grid-cols-1",
        )}
      >
        {previews.map((src, i) => (
          <div key={src} className="aspect-[3/4] overflow-hidden border border-border bg-secondary">
            <img src={src} alt={`Prévia ${i + 1}`} className="h-full w-full object-cover" />
          </div>
        ))}
      </div>

      <p className="max-w-[32ch] text-sm leading-relaxed text-muted-foreground">
        Depois de enviar, ela vai pro cofre e ninguém vê até a festa acabar.
      </p>

      <div className="flex w-full max-w-xs flex-col gap-3">
        <Button
          size="lg"
          className="h-auto w-full py-4 tracking-[0.16em] uppercase"
          onClick={onConfirm}
        >
          Enviar pro cofre
        </Button>
        <label
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "h-auto w-full cursor-pointer py-4 tracking-[0.16em] uppercase",
          )}
        >
          Tirar outra
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              onAddMore(Array.from(e.target.files || []));
              e.target.value = "";
            }}
          />
        </label>
        <button
          type="button"
          onClick={onDiscard}
          className="text-xs tracking-[0.12em] text-muted-foreground uppercase hover:text-foreground"
        >
          Descartar
        </button>
      </div>
    </div>
  );
}
