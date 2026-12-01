import { supabase } from "@/lib/supabaseClient";

/** The verse for today in Chennai, or the latest one before it; null if there is none or the lookup fails. */
export async function latestVerse() {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const { data, error } = await supabase
    .from("daily_verses")
    .select("verse_text, bible_reference")
    .lte("verse_date", today)
    .order("verse_date", { ascending: false })
    .limit(1)
    .maybeSingle();

  // The browser looks again after load, so a failed lookup just means no first-paint verse.
  return !error && data ? { text: data.verse_text, reference: data.bible_reference } : null;
}
