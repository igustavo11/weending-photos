export function Monogram({ names, size = 96 }: { names: string; size?: number }) {
  return (
    <img
      src="/assets/am-monogram.png"
      alt={names || "Monograma"}
      className="shrink-0 object-contain"
      style={{ height: size }}
    />
  );
}
