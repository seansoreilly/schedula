import assert from "node:assert/strict";
import { test } from "vitest";

import type { Availability } from "../../src/integrations/api/types";
import { describeTurnout, findBestTimes, summariseBestTimes } from "../../src/lib/best-times";

function slot(name: string, date: string, start: string, end: string): Availability {
  return {
    id: crypto.randomUUID(),
    meeting_id: "11111111-1111-4111-8111-111111111111",
    participant_name: name,
    available_date: date,
    start_time: start,
    end_time: end,
    created_at: "2026-01-01T00:00:00.000Z",
  };
}

test("keeps only the slots that suit the most people and names who is missing", () => {
  const best = findBestTimes(
    [
      slot("Ann", "2030-03-01", "09:00", "11:00"),
      slot("Bob", "2030-03-01", "09:00", "11:00"),
      slot("Cat", "2030-03-01", "10:00", "10:30"),
      slot("Dee", "2030-03-02", "09:00", "10:00"),
      slot("Ann", "2030-03-02", "09:00", "10:00"),
    ],
    "2030-01-01"
  );

  assert.deepEqual(best, [
    {
      date: "2030-03-01",
      startTime: "10:00",
      endTime: "10:30",
      participants: ["Ann", "Bob", "Cat"],
      missing: ["Dee"],
    },
  ]);
  assert.equal(describeTurnout(best[0]), "3 of 4 can make it");
});

test("lists every equally good slot, earliest first, and ignores past dates", () => {
  const rows = ["2030-01-01", "2030-03-02", "2030-03-01"].flatMap((date) => [
    slot("Ann", date, "09:00", "10:00"),
    slot("Bob", date, "09:00", "10:00"),
  ]);
  const best = findBestTimes(rows, "2030-02-01");

  assert.deepEqual(best.map((time) => time.date), ["2030-03-01", "2030-03-02"]);
  assert.equal(describeTurnout(best[0]), "Everyone can make it (2 of 2)");
});

test("has no best time until two people overlap", () => {
  assert.deepEqual(findBestTimes([], "2030-01-01"), []);
  assert.deepEqual(findBestTimes([slot("Ann", "2030-03-01", "09:00", "10:00")], "2030-01-01"), []);
});

test("summarises best times as plain text", () => {
  const best = findBestTimes(
    [
      slot("Ann", "2030-03-01", "09:00", "10:00"),
      slot("Bob", "2030-03-01", "09:00", "10:00"),
      slot("Cat", "2030-03-02", "09:00", "10:00"),
    ],
    "2030-01-01"
  );

  assert.equal(
    summariseBestTimes("Planning", best),
    [
      "Best times for Planning",
      "- Friday, March 1, 2030, 9:00 AM - 10:00 AM",
      "  2 of 3 can make it: Ann, Bob",
      "  Missing: Cat",
      "",
      "Times are shown as entered, with no time zone. If anyone is elsewhere, agree on one time zone first.",
    ].join("\n")
  );
});
