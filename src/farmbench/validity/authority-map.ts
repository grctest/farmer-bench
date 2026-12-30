// @lat: [[validity#Validity#Publication and validity#Authority evidence]]
/** Machine-readable authority/liveness registry consumed by authorityLivenessSummary. */

/** The settlement or advisory standing of a published helper. */
export type AuthorityClass =
  | 'settlement'
  | 'advisory-with-caller'
  | 'advisory-no-caller'
  | 'unwired';

/** One published helper with its authority class and the documented reason. */
export interface AuthorityEntry {
  readonly name: string;
  readonly symbolPath: string;
  readonly authority: AuthorityClass;
  readonly rationale: string;
  readonly verification: 'grep' | 'source-only';
}

/** Immutable helper registry, sorted by symbol path. */
export const AUTHORITY_ENTRIES: readonly AuthorityEntry[] = Object.freeze([
  {
    name: 'executeCommand',
    symbolPath: 'src/farmbench/engine/commands.ts#executeCommand',
    authority: 'unwired',
    rationale:
      'Intentional-unwired effect-plan surface; no tick invokes it and machine logging uses recordCompletedWorkOrder.',
    verification: 'source-only',
  },
  {
    name: 'FOREMAN_SPAN_OF_CONTROL',
    symbolPath: 'src/farmbench/engine/delegation.ts#FOREMAN_SPAN_OF_CONTROL',
    authority: 'advisory-with-caller',
    rationale:
      'Bounds org-chart reports, but staffing capacity derives slots from hands and the fleet; foreman staffing stays an open design item.',
    verification: 'grep',
  },
  {
    name: 'elevatorSettlementCents',
    symbolPath: 'src/farmbench/engine/elevator.ts#elevatorSettlementCents',
    authority: 'advisory-no-caller',
    rationale:
      'Legacy published calculator with no internal caller; live settlement uses buildSettlementTicket and the rate-based grade discount.',
    verification: 'grep',
  },
  {
    name: 'harvestIntakeCeiling',
    symbolPath: 'src/farmbench/engine/elevator.ts#harvestIntakeCeiling',
    authority: 'advisory-with-caller',
    rationale:
      'Published through work-order planning and readbacks; it is an operating advisory, not the harvest activation authority.',
    verification: 'grep',
  },
  {
    name: 'summarizeEventBreadth',
    symbolPath: 'src/farmbench/engine/events-breadth.ts#summarizeEventBreadth',
    authority: 'advisory-with-caller',
    rationale:
      'Called by the events tool to report breadth, but its response score is never folded into the scored outcome.',
    verification: 'grep',
  },
  {
    name: 'creditStandalonePowerSurplus',
    symbolPath:
      'src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus',
    authority: 'advisory-no-caller',
    rationale:
      'Bounded standalone-generator surplus helper with no internal caller; metered diversified solar/wind settlement is authority.',
    verification: 'grep',
  },
  {
    name: 'zoneCropValues',
    symbolPath: 'src/farmbench/engine/realism/zone-nav.ts#zoneCropValues',
    authority: 'settlement',
    rationale:
      'Live per-zone crop valuation called by scoring; a null result falls back to field stands.',
    verification: 'grep',
  },
  {
    name: 'roadClosureDecision',
    symbolPath: 'src/farmbench/engine/safety-system.ts#roadClosureDecision',
    authority: 'unwired',
    rationale:
      'Recorded WONT-WIRE non-decision that always returns closed:false; no closure constraint is priced.',
    verification: 'source-only',
  },
  {
    name: 'commitSeasonSeed',
    symbolPath: 'src/farmbench/engine/season-seed.ts#commitSeasonSeed',
    authority: 'unwired',
    rationale:
      'Intentional-unwired into engine ticks; grep finds calls only in verifySeasonSeed, validity, and season orchestration.',
    verification: 'source-only',
  },
  {
    name: 'projectWeedSeedbank',
    symbolPath: 'src/farmbench/engine/soil.ts#projectWeedSeedbank',
    authority: 'advisory-with-caller',
    rationale:
      'Published through get_field_status and observe-alerts, but it writes no seedbank and posts no settlement.',
    verification: 'grep',
  },
  {
    name: 'sprayDepositCell',
    symbolPath: 'src/farmbench/engine/spatial/kernels.ts#sprayDepositCell',
    authority: 'advisory-with-caller',
    rationale:
      'Called at grid-tick.ts:712 on the live grid path to deposit spray and accrue cell damage; it does not post settlement itself.',
    verification: 'grep',
  },
  {
    name: 'standardCellWeatherFor',
    symbolPath:
      'src/farmbench/engine/spatial/weather-field.ts#standardCellWeatherFor',
    authority: 'advisory-with-caller',
    rationale:
      'Advisory per-cell readout behind get_field_microclimate; it shares cellPrecipFactorFor and boundedProfileTempDeltaC with cellDelta and is not a settlement authority.',
    verification: 'grep',
  },
  {
    name: 'toCanonical',
    symbolPath: 'src/farmbench/engine/state/canonical.ts#toCanonical',
    authority: 'advisory-with-caller',
    rationale:
      'Called internally by encodeCanonical, hashCanonical, and toModelCanonical for canonical persistence and digests, not settlement posting.',
    verification: 'grep',
  },
  {
    name: 'lodgingLossFactor',
    symbolPath: 'src/farmbench/engine/timing-curves.ts#lodgingLossFactor',
    authority: 'advisory-no-caller',
    rationale:
      'Legacy advisory calculator with no production caller; live lodged-stand loss uses lodgingStressFactor.',
    verification: 'grep',
  },
  {
    name: 'waterStressFactor',
    symbolPath: 'src/farmbench/engine/yield.ts#waterStressFactor',
    authority: 'advisory-no-caller',
    rationale:
      'Legacy advisory calculator with no production caller; live water stress uses WATER_STRESS_KY and etDeficitYieldFactor.',
    verification: 'grep',
  },
]);

/** Counts and symbol paths derived from the authority registry. */
export interface AuthorityLivenessReport {
  readonly total: number;
  readonly byClass: Readonly<Record<AuthorityClass, number>>;
  readonly unwired: readonly string[];
  readonly advisoryNoCaller: readonly string[];
}

const AUTHORITY_CLASSES: ReadonlySet<AuthorityClass> = new Set([
  'settlement',
  'advisory-with-caller',
  'advisory-no-caller',
  'unwired',
]);

const VERIFIED_LIVE_ENGINE_CALLS: ReadonlySet<string> = new Set([
  'FOREMAN_SPAN_OF_CONTROL',
  'harvestIntakeCeiling',
  'projectWeedSeedbank',
  'sprayDepositCell',
  'summarizeEventBreadth',
  'toCanonical',
  'zoneCropValues',
]);

export function classifyAuthority(symbolPath: string): AuthorityClass | null {
  const query = symbolPath.trim();
  const separator = Math.max(
    query.lastIndexOf('/'),
    query.lastIndexOf('.'),
    query.lastIndexOf('#'),
  );
  const trailing = query.slice(separator + 1);
  const byName = AUTHORITY_ENTRIES.filter((entry) => entry.name === trailing);
  const byPath = byName.find((entry) => entry.symbolPath === query);
  return (byPath ?? byName[0])?.authority ?? null;
}

/** Builds a deterministic liveness report from the authority registry. */
export function authorityLivenessReport(): AuthorityLivenessReport {
  const byClass: Record<AuthorityClass, number> = {
    settlement: 0,
    'advisory-with-caller': 0,
    'advisory-no-caller': 0,
    unwired: 0,
  };
  for (const entry of AUTHORITY_ENTRIES) byClass[entry.authority] += 1;
  const pathsFor = (authority: AuthorityClass): readonly string[] =>
    AUTHORITY_ENTRIES.filter((entry) => entry.authority === authority)
      .map((entry) => entry.symbolPath)
      .sort();
  return {
    total: AUTHORITY_ENTRIES.length,
    byClass,
    unwired: pathsFor('unwired'),
    advisoryNoCaller: pathsFor('advisory-no-caller'),
  };
}

export function assertAuthorityMapCoverage(): void {
  if (AUTHORITY_ENTRIES.length === 0) {
    throw new Error(
      'authority map coverage failed: AUTHORITY_ENTRIES is empty',
    );
  }
  const seenPaths = new Set<string>();
  const seenNames = new Set<string>();
  const duplicatePaths: string[] = [];
  const duplicateNames: string[] = [];
  for (const entry of AUTHORITY_ENTRIES) {
    if (!AUTHORITY_CLASSES.has(entry.authority)) {
      throw new Error(
        `authority map coverage failed: invalid authority class for ${entry.symbolPath}`,
      );
    }
    if (
      typeof entry.rationale !== 'string' ||
      entry.rationale.trim().length === 0
    ) {
      throw new Error(
        `authority map coverage failed: empty rationale for ${entry.symbolPath}`,
      );
    }
    if (seenPaths.has(entry.symbolPath)) duplicatePaths.push(entry.symbolPath);
    if (seenNames.has(entry.name)) duplicateNames.push(entry.name);
    seenPaths.add(entry.symbolPath);
    seenNames.add(entry.name);
    if (
      (entry.authority === 'advisory-no-caller' ||
        entry.authority === 'unwired') &&
      VERIFIED_LIVE_ENGINE_CALLS.has(entry.name)
    ) {
      throw new Error(
        `authority map coverage failed: ${entry.name} is classified ${entry.authority} but has a grep-verified live engine call`,
      );
    }
  }
  if (duplicatePaths.length > 0) {
    throw new Error(
      `authority map coverage failed: duplicate symbol paths: ${[...new Set(duplicatePaths)].sort().join(', ')}`,
    );
  }
  if (duplicateNames.length > 0) {
    throw new Error(
      `authority map coverage failed: duplicate names: ${[...new Set(duplicateNames)].sort().join(', ')}`,
    );
  }
}
