export type Repeat = "none" | "weekly" | "monthly";

export type Schedule = {
  date: string; // first day, YYYY-MM-DD
  end_date?: string | null; // last day of a one-off, multi-day event
  repeat: Repeat;
  repeat_until?: string | null; // last possible day of a repeating event
  skipped_dates?: string[] | null; // cancelled days
  weekdays?: number[] | null; // weekly: 0 = Sunday ... 6 = Saturday
  month_day?: number | null; // monthly: day of the month
  day_times?: Record<string, string> | null; // weekly: time per weekday, when they differ
};

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// UTC, so a time zone or daylight saving change can never shift a date.
export const weekdayOf = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();

/** Whether the event takes place on `iso` (YYYY-MM-DD). */
export function occursOn(event: Schedule, iso: string) {
  if (event.skipped_dates?.includes(iso)) return false;
  if (iso < event.date) return false;
  if (event.repeat_until && iso > event.repeat_until) return false;

  switch (event.repeat) {
    case "weekly": {
      // Rows saved without weekdays repeat on the weekday of their first day.
      const days = event.weekdays?.length ? event.weekdays : [weekdayOf(event.date)];
      return days.includes(weekdayOf(iso));
    }
    case "monthly":
      // shortcut: a month without this day (e.g. the 31st) gets no event; use weekly or add it by hand.
      return Number(iso.slice(8)) === (event.month_day ?? Number(event.date.slice(8)));
    default:
      return iso <= (event.end_date ?? event.date);
  }
}

/** The time to show on `iso`: the weekday's own time if it has one, else the event's time. */
export function timeOn(event: Pick<Schedule, "repeat" | "day_times"> & { time: string }, iso: string) {
  const own = event.repeat === "weekly" ? event.day_times?.[String(weekdayOf(iso))] : undefined;
  return own || event.time;
}

/** A short plain description of how the event repeats; empty for one-off events. */
export function repeatSummary(event: Schedule) {
  if (event.repeat === "weekly") {
    const days = event.weekdays?.length ? event.weekdays : [weekdayOf(event.date)];
    return `Every ${[...days].sort((a, b) => a - b).map((d) => WEEKDAYS[d]).join(", ")}`;
  }
  if (event.repeat === "monthly") {
    return `Monthly on day ${event.month_day ?? Number(event.date.slice(8))}`;
  }
  return "";
}
