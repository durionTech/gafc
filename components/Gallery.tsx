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
  Sparkles,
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

type EventGroup = {
  eventName: string;
  coverImage: string;
  items: GalleryItem[];
};

export default function Gallery() {
  const [galleryImages, setGalleryImages] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected event book state
  const [activeBook, setActiveBook] = useState<EventGroup | null>(null);
  // 0 = Event Banner Page, 1..N = Event Photos
  const [bookPage, setBookPage] = useState(0);
  const [flipState, setFlipState] = useState<"next" | "prev" | null>(null);

  useEffect(() => {
    async function fetchGallery() {
      const { data, error } = await supabase
        .from("gallery")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data) {
        setGalleryImages(data);
      }
      setLoading(false);
    }

    fetchGallery();
  }, []);

  // Group gallery photos by event_name (fallback to title if event_name is empty)
  const eventGroups = useMemo<EventGroup[]>(() => {
    const map = new Map<string, EventGroup>();

    for (const item of galleryImages) {
      const key = (item.event_name || item.title || "Church Moments").trim();
      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(key, {
          eventName: key,
          coverImage: item.image_url,
          items: [item],
        });
      }
    }

    // The uploaded banner is the cover page; it is not repeated as a photo.
    return Array.from(map.values(), (group) => {
      const banner = group.items.find((item) => item.is_banner);
      if (!banner) return group;
      return {
        ...group,
        coverImage: banner.image_url,
        items: group.items.filter((item) => item !== banner),
      };
    });
  }, [galleryImages]);

  // Total pages inside book: 1 (Event Banner) + event photos count
  const totalBookPages = activeBook ? activeBook.items.length + 1 : 0;

  const openBookForItem = (clickedItem: GalleryItem) => {
    const key = (
      clickedItem.event_name ||
      clickedItem.title ||
      "Church Moments"
    ).trim();
    const group = eventGroups.find((g) => g.eventName === key) || {
      eventName: key,
      coverImage: clickedItem.image_url,
      items: [clickedItem],
    };

    setActiveBook(group);
    setBookPage(0); // Always start on Page 0 (Event Banner)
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
          <div className="flex justify-center py-20">
            <Loader2 className="animate-spin text-[#8b1e1e]" size={32} />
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
            {galleryImages.map((image) => (
              <button
                key={image.id}
                onClick={() => openBookForItem(image)}
                className="group relative overflow-hidden rounded-lg bg-white shadow-xs text-left"
              >
                <Image
                  width={600}
                  height={400}
                  sizes="(min-width: 768px) 33vw, 50vw"
                  src={image.image_url}
                  alt={image.event_name ? `${image.event_name} photo` : image.title}
                  className="h-52 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-64"
                />

                {/* Overlay */}
                <div className="absolute inset-0 bg-black/0 transition duration-300 group-hover:bg-black/40" />

                {/* Title */}
                <div className="absolute bottom-0 left-0 right-0 translate-y-full bg-black/75 px-4 py-3 text-left transition duration-300 group-hover:translate-y-0 group-focus-visible:translate-y-0">
                  {image.event_name && (
                    <span className="mb-1 inline-block rounded-sm bg-[#8b1e1e] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#e0b83f]">
                      {image.event_name}
                    </span>
                  )}
                  {!image.event_name && (
                    <p className="text-xs font-semibold text-white">
                      {image.title}
                    </p>
                  )}
                </div>
              </button>
            ))}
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

            {/* Flipping Book Sheet */}
            <div className="book-scene relative overflow-hidden rounded-xl border-2 border-[#2a1c14] bg-[#151512] shadow-xl">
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

                {bookPage === 0 ? (
                  /* PAGE 1: EVENT BANNER DESIGN */
                  <div className="relative flex min-h-[340px] sm:min-h-[430px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#151512] via-[#5a1414] to-[#8b1e1e] p-6 sm:p-10 text-white">
                    <Image
                      width={768}
                      height={430}
                      sizes="(min-width: 768px) 768px, 100vw"
                      src={activeBook.coverImage}
                      alt={activeBook.eventName}
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
                    />

                    <div className="relative z-10">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/50 bg-[#d4af37]/20 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#d4af37]">
                        <Sparkles size={13} /> Event Cover Banner
                      </span>
                    </div>

                    <div className="relative z-10 my-auto py-6 text-center">
                      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#d4af37]">
                        Grace Apostolic Faith Church
                      </p>
                      <h3 className="mt-3 font-serif text-3xl font-bold sm:text-5xl">
                        {activeBook.eventName}
                      </h3>
                      <p className="mx-auto mt-3 max-w-lg text-xs leading-6 text-white/80 sm:text-sm">
                        Cherished memories and moments from{" "}
                        <strong>{activeBook.eventName}</strong>. Turn the page
                        to view all {activeBook.items.length}{" "}
                        {activeBook.items.length === 1 ? "photo" : "photos"}.
                      </p>
                    </div>

                    <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-4 text-xs text-white/75">
                      <span>Cover Page</span>
                      <button
                        type="button"
                        onClick={handleNextPage}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#d4af37] px-4 py-2 font-bold text-[#151512] transition hover:bg-white"
                      >
                        Turn Page <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                ) : (
                  /* SUBSEQUENT PAGES: SAME EVENT PHOTOS */
                  (() => {
                    const photo = activeBook.items[bookPage - 1];
                    return (
                      <div className="relative flex min-h-[340px] sm:min-h-[430px] flex-col justify-between bg-[#151512] text-white">
                        <div className="relative flex-1 overflow-hidden">
                          <Image
                            width={1200}
                            height={900}
                            sizes="(min-width: 768px) 768px, 100vw"
                            src={photo.image_url}
                            alt={`${activeBook.eventName}, photo ${bookPage}`}
                            className="h-full max-h-[380px] sm:max-h-[430px] w-full object-contain bg-black"
                          />
                        </div>
                        <div className="border-t border-white/10 bg-[#151512]/95 px-5 py-3.5 flex items-center justify-between gap-3">
                          <p className="text-xs sm:text-sm font-semibold text-white">
                            {activeBook.eventName}
                          </p>
                          <span className="shrink-0 text-[11px] text-[#d4af37]">
                            Photo {bookPage} of {activeBook.items.length}
                          </span>
                        </div>
                      </div>
                    );
                  })()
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