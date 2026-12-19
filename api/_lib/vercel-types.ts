// Request/response types for Vercel Node functions. These match the shapes the
// Vercel runtime provides (see @vercel/node), declared locally so the repo does
// not install @vercel/node, which pulls in a build toolchain with open advisories.
import type { IncomingMessage, ServerResponse } from 'node:http';

export type VercelRequest = IncomingMessage & {
  query: Partial<Record<string, string | string[]>>;
  cookies: Partial<Record<string, string>>;
  // Parsed lazily by the runtime from the request's Content-Type.
  body: unknown;
};

export type VercelResponse = ServerResponse & {
  send: (body: unknown) => VercelResponse;
  json: (jsonBody: unknown) => VercelResponse;
  status: (statusCode: number) => VercelResponse;
  redirect: (statusOrUrl: string | number, url?: string) => VercelResponse;
};

export type Handler = (req: VercelRequest, res: VercelResponse) => Promise<void>;
