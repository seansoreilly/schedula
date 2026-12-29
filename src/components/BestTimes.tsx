import { useMemo } from "react";
import { CalendarPlus, Copy, Download, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Availability } from "@/integrations/api/types";
import { formatDateLabel, formatTimeLabel, todayDateInputValue } from "@/lib/availability";
import { useToast } from "@/hooks/use-toast";
import { describeTurnout, findBestTimes, summariseBestTimes } from "@/lib/best-times";
import { downloadIcs, googleCalendarUrl } from "@/lib/calendar-export";
import type { CalendarSlot } from "@/lib/calendar-export";

const SHOWN_LIMIT = 3;

interface BestTimesProps {
  meetingId: string;
  meetingTitle: string;
  availability: Availability[];
}

// A button, not a link, so analytics' outbound-click tracking never records the title in the URL.
function openGoogleCalendar(slot: CalendarSlot): void {
  window.open(googleCalendarUrl(slot), "_blank", "noopener,noreferrer");
}

const BestTimes = ({ meetingId, meetingTitle, availability }: BestTimesProps) => {
  const today = todayDateInputValue();
  const bestTimes = useMemo(() => findBestTimes(availability, today), [availability, today]);
  const shown = bestTimes.slice(0, SHOWN_LIMIT);
  const { toast } = useToast();

  const handleCopySummary = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(summariseBestTimes(meetingTitle, shown));
      toast({
        title: "Summary copied",
        description: "Paste it into an email or chat.",
      });
    } catch {
      toast({
        title: "Copy Failed",
        description: "Your browser blocked the clipboard. Select the times and copy them by hand.",
        variant: "destructive",
      });
    }
  };

  if (shown.length === 0) {
    return null;
  }

  return (
    <Card
      role="region"
      aria-labelledby="best-times-heading"
      className="border border-slate-200 bg-white shadow-sm"
    >
      <CardHeader className="bg-gradient-to-r from-slate-700 to-slate-800 text-white">
        <CardTitle id="best-times-heading" className="flex items-center gap-3 text-lg font-semibold">
          <Star className="h-5 w-5" aria-hidden="true" />
          Best times
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 p-6">
        <ul className="space-y-3">
          {shown.map((slot) => {
            const label = `${formatDateLabel(slot.date)}, ${formatTimeLabel(slot.startTime)}`;
            const event = { title: meetingTitle, ...slot };
            return (
              <li
                key={`${slot.date}-${slot.startTime}`}
                className="space-y-1 rounded-lg border-l-4 border-emerald-500 bg-emerald-50/50 p-4 break-words"
              >
                <p className="font-semibold text-slate-800">
                  {formatDateLabel(slot.date)}, {formatTimeLabel(slot.startTime)} -{" "}
                  {formatTimeLabel(slot.endTime)}
                </p>
                <p className="text-sm font-medium text-emerald-800">{describeTurnout(slot)}</p>
                <p className="text-sm text-slate-700">Can make it: {slot.participants.join(", ")}</p>
                {slot.missing.length > 0 && (
                  <p className="text-sm text-slate-700">Missing: {slot.missing.join(", ")}</p>
                )}
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    variant="outline"
                    className="min-h-11"
                    aria-label={`Download calendar file for ${label}`}
                    onClick={() =>
                      // Only part of the id: the full one opens the meeting and event files get forwarded.
                      downloadIcs(event, `${meetingId.slice(0, 8)}-${slot.date}-${slot.startTime}@schedula`)
                    }
                  >
                    <Download aria-hidden="true" />
                    Calendar file (.ics)
                  </Button>
                  <Button
                    variant="outline"
                    className="min-h-11"
                    aria-label={`Add to Google Calendar: ${label}`}
                    onClick={() => openGoogleCalendar(event)}
                  >
                    <CalendarPlus aria-hidden="true" />
                    Google Calendar
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
        {bestTimes.length > shown.length && (
          <p className="text-sm text-slate-600">
            Showing the earliest {shown.length} of {bestTimes.length} equally good times.
          </p>
        )}
        <Button variant="outline" className="min-h-11" onClick={handleCopySummary}>
          <Copy aria-hidden="true" />
          Copy summary
        </Button>
      </CardContent>
    </Card>
  );
};

export default BestTimes;
