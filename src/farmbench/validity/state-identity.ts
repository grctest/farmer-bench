// @lat: [[provenance-integrity#Provenance and integrity#Canonical hashing]]
/** Crosswalk for the two state-hash families published by FarmBench.
 *
 * A single unchanged state has two legitimate digests: the domain-prefixed
 * `canonicalHash` (engine facade, run manifests, attempt manifests) and the raw
 * SHA-256 of the canonical string (snapshot rows, opening-state hashes, replay
 * cursors). They are intentionally different strings; comparing one against the
 * other can never succeed. This module makes both values available from one
 * state and records which persistence surface carries which family so callers
 * can compare like with like.
 */

import {
  canonicalHash,
  canonicalStringify,
  sha256HexUtf8,
} from '../core/canonical.ts';
import type { FarmState } from '../engine/state/types.ts';

/** The two published state-hash families. */
export type StateHashFamily = 'canonical' | 'raw-sha256';

/** Both identities of one state, computed from the same canonical bytes. */
export interface StateIdentity {
  /** Domain-prefixed `farmbench-canonical-json-vN` digest. */
  readonly canonical: string;
  /** Raw SHA-256 of the canonical string (legacy persistence family). */
  readonly rawSha256: string;
}

/** Computes both state identities; never mixes the two families. */
export function stateIdentity(state: FarmState): StateIdentity {
  const body = canonicalStringify(state);
  return {
    canonical: canonicalHash(state),
    rawSha256: sha256HexUtf8(body),
  };
}

/**
 * Which hash family each published surface carries. Kept next to the crosswalk
 * so a new reader cannot silently compare across families again.
 */
export const STATE_HASH_SURFACES = {
  engineFacadeStateHash: 'canonical',
  runManifestStateHash: 'canonical',
  seasonAttemptStateHash: 'canonical',
  snapshotRowStateHash: 'raw-sha256',
  openingStateHash: 'raw-sha256',
  replayCursorFrameStateHash: 'raw-sha256',
} as const satisfies Readonly<Record<string, StateHashFamily>>;
