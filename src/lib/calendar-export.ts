/**
 * Calendar exports for a stored date and time. Times have no time zone, so they are written as
 * "floating" local time (no Z, no TZID) by string manipulation only, never through `Date`: a 9:00
 * meeting stays 9:00 whatever the zone or daylight saving of the device.
 */

export interface CalendarSlot {
  title: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM */
  startTime: string;
  /** HH:MM */
  endTime: string;
}

const MAX_LINE_BYTES = 75;

function floating(date: string, time: string): string {
  return `${date.replace(/-/g, "")}T${time.replace(":", "")}00`;
}

/** RFC 5545 TEXT escaping. */
function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/** Folds a content line to 75 bytes per physical line without splitting a character. */
function foldLine(line: string): string {
  const encoder = new TextEncoder();
  let folded = "";
  let bytes = 0;

  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > MAX_LINE_BYTES) {
      folded += "\r\n ";
      bytes = 1;
    }
    folded += character;
    bytes += size;
  }

  return folded;
}

/** `now` only sets DTSTAMP (when the file was made), which the standard requires to be UTC. */
export function buildIcs(slot: CalendarSlot, uid: string, now: Date = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Schedula//Schedula//EN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${floating(slot.date, slot.startTime)}`,
    `DTEND:${floating(slot.date, slot.endTime)}`,
    `SUMMARY:${escapeText(slot.title)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(foldLine)
    .join("\r\n");
}

/** Without Z or `ctz`, Google Calendar reads the times in the viewer's own calendar time zone. */
export function googleCalendarUrl(slot: CalendarSlot): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: slot.title,
    dates: `${floating(slot.date, slot.startTime)}/${floating(slot.date, slot.endTime)}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadIcs(slot: CalendarSlot, uid: string): void {
  const url = URL.createObjectURL(new Blob([buildIcs(slot, uid)], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `meeting-${slot.date}.ics`;
  link.click();
  // Revoking straight away can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
