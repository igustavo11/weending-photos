import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function QrCard() {
  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>QR do convidado</CardTitle>
        <CardDescription>
          Baixe (toque longo / botão direito) para imprimir nos cartões
        </CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center">
        <img src="/api/qr.png" alt="QR code" className="h-56 w-56 rounded-xl bg-white p-2 shadow" />
      </CardContent>
    </Card>
  );
}
