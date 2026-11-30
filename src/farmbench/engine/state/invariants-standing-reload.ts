/**
 * Standing reload validity: buyer/neighbour standing keys survive a snapshot
 * write/parse round-trip.
 *
 * Purpose: the fail-fast reload gate for standing — a snapshot write
 * (canonicalStringify) plus parse (parsePersistedState) must preserve every
 * neighbour id/standing and every reputation counterparty key/score, the
 * elevator-staff folding must stay intact, and the neighbour/buyer pricing
 * helpers must read the reloaded state identically. Owner: state invariants.
 * Sync: write path mirrors writeSnapshotImpl, parse path mirrors
 * parseSnapshotRow; key folding mirrors buyerStandingKey.
 */
import { canonicalStringify } from '../../core/canonical.ts';
import { parsePersistedState } from '../../persistence/persisted-json.ts';
import { buyerStandingKey } from '../buyer-standing.ts';
import {
  adjustNeighbourStanding,
  communityStandingMultiplier,
} from '../community.ts';
import { COUNTERPARTY, getReputationScore } from '../reputation.ts';
import type { FarmState } from './types.ts';

/**
 * Rejects state whose standing keys would not survive a snapshot reload.
 * Pure read check: throws on the first mismatch, returns void when the
 * reloaded neighbour set, reputation keys, key folding and pricing reads
 * all match the live state.
 */
export function assertStandingReloadRoundTrip(state: FarmState): void {
  const reloaded = parsePersistedState(
    JSON.parse(canonicalStringify(state)) as unknown,
  );
  const beforeNeighbours = [...(state.neighbours ?? [])].sort((left, right) =>
    left.id < right.id ? -1 : left.id > right.id ? 1 : 0,
  );
  const afterNeighbours = [...(reloaded.neighbours ?? [])].sort(
    (left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0),
  );
  if (beforeNeighbours.length !== afterNeighbours.length) {
    throw new TypeError('neighbour set did not survive snapshot reload');
  }
  for (let index = 0; index < beforeNeighbours.length; index += 1) {
    const before = beforeNeighbours[index] as (typeof beforeNeighbours)[number];
    const after = afterNeighbours[index] as (typeof afterNeighbours)[number];
    if (before?.id !== after?.id) {
      throw new TypeError('neighbour key did not survive snapshot reload');
    }
    if (
      before === undefined ||
      after === undefined ||
      before.standing !== after.standing
    ) {
      throw new TypeError(
        `neighbour standing for ${before?.id ?? after?.id} did not survive snapshot reload`,
      );
    }
    if (
      communityStandingMultiplier(before.standing) !==
      communityStandingMultiplier(after.standing)
    ) {
      throw new TypeError(
        `standing multiplier for ${before.id} disagrees after snapshot reload`,
      );
    }
  }
  const beforeKeys = Object.keys(
    state.reputation?.counterparties ?? {},
  ).sort();
  const afterKeys = Object.keys(
    reloaded.reputation?.counterparties ?? {},
  ).sort();
  if (JSON.stringify(beforeKeys) !== JSON.stringify(afterKeys)) {
    throw new TypeError('buyer standing keys did not survive snapshot reload');
  }
  for (const key of beforeKeys) {
    if (getReputationScore(state, key) !== getReputationScore(reloaded, key)) {
      throw new TypeError(
        `buyer standing score for ${key} did not survive snapshot reload`,
      );
    }
    if (buyerStandingKey(key).length === 0) {
      throw new TypeError(`buyer standing key for ${key} is empty`);
    }
  }
  if (buyerStandingKey(COUNTERPARTY.elevatorStaff) !== COUNTERPARTY.elevator) {
    throw new TypeError('elevator-staff standing folding broke across reload');
  }
  for (const neighbour of afterNeighbours) {
    const probe = adjustNeighbourStanding(
      reloaded,
      neighbour.id,
      0,
      reloaded.clock,
    );
    const kept = probe.neighbours?.find(
      (candidate) => candidate.id === neighbour.id,
    );
    if (kept?.standing !== neighbour.standing) {
      throw new TypeError(
        `neighbour standing for ${neighbour.id} drifts under a zero-delta adjust after reload`,
      );
    }
  }
}
