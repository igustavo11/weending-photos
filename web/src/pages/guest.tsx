import { GuestHome } from "@/components/guest/guest-home";
import { GuestPreview } from "@/components/guest/guest-preview";
import { GuestSent } from "@/components/guest/guest-sent";
import { GuestVault } from "@/components/guest/guest-vault";
import { useAlbum } from "@/hooks/use-album";
import { useConfig } from "@/hooks/use-config";
import { useGuestFlow } from "@/hooks/use-guest-flow";

export function GuestView() {
  const { data: config, isLoading, isError } = useConfig();
  const { data: album } = useAlbum();
  const flow = useGuestFlow();

  if (isLoading) return <p className="text-muted-foreground text-center">carregando…</p>;
  if (isError || !config)
    return <p className="text-muted-foreground text-center">não foi possível carregar o app</p>;

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-card md:max-w-2xl md:border-x md:border-border md:shadow-[0_30px_70px_-30px_rgba(93,91,69,.45)]">
      {flow.screen === "home" && (
        <GuestHome
          config={config}
          name={flow.name}
          onNameChange={flow.setName}
          onFiles={flow.addFiles}
          onViewAlbum={() => flow.setScreen("vault")}
        />
      )}
      {flow.screen === "preview" && (
        <GuestPreview
          coupleNames={config.coupleNames}
          previews={flow.previews}
          sending={flow.send.isPending}
          onConfirm={() => flow.send.mutate()}
          onAddMore={flow.addFiles}
          onDiscard={flow.discard}
        />
      )}
      {flow.screen === "sent" && (
        <GuestSent
          count={flow.sentCount}
          onAddMore={flow.addFiles}
          onHome={() => flow.setScreen("home")}
        />
      )}
      {flow.screen === "vault" && (
        <GuestVault
          config={config}
          photos={album?.photos ?? []}
          onHome={() => flow.setScreen("home")}
        />
      )}
      {flow.send.isError && (
        <p className="px-6 pb-6 text-center text-sm text-destructive">
          {flow.send.error instanceof Error ? flow.send.error.message : "erro no envio"}
        </p>
      )}
    </div>
  );
}
