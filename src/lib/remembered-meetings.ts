/**
 * The opt-in "Remember this meeting on this device" list. Holds only each meeting's id and title in
 * this browser; owner tokens stay under their own keys and are never read or removed here.
 */
import { isUuid, TITLE_MAX_LENGTH } from "../../shared/contract";

export interface RememberedMeeting {
  id: string;
  title: string;
}

export const REMEMBERED_KEY = "schedula:remembered-meetings";
export const REMEMBERED_LIMIT = 20;

type ListStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function isRememberedMeeting(value: unknown): value is RememberedMeeting {
  return typeof value === "object" && value !== null
    && "id" in value && isUuid(value.id)
    && "title" in value && typeof value.title === "string"
    && value.title.length <= TITLE_MAX_LENGTH;
}

/** Newest first. Empty when storage is blocked or holds something unexpected. */
export function listRememberedMeetings(storage?: ListStorage): RememberedMeeting[] {
  try {
    const stored: unknown = JSON.parse((storage ?? localStorage).getItem(REMEMBERED_KEY) ?? "[]");
    return Array.isArray(stored)
      ? stored.filter(isRememberedMeeting).slice(0, REMEMBERED_LIMIT).map(({ id, title }) => ({ id, title }))
      : [];
  } catch {
    return [];
  }
}

function save(meetings: RememberedMeeting[], storage?: ListStorage): boolean {
  try {
    (storage ?? localStorage).setItem(REMEMBERED_KEY, JSON.stringify(meetings));
    return true;
  } catch {
    return false;
  }
}

/** Adds the meeting, or refreshes its title in place. False when the browser won't store it. */
export function rememberMeeting({ id, title }: RememberedMeeting, storage?: ListStorage): boolean {
  const meetings = listRememberedMeetings(storage);
  const updated = meetings.some((meeting) => meeting.id === id)
    ? meetings.map((meeting) => (meeting.id === id ? { id, title } : meeting))
    : [{ id, title }, ...meetings].slice(0, REMEMBERED_LIMIT);
  return save(updated, storage);
}

export function forgetMeeting(id: string, storage?: ListStorage): boolean {
  return save(listRememberedMeetings(storage).filter((meeting) => meeting.id !== id), storage);
}

export function clearRememberedMeetings(storage?: ListStorage): boolean {
  try {
    (storage ?? localStorage).removeItem(REMEMBERED_KEY);
    return true;
  } catch {
    return false;
  }
}
