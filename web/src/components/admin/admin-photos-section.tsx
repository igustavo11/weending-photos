import { Download } from "lucide-react";
import { PhotoGrid } from "@/components/photo-grid";
import { Button } from "@/components/ui/button";
import { useAdminPhotos, useDeletePhoto } from "@/hooks/use-admin";
import type { Photo } from "@/lib/api";

export function AdminPhotosSection({ authed }: { authed: boolean }) {
  const photos = useAdminPhotos(authed);
  const deletePhoto = useDeletePhoto();

  async function remove(id: string) {
    if (!confirm("Excluir esta foto?")) return;
    await deletePhoto.mutateAsync(id);
  }

  const list: Photo[] = photos.data?.photos ?? [];

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[11px] tracking-[0.18em] text-muted-foreground uppercase">Moderação</h2>
        <a href="/api/admin/zip" download>
          <Button size="sm" className="tracking-[0.14em] uppercase">
            <Download /> Baixar tudo (.zip)
          </Button>
        </a>
      </div>
      {list.length === 0 ? (
        <div className="border border-dashed border-border px-5 py-16 text-center text-sm text-muted-foreground">
          O cofre está vazio.
        </div>
      ) : (
        <PhotoGrid photos={list} onDelete={remove} className="px-0" />
      )}
    </section>
  );
}
