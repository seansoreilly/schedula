import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import {
  forgetMeeting,
  listRememberedMeetings,
  rememberMeeting,
} from "@/lib/remembered-meetings";

interface RememberMeetingProps {
  meetingId: string;
  title: string;
}

const isRemembered = (meetingId: string): boolean =>
  listRememberedMeetings().some((meeting) => meeting.id === meetingId);

const RememberMeeting = ({ meetingId, title }: RememberMeetingProps) => {
  const [remembered, setRemembered] = useState(() => isRemembered(meetingId));
  const { toast } = useToast();

  // Keep the saved title current when the meeting is renamed.
  useEffect(() => {
    if (isRemembered(meetingId)) {
      rememberMeeting({ id: meetingId, title });
    }
  }, [meetingId, title]);

  const handleChange = (checked: boolean): void => {
    const saved = checked
      ? rememberMeeting({ id: meetingId, title })
      : forgetMeeting(meetingId);
    if (!saved) {
      toast({
        title: "Couldn't save",
        description: "Your browser is blocking storage for this site.",
        variant: "destructive",
      });
      return;
    }
    setRemembered(checked);
  };

  return (
    <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 text-sm font-medium text-slate-700">
      <input
        type="checkbox"
        className="h-5 w-5 shrink-0 accent-blue-600"
        checked={remembered}
        onChange={(event) => handleChange(event.target.checked)}
      />
      Remember this meeting on this device
    </label>
  );
};

export default RememberMeeting;
