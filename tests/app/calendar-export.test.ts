import assert from "node:assert/strict";
import { afterAll, beforeAll, test } from "vitest";

import { buildIcs, googleCalendarUrl } from "../../src/lib/calendar-export";

// Clocks in Melbourne jump from 2:00 to 3:00 on 4 October 2026, so 2:30 does not exist there.
const originalZone = process.env.TZ;
beforeAll(() => {
  process.env.TZ = "Australia/Melbourne";
});
afterAll(() => {
  if (originalZone === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = originalZone;
  }
});

const slot = { title: "Planning", date: "2026-10-04", startTime: "02:30", endTime: "03:30" };
const now = new Date("2026-01-02T03:04:05.678Z");

test("writes event times as floating local time across a daylight-saving change", () => {
  assert.equal(new Date(2026, 9, 4, 2, 30).getHours(), 3, "test must run in a zone with the gap");

  const lines = buildIcs(slot, "a@schedula", now).split("\r\n");

  assert.ok(lines.includes("DTSTART:20261004T023000"));
  assert.ok(lines.includes("DTEND:20261004T033000"));
  assert.ok(lines.includes("DTSTAMP:20260102T030405Z"));
  assert.ok(lines.includes("UID:a@schedula"));
  assert.equal(lines.some((line) => line.includes("TZID")), false);
});

test("escapes the title and folds long lines to 75 bytes", () => {
  const title = `Plan, review; ship \\ now\nBEGIN:VALARM ${"é".repeat(120)}`;
  const ics = buildIcs({ ...slot, title }, "a@schedula", now);

  for (const line of ics.split("\r\n")) {
    assert.ok(new TextEncoder().encode(line).length <= 75);
  }
  const unfolded = ics.replace(/\r\n /g, "");
  assert.ok(
    unfolded.includes(`SUMMARY:Plan\\, review\\; ship \\\\ now\\nBEGIN:VALARM ${"é".repeat(120)}\r\n`)
  );
});

test("Google Calendar link keeps wall-clock time", () => {
  const url = new URL(googleCalendarUrl(slot));

  assert.equal(url.origin, "https://calendar.google.com");
  assert.equal(url.searchParams.get("dates"), "20261004T023000/20261004T033000");
  assert.equal(url.searchParams.get("text"), "Planning");
  assert.equal(url.searchParams.has("ctz"), false);
});
