import { storagePath } from "@/lib/files";
import { supabase } from "@/lib/supabaseClient";

/** Deletes the stored files behind image URLs. Other URLs are ignored. */
export async function removeImages(urls: (string | null | undefined)[]) {
  const paths = urls.flatMap((url) => storagePath(url, "promises") ?? []);
  if (paths.length === 0) return null;
  const { error } = await supabase.storage.from("promises").remove(paths);
  return error;
}
