import { Download, X } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { Photo } from "@/lib/api";
import { cn } from "@/lib/utils";

const EXT_BY_TYPE: Record<string, string> = {
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
};

function downloadName(p: Photo, type: string): string {
  const who = (p.guestName || "convidado").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `foto-${who}-${p.id.slice(0, 8)}.${EXT_BY_TYPE[type] ?? "jpg"}`;
}

// iOS ignores <a download> in the installed PWA and sends files to Files, not Photos.
// The share sheet offers "Save Image" straight to Photos; the attachment URL is the fallback.
async function savePhoto(p: Photo) {
  try {
    const res = await fetch(p.url, { credentials: "same-origin" });
    if (!res.ok) throw new Error(`erro ${res.status}`);
    const blob = await res.blob();
    const file = new File([blob], downloadName(p, blob.type), { type: blob.type });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return;
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") return;
  }
  window.location.assign(`${p.url}?download=1`);
}

export function PhotoGrid({
  photos,
  onDelete,
  className,
}: {
  photos: Photo[];
  onDelete?: (id: string) => void;
  className?: string;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = photos.find((p) => p.id === openId) ?? null;

  return (
    <>
      <div className={cn("grid grid-cols-2 gap-2.5 px-5 py-5 sm:grid-cols-3", className)}>
        {photos.map((p) => (
          <div key={p.id} className="group relative aspect-square overflow-hidden bg-secondary">
            <button
              type="button"
              onClick={() => setOpenId(p.id)}
              className="absolute inset-0 h-full w-full cursor-pointer"
            >
              <img
                src={p.url}
                alt={`Foto de ${p.guestName || "convidado"}`}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void savePhoto(p);
              }}
              className="absolute top-2 left-2 z-10 flex h-6.5 w-6.5 cursor-pointer items-center justify-center bg-card/90 text-foreground hover:bg-foreground hover:text-primary-foreground"
              aria-label="baixar foto"
            >
              <Download className="h-3.5 w-3.5" />
            </button>
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(p.id)}
                className="absolute top-2 right-2 z-10 flex h-6.5 w-6.5 items-center justify-center bg-card/90 text-foreground hover:bg-foreground hover:text-primary-foreground"
                aria-label="excluir foto"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-foreground/55 to-transparent px-3 py-2.5 text-[10px] tracking-[0.14em] text-background uppercase">
              {p.guestName || "convidado"}
            </div>
          </div>
        ))}
      </div>

      <Dialog open={!!open} onOpenChange={(v) => !v && setOpenId(null)}>
        <DialogContent
          showCloseButton={false}
          className="max-w-3xl border-none bg-transparent p-0 shadow-none ring-0"
        >
          <DialogTitle className="sr-only">{open?.guestName || "Foto"}</DialogTitle>
          {open && (
            <div className="relative">
              <img src={open.url} alt="" className="max-h-[80vh] w-full object-contain" />
              <button
                type="button"
                onClick={() => void savePhoto(open)}
                className="absolute top-3 right-3 flex h-9 w-9 cursor-pointer items-center justify-center bg-card/90 text-foreground hover:bg-foreground hover:text-primary-foreground"
                aria-label="baixar foto"
              >
                <Download className="h-4 w-4" />
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
