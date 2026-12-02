// @intentional-unwired: season-seed helpers are consumed by season orchestration/tests, not by engine ticks.
/** Handles operator-only season seeds and their public commitments. */
import { sha256HexUtf8 } from '../core/canonical.ts';

/**
 * Hashes a string with SHA-256 and returns lowercase hex.
 *
 * Single-vendor hashing (@noble/hashes, shared with core/canonical.ts);
 * digest-identical to the former Bun.CryptoHasher computation.
 */
function sha256Hex(value: string): string {
  return sha256HexUtf8(value);
}

// @lat: [[engine-support#Engine support utilities#Scenario and seed commitment]]
/** Creates a public commitment for an operator-held season seed. */
export function commitSeasonSeed(seed: string, salt = ''): string {
  if (typeof seed !== 'string' || seed.length === 0) {
    throw new RangeError('season seed must be a non-empty string');
  }
  return sha256Hex(`${salt}\u0000${seed}`);
}

/** Verifies an operator-held seed against its public commitment. */
export function verifySeasonSeed(
  seed: string,
  commitment: string,
  salt = '',
): boolean {
  if (typeof commitment !== 'string' || commitment.length === 0) {
    return false;
  }
  return commitSeasonSeed(seed, salt) === commitment;
}

/** Assigns the same common seed to every declared model. */
export function commonSeasonSeedForModels(
  models: readonly string[],
  seed: string,
): Readonly<Record<string, string>> {
  if (!Array.isArray(models)) {
    throw new TypeError('models must be an array of model keys');
  }
  if (typeof seed !== 'string' || seed.length === 0) {
    throw new RangeError('season seed must be a non-empty string');
  }
  const result: Record<string, string> = {};
  for (const model of models) {
    if (typeof model !== 'string' || model.length === 0) {
      throw new RangeError('model keys must be non-empty strings');
    }
    result[model] = seed;
  }
  return result;
}

/** Reports whether a serialized payload contains the operator-held seed. */
export function containsSeasonSeed(payload: unknown, seed: string): boolean {
  if (typeof seed !== 'string' || seed.length === 0) {
    return false;
  }
  let serialized: string | undefined;
  if (typeof payload === 'string') {
    serialized = payload;
  } else {
    try {
      serialized = JSON.stringify(payload);
    } catch {
      return false;
    }
  }
  if (typeof serialized !== 'string') {
    return false;
  }
  const quoted = JSON.stringify(seed);
  return (
    serialized.includes(seed) ||
    serialized.includes(quoted.slice(1, -1)) ||
    serialized.includes(quoted)
  );
}

/** Shared season seed commitment constant used across season seed calculations. */
export const seasonSeedCommitment = commitSeasonSeed;
/** Shared public season seed commitment constant used across season seed calculations. */
export const publicSeasonSeedCommitment = commitSeasonSeed;
/** Shared assign common season seed constant used across season seed calculations. */
export const assignCommonSeasonSeed = commonSeasonSeedForModels;
/** Shared season seed is leaked constant used across season seed calculations. */
export const seasonSeedIsLeaked = containsSeasonSeed;
