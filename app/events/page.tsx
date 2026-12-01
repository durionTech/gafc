"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import TopBar from "@/components/TopBar";
import { occursOn, timeOn, type Repeat } from "@/lib/recurrence";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CalendarDays,
  Clock3,
  MapPin,
  Loader2,
} from "lucide-react";

type ChurchEvent = {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  repeat: Repeat;
  repeat_until: string | null;
  skipped_dates: string[];
  end_date: string | null;
  weekdays: number[];
  month_day: number | null;
  day_times: Record<string, string>;
};

const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const shortMonths = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export default function EventsPage() {
  const today = new Date();

  // Current calendar month
  const [currentMonth, setCurrentMonth] = useState(
    today.getMonth()
  );

  const [currentYear, setCurrentYear] = useState(
    today.getFullYear()
  );

  // Events from Supabase
  const [churchEvents, setChurchEvents] = useState<ChurchEvent[]>(
    []
  );

  const [loadingEvents, setLoadingEvents] = useState(true);

  // Selected date
  const [selectedDate, setSelectedDate] = useState<string | null>(
    null
  );

  // --------------------------------------------------
  // FETCH EVENTS FROM SUPABASE
  // --------------------------------------------------

  async function fetchEvents() {
    const { data, error } = await supabase
      .from("events")
      .select(
        "id, title, date, time, location, repeat, repeat_until, skipped_dates, end_date, weekdays, month_day, day_times"
      )
      .order("date", { ascending: true });

    if (error) {
      console.error("Error fetching events:", error);
      setChurchEvents([]);
    } else {
      setChurchEvents(data || []);
    }

    setLoadingEvents(false);
  }

  // --------------------------------------------------
  // MONTH DETAILS
  // --------------------------------------------------

  const daysInMonth = new Date(
    currentYear,
    currentMonth + 1,
    0
  ).getDate();

  const firstDay = new Date(
    currentYear,
    currentMonth,
    1
  ).getDay();

  // --------------------------------------------------
  // CREATE CALENDAR DAYS
  // --------------------------------------------------

  const calendarDays = useMemo(() => {
    const days: {
      day: number;
      currentMonth: boolean;
    }[] = [];

    const previousMonthDays = new Date(
      currentYear,
      currentMonth,
      0
    ).getDate();

    // Previous month's dates
    for (let i = firstDay - 1; i >= 0; i--) {
      days.push({
        day: previousMonthDays - i,
        currentMonth: false,
      });
    }

    // Current month's dates
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({
        day: i,
        currentMonth: true,
      });
    }

    // Next month's dates
    let nextDay = 1;

    while (days.length < 42) {
      days.push({
        day: nextDay++,
        currentMonth: false,
      });
    }

    return days;
  }, [
    currentMonth,
    currentYear,
    daysInMonth,
    firstDay,
  ]);

  // --------------------------------------------------
  // DATE STRING
  // --------------------------------------------------

  function getDateString(day: number) {
    return `${currentYear}-${String(
      currentMonth + 1
    ).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  // --------------------------------------------------
  // FIND EVENT FOR DATE
  // --------------------------------------------------

  function eventsOn(date: string) {
    return churchEvents.filter((event) => occursOn(event, date));
  }

  // --------------------------------------------------
  // PREVIOUS MONTH
  // --------------------------------------------------

  function previousMonth() {
    setSelectedDate(null);

    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((year) => year - 1);
    } else {
      setCurrentMonth((month) => month - 1);
    }
  }

  // --------------------------------------------------
  // NEXT MONTH
  // --------------------------------------------------

  function nextMonth() {
    setSelectedDate(null);

    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((year) => year + 1);
    } else {
      setCurrentMonth((month) => month + 1);
    }
  }

  // --------------------------------------------------
  // TODAY
  // --------------------------------------------------

  function goToday() {
    setCurrentMonth(today.getMonth());
    setCurrentYear(today.getFullYear());

    setSelectedDate(
      `${today.getFullYear()}-${String(
        today.getMonth() + 1
      ).padStart(2, "0")}-${String(
        today.getDate()
      ).padStart(2, "0")}`
    );
  }

  // --------------------------------------------------
  // SELECTED EVENT
  // --------------------------------------------------

  const selectedEvents = selectedDate ? eventsOn(selectedDate) : [];

  useEffect(() => {
    // State is only set after the request returns.
    (async () => {
      await fetchEvents();
    })();
  }, []);

  return (
    <main className="min-h-screen bg-[#faf8f2]">

      {/* TOP BAR */}
      <TopBar />

      {/* NAVBAR */}
      <Navbar />

      {/* ============================================
          PAGE HEADER
      ============================================ */}

      <section className="bg-[#151512] px-5 py-12 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#d4af37]">
          Grace Apostolic Faith Church
        </p>

        <h1 className="mt-2 font-[var(--font-playfair)] text-4xl font-bold text-white md:text-5xl">
          Church Events
        </h1>

        <p className="mt-3 text-sm text-white/70">
          Worship • Prayer • Fellowship
        </p>
      </section>

      {/* ============================================
          CALENDAR SECTION
      ============================================ */}

      <section className="px-4 py-12 md:px-6">
        <div className="mx-auto max-w-[850px]">

          {/* ========================================
              CALENDAR HEADER
          ======================================== */}

          <div className="rounded-t-2xl border border-black/10 bg-white px-4 py-5 md:px-6">

            {/* TITLE */}
            <div className="mb-5 flex items-center justify-between">

              <div>
                <p className="text-xs font-medium text-gray-500">
                  Church Calendar
                </p>

                <h2 className="font-[var(--font-playfair)] text-2xl font-bold text-[#151512]">
                  {monthNames[currentMonth]} {currentYear}
                </h2>
              </div>

              <CalendarDays
                size={26}
                className="text-[#8b1e1e]"
              />

            </div>

            {/* ======================================
                CONTROLS
            ====================================== */}

            <div className="flex flex-wrap items-center gap-2">

              {/* PREVIOUS */}
              <button
                onClick={previousMonth}
                aria-label="Previous month"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-black/10 bg-white transition hover:border-[#d4af37] hover:bg-[#fff8e1]"
              >
                <ChevronLeft size={18} />
              </button>

              {/* MONTH DROPDOWN */}
              <div className="relative">

                <select
                  aria-label="Month"
                  value={currentMonth}
                  onChange={(e) => {
                    setCurrentMonth(Number(e.target.value));
                    setSelectedDate(null);
                  }}
                  className="h-10 appearance-none rounded-lg border border-black/10 bg-white py-2 pl-4 pr-9 text-sm font-medium outline-none focus:border-[#d4af37]"
                >
                  {shortMonths.map((month, index) => (
                    <option
                      key={month}
                      value={index}
                    >
                      {month}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-3 top-3"
                />

              </div>

              {/* YEAR DROPDOWN */}
              <div className="relative">

                <select
                  aria-label="Year"
                  value={currentYear}
                  onChange={(e) => {
                    setCurrentYear(Number(e.target.value));
                    setSelectedDate(null);
                  }}
                  className="h-10 appearance-none rounded-lg border border-black/10 bg-white py-2 pl-4 pr-9 text-sm font-medium outline-none focus:border-[#d4af37]"
                >
                  {Array.from(
                    { length: 11 },
                    (_, i) => 2024 + i
                  ).map((year) => (
                    <option
                      key={year}
                      value={year}
                    >
                      {year}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-3 top-3"
                />

              </div>

              {/* EVENT TYPE */}
              <div className="relative">

                <select
                  aria-label="Event type"
                  defaultValue="church"
                  className="h-10 appearance-none rounded-lg border border-black/10 bg-white py-2 pl-4 pr-9 text-sm font-medium outline-none"
                >
                  <option value="church">
                    Church Events
                  </option>
                </select>

                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-3 top-3"
                />

              </div>

              {/* NEXT */}
              <button
                onClick={nextMonth}
                aria-label="Next month"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-black/10 bg-white transition hover:border-[#d4af37] hover:bg-[#fff8e1]"
              >
                <ChevronRight size={18} />
              </button>

              {/* TODAY */}
              <button
                onClick={goToday}
                className="ml-auto h-10 rounded-lg border border-black/10 bg-white px-4 text-sm font-medium transition hover:border-[#d4af37] hover:bg-[#fff8e1]"
              >
                Today
              </button>

            </div>
          </div>

          {/* ========================================
              CALENDAR
          ======================================== */}

          <div className="overflow-hidden rounded-b-2xl border-x border-b border-black/10 bg-white shadow-sm">

            {/* WEEK DAYS */}

            <div className="grid grid-cols-7 border-b border-black/10 bg-[#151512]">

              {[
                "SUN",
                "MON",
                "TUE",
                "WED",
                "THU",
                "FRI",
                "SAT",
              ].map((day) => (
                <div
                  key={day}
                  className="py-3 text-center text-[11px] font-bold tracking-wider text-[#d4af37]"
                >
                  {day}
                </div>
              ))}

            </div>

            {/* LOADING */}

            {loadingEvents ? (
              <div className="flex min-h-[300px] items-center justify-center">

                <div className="flex items-center gap-2 text-sm text-gray-500">

                  <Loader2
                    size={20}
                    className="animate-spin text-[#8b1e1e]"
                  />

                  Loading church events...

                </div>

              </div>
            ) : (

              /* ====================================
                 CALENDAR DATES
              ==================================== */

              <div className="grid grid-cols-7">

                {calendarDays.map((item, index) => {

                  const dateString = item.currentMonth
                    ? getDateString(item.day)
                    : "";

                  const dayEvents = item.currentMonth
                    ? eventsOn(dateString)
                    : [];
                  const event = dayEvents[0];

                  const isSelected =
                    selectedDate === dateString;

                  const isToday =
                    item.currentMonth &&
                    item.day === today.getDate() &&
                    currentMonth === today.getMonth() &&
                    currentYear === today.getFullYear();

                  return (
                    <button
                      key={index}
                      aria-label={
                        dayEvents.length
                          ? `${dateString}: ${dayEvents.map((e) => `${e.title}, ${timeOn(e, dateString)}`).join("; ")}`
                          : dateString
                      }
                      aria-pressed={Boolean(isSelected)}
                      disabled={!item.currentMonth}
                      onClick={() => {

                        if (item.currentMonth) {
                          setSelectedDate(dateString);
                        }

                      }}
                      className={`relative min-h-[72px] border-b border-r border-black/5 p-2 text-left transition md:min-h-[88px] ${
                        !item.currentMonth
                          ? "bg-[#fafafa] text-gray-300"
                          : event
                          ? "bg-[#fffaf0] hover:bg-[#fff4d6]"
                          : "bg-white hover:bg-[#faf8f2]"
                      } ${
                        isSelected
                          ? "ring-2 ring-inset ring-[#8b1e1e]"
                          : ""
                      }`}
                    >

                      {/* DATE NUMBER */}

                      <div
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold ${
                          isToday
                            ? "bg-[#8b1e1e] text-white"
                            : event
                            ? "bg-[#d4af37] text-[#151512]"
                            : item.currentMonth
                            ? "text-[#151512]"
                            : "text-gray-300"
                        }`}
                      >
                        {item.day}
                      </div>

                      {/* EVENT DOT */}

                      {event && (
                        <span className="absolute right-2 top-3 h-2.5 w-2.5 rounded-full bg-[#d4af37]" />
                      )}

                      {/* DESKTOP EVENT */}

                      {event && (
                        <div className="mt-2 hidden md:block">

                          <p className="line-clamp-2 text-[10px] font-bold leading-3 text-[#8b1e1e]">
                            {event.title}
                          </p>

                          <p className="mt-1 text-[9px] text-gray-500">
                            {timeOn(event, dateString)}
                          </p>

                          {dayEvents.length > 1 && (
                            <p className="mt-0.5 text-[9px] font-semibold text-[#8b1e1e]">
                              +{dayEvents.length - 1} more
                            </p>
                          )}

                        </div>
                      )}

                      {/* MOBILE EVENT */}

                      {event && (
                        <div className="mt-1 md:hidden">

                          <p className="truncate text-[8px] font-bold text-[#8b1e1e]">
                            {event.title}
                          </p>

                        </div>
                      )}

                    </button>
                  );
                })}

              </div>
            )}

          </div>

          {/* ========================================
              SELECTED EVENT DETAILS
          ======================================== */}

          {selectedEvents.map((selectedEvent) => (
            <div key={selectedEvent.id} className="mt-5 rounded-xl border border-[#d4af37]/40 bg-white p-5 shadow-sm">

              <div className="flex items-start gap-4">

                {/* ICON */}

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#fff3c4]">

                  <CalendarDays
                    size={22}
                    className="text-[#8b1e1e]"
                  />

                </div>

                {/* DETAILS */}

                <div>

                  <p className="text-xs font-semibold uppercase tracking-wider text-[#8b1e1e]">
                    Church Event
                  </p>

                  <h3 className="mt-1 font-[var(--font-playfair)] text-xl font-bold text-[#151512]">
                    {selectedEvent.title}
                  </h3>

                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-500">

                    <span className="flex items-center gap-2">
                      <Clock3 size={15} />
                      {timeOn(selectedEvent, selectedDate ?? "")}
                    </span>

                    <span className="flex items-center gap-2">
                      <MapPin size={15} />
                      {selectedEvent.location}
                    </span>

                  </div>

                </div>

              </div>

            </div>
          ))}

          {/* ========================================
              LEGEND
          ======================================== */}

          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-gray-500">

            <span className="h-2.5 w-2.5 rounded-full bg-[#d4af37]" />

            Church Event

          </div>

        </div>
      </section>

      {/* FOOTER */}

      <Footer />

    </main>
  );
}