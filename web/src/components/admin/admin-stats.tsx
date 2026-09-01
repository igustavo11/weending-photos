import { useAdminPhotos } from "@/hooks/use-admin";

export function AdminStats({ authed }: { authed: boolean }) {
  const { data } = useAdminPhotos(authed);
  const photos = data?.photos ?? [];
  const guestCount = new Set(photos.map((p) => p.guestName || "—")).size;

  return (
    <div className="grid grid-cols-2 gap-px border border-secondary bg-secondary">
      <div className="bg-card p-5">
        <div className="font-heading text-4xl leading-none text-foreground">{photos.length}</div>
        <div className="mt-1.5 text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
          Fotos no cofre
        </div>
      </div>
      <div className="bg-card p-5">
        <div className="font-heading text-4xl leading-none text-foreground">{guestCount}</div>
        <div className="mt-1.5 text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
          Convidados enviando
        </div>
      </div>
    </div>
  );
}
