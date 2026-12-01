// Run: node --test lib/recurrence.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { occursOn, repeatSummary, timeOn } from "./recurrence.ts";

const sunday = { date: "2026-10-04", repeat: "weekly" }; // a Sunday

test("one-off events stay on their own date", () => {
  const once = { date: "2026-10-11", repeat: "none" };
  assert.equal(occursOn(once, "2026-10-11"), true);
  assert.equal(occursOn(once, "2026-10-18"), false);
});

test("weekly events fall on the same weekday, not before the start", () => {
  assert.equal(occursOn(sunday, "2026-10-04"), true);
  assert.equal(occursOn(sunday, "2026-10-11"), true);
  assert.equal(occursOn(sunday, "2027-03-28"), true); // across a daylight saving change
  assert.equal(occursOn(sunday, "2026-10-05"), false);
  assert.equal(occursOn(sunday, "2026-09-27"), false); // Sunday, but before the start
});

test("weekly events stop after the end date", () => {
  const ending = { ...sunday, repeat_until: "2026-10-18" };
  assert.equal(occursOn(ending, "2026-10-18"), true);
  assert.equal(occursOn(ending, "2026-10-25"), false);
});

test("skipped dates are cancelled, others are not", () => {
  const skipping = { ...sunday, skipped_dates: ["2026-10-11"] };
  assert.equal(occursOn(skipping, "2026-10-11"), false);
  assert.equal(occursOn(skipping, "2026-10-18"), true);
});

test("monthly events use the same day of the month", () => {
  const first = { date: "2026-10-01", repeat: "monthly" };
  assert.equal(occursOn(first, "2026-11-01"), true);
  assert.equal(occursOn(first, "2026-12-01"), true);
  assert.equal(occursOn(first, "2026-11-02"), false);
  assert.equal(occursOn(first, "2026-09-01"), false);
  const last = { date: "2026-01-31", repeat: "monthly" };
  assert.equal(occursOn(last, "2026-03-31"), true);
  assert.equal(occursOn(last, "2026-02-28"), false); // documented limit
});

test("a one-off event can last several days", () => {
  const retreat = { date: "2026-11-13", end_date: "2026-11-15", repeat: "none" };
  assert.deepEqual(
    ["2026-11-12", "2026-11-13", "2026-11-14", "2026-11-15", "2026-11-16"].map((d) => occursOn(retreat, d)),
    [false, true, true, true, false]
  );
});

test("weekly events can use several weekdays", () => {
  const twice = { date: "2026-10-04", repeat: "weekly", weekdays: [0, 3] }; // Sunday and Wednesday
  assert.equal(occursOn(twice, "2026-10-04"), true);
  assert.equal(occursOn(twice, "2026-10-07"), true);
  assert.equal(occursOn(twice, "2026-10-06"), false);
  assert.equal(occursOn({ ...twice, date: "2026-10-05" }, "2026-10-04"), false); // before the start
});

test("monthly events use the chosen day, not the start date's day", () => {
  const fifth = { date: "2026-10-01", repeat: "monthly", month_day: 5 };
  assert.equal(occursOn(fifth, "2026-10-05"), true);
  assert.equal(occursOn(fifth, "2026-11-05"), true);
  assert.equal(occursOn(fifth, "2026-11-01"), false);
});

test("each weekday can have its own time", () => {
  const event = { repeat: "weekly", time: "Sun 9:30 AM · Wed 7:00 PM", day_times: { 0: "9:30 AM", 3: "7:00 PM" } };
  assert.equal(timeOn(event, "2026-10-04"), "9:30 AM"); // Sunday
  assert.equal(timeOn(event, "2026-10-07"), "7:00 PM"); // Wednesday
  assert.equal(timeOn({ repeat: "weekly", time: "9:30 AM", day_times: {} }, "2026-10-04"), "9:30 AM");
  assert.equal(timeOn({ repeat: "none", time: "5 PM", day_times: { 0: "x" } }, "2026-10-04"), "5 PM");
});

test("repeat summaries are plain words", () => {
  assert.equal(repeatSummary({ date: "2026-10-04", repeat: "weekly", weekdays: [3, 0] }), "Every Sun, Wed");
  assert.equal(repeatSummary({ date: "2026-10-04", repeat: "weekly" }), "Every Sun");
  assert.equal(repeatSummary({ date: "2026-10-01", repeat: "monthly", month_day: 5 }), "Monthly on day 5");
  assert.equal(repeatSummary({ date: "2026-10-01", repeat: "none" }), "");
});
