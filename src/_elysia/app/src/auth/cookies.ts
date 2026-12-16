// @lat: [[operator-dashboard#Operator dashboard#Server composition#Operator sessions]]
/** Parses and serializes the operator session cookie. */

/** Cookie carrying the opaque operator session id. */
export const OPERATOR_COOKIE = 'farmbench_operator';

const MAX_COOKIE_HEADER_LENGTH = 8_192;
const MAX_COOKIE_ENTRIES = 32;

export interface OperatorCookieOptions {
  readonly maxAgeSeconds?: number;
  readonly secure?: boolean;
}

/** Reads bounded, well-formed cookies; malformed entries are ignored. */
export function parseCookieHeader(
  header: string | null,
): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (
    header === null ||
    header.length === 0 ||
    header.length > MAX_COOKIE_HEADER_LENGTH
  ) {
    return cookies;
  }
  let entries = 0;
  for (const part of header.split(';')) {
    if (entries >= MAX_COOKIE_ENTRIES) break;
    const separator = part.indexOf('=');
    if (separator <= 0) continue;
    const name = part.slice(0, separator).trim();
    const rawValue = part.slice(separator + 1).trim();
    if (name.length === 0 || rawValue.length === 0) continue;
    entries += 1;
    if (Object.hasOwn(cookies, name)) continue;
    try {
      cookies[name] = decodeURIComponent(rawValue);
    } catch {
      cookies[name] = rawValue;
    }
  }
  return cookies;
}

/** Serializes the operator cookie with HttpOnly and SameSite protections. */
export function operatorCookie(
  value: string,
  options: OperatorCookieOptions = {},
): string {
  const parts = [
    `${OPERATOR_COOKIE}=${encodeURIComponent(value)}`,
    'HttpOnly',
    'SameSite=Strict',
    'Path=/',
  ];
  if (options.maxAgeSeconds !== undefined) {
    parts.push(`Max-Age=${options.maxAgeSeconds}`);
    if (options.maxAgeSeconds === 0) {
      parts.push('Expires=Thu, 01 Jan 1970 00:00:00 GMT');
    }
  }
  if (options.secure === true) parts.push('Secure');
  return parts.join('; ');
}

/** Expiring cookie used on logout and after an invalid session. */
export function clearedOperatorCookie(secure = false): string {
  return operatorCookie('', { maxAgeSeconds: 0, secure });
}
