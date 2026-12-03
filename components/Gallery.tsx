"use client";

import Image from "next/image";
import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import {
  X,
  Loader2,
  Image as ImageIcon,
  BookOpen,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

type GalleryItem = {
  id: string;
  title: string;
  image_url: string;
  event_name?: string | null;
  is_banner?: boolean | null;
  created_at?: string;
};

// One event: its uploaded banner (the poster page), if any, then its photos.
type EventGroup = {
  eventName: string;
  banner: GalleryItem | null;
  items: GalleryItem[];
};

const groupKey = (item: GalleryItem) =>
  (item.event_name || item.title || "Church Moments").trim();

export default function Gallery() {
  const [galleryImages, setGalleryImages] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [brokenIds, setBrokenIds] = useState<Set<string>>(new Set());

  // Selected event book state
  const [activeBook, setActiveBook] = useState<EventGroup | null>(null);
  const [bookPage, setBookPage] = useState(0);
  const [flipState, setFlipState] = useState<"next" | "prev" | null>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    (async () => {
      const { data, error } = await supabase
        .from("gallery")
        .select("*")
        .order("created_at", { ascending: false });

      if (!active) return;
      if (error || !data) {
        setFailed(true);
      } else {
        setGalleryImages(data);
        setFailed(false);
      }
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = () => {
    setLoading(true);
    setFailed(false);
    setAttempt((n) => n + 1);
  };

  // Group photos by event; the banner is the poster page and is not repeated as a photo.
  const eventGroups = useMemo<EventGroup[]>(() => {
    const map = new Map<string, EventGroup>();

    for (const item of galleryImages) {
      const key = groupKey(item);
      const group = map.get(key) ?? { eventName: key, banner: null, items: [] };
      if (item.is_banner && !group.banner) group.banner = item;
      else group.items.push(item);
      map.set(key, group);
    }

    return Array.from(map.values());
  }, [galleryImages]);

  // Screen-reader names that tell photos of one event apart.
  const labels = useMemo(() => {
    const names = new Map<string, string>();
    for (const group of eventGroups) {
      if (group.banner) names.set(group.banner.id, `${group.eventName} cover`);
      group.items.forEach((item, i) =>
        names.set(item.id, `${group.eventName}, photo ${i + 1} of ${group.items.length}`)
      );
    }
    return names;
  }, [eventGroups]);

  const posterOffset = activeBook?.banner ? 1 : 0;
  const totalBookPages = activeBook ? activeBook.items.length + posterOffset : 0;
  const onPoster = Boolean(activeBook?.banner) && bookPage === 0;
  const pageItem = activeBook
    ? onPoster
      ? activeBook.banner
      : activeBook.items[bookPage - posterOffset]
    : null;

  // A card opens its book at the cover.
  const openBook = (group: EventGroup) => {
    setActiveBook(group);
    setBookPage(0);
    setFlipState(null);
  };

  const closeBook = () => {
    setActiveBook(null);
    setBookPage(0);
    setFlipState(null);
  };

  const turnToPage = useCallback(
    (target: number, dir: "next" | "prev") => {
      if (!activeBook || target < 0 || target >= totalBookPages || target === bookPage) {
        return;
      }
      setFlipState(dir);
      setTimeout(() => {
        setBookPage(target);
      }, 200);
      setTimeout(() => {
        setFlipState(null);
      }, 480);
    },
    [activeBook, bookPage, totalBookPages]
  );

  const handleNextPage = useCallback(() => {
    if (bookPage < totalBookPages - 1) {
      turnToPage(bookPage + 1, "next");
    }
  }, [bookPage, totalBookPages, turnToPage]);

  const handlePrevPage = useCallback(() => {
    if (bookPage > 0) {
      turnToPage(bookPage - 1, "prev");
    }
  }, [bookPage, turnToPage]);

  const dialogRef = useRef<HTMLDivElement>(null);
  const isOpen = activeBook !== null;

  // Move focus into the viewer, and give it back to the photo on close.
  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    dialogRef.current?.querySelector("button")?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      opener?.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!activeBook) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        // Keep Tab inside the viewer.
        const buttons = Array.from(
          dialogRef.current?.querySelectorAll<HTMLElement>("button:not([disabled])") ?? []
        );
        const edge = e.shiftKey ? buttons[0] : buttons.at(-1);
        const inside = dialogRef.current?.contains(document.activeElement);
        if (!inside || document.activeElement === edge) {
          e.preventDefault();
          (e.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
        }
      }
      if (e.key === "Escape") closeBook();
      if (e.key === "ArrowRight") handleNextPage();
      if (e.key === "ArrowLeft") handlePrevPage();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeBook, handleNextPage, handlePrevPage]);

  // A photo, or a note in its place if the file cannot be loaded.
  const renderPhoto = (
    item: GalleryItem,
    size: { width: number; height: number; sizes: string; className: string; boxClass: string }
  ) =>
    brokenIds.has(item.id) ? (
      <div
        role="img"
        aria-label={`${labels.get(item.id) ?? item.title} could not be loaded`}
        className={`flex w-full flex-col items-center justify-center gap-2 bg-black/80 text-xs text-white/70 ${size.boxClass}`}
      >
        <ImageIcon size={28} className="text-[#c69b32]" />
        Photo unavailable
      </div>
    ) : (
      <Image
        width={size.width}
        height={size.height}
        sizes={size.sizes}
        src={item.image_url}
        alt={labels.get(item.id) ?? item.title}
        onError={() => setBrokenIds((prev) => new Set(prev).add(item.id))}
        className={size.className}
      />
    );

  return (
    <section className="bg-[#f6f4ef] px-4 py-20 sm:px-6 lg:px-8">
      <style jsx>{`
        .book-scene {
          perspective: 1600px;
        }
        .book-sheet {
          transform-origin: left center;
          transform-style: preserve-3d;
          transition: transform 0.48s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .flip-forward {
          transform: rotateY(-105deg);
        }
        .flip-backward {
          transform: rotateY(-18deg);
        }
      `}</style>

      <div className="mx-auto max-w-7xl">
        {/* Heading */}
        <div className="text-center">
          <div className="mb-4 flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-[#c69b32]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#85620f]">
              Church Life
            </span>
            <span className="h-px w-8 bg-[#c69b32]" />
          </div>

          <h2 className="font-serif text-3xl text-[#17130f] sm:text-4xl">
            Moments From Our Church
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#6d6259]">
            A glimpse into worship, fellowship, outreach, and special moments
            shared together as a church family.
          </p>
        </div>

        {/* Gallery Grid (Cards) */}
        {loading ? (
          <div role="status" aria-label="Loading photos" className="flex justify-center py-20">
            <Loader2 className="animate-spin text-[#8b1e1e]" size={32} />
          </div>
        ) : failed ? (
          <div className="mt-12 rounded-2xl border border-black/5 bg-white p-12 text-center">
            <ImageIcon size={36} className="mx-auto text-[#c69b32]" />
            <p className="mt-3 text-sm font-semibold text-gray-700">
              The photos could not be loaded right now.
            </p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 rounded-full bg-[#8b1e1e] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#6e1818]"
            >
              Try again
            </button>
          </div>
        ) : galleryImages.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-black/5 bg-white p-12 text-center">
            <ImageIcon size={36} className="mx-auto text-[#c69b32]" />
            <p className="mt-3 text-sm font-semibold text-gray-700">
              No photos uploaded yet.
            </p>
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3">
            {eventGroups.map((group) => {
              const cover = group.banner ?? group.items[0];
              const pages = group.items.length + (group.banner ? 1 : 0);
              return (
                <button
                  key={group.eventName}
                  onClick={() => openBook(group)}
                  aria-label={`Open ${group.eventName} album, ${pages} ${pages === 1 ? "page" : "pages"}`}
                  className="group relative overflow-hidden rounded-r-xl rounded-l-sm border-l-8 border-[#8b1e1e] bg-white text-left shadow-md transition hover:-translate-y-1 hover:shadow-xl"
                >
                  {renderPhoto(cover, {
                    width: 600,
                    height: 400,
                    sizes: "(min-width: 768px) 33vw, 50vw",
                    className:
                      "h-52 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-64",
                    boxClass: "h-52 sm:h-64",
                  })}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-4 pb-3 pt-10">
                    <p className="text-sm font-bold text-white">{group.eventName}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#e0b83f]">
                      <BookOpen size={12} /> {pages} {pages === 1 ? "page" : "pages"} · tap to open
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* BOOK VIEW MODAL ON CARD CLICK */}
      {activeBook && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-3 sm:p-6 backdrop-blur-sm"
          onClick={closeBook}
        >
          <div
            className="relative w-full max-w-3xl rounded-2xl border border-[#d4af37]/40 bg-[#faf8f2] p-4 sm:p-6 text-[#17130f] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={activeBook.eventName}
          >
            {/* Top Bar */}
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-black/10 pb-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8b1e1e]">
                <BookOpen size={16} />
                <span>{activeBook.eventName}</span>
                <span className="whitespace-nowrap rounded-full bg-[#8b1e1e]/10 px-2.5 py-0.5 text-[11px]">
                  Page {bookPage + 1} / {totalBookPages}
                </span>
              </div>

              <button
                type="button"
                onClick={closeBook}
                aria-label="Close book"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/10 text-[#17130f] transition hover:bg-[#8b1e1e] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Flipping Book Sheet: the poster (full strength) or a photo; swipe to turn */}
            <div
              className="book-scene relative overflow-hidden rounded-xl border-2 border-[#2a1c14] bg-[#151512] shadow-xl"
              onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchStartX === null) return;
                const diff = touchStartX - e.changedTouches[0].clientX;
                if (diff > 40) handleNextPage();
                if (diff < -40) handlePrevPage();
                setTouchStartX(null);
              }}
            >
              <div
                className={`book-sheet relative min-h-[340px] sm:min-h-[430px] w-full ${
                  flipState === "next"
                    ? "flip-forward"
                    : flipState === "prev"
                    ? "flip-backward"
                    : ""
                }`}
              >
                {/* Book Spine Crease */}
                <div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-6 bg-gradient-to-r from-black/60 via-black/20 to-transparent" />

                {pageItem && (
                  <div className="relative flex min-h-[340px] sm:min-h-[430px] flex-col justify-between bg-[#151512] text-white">
                    <div className="relative flex-1 overflow-hidden">
                      {renderPhoto(pageItem, {
                        width: 1200,
                        height: 900,
                        sizes: "(min-width: 768px) 768px, 100vw",
                        className:
                          "h-full max-h-[380px] sm:max-h-[430px] w-full object-contain bg-black",
                        boxClass: "h-[340px] sm:h-[430px]",
                      })}
                    </div>
                    <div className="border-t border-white/10 bg-[#151512]/95 px-5 py-3.5 flex items-center justify-between gap-3">
                      <p className="text-xs sm:text-sm font-semibold text-white">
                        {activeBook.eventName}
                      </p>
                      <span className="shrink-0 text-[11px] text-[#d4af37]">
                        {onPoster
                          ? "Cover"
                          : `Photo ${bookPage - posterOffset + 1} of ${activeBook.items.length}`}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Page Turn Controls */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handlePrevPage}
                disabled={bookPage === 0}
                className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-bold text-[#17130f] transition hover:bg-black/5 disabled:opacity-35"
              >
                <ChevronLeft size={15} /> Previous Page
              </button>

              <div className="order-first flex w-full flex-wrap items-center justify-center sm:order-none sm:w-auto sm:flex-1">
                {Array.from({ length: totalBookPages }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      turnToPage(idx, idx > bookPage ? "next" : "prev")
                    }
                    aria-label={`Page ${idx + 1}`}
                    aria-current={idx === bookPage ? "page" : undefined}
                    className="group/dot flex h-6 min-w-6 items-center justify-center"
                  >
                    <span
                      className={`h-2 rounded-full transition-all ${
                        idx === bookPage
                          ? "w-6 bg-[#8b1e1e]"
                          : "w-2 bg-black/20 group-hover/dot:bg-[#c69b32]"
                      }`}
                    />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleNextPage}
                disabled={bookPage >= totalBookPages - 1}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#8b1e1e] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#6e1818] disabled:opacity-35"
              >
                Next Page <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
