import type { RequestHandler } from 'express';

// next.config.js allows 'localhost' in images.domains, and Next 12 only checks
// the hostname: without this guard anyone can make the server GET any port and
// path on localhost via /_next/image?url=http://localhost:<port>/<path> (SSRF).
// Only relative URLs and Payload media from the site's own origin are allowed.

const allowedOrigins = (): string[] => [
  process.env.PAYLOAD_PUBLIC_SERVER_URL,
  process.env.NEXT_PUBLIC_SERVER_URL,
].filter(Boolean).map((value) => {
  try {
    return new URL(value as string).origin;
  } catch {
    return null;
  }
}).filter(Boolean) as string[];

export const isAllowedImageUrl = (value: string, origins: string[]): boolean => {
  if (value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\')) return true;

  try {
    const parsed = new URL(value);
    return origins.includes(parsed.origin) && parsed.pathname.startsWith('/media/');
  } catch {
    return false;
  }
};

export const imageGuard: RequestHandler = (req, res, next) => {
  const urls = new URL(req.originalUrl, 'http://internal').searchParams.getAll('url');

  if (urls.length !== 1 || !isAllowedImageUrl(urls[0], allowedOrigins())) {
    res.status(400).send('"url" parameter is not allowed');
    return;
  }

  next();
};
