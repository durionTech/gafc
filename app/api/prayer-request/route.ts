import { createHash } from "node:crypto";
import { supabase } from "@/lib/supabaseClient";
import { createTransport, mailSettings, sendPrayerEmails } from "@/lib/mail";
import { parsePrayerRequest } from "@/lib/prayerRequest";

export const runtime = "nodejs";

const reply = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status });

// One form submit: save the request, then email the church and (if allowed) the visitor.
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return reply(400, { error: "Invalid request." });
  }

  const parsed = parsePrayerRequest(body);
  if (!parsed.ok) return reply(400, { error: parsed.error });
  const prayer = parsed.value;

  // Only a salted hash is kept, to limit repeat submissions; never the address itself.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  const ipHash = ip
    ? createHash("sha256").update(`${ip}:${process.env.IP_HASH_SALT ?? ""}`).digest("hex")
    : null;

  const { data, error } = await supabase.rpc("submit_prayer_request", {
    p_name: prayer.name,
    p_email: prayer.email,
    p_phone: prayer.phone,
    p_request: prayer.request,
    p_ip_hash: ipHash,
  });

  if (error || !data) {
    console.error("Prayer request was not saved:", error?.code ?? "no data");
    return reply(500, { error: "Your request could not be saved." });
  }
  if (!data.ok) {
    return data.reason === "rate_limited"
      ? reply(429, { error: "Too many requests." })
      : reply(400, { error: "Please check the form and try again." });
  }

  // The request is saved; an email problem is logged but never shown to the visitor.
  const settings = mailSettings();
  if (!settings) {
    console.warn("Prayer request saved; email is not set up.");
    return reply(200, { ok: true });
  }

  const sent = await sendPrayerEmails(createTransport(settings), settings, prayer, Boolean(data.confirm));
  if (sent.church === "failed" || sent.visitor === "failed") {
    console.error("Prayer request saved; email result:", sent);
  }

  return reply(200, { ok: true });
}
