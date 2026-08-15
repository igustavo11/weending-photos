export interface AppConfig {
  coupleNames: string;
  eventDate: string;
  releaseAt: string | null;
  released: boolean;
  maxPhotos: number;
}

export interface Photo {
  id: string;
  url: string;
  guestName: string;
  createdAt: string;
}

async function http<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(path, {
    credentials: "same-origin",
    ...options,
    headers: { ...headers, ...options.headers },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `erro ${res.status}`);
  return data as T;
}

export const api = {
  config: () => http<AppConfig>("/api/config"),
  listPhotos: () => http<{ released: boolean; photos: Photo[] }>("/api/photos"),
  login: (password: string) =>
    http<{ ok: boolean }>("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ password }),
    }),
  logout: () => http<{ ok: boolean }>("/api/admin/logout", { method: "POST" }),
  session: () => http<{ ok: boolean }>("/api/admin/session"),
  adminPhotos: () => http<{ photos: Photo[] }>("/api/admin/photos"),
  adminDeletePhoto: (id: string) =>
    http<{ ok: boolean }>(`/api/admin/photos/${id}`, { method: "DELETE" }),
  adminSettings: (settings: { coupleNames?: string; eventDate?: string; releaseAt?: string }) =>
    http<{ ok: boolean }>("/api/admin/settings", { method: "PUT", body: JSON.stringify(settings) }),
};

async function compressImage(file: File, maxSide = 2000, quality = 0.8): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", quality),
  );
  if (!blob) return file;
  return new File([blob], "foto.jpg", { type: "image/jpeg" });
}

export async function uploadPhotos(files: File[], name: string): Promise<{ uploaded: number }> {
  const form = new FormData();
  form.append("name", name || "");
  for (const file of files) {
    form.append("files", await compressImage(file));
  }
  return http<{ uploaded: number }>("/api/photos", { method: "POST", body: form });
}
