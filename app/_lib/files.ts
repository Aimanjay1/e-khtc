"use client";

import { useEffect, useState } from "react";
import { supabase } from "./supabase";

const LINK_SECONDS = 60 * 60;

// Short-lived links for private files, as { path: link }. A path is missing
// until its link is ready, or when this person is not allowed to open the file.
export function useFileLinks(bucket: string, paths: string[]) {
  const [links, setLinks] = useState<Record<string, string>>({});
  const key = paths.join("\n");

  useEffect(() => {
    if (!key) return;
    let current = true;
    supabase.storage
      .from(bucket)
      .createSignedUrls(key.split("\n"), LINK_SECONDS)
      .then(({ data }) => {
        if (!current || !data) return;
        setLinks(
          Object.fromEntries(
            data.flatMap(({ path, signedUrl }) => (path && signedUrl ? [[path, signedUrl]] : [])),
          ),
        );
      });
    return () => {
      current = false;
    };
  }, [bucket, key]);

  return links;
}

// Phone photos are several MB and can carry the place they were taken. Drawing
// one again as a smaller JPG fixes both. Returns null if it is not an image.
export async function shrinkImage(file: File, maxSide: number): Promise<Blob | null> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return null;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "white"; // JPG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
}
