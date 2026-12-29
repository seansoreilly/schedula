import type { Availability } from "@/integrations/api/types";
import {
  findCommonAvailabilitySlots,
  formatDateLabel,
  formatTimeLabel,
  TIME_ZONE_NOTE,
} from "@/lib/availability";
import type { CommonAvailabilitySlot } from "@/lib/availability";

export interface BestTime extends CommonAvailabilitySlot {
  /** People who have submitted availability but can't make this slot. */
  missing: string[];
}

/** Shared slots from `today` (YYYY-MM-DD) onwards that suit the most people, earliest first. */
export function findBestTimes(availability: Availability[], today: string): BestTime[] {
  const everyone = [...new Set(availability.map((entry) => entry.participant_name))].sort();
  const upcoming = findCommonAvailabilitySlots(availability).filter((slot) => slot.date >= today);
  const most = Math.max(0, ...upcoming.map((slot) => slot.participants.length));

  return upcoming
    .filter((slot) => slot.participants.length === most)
    .map((slot) => ({
      ...slot,
      missing: everyone.filter((name) => !slot.participants.includes(name)),
    }));
}

/** "Everyone can make it (3 of 3)" or "2 of 3 can make it". */
export function describeTurnout(slot: BestTime): string {
  const attending = slot.participants.length;
  const total = attending + slot.missing.length;
  return slot.missing.length === 0
    ? `Everyone can make it (${attending} of ${total})`
    : `${attending} of ${total} can make it`;
}

/** Plain text for pasting into an email or chat. */
export function summariseBestTimes(title: string, bestTimes: BestTime[]): string {
  const lines = bestTimes.map((slot) => {
    const when = `${formatDateLabel(slot.date)}, ${formatTimeLabel(slot.startTime)} - ${formatTimeLabel(slot.endTime)}`;
    const missing = slot.missing.length > 0 ? `\n  Missing: ${slot.missing.join(", ")}` : "";
    return `- ${when}\n  ${describeTurnout(slot)}: ${slot.participants.join(", ")}${missing}`;
  });

  return [`Best times for ${title}`, ...lines, "", TIME_ZONE_NOTE].join("\n");
}
