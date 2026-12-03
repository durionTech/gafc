"use client";

import { useEffect, useState } from "react";
import {
  Upload,
  Trash2,
  Loader2,
  ImagePlus,
  Plus,
  Sparkles,
  Images,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import PastorSidebar from "@/components/PastorSidebar";
import { imageProblem } from "@/lib/files";
import { removeImages } from "@/lib/removeImages";

type GalleryItem = {
  id: string;
  title: string;
  event_name?: string | null;
  image_url: string;
  is_banner?: boolean | null;
  created_at: string;
};

const eventSuggestions = [
  "Children's Day Retreat",
  "Sunday Worship Service",
  "Youth Fellowship",
  "Church Dedication",
  "Special Prayer & Fasting",
];

export default function PastorGalleryPage() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [eventName, setEventName] = useState("");
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [momentFiles, setMomentFiles] = useState<File[]>([]);

  useEffect(() => {
    fetchGallery();
  }, []);

  async function fetchGallery() {
    setLoading(true);
    const { data, error } = await supabase
      .from("gallery")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setItems(data);
    }
    setLoading(false);
  }

  async function uploadSingleFile(file: File, folder: string) {
    const fileExt = file.name.split(".").pop() || "jpg";
    const safeName = `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${fileExt}`;
    const filePath = `gallery/${folder}/${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from("promises")
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      throw new Error(uploadError.message);
    }

    const { data: publicUrlData } = supabase.storage
      .from("promises")
      .getPublicUrl(filePath);

    return publicUrlData.publicUrl;
  }

  const handleMomentFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const picked = Array.from(e.target.files);
    setMomentFiles((prev) => [...prev, ...picked]);
    e.target.value = "";
  };

  const removeMomentFile = (index: number) => {
    setMomentFiles((prev) => prev.filter((_, i) => i !== index));
  };

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();

    const cleanEvent = eventName.trim();
    if (!cleanEvent) {
      alert("Please enter an Event Name (e.g. Children's Day Retreat).");
      return;
    }

    const hasCover = items.some(
      (item) => item.is_banner && item.event_name?.trim() === cleanEvent
    );
    if (!bannerFile && !hasCover) {
      alert("Please choose a Cover image. It is the only picture shown outside the album.");
      return;
    }
    if (!bannerFile && momentFiles.length === 0) {
      alert("Please select at least one Event photo.");
      return;
    }

    const problem = [bannerFile, ...momentFiles]
      .map((file) => file && imageProblem(file))
      .find(Boolean);
    if (problem) {
      alert(problem);
      return;
    }

    setUploading(true);

    const rowsToInsert: {
      event_name: string;
      title: string;
      image_url: string;
      is_banner: boolean;
    }[] = [];

    try {

      if (bannerFile) {
        const bannerUrl = await uploadSingleFile(bannerFile, "banners");
        rowsToInsert.push({
          event_name: cleanEvent,
          title: bannerTitle.trim() || `${cleanEvent} — Event Banner`,
          image_url: bannerUrl,
          is_banner: true,
        });
      }

      for (let i = 0; i < momentFiles.length; i++) {
        const file = momentFiles[i];
        const momentUrl = await uploadSingleFile(file, "moments");
        rowsToInsert.push({
          event_name: cleanEvent,
          title: `${cleanEvent} — Photo ${i + 1}`,
          image_url: momentUrl,
          is_banner: false,
        });
      }

      const { error: insertError } = await supabase
        .from("gallery")
        .insert(rowsToInsert);

      if (insertError) {
        throw new Error(insertError.message);
      }

      alert(
        `Published ${rowsToInsert.length} ${
          rowsToInsert.length === 1 ? "photo" : "photos"
        } under "${cleanEvent}"!`
      );
      setBannerTitle("");
      setBannerFile(null);
      setMomentFiles([]);
      fetchGallery();
    } catch (err) {
      // Nothing was published, so do not leave the uploaded files behind.
      await removeImages(rowsToInsert.map((row) => row.image_url));
      const message =
        err instanceof Error ? err.message : "Failed to upload photos.";
      alert("Error: " + message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this photo?")) return;

    const { data, error } = await supabase
      .from("gallery")
      .delete()
      .eq("id", id)
      .select("image_url");
    if (error || !data?.length) {
      alert("Error deleting: " + (error?.message ?? "nothing was deleted."));
      return;
    }

    const fileError = await removeImages(data.map((row) => row.image_url));
    if (fileError) {
      alert("Photo removed, but its file could not be deleted: " + fileError.message);
    }
    fetchGallery();
  }

  return (
    <PastorSidebar>
      <div className="mb-8">
        <h1 className="font-[var(--font-playfair)] text-3xl font-bold text-[#151512]">
          Manage Event Gallery Books
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Choose a cover image first, then the event photos. Visitors see only the cover; clicking it opens the album, and the photos turn like book pages.
        </p>
      </div>

      {/* UPLOAD FORM */}
      <div className="mb-10 rounded-2xl border border-[#d4af37]/30 bg-white p-6 md:p-8 shadow-sm">
        <h2 className="text-xl font-bold text-[#151512] mb-5">
          Add Event Banner &amp; Moment Photos
        </h2>

        <form onSubmit={handleUpload} className="space-y-6">
          <div>
            <label htmlFor="gallery-eventName" className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#151512]">
              Event Name
            </label>
            <input id="gallery-eventName"
              type="text"
              required
              list="event-name-options"
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              placeholder="e.g. Children's Day Retreat"
              className="w-full rounded-lg border border-black/15 bg-[#faf8f2] px-4 py-3 text-sm outline-none focus:border-[#d4af37] focus:bg-white transition"
            />
            <datalist id="event-name-options">
              {eventSuggestions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>

          {/* 1. EVENT BANNER */}
          <div className="rounded-xl border border-[#8b1e1e]/20 bg-[#faf8f2] p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8b1e1e]">
              <Sparkles size={15} />
              <span>1. Cover Image (shown on the website)</span>
            </div>

            <div>
              <label htmlFor="gallery-bannerTitle" className="mb-1.5 block text-xs font-semibold text-[#151512]">
                Cover Title (Optional)
              </label>
              <input id="gallery-bannerTitle"
                type="text"
                value={bannerTitle}
                onChange={(e) => setBannerTitle(e.target.value)}
                placeholder="e.g. Children's Day Retreat — Special Gathering"
                className="w-full rounded-lg border border-black/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#d4af37] transition"
              />
            </div>

            <label className="focus-within:ring-2 focus-within:ring-[#8b1e1e] flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#8b1e1e]/40 bg-white p-5 text-sm font-semibold text-[#151512] hover:bg-[#fffaf0] transition">
              <Upload size={19} className="text-[#8b1e1e]" />
              {bannerFile
                ? `Cover: ${bannerFile.name}`
                : "Choose Cover Photo"}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          {/* 2. EVENT RELATED MOMENT PHOTOS */}
          <div className="rounded-xl border border-[#d4af37]/40 bg-[#faf8f2] p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#85620f]">
                <Images size={15} />
                <span>2. Event Photos (inside the album)</span>
              </div>
              {momentFiles.length > 0 && (
                <span className="rounded-full bg-[#8b1e1e] px-2.5 py-0.5 text-[11px] font-bold text-white">
                  {momentFiles.length} selected
                </span>
              )}
            </div>

            <label className="focus-within:ring-2 focus-within:ring-[#8b1e1e] flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#d4af37] bg-white p-6 text-sm font-semibold text-[#151512] hover:bg-[#fffaf0] transition">
              <Upload size={20} className="text-[#85620f]" />
              <span>Select Multiple Event Moment Photos</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={handleMomentFilesChange}
              />
            </label>

            {momentFiles.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 pt-1">
                {momentFiles.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="relative rounded-lg border border-black/10 bg-white p-2 shadow-2xs"
                  >
                    <button
                      type="button"
                      onClick={() => removeMomentFile(idx)}
                      aria-label="Remove photo"
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white hover:bg-red-600"
                    >
                      <X size={13} />
                    </button>
                    <p className="text-[10px] font-bold text-[#8b1e1e]">
                      Page {idx + 2}
                    </p>
                    <p className="mt-0.5 truncate text-xs font-medium text-[#151512]">
                      {file.name}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#151512] py-3.5 font-semibold text-[#d4af37] transition hover:bg-[#8b1e1e] hover:text-white disabled:opacity-60 shadow-md"
          >
            {uploading ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                Uploading Event Banner &amp; Photos...
              </>
            ) : (
              <>
                <Plus size={18} />
                Publish Event Book to Gallery
              </>
            )}
          </button>
        </form>
      </div>

      {/* EXISTING ITEMS GRID */}
      <h2 className="text-xl font-bold text-[#151512] mb-4">
        Uploaded Event Photos
      </h2>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-[#8b1e1e]" size={30} />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-white p-12 text-center border border-black/5">
          <ImagePlus size={36} className="mx-auto text-[#d4af37]" />
          <p className="mt-3 text-sm text-gray-500">No photos added yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="overflow-hidden rounded-xl border border-black/10 bg-white p-4 shadow-sm flex flex-col justify-between"
            >
              <div>
                <img
                  src={item.image_url}
                  alt={item.title}
                  className="h-40 w-full object-cover rounded-lg"
                />
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {item.event_name && (
                    <span className="inline-block rounded-sm bg-[#8b1e1e]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#8b1e1e]">
                      {item.event_name}
                    </span>
                  )}
                  <span
                    className={`inline-block rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      item.is_banner
                        ? "bg-[#d4af37]/25 text-[#85620f]"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {item.is_banner ? "Cover" : "Moment Photo"}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-[#151512] truncate">
                  {item.title}
                </p>
              </div>

              <button
                onClick={() => handleDelete(item.id)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50/50 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
              >
                <Trash2 size={14} />
                Delete Photo
              </button>
            </div>
          ))}
        </div>
      )}
    </PastorSidebar>
  );
}