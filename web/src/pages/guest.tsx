import { GuestHeader } from "@/components/guest/guest-header";
import { UploadCard } from "@/components/guest/upload-card";
import { VaultCard } from "@/components/guest/vault-card";
import { PhotoGrid } from "@/components/photo-grid";
import { useAlbum } from "@/hooks/use-album";
import { useConfig } from "@/hooks/use-config";

export function GuestView() {
  const { data: config, isLoading, isError } = useConfig();
  const { data: album } = useAlbum();

  if (isLoading) return <p className="text-muted-foreground text-center">carregando…</p>;
  if (isError || !config)
    return <p className="text-muted-foreground text-center">não foi possível carregar o app</p>;

  return (
    <div className="mx-auto max-w-md px-4 pt-8 pb-16">
      <GuestHeader config={config} />
      <UploadCard maxPhotos={config.maxPhotos} />

      {album?.released ? (
        <section className="mt-8">
          <h2 className="font-medium">Álbum ({album.photos.length} fotos)</h2>
          <PhotoGrid photos={album.photos} />
        </section>
      ) : (
        <VaultCard config={config} />
      )}
    </div>
  );
}
