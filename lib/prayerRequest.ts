export type PrayerRequest = {
  name: string;
  email: string | null;
  phone: string | null;
  request: string;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Checks a submitted form against the same limits as the database. */
export function parsePrayerRequest(
  body: unknown
): { ok: true; value: PrayerRequest } | { ok: false; error: string } {
  if (typeof body !== "object" || body === null) {
    return { ok: false, error: "Invalid request." };
  }

  const field = (key: string) => {
    const value = (body as Record<string, unknown>)[key];
    return typeof value === "string" ? value.trim() : "";
  };
  const name = field("name");
  const email = field("email");
  const phone = field("phone");
  const request = field("request");

  if (!name || !request) {
    return { ok: false, error: "Please enter your name and prayer request." };
  }
  if (name.length > 200 || request.length > 5000 || phone.length > 30 || email.length > 320) {
    return { ok: false, error: "One of the fields is too long." };
  }
  if (email && !EMAIL.test(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  return { ok: true, value: { name, email: email || null, phone: phone || null, request } };
}
