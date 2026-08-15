import { Download } from "lucide-react";
import { PhotoGrid } from "@/components/photo-grid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAdminPhotos, useDeletePhoto } from "@/hooks/use-admin";
import { useConfig } from "@/hooks/use-config";
import type { Photo } from "@/lib/api";

export function AdminPhotosSection({ authed }: { authed: boolean }) {
  const { data: config } = useConfig();
  const photos = useAdminPhotos(authed);
  const deletePhoto = useDeletePhoto();

  async function remove(id: string) {
    if (!confirm("Excluir esta foto?")) return;
    await deletePhoto.mutateAsync(id);
  }

  const list: Photo[] = photos.data?.photos ?? [];

  return (
    <section className="mt-8">
      <h2 className="flex items-center gap-2 font-medium">
        Fotos ({list.length})
        <Badge variant={config?.released ? "default" : "secondary"}>
          {config?.released ? "álbum liberado" : "no cofre"}
        </Badge>
      </h2>
      <PhotoGrid photos={list} onDelete={remove} />
      <a href="/api/admin/zip" className="mt-6 block">
        <Button variant="outline" className="w-full">
          <Download /> Baixar álbum completo (.zip)
        </Button>
      </a>
    </section>
  );
}
