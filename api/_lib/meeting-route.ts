import type { VercelRequest, VercelResponse } from './vercel-types.js';
import {
  isUuid,
  LEGACY_MEETING_READ_ONLY,
  LEGACY_MEETING_READ_ONLY_MESSAGE,
  parseMeetingPatch,
} from '../../shared/contract.js';
import {
  internalServerError,
  invalidDraft,
  meetingNotFound,
  methodNotAllowed,
  prepareEndpoint,
} from './http.js';
import { ownerTokenMatches, readOwnerToken } from './ownerToken.js';
import { rejectIfRateLimited } from './rateLimit.js';
import type { MeetingStore } from './store.js';

type Handler = (req: VercelRequest, res: VercelResponse) => Promise<void>;

export function createMeetingHandler(store: MeetingStore): Handler {
  return async (req, res) => {
    if (prepareEndpoint(req, res, ['GET', 'PUT'])) {
      return;
    }

    if (req.method !== 'GET' && req.method !== 'PUT') {
      methodNotAllowed(res);
      return;
    }

    const meetingId = req.query.id;
    if (!isUuid(meetingId)) {
      if (req.method === 'GET') {
        meetingNotFound(res);
      } else {
        res.status(400).json({ error: 'Meeting ID is required' });
      }
      return;
    }

    try {
      if (req.method === 'GET') {
        const found = await store.getMeeting(meetingId);
        if (found.kind === 'not-found') {
          meetingNotFound(res);
          return;
        }
        const stored = await store.getOwnerTokenHash(meetingId);
        if (stored.kind === 'not-found') {
          meetingNotFound(res);
          return;
        }
        res.status(200).json({ ...found.value, has_owner_token: stored.value !== null });
        return;
      }

      if (rejectIfRateLimited(req, res)) {
        return;
      }

      const patch = parseMeetingPatch(req.body);
      if (!patch.ok) {
        invalidDraft(res, patch);
        return;
      }

      const stored = await store.getOwnerTokenHash(meetingId);
      if (stored.kind === 'not-found') {
        meetingNotFound(res);
        return;
      }
      if (stored.value === null) {
        // Legacy meeting created before owner tokens. There is no owner to authenticate, and leaving
        // it editable would let anyone with the link rewrite it, so owner-only actions are refused.
        // Viewing and adding availability are unaffected.
        res.status(403).json({
          error: LEGACY_MEETING_READ_ONLY_MESSAGE,
          code: LEGACY_MEETING_READ_ONLY,
        });
        return;
      }
      const presentedToken = readOwnerToken(req);
      if (presentedToken === null || !ownerTokenMatches(presentedToken, stored.value)) {
        res.status(403).json({ error: 'Invalid or missing owner token' });
        return;
      }

      const updated = await store.updateMeeting(meetingId, patch.value);
      if (updated.kind === 'not-found') {
        meetingNotFound(res);
        return;
      }
      res.status(200).json({ ...updated.value, has_owner_token: true });
    } catch (error) {
      internalServerError(res, error);
    }
  };
}
