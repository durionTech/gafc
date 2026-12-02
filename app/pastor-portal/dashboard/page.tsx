"use client";

import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Heart,
  BookOpen,
  MessageSquareHeart,
  ChevronRight,
} from "lucide-react";
import PastorSidebar from "@/components/PastorSidebar";

export default function PastorDashboard() {
  const router = useRouter();

  return (
    <PastorSidebar>
      {/* WELCOME BANNER */}
      <div className="rounded-2xl bg-gradient-to-r from-[#151512] to-[#2a2721] p-6 md:p-8 text-white shadow-lg border border-[#d4af37]/30 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-[#d4af37]/20 border border-[#d4af37]/40 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#d4af37]">
            Pastor Overview
          </span>
          <h3 className="mt-2 font-[var(--font-playfair)] text-2xl md:text-3xl font-bold">
            Welcome, Pastor
          </h3>
          <p className="mt-1 text-xs md:text-sm text-white/70">
            Select a module below or use the navigation sidebar to update church media, events, and prayer requests.
          </p>
        </div>
      </div>

      {/* MANAGEMENT CARDS GRID */}
      <div className="grid gap-6 sm:grid-cols-2">
        {/* 1. CHURCH EVENTS */}
        <button
          onClick={() => router.push("/pastor-portal/events")}
          className="group rounded-2xl border border-[#d4af37]/30 bg-white p-6 text-left shadow-xs transition hover:-translate-y-1 hover:shadow-xl flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#151512] text-[#d4af37] shadow-sm">
                <CalendarDays size={24} />
              </div>
              <ChevronRight
                size={20}
                className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-[#8b1e1e]"
              />
            </div>

            <h3 className="mt-5 text-lg font-bold text-[#151512]">
              Church Events
            </h3>

            <p className="mt-2 text-xs leading-5 text-gray-600">
              Add, edit and delete church events on the public calendar.
            </p>
          </div>

          <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#8b1e1e]">
            Manage Events →
          </span>
        </button>

        {/* 2. MONTHLY PROMISE */}
        <button
          onClick={() => router.push("/pastor-portal/monthly-promise")}
          className="group rounded-2xl border border-[#d4af37]/30 bg-white p-6 text-left shadow-xs transition hover:-translate-y-1 hover:shadow-xl flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#151512] text-[#d4af37] shadow-sm">
                <Heart size={24} />
              </div>
              <ChevronRight
                size={20}
                className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-[#8b1e1e]"
              />
            </div>

            <h3 className="mt-5 text-lg font-bold text-[#151512]">
              Monthly Promise
            </h3>

            <p className="mt-2 text-xs leading-5 text-gray-600">
              Upload monthly promise and daily promise images.
            </p>
          </div>

          <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#8b1e1e]">
            Manage Promise →
          </span>
        </button>

        {/* 3. PRAYER REQUESTS */}
        <button
          onClick={() => router.push("/pastor-portal/prayer-requests")}
          className="group rounded-2xl border border-[#d4af37]/30 bg-white p-6 text-left shadow-xs transition hover:-translate-y-1 hover:shadow-xl flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#151512] text-[#d4af37] shadow-sm">
                <MessageSquareHeart size={24} />
              </div>
              <ChevronRight
                size={20}
                className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-[#8b1e1e]"
              />
            </div>

            <h3 className="mt-5 text-lg font-bold text-[#151512]">
              Prayer Requests
            </h3>

            <p className="mt-2 text-xs leading-5 text-gray-600">
              View and manage prayer requests submitted by visitors.
            </p>
          </div>

          <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#8b1e1e]">
            View Requests →
          </span>
        </button>

        {/* 4. DAILY BIBLE VERSE */}
        <button
          onClick={() => router.push("/pastor-portal/daily-verse")}
          className="group rounded-2xl border border-[#d4af37]/30 bg-white p-6 text-left shadow-xs transition hover:-translate-y-1 hover:shadow-xl flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#151512] text-[#d4af37] shadow-sm">
                <BookOpen size={24} />
              </div>
              <ChevronRight
                size={20}
                className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-[#8b1e1e]"
              />
            </div>

            <h3 className="mt-5 text-lg font-bold text-[#151512]">
              Daily Bible Verse
            </h3>

            <p className="mt-2 text-xs leading-5 text-gray-600">
              Add or update the verse displayed on the homepage.
            </p>
          </div>

          <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#8b1e1e]">
            Manage Verse →
          </span>
        </button>
      </div>
    </PastorSidebar>
  );
}
