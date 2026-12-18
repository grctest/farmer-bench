/** Signs the one-time operator token printed by `farmbench serve`. */
import { randomUUID } from 'node:crypto';
import { SignJWT } from 'jose';

// @lat: [[operator-dashboard#Operator dashboard#Server composition#Operator sessions]]
/** Default exchange-token lifetime: seven days. */
export const DEFAULT_OPERATOR_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

/** Minimum length for the operator secret that also signs exchange tokens. */
export const MIN_OPERATOR_TOKEN_LENGTH = 32;

/**
 * Signs a short-lived operator JWT.
 *
 * The token is exchanged once for an HttpOnly session cookie; it is never
 * stored by the browser after that exchange.
 */
export async function signOperatorToken(
  secret: string,
  ttlSeconds = DEFAULT_OPERATOR_TOKEN_TTL_SECONDS,
): Promise<string> {
  if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
    throw new RangeError('Operator token TTL must be a positive integer');
  }
  const key = new TextEncoder().encode(secret);
  return new SignJWT({ scope: 'operator' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject('operator')
    .setJti(randomUUID())
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + ttlSeconds)
    .sign(key);
}
