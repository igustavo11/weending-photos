import { Lock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { AppConfig } from "@/lib/api";
import { fmtDate } from "@/lib/format";

export function VaultCard({ config }: { config: AppConfig }) {
  return (
    <Card className="mt-8 text-center">
      <CardContent className="text-muted-foreground space-y-2 py-8">
        <Lock className="mx-auto h-10 w-10" />
        <p>
          O álbum abre em{" "}
          <strong className="text-foreground">{fmtDate(config.releaseAt) || "breve"}</strong>.
          <br />
          Suas fotos já estão guardadinhas com os noivos!
        </p>
      </CardContent>
    </Card>
  );
}
