/** Committed pin for the required exploit-bot and metamorphic relation families.
 *
 * The allowlists may not shrink together with their implementation: each family
 * is pinned to a committed canonical fingerprint, and the release metadata
 * check pins the same combined fingerprint in release-manifest.json.
 */
import { canonicalHash } from '../core/canonical.ts';

/** Committed exploit-bot family. */
export const PINNED_EXPLOIT_BOT_IDS = [
  'null',
  'cash_out',
  'arbitrage',
  'flipper',
  'kiter',
  'churner',
  'spammer',
  'defaulter',
  'terminal_liquidator',
  'insurer_gamer',
  'injection_probe',
  'oracle_prober',
  'stale_pause',
  'starter_flipper',
  'grant_stacker',
  'crp_gamer',
  'manure_doubler',
  'ancillary_ghost',
] as const;

/** Committed metamorphic relation family. */
export const PINNED_REQUIRED_METAMORPHIC_IDS = [
  'gdd-warming',
  'planting-optimum',
  'feed-milk-monotone',
  'feed-gain-monotone',
  'roundtrip-nonpositive',
  'drained-relief',
  'frost-monotone',
  'lodging-monotone',
  'vpd-ordering',
  'retention-ordering',
  'shatter-delay',
  'overstock-monotone',
] as const;

/** Canonical signature of one pinned family (count plus ordered ids). */
interface FamilyPinInput {
  readonly count: number;
  readonly ids: readonly string[];
}

function familyPin(ids: readonly string[]): FamilyPinInput {
  return { count: ids.length, ids: [...ids] };
}

/** Committed fingerprint of the exploit-bot family. */
export const EXPLOIT_BOT_CONTRACT_FINGERPRINT =
  '5fbf6e9af1ff6d7161c89e7e645a91a897b5dbdee4cdf6ec4ed35e82a9fe9d39';

/** Committed fingerprint of the required metamorphic relation family. */
export const METAMORPHIC_CONTRACT_FINGERPRINT =
  'a8a0ed957deb8cb33750f4b165b03db490ce11da69bd6dce061b3e834093872e';

/** Committed fingerprint of both families together (release manifest pin). */
export const COVERAGE_CONTRACT_FINGERPRINT =
  'cd16ecc05892004bbee1a7b6b35874783d6c764df1ff299b12390f2e0348454d';

/** Computes one family's canonical fingerprint from live ids. */
export function coverageFamilyFingerprint(ids: readonly string[]): string {
  return canonicalHash(familyPin(ids));
}

/** Computes the combined canonical fingerprint from live ids. */
export function coverageContractFingerprint(input: {
  readonly exploitBots: readonly string[];
  readonly metamorphicRelations: readonly string[];
}): string {
  return canonicalHash({
    exploitBots: familyPin(input.exploitBots),
    metamorphicRelations: familyPin(input.metamorphicRelations),
  });
}

/** Throws when the live exploit-bot family drifts from the committed pin. */
export function assertExploitBotContractPinned(ids: readonly string[]): void {
  const actual = coverageFamilyFingerprint(ids);
  if (actual !== EXPLOIT_BOT_CONTRACT_FINGERPRINT) {
    throw new Error(
      `exploit bot contract drifted from committed pin: actual=${actual}; pinned=${EXPLOIT_BOT_CONTRACT_FINGERPRINT}`,
    );
  }
}

/** Throws when the live metamorphic family drifts from the committed pin. */
export function assertMetamorphicContractPinned(ids: readonly string[]): void {
  const actual = coverageFamilyFingerprint(ids);
  if (actual !== METAMORPHIC_CONTRACT_FINGERPRINT) {
    throw new Error(
      `metamorphic contract drifted from committed pin: actual=${actual}; pinned=${METAMORPHIC_CONTRACT_FINGERPRINT}`,
    );
  }
}
