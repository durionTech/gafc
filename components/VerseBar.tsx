
"use client";

import { useEffect, useState } from "react";
import { BookOpen, Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

function getLocalDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(d.getDate()).padStart(2, "0")}`;
}

type Verse = { text: string; reference: string };

export default function VerseBar({ initial = null }: { initial?: Verse | null }) {
  const [verse, setVerse] = useState<Verse | null>(initial);

  useEffect(() => {
    let mounted = true;

    // Today's verse, or the most recent one entered before today.
    async function loadVerse() {
      const { data } = await supabase
        .from("daily_verses")
        .select("verse_text, bible_reference")
        .lte("verse_date", getLocalDate())
        .order("verse_date", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data && mounted) {
        setVerse({ text: data.verse_text, reference: data.bible_reference });
      }
    }

    loadVerse();

    const channel = supabase
      .channel("daily-verse-homepage")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "daily_verses",
        },
        () => {
          loadVerse();
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="relative overflow-hidden bg-[#151512] px-4 py-3">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#d4af37]/10 via-transparent to-[#8b1e1e]/20" />

      <div className="relative mx-auto flex max-w-7xl items-center justify-center gap-3">
        <BookOpen className="shrink-0 text-[#d4af37]" size={20} />

        <div className="min-h-11 min-w-0 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d4af37] sm:text-xs">
            Verse of the Day
          </p>
          {verse && (
            <p className="mt-1 text-xs leading-5 text-white sm:text-sm">
              “{verse.text}”
              <span className="ml-2 whitespace-nowrap font-semibold text-[#d4af37]">
                — {verse.reference}
              </span>
            </p>
          )}
        </div>

        <Sparkles className="shrink-0 text-[#d4af37]" size={17} />
      </div>
    </div>
  );
}