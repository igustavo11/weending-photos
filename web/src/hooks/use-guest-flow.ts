import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { uploadPhotos } from "@/lib/api";

const NAME_KEY = "wa_guest_name";

type Screen = "home" | "preview" | "sent" | "vault";

export function useGuestFlow() {
  const qc = useQueryClient();
  const [screen, setScreen] = useState<Screen>("home");
  const [name, setNameState] = useState(() => localStorage.getItem(NAME_KEY) ?? "");
  const [pending, setPending] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [sentCount, setSentCount] = useState(0);
  const previewsRef = useRef<string[]>([]);
  previewsRef.current = previews;

  useEffect(
    () => () => {
      for (const u of previewsRef.current) URL.revokeObjectURL(u);
    },
    [],
  );

  function setName(value: string) {
    setNameState(value);
    localStorage.setItem(NAME_KEY, value);
  }

  function addFiles(files: File[]) {
    if (!files.length) return;
    setPending((p) => p.concat(files));
    setPreviews((p) => p.concat(files.map((f) => URL.createObjectURL(f))));
    setScreen("preview");
  }

  function discard() {
    for (const u of previews) URL.revokeObjectURL(u);
    setPending([]);
    setPreviews([]);
    setScreen("home");
  }

  const send = useMutation({
    mutationFn: () => uploadPhotos(pending, name),
    onSuccess: (res) => {
      for (const u of previews) URL.revokeObjectURL(u);
      setSentCount(res.uploaded);
      setPending([]);
      setPreviews([]);
      setScreen("sent");
      qc.invalidateQueries({ queryKey: ["album"] });
    },
  });

  return {
    screen,
    setScreen,
    name,
    setName,
    previews,
    sentCount,
    addFiles,
    discard,
    send,
  };
}
