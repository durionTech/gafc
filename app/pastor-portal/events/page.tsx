"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import PastorSidebar from "@/components/PastorSidebar";
import {
  Plus,
  Pencil,
  Trash2,
  CalendarDays,
  Clock3,
  MapPin,
  Loader2,
  Repeat as RepeatIcon,
  X,
} from "lucide-react";
import {
  occursOn,
  repeatSummary,
  weekdayOf,
  WEEKDAYS,
  type Repeat,
  type Schedule,
} from "@/lib/recurrence";

type Event = Schedule & {
  id: string;
  title: string;
  time: string;
  location: string;
  created_at: string;
};

// What is saved for one event's schedule.
type Fields = {
  date: string;
  end_date: string | null;
  time: string;
  repeat: Repeat;
  repeat_until: string | null;
  skipped_dates: string[];
  weekdays: number[];
  month_day: number | null;
  day_times: Record<string, string>;
};

const FULL_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DEFAULT_LOCATION = "Grace Apostolic Faith Church";

const labelCls = "mb-2 block text-xs font-bold uppercase tracking-wider text-[#151512]";
const fieldCls =
  "w-full rounded-lg border border-black/15 bg-[#faf8f2] px-4 py-3 text-sm outline-none focus:border-[#d4af37] focus:bg-white";

const dayLabel = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function PastorEventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [location, setLocation] = useState(DEFAULT_LOCATION);
  const [repeat, setRepeat] = useState<Repeat>("none");
  // First day of a one-off event, or the day a repeating event starts from.
  const [date, setDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [time, setTime] = useState("");
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [sameTime, setSameTime] = useState(true);
  const [dayTimes, setDayTimes] = useState<Record<number, string>>({});
  const [monthDay, setMonthDay] = useState("");
  const [repeatUntil, setRepeatUntil] = useState("");
  const [skipped, setSkipped] = useState<string[]>([]);
  const [newSkip, setNewSkip] = useState("");

  useEffect(() => {
    fetchEvents();
  }, []);

  async function fetchEvents() {
    setLoading(true);

    const { data, error } = await supabase
      .from("events")
      .select("*")
      .order("date", { ascending: true });

    if (error) {
      console.error(error);
    } else {
      setEvents(data || []);
    }

    setLoading(false);
  }

  function changeRepeat(next: Repeat) {
    setRepeat(next);
    if (next === "none") return;

    const start = date || todayISO();
    setDate(start);
    if (next === "weekly" && weekdays.length === 0) setWeekdays([weekdayOf(start)]);
    if (next === "monthly" && !monthDay) setMonthDay(String(Number(start.slice(8))));
  }

  function toggleWeekday(day: number) {
    setWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  }

  // What gets saved: only the fields that belong to the chosen repeat are kept.
  function buildSchedule(): Fields {
    const trimmed = time.trim();

    if (repeat === "none") {
      return {
        date,
        end_date: endDate || null,
        time: trimmed,
        repeat,
        repeat_until: null,
        skipped_dates: [],
        weekdays: [],
        month_day: null,
        day_times: {},
      };
    }

    const common = { date, end_date: null, repeat, repeat_until: repeatUntil || null, skipped_dates: skipped };

    if (repeat === "weekly") {
      const times = Object.fromEntries(weekdays.map((d) => [String(d), (dayTimes[d] ?? "").trim()]));
      return {
        ...common,
        weekdays,
        month_day: null,
        day_times: sameTime ? {} : times,
        // The summary is what shows wherever a single time is expected.
        time: sameTime ? trimmed : weekdays.map((d) => `${WEEKDAYS[d]} ${times[String(d)]}`).join(" · "),
      };
    }

    return { ...common, time: trimmed, weekdays: [], month_day: Number(monthDay), day_times: {} };
  }

  // The first thing wrong with the form, in plain words, or null.
  function problem() {
    if (!title.trim() || !date || !location.trim()) {
      return "Please fill in the event name, date and location.";
    }
    if (repeat === "none") {
      if (endDate && endDate < date) return "The end date must not be before the start date.";
      return time.trim() ? null : "Please enter the time.";
    }
    if (repeatUntil && repeatUntil < date) return "\"Repeat until\" must not be before the start date.";
    if (repeat === "weekly") {
      if (weekdays.length === 0) return "Choose at least one day of the week.";
      if (sameTime) return time.trim() ? null : "Please enter the time.";
      return weekdays.every((d) => (dayTimes[d] ?? "").trim()) ? null : "Please enter a time for every chosen day.";
    }
    const n = Number(monthDay);
    if (!Number.isInteger(n) || n < 1 || n > 31) return "Enter a day of the month from 1 to 31.";
    return time.trim() ? null : "Please enter the time.";
  }

  function addSkippedDate() {
    if (!newSkip) return;
    if (!skipped.includes(newSkip)) {
      if (!occursOn({ ...buildSchedule(), skipped_dates: [] }, newSkip)) {
        alert("That date is not one of this event's repeats.");
        return;
      }
      setSkipped((prev) => [...prev, newSkip].sort());
    }
    setNewSkip("");
  }

  function resetFields() {
    setTitle("");
    setLocation(DEFAULT_LOCATION);
    setRepeat("none");
    setDate("");
    setEndDate("");
    setTime("");
    setWeekdays([]);
    setSameTime(true);
    setDayTimes({});
    setMonthDay("");
    setRepeatUntil("");
    setSkipped([]);
    setNewSkip("");
  }

  function resetForm() {
    resetFields();
    setEditingId(null);
    setShowForm(false);
  }

  function openAddForm() {
    resetFields();
    setEditingId(null);
    setShowForm(true);
  }

  function openEditForm(event: Event) {
    const own = Object.entries(event.day_times ?? {});

    setEditingId(event.id);
    setTitle(event.title);
    setLocation(event.location);
    setRepeat(event.repeat ?? "none");
    setDate(event.date);
    setEndDate(event.end_date ?? "");
    setWeekdays(
      event.weekdays?.length ? event.weekdays : event.repeat === "weekly" ? [weekdayOf(event.date)] : []
    );
    setSameTime(own.length === 0);
    setDayTimes(Object.fromEntries(own.map(([day, text]) => [Number(day), text])));
    // With a time per day, the saved time is only a summary of them.
    setTime(own.length === 0 ? event.time : "");
    setMonthDay(event.repeat === "monthly" ? String(event.month_day ?? Number(event.date.slice(8))) : "");
    setRepeatUntil(event.repeat_until ?? "");
    setSkipped(event.skipped_dates ?? []);
    setNewSkip("");
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const message = problem();
    if (message) {
      alert(message);
      return;
    }

    const payload = { title: title.trim(), location: location.trim(), ...buildSchedule() };

    setSaving(true);

    if (editingId) {
      const { error } = await supabase
        .from("events")
        .update(payload)
        .eq("id", editingId);

      if (error) {
        alert(error.message);
      } else {
        alert("Event updated successfully!");
        resetForm();
        fetchEvents();
      }
    } else {
      const { error } = await supabase
        .from("events")
        .insert(payload);

      if (error) {
        alert(error.message);
      } else {
        alert("Event added successfully!");
        resetForm();
        fetchEvents();
      }
    }

    setSaving(false);
  }

  async function deleteEvent(id: string) {
    const confirmDelete = confirm(
      "Are you sure you want to delete this event?"
    );

    if (!confirmDelete) return;

    const { error } = await supabase
      .from("events")
      .delete()
      .eq("id", id);

    if (error) {
      alert(error.message);
    } else {
      fetchEvents();
    }
  }

  return (
    <PastorSidebar>
      {/* TOP HEADER & ADD BUTTON */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[var(--font-playfair)] text-3xl font-bold text-[#151512]">
            Church Events
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Add, edit, or remove events from the public calendar.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="flex items-center justify-center gap-2 rounded-lg bg-[#8b1e1e] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#6e1818]"
        >
          <Plus size={18} />
          Add Event
        </button>
      </div>

      {/* FORM */}
      {showForm && (
        <div className="mb-10 rounded-2xl border border-[#d4af37]/30 bg-white p-6 shadow-lg">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#8b1e1e]">
                {editingId ? "Edit Event" : "New Event"}
              </p>

              <h3 className="mt-1 font-[var(--font-playfair)] text-2xl font-bold text-[#151512]">
                {editingId ? "Update Church Event" : "Add Church Event"}
              </h3>
            </div>

            <button
              onClick={resetForm}
              className="text-sm text-gray-500 hover:text-[#8b1e1e]"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid gap-5 md:grid-cols-2">
            {/* TITLE */}
            <div className="md:col-span-2">
              <label htmlFor="events-title" className={labelCls}>
                Event Name
              </label>

              <input id="events-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Holy Communion"
                required
                className={fieldCls}
              />
            </div>

            {/* REPEAT: the questions below depend on this */}
            <div className="md:col-span-2">
              <label htmlFor="events-repeat" className={labelCls}>
                Repeats
              </label>

              <select id="events-repeat"
                value={repeat}
                onChange={(e) => changeRepeat(e.target.value as Repeat)}
                className={fieldCls}
              >
                <option value="none">Does not repeat</option>
                <option value="weekly">Every week</option>
                <option value="monthly">Every month</option>
              </select>
            </div>

            {/* DOES NOT REPEAT: start, end, time */}
            {repeat === "none" && (
              <>
                <div>
                  <label htmlFor="events-date" className={labelCls}>
                    Start date
                  </label>

                  <input id="events-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className={fieldCls}
                  />
                </div>

                <div>
                  <label htmlFor="events-end" className={labelCls}>
                    End date (optional)
                  </label>

                  <input id="events-end"
                    type="date"
                    value={endDate}
                    min={date}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={fieldCls}
                  />
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="events-time" className={labelCls}>
                    Time
                  </label>

                  <input id="events-time"
                    type="text"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    placeholder="9:30 AM – 11:30 AM"
                    required
                    className={fieldCls}
                  />
                </div>
              </>
            )}

            {/* EVERY WEEK: days, then time */}
            {repeat === "weekly" && (
              <>
                <fieldset className="md:col-span-2">
                  <legend className={labelCls}>Days of the week</legend>

                  <div className="flex flex-wrap gap-2">
                    {WEEKDAYS.map((short, day) => (
                      <button
                        key={short}
                        type="button"
                        onClick={() => toggleWeekday(day)}
                        aria-pressed={weekdays.includes(day)}
                        aria-label={FULL_DAYS[day]}
                        className={`h-11 min-w-14 rounded-lg border px-3 text-sm font-semibold transition ${
                          weekdays.includes(day)
                            ? "border-[#8b1e1e] bg-[#8b1e1e] text-white"
                            : "border-black/15 bg-[#faf8f2] text-[#151512] hover:border-[#d4af37]"
                        }`}
                      >
                        {short}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="md:col-span-2">
                  <legend className={labelCls}>Time</legend>

                  <div className="mb-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#151512]">
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="events-time-mode"
                        checked={sameTime}
                        onChange={() => setSameTime(true)}
                      />
                      Same time on all days
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="events-time-mode"
                        checked={!sameTime}
                        onChange={() => setSameTime(false)}
                      />
                      Different time on each day
                    </label>
                  </div>

                  {sameTime ? (
                    <input id="events-time"
                      aria-label="Time"
                      type="text"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      placeholder="9:30 AM – 11:30 AM"
                      required
                      className={fieldCls}
                    />
                  ) : weekdays.length === 0 ? (
                    <p className="text-sm text-gray-500">Choose the days above first.</p>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {weekdays.map((day) => (
                        <div key={day}>
                          <label htmlFor={`events-time-${day}`} className="mb-1 block text-xs font-semibold text-gray-600">
                            {FULL_DAYS[day]}
                          </label>
                          <input id={`events-time-${day}`}
                            type="text"
                            value={dayTimes[day] ?? ""}
                            onChange={(e) => setDayTimes((prev) => ({ ...prev, [day]: e.target.value }))}
                            placeholder="9:30 AM – 11:30 AM"
                            required
                            className={fieldCls}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </fieldset>
              </>
            )}

            {/* EVERY MONTH: day of the month, then time */}
            {repeat === "monthly" && (
              <>
                <div>
                  <label htmlFor="events-monthday" className={labelCls}>
                    Day of the month
                  </label>

                  <input id="events-monthday"
                    type="number"
                    min={1}
                    max={31}
                    value={monthDay}
                    onChange={(e) => setMonthDay(e.target.value)}
                    placeholder="1 to 31"
                    required
                    className={fieldCls}
                  />
                </div>

                <div>
                  <label htmlFor="events-time" className={labelCls}>
                    Time
                  </label>

                  <input id="events-time"
                    type="text"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    placeholder="9:30 AM – 11:30 AM"
                    required
                    className={fieldCls}
                  />
                </div>
              </>
            )}

            {/* ALL REPEATS: when it begins and ends, and cancelled dates */}
            {repeat !== "none" && (
              <>
                <div>
                  <label htmlFor="events-date" className={labelCls}>
                    Starts from
                  </label>

                  <input id="events-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className={fieldCls}
                  />
                </div>

                <div>
                  <label htmlFor="events-until" className={labelCls}>
                    Repeat until (optional)
                  </label>

                  <input id="events-until"
                    type="date"
                    value={repeatUntil}
                    min={date}
                    onChange={(e) => setRepeatUntil(e.target.value)}
                    className={fieldCls}
                  />
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="events-skip" className={labelCls}>
                    Cancelled dates (optional)
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    <input id="events-skip"
                      type="date"
                      value={newSkip}
                      onChange={(e) => setNewSkip(e.target.value)}
                      className="rounded-lg border border-black/15 bg-[#faf8f2] px-4 py-2.5 text-sm outline-none focus:border-[#d4af37] focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={addSkippedDate}
                      className="rounded-lg border border-[#8b1e1e] px-4 py-2.5 text-sm font-semibold text-[#8b1e1e] transition hover:bg-[#8b1e1e] hover:text-white"
                    >
                      Cancel this date
                    </button>
                  </div>

                  {skipped.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {skipped.map((day) => (
                        <li
                          key={day}
                          className="inline-flex items-center gap-1 rounded-full bg-[#fff4d6] py-1 pl-3 pr-1.5 text-xs font-semibold text-[#8b1e1e]"
                        >
                          {dayLabel(day)}
                          <button
                            type="button"
                            aria-label={`Restore ${dayLabel(day)}`}
                            onClick={() => setSkipped((prev) => prev.filter((d) => d !== day))}
                            className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-[#8b1e1e] hover:text-white"
                          >
                            <X size={12} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}

            {/* LOCATION */}
            <div className="md:col-span-2">
              <label htmlFor="events-location" className={labelCls}>
                Location
              </label>

              <input id="events-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
                className={fieldCls}
              />
            </div>

            {/* BUTTON */}
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#8b1e1e] py-3 text-sm font-bold text-white transition hover:bg-[#6e1818] disabled:opacity-50"
              >
                {saving && (
                  <Loader2 size={18} className="animate-spin" />
                )}

                {editingId ? "Update Event" : "Publish Event"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EVENT LIST */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 size={28} className="animate-spin text-[#8b1e1e]" />
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <CalendarDays size={40} className="mx-auto text-[#d4af37]" />

            <h3 className="mt-4 font-[var(--font-playfair)] text-xl font-bold">
              No Events Yet
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Click &quot;Add Event&quot; to create your first church event.
            </p>
          </div>
        ) : (
          events.map((event) => (
            <div
              key={event.id}
              className="rounded-xl border border-black/5 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                <div className="flex gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#fff4d6]">
                    <CalendarDays size={22} className="text-[#8b1e1e]" />
                  </div>

                  <div>
                    <h3 className="font-[var(--font-playfair)] text-xl font-bold text-[#151512]">
                      {event.title}
                    </h3>

                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-500">
                      <span className="flex items-center gap-2">
                        <CalendarDays size={15} />
                        {event.repeat !== "none" && "From "}
                        {dayLabel(event.date)}
                        {event.end_date ? ` – ${dayLabel(event.end_date)}` : ""}
                      </span>

                      <span className="flex items-center gap-2">
                        <Clock3 size={15} />
                        {event.time}
                      </span>

                      {event.repeat && event.repeat !== "none" && (
                        <span className="flex items-center gap-2 font-semibold text-[#8b1e1e]">
                          <RepeatIcon size={15} />
                          {repeatSummary(event)}
                          {event.repeat_until ? ` until ${dayLabel(event.repeat_until)}` : ""}
                        </span>
                      )}

                      <span className="flex items-center gap-2">
                        <MapPin size={15} />
                        {event.location}
                      </span>
                    </div>
                  </div>
                </div>

                {/* ACTIONS */}
                <div className="flex gap-2">
                  <button
                    onClick={() => openEditForm(event)}
                    className="flex items-center gap-2 rounded-lg border border-black/10 px-4 py-2 text-sm font-medium text-[#151512] transition hover:border-[#d4af37] hover:bg-[#fffaf0]"
                  >
                    <Pencil size={15} />
                    Edit
                  </button>

                  <button
                    onClick={() => deleteEvent(event.id)}
                    className="flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </PastorSidebar>
  );
}
