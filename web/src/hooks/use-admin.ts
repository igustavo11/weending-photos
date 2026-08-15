import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useAdminSession() {
  return useQuery({
    queryKey: ["admin-session"],
    queryFn: api.session,
  });
}

export function useAdminPhotos(enabled: boolean) {
  return useQuery({
    queryKey: ["admin-photos"],
    queryFn: api.adminPhotos,
    enabled,
  });
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.login,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-session"] });
      qc.invalidateQueries({ queryKey: ["admin-photos"] });
    },
  });
}

export function useDeletePhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.adminDeletePhoto,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-photos"] });
      qc.invalidateQueries({ queryKey: ["album"] });
    },
  });
}

export function useSaveSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.adminSettings,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["config"] });
      qc.invalidateQueries({ queryKey: ["album"] });
    },
  });
}
