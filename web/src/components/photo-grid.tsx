import { Trash2 } from "lucide-react";
import type { Photo } from "@/lib/api";

export function PhotoGrid({
  photos,
  onDelete,
}: {
  photos: Photo[];
  onDelete?: (id: string) => void;
}) {
  return (
    <div className="mt-4 grid grid-cols-3 gap-2">
      {photos.map((p) => (
        <div key={p.id} className="relative overflow-hidden rounded-lg">
          <img
            src={p.url}
            alt={`foto de ${p.guestName || "convidado"}`}
            loading="lazy"
            className="aspect-square w-full object-cover"
          />
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(p.id)}
              className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white"
              aria-label="excluir foto"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
