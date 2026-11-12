// @intentional-unwired: public season-seed helper surface used by orchestration and tests.
/** Handles operator-only season seeds and their public commitments. */

/**
 * Hashes a string with SHA-256 and returns lowercase hex.
 *
 * Engine code may not import `node:` builtins, so this uses the same Bun
 * hashing API the canonical encoder already relies on instead of pulling a
 * second hashing dependency into the engine layer.
 */
function sha256Hex(value: string): string {
  const hasher = new Bun.CryptoHasher('sha256');
  hasher.update(value);
  return hasher.digest('hex');
}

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

/** Shared season seed commitment constant used across season seed calculations. */
export const seasonSeedCommitment = commitSeasonSeed;
/** Shared public season seed commitment constant used across season seed calculations. */
export const publicSeasonSeedCommitment = commitSeasonSeed;
/** Shared assign common season seed constant used across season seed calculations. */
export const assignCommonSeasonSeed = commonSeasonSeedForModels;
/** Shared season seed is leaked constant used across season seed calculations. */
export const seasonSeedIsLeaked = containsSeasonSeed;
