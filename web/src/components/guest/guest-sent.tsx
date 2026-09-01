import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function GuestSent({
  count,
  onAddMore,
  onHome,
}: {
  count: number;
  onAddMore: (files: File[]) => void;
  onHome: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-12 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-full border border-border font-heading text-3xl text-foreground">
        ✓
      </div>
      <p className="font-heading text-2xl font-light text-foreground italic">Guardada no cofre</p>
      <p className="max-w-[32ch] text-sm leading-relaxed text-foreground/80">
        {count === 1
          ? "Sua foto está no cofre. Você já pode tirar outra — quantas quiser."
          : `Você já guardou ${count} fotos no cofre.`}
      </p>
      <div className="flex w-full max-w-xs flex-col gap-3">
        <label
          className={cn(
            buttonVariants({ size: "lg" }),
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
          onClick={onHome}
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "h-auto w-full py-4 tracking-[0.16em] uppercase",
          )}
        >
          Voltar ao início
        </button>
      </div>
    </div>
  );
}
