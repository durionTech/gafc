// Keep these limits in step with supabase/02_storage.sql.
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export function imageProblem(file: { name: string; type: string; size: number }) {
  if (!IMAGE_TYPES.includes(file.type)) {
    return `${file.name}: please use a JPG, PNG, WebP or GIF image.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `${file.name}: the image is larger than 10 MB.`;
  }
  return null;
}

/** Path inside a bucket for one of its public URLs; null for any other URL. */
export function storagePath(url: string | null | undefined, bucket: string) {
  const path = url?.split(`/storage/v1/object/public/${bucket}/`)[1];
  return path ? decodeURIComponent(path.split("?")[0]) : null;
}

export function audioExtension(mimeType: string) {
  if (mimeType.includes("mp4")) return "m4a";
  if (mimeType.includes("ogg")) return "ogg";
  return "webm";
}

/** True for a value that can be used as an image source at all. */
export function isImageSource(src: string | null | undefined): src is string {
  return Boolean(src && /^(https?:\/\/|\/(?!\/))/.test(src));
}

/** Only the site's own files and its Supabase storage may be resized. */
export function canOptimize(src: string, supabaseUrl: string | undefined) {
  return (
    src.startsWith("/") ||
    Boolean(supabaseUrl && src.startsWith(`${supabaseUrl}/storage/v1/object/public/`))
  );
}
