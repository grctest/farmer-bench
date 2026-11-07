/** Handles operator-only season seeds and their public commitments. */
import { createHash } from 'node:crypto';

/** Creates a public commitment for an operator-held season seed. */
export function commitSeasonSeed(seed: string, salt = ''): string {
  if (typeof seed !== 'string' || seed.length === 0) {
    throw new RangeError('season seed must be a non-empty string');
  }
  return createHash('sha256').update(`${salt}\u0000${seed}`).digest('hex');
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
  const serialized =
    typeof payload === 'string' ? payload : JSON.stringify(payload);
  return serialized.includes(seed);
}

export const seasonSeedCommitment = commitSeasonSeed;
export const publicSeasonSeedCommitment = commitSeasonSeed;
export const assignCommonSeasonSeed = commonSeasonSeedForModels;
export const seasonSeedIsLeaked = containsSeasonSeed;
