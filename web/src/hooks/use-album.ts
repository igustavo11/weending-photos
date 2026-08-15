import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useAlbum() {
  return useQuery({
    queryKey: ["album"],
    queryFn: api.listPhotos,
  });
}
