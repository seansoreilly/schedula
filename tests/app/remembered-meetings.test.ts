import assert from "node:assert/strict";
import { test } from "vitest";

import {
  clearRememberedMeetings,
  forgetMeeting,
  listRememberedMeetings,
  rememberMeeting,
  REMEMBERED_KEY,
  REMEMBERED_LIMIT,
} from "../../src/lib/remembered-meetings";

function fakeStorage(entries: Record<string, string> = {}) {
  const data = new Map(Object.entries(entries));
  return {
    data,
    getItem: (key: string): string | null => data.get(key) ?? null,
    setItem: (key: string, value: string): void => void data.set(key, value),
    removeItem: (key: string): void => void data.delete(key),
  };
}

const meetingId = (index: number): string =>
  `00000000-0000-4000-8000-${index.toString().padStart(12, "0")}`;

test("remembers newest first, renames in place and forgets", () => {
  const storage = fakeStorage();
  rememberMeeting({ id: meetingId(1), title: "One" }, storage);
  rememberMeeting({ id: meetingId(2), title: "Two" }, storage);
  rememberMeeting({ id: meetingId(1), title: "One again" }, storage);

  assert.deepEqual(listRememberedMeetings(storage), [
    { id: meetingId(2), title: "Two" },
    { id: meetingId(1), title: "One again" },
  ]);
  forgetMeeting(meetingId(2), storage);
  assert.deepEqual(listRememberedMeetings(storage).map((meeting) => meeting.title), ["One again"]);
});

test("stores only id and title, and clearing leaves owner tokens alone", () => {
  const tokenKey = `schedula:owner-token:${meetingId(1)}`;
  const storage = fakeStorage({ [tokenKey]: "fake-token" });
  const withExtra = { id: meetingId(1), title: "One", token: "fake-token" };
  rememberMeeting(withExtra, storage);

  assert.equal(storage.data.get(REMEMBERED_KEY)?.includes("fake-token"), false);
  clearRememberedMeetings(storage);
  assert.deepEqual(listRememberedMeetings(storage), []);
  assert.equal(storage.data.get(tokenKey), "fake-token");
});

test("ignores malformed entries, caps the list and survives blocked storage", () => {
  assert.deepEqual(listRememberedMeetings(fakeStorage({ [REMEMBERED_KEY]: "not json" })), []);
  const bad = JSON.stringify([null, { id: "../admin", title: "x" }, { id: meetingId(1), title: 5 }]);
  assert.deepEqual(listRememberedMeetings(fakeStorage({ [REMEMBERED_KEY]: bad })), []);

  const storage = fakeStorage();
  for (let index = 0; index <= REMEMBERED_LIMIT; index += 1) {
    rememberMeeting({ id: meetingId(index), title: `Meeting ${index}` }, storage);
  }
  assert.equal(listRememberedMeetings(storage).length, REMEMBERED_LIMIT);

  const blocked = {
    ...storage,
    setItem: (): void => {
      throw new Error("blocked");
    },
  };
  assert.equal(rememberMeeting({ id: meetingId(99), title: "x" }, blocked), false);
});
