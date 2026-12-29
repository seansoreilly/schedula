import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { clearRememberedMeetings, listRememberedMeetings } from "@/lib/remembered-meetings";

const RememberedMeetings = () => {
  const [meetings, setMeetings] = useState(() => listRememberedMeetings());

  if (meetings.length === 0) {
    return null;
  }

  return (
    <Card className="mb-8 border border-slate-200 bg-white shadow-sm">
      <CardContent className="space-y-3 p-6">
        <h2 className="font-semibold text-slate-800">Meetings remembered on this device</h2>
        <ul className="divide-y divide-slate-200">
          {meetings.map((meeting) => (
            <li key={meeting.id}>
              <Link
                to={`/meeting/${meeting.id}`}
                className="flex min-h-11 items-center break-words py-2 [overflow-wrap:anywhere] text-blue-700 underline hover:text-blue-900"
              >
                {meeting.title}
              </Link>
            </li>
          ))}
        </ul>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => {
            if (clearRememberedMeetings()) {
              setMeetings([]);
            }
          }}
        >
          Clear list
        </Button>
        <p className="text-sm text-slate-600">
          Clearing the list doesn't delete any meetings.
        </p>
      </CardContent>
    </Card>
  );
};

export default RememberedMeetings;
