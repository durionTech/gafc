/** `base`, or `base-2`, `base-3`... if posts already use it. */
export function uniqueSlug(base: string, taken: string[]) {
  let slug = base;
  for (let n = 2; taken.includes(slug); n++) slug = `${base}-${n}`;
  return slug;
}
