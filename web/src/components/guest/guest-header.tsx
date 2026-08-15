import { Heart } from "lucide-react";
import type { AppConfig } from "@/lib/api";

export function GuestHeader({ config }: { config: AppConfig }) {
  return (
    <div className="text-center">
      <Heart className="mx-auto mb-2 h-8 w-8 text-rose-400" />
      <h1 className="text-2xl font-semibold">{config.coupleNames || "Nosso Casamento"}</h1>
      <p className="text-muted-foreground mt-1 text-sm">
        {config.eventDate ? `${config.eventDate} · ` : ""}manda suas fotos pra gente!
      </p>
    </div>
  );
}
