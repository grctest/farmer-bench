/** Authorized-probe scaffolding: pure helpers with no providers, no RNG, and no IO.
 * The probe records exact dispatcher calls and state hashes for a fixed-seed replay,
 * builds one canonical digest, and rejects mixed-ruleset leaderboards; nothing here
 * runs a provider or mutates state, and the runner wires it only when explicitly
 * authorized. */
import { canonicalHash } from '../core/canonical.ts';

// @lat: [[validity-evidence#Validity evidence#Archive and drift comparison]]
/** Probe payload format version; bump whenever the call/hash shape changes. */
export const PROBE_DIGEST_VERSION = 1;

/** Probe version tag nested in the hashed payload, separate from canonical JSON. */
export const PROBE_DIGEST_TAG = `farmbench-probe-v${PROBE_DIGEST_VERSION}`;

/** Explicit opt-in authorization required before a probe may record or replay. */
export interface ProbeAuthorization {
  readonly authorized: boolean;
  readonly scope: 'fixed-seed-replay';
}

/** Pure precondition gate: refuses any probe use without explicit authorization. */
export function assertProbeAuthorized(authorization: ProbeAuthorization): void {
  if (authorization.authorized !== true) {
    throw new Error('probe is not authorized');
  }
  if (authorization.scope !== 'fixed-seed-replay') {
    throw new RangeError('probe scope must be fixed-seed-replay');
  }
}

/** One recorded dispatcher call for the probe log. */
export interface ProbeCall {
  readonly tool: string;
  readonly action?: string;
  readonly tick: number;
  readonly day: number;
}

/** One committed tick hash for the probe log. */
export interface ProbeTickHash {
  readonly tick: number;
  readonly stateHash: string;
}

/** Input for digest construction; all strings are short identifiers. */
export interface ProbeDigestInput {
  readonly seed: string;
  readonly rulesetId: string;
  readonly scenarioId?: string;
  readonly calls: readonly ProbeCall[];
  readonly tickHashes: readonly ProbeTickHash[];
  readonly terminalHash?: string;
}

/** Maximum probe calls retained; covers the 5,840-round ceiling with margin. */
export const MAX_PROBE_CALLS = 6_000;

/** Maximum tick hashes retained; covers the 1,460-tick crop year. */
export const MAX_PROBE_TICKS = 1_460;

/** Appends one probe call without mutation; drops past the cap. */
export function recordProbeCall(
  calls: readonly ProbeCall[],
  entry: ProbeCall,
): readonly ProbeCall[] {
  if (!Number.isSafeInteger(entry.tick) || entry.tick < 0) {
    throw new RangeError('probe tick must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(entry.day) || entry.day < 0) {
    throw new RangeError('probe day must be a non-negative safe integer');
  }
  if (entry.tool.length === 0 || entry.tool.length > 120) {
    throw new RangeError('probe tool name must be 1-120 chars');
  }
  if (calls.length >= MAX_PROBE_CALLS) return calls;
  return [...calls, entry];
}

/** Appends one tick hash without mutation; drops past the cap. */
export function recordProbeTickHash(
  hashes: readonly ProbeTickHash[],
  entry: ProbeTickHash,
): readonly ProbeTickHash[] {
  if (!Number.isSafeInteger(entry.tick) || entry.tick < 0) {
    throw new RangeError('probe tick must be a non-negative safe integer');
  }
  if (entry.stateHash.length === 0 || entry.stateHash.length > 256) {
    throw new RangeError('probe state hash must be 1-256 chars');
  }
  if (hashes.length >= MAX_PROBE_TICKS) return hashes;
  return [...hashes, entry];
}

/** Builds the canonical probe digest for a fixed-seed run slice. */
export function buildProbeDigest(input: ProbeDigestInput): string {
  if (input.seed.length === 0 || input.seed.length > 256) {
    throw new RangeError('probe seed must be 1-256 chars');
  }
  if (input.rulesetId.length === 0 || input.rulesetId.length > 64) {
    throw new RangeError('probe ruleset id must be 1-64 chars');
  }
  return canonicalHash({
    format: PROBE_DIGEST_TAG,
    seed: input.seed,
    rulesetId: input.rulesetId,
    scenarioId: input.scenarioId ?? '',
    calls: input.calls.map((call) => ({
      action: call.action ?? '',
      day: call.day,
      tick: call.tick,
      tool: call.tool,
    })),
    terminalHash: input.terminalHash ?? '',
    tickHashes: input.tickHashes.map((hash) => ({
      stateHash: hash.stateHash,
      tick: hash.tick,
    })),
  });
}

/** Compares two probe digests for replay equality. */
export function probeDigestsMatch(first: string, second: string): boolean {
  if (first.length === 0 || second.length === 0) return false;
  if (first.length !== second.length) return false;
  return first === second;
}

/**
 * Replay-equality harness: builds both digests for a fixed-seed run and its
 * replay, compares them and lists the tick hashes that diverged. This is the
 * callable check the CLI `replay --probe` path should use instead of leaving
 * the probe helpers unwired.
 */
export function compareProbeReplay(
  run: ProbeDigestInput,
  replay: ProbeDigestInput,
): {
  readonly matched: boolean;
  readonly runDigest: string;
  readonly replayDigest: string;
  readonly mismatchedTicks: readonly number[];
} {
  const runDigest = buildProbeDigest(run);
  const replayDigest = buildProbeDigest(replay);
  const replayHashes = new Map(
    replay.tickHashes.map((hash) => [hash.tick, hash.stateHash]),
  );
  const mismatchedTicks = run.tickHashes
    .filter((hash) => replayHashes.get(hash.tick) !== hash.stateHash)
    .map((hash) => hash.tick);
  return {
    matched:
      probeDigestsMatch(runDigest, replayDigest) &&
      mismatchedTicks.length === 0,
    runDigest,
    replayDigest,
    mismatchedTicks,
  };
}

/** Leaderboard entry carrying the ruleset its digest was built under. */
export interface ProbeLeaderboardEntry {
  readonly rulesetId: string;
  readonly digest: string;
}

/**
 * Rejects a leaderboard that mixes rulesets (plans/28 §3). With the single
 * `realism_v1` literal this is a no-op defensive guard; boards always pass.
 */
export function mixedRulesetRejection(
  entries: readonly ProbeLeaderboardEntry[],
): { readonly rejected: boolean; readonly reason: string } {
  const rulesets = new Set(entries.map((entry) => entry.rulesetId));
  if (rulesets.size > 1) {
    return {
      rejected: true,
      reason: `mixed rulesets on one leaderboard: ${[...rulesets].sort().join(', ')}`,
    };
  }
  return { rejected: false, reason: 'single ruleset' };
}
