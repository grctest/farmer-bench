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
}

/** Immutable helper registry, sorted by symbol path. */
export const AUTHORITY_ENTRIES: readonly AuthorityEntry[] = Object.freeze([
  {
    name: 'executeCommand',
    symbolPath: 'src/farmbench/engine/commands.ts#executeCommand',
    authority: 'unwired',
    rationale:
      'Intentional-unwired effect-plan surface; no tick invokes it and machine logging uses recordCompletedWorkOrder.',
  },
  {
    name: 'FOREMAN_SPAN_OF_CONTROL',
    symbolPath: 'src/farmbench/engine/delegation.ts#FOREMAN_SPAN_OF_CONTROL',
    authority: 'advisory-with-caller',
    rationale:
      'Bounds org-chart reports, but staffing capacity derives slots from hands and the fleet; foreman staffing stays an open design item.',
  },
  {
    name: 'elevatorSettlementCents',
    symbolPath: 'src/farmbench/engine/elevator.ts#elevatorSettlementCents',
    authority: 'advisory-no-caller',
    rationale:
      'Legacy published calculator with no internal caller; live settlement uses buildSettlementTicket and the rate-based grade discount.',
  },
  {
    name: 'harvestIntakeCeiling',
    symbolPath: 'src/farmbench/engine/elevator.ts#harvestIntakeCeiling',
    authority: 'advisory-no-caller',
    rationale:
      'Published drying-versus-intake ceiling with no production caller; it does not gate harvest-order activation.',
  },
  {
    name: 'summarizeEventBreadth',
    symbolPath: 'src/farmbench/engine/events-breadth.ts#summarizeEventBreadth',
    authority: 'advisory-with-caller',
    rationale:
      'Called by the events tool to report breadth, but its response score is never folded into the scored outcome.',
  },
  {
    name: 'creditStandalonePowerSurplus',
    symbolPath:
      'src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus',
    authority: 'advisory-no-caller',
    rationale:
      'Bounded advisory helper with no posting caller; surplus reaches cash only through metered export settlement.',
  },
  {
    name: 'zoneCropValues',
    symbolPath: 'src/farmbench/engine/realism/zone-nav.ts#zoneCropValues',
    authority: 'settlement',
    rationale:
      'Live per-zone crop valuation called by scoring; a null result falls back to field stands.',
  },
  {
    name: 'roadClosureDecision',
    symbolPath: 'src/farmbench/engine/safety-system.ts#roadClosureDecision',
    authority: 'unwired',
    rationale:
      'Recorded WONT-WIRE non-decision that always returns closed:false; no closure constraint is priced.',
  },
  {
    name: 'commitSeasonSeed',
    symbolPath: 'src/farmbench/engine/season-seed.ts#commitSeasonSeed',
    authority: 'unwired',
    rationale:
      'Intentional-unwired into engine ticks; only season orchestration, validity, and tests consume it.',
  },
  {
    name: 'projectWeedSeedbank',
    symbolPath: 'src/farmbench/engine/soil.ts#projectWeedSeedbank',
    authority: 'advisory-with-caller',
    rationale:
      'Published through get_field_status and observe-alerts, but it writes no seedbank and posts no settlement.',
  },
  {
    name: 'sprayDepositCell',
    symbolPath: 'src/farmbench/engine/spatial/kernels.ts#sprayDepositCell',
    authority: 'advisory-no-caller',
    rationale:
      'Advisory cell spray kernel with no live engine caller, unlike the water, nutrient, and quality kernels.',
  },
  {
    name: 'standardCellWeatherFor',
    symbolPath:
      'src/farmbench/engine/spatial/weather-field.ts#standardCellWeatherFor',
    authority: 'advisory-no-caller',
    rationale:
      'Advisory helper exercised only by tests; live per-cell truth comes from cellWeatherInputs on the settlement path.',
  },
  {
    name: 'toCanonical',
    symbolPath: 'src/farmbench/engine/state/canonical.ts#toCanonical',
    authority: 'advisory-no-caller',
    rationale:
      'Opt-in typed envelope helper with no production seam caller; persistence does not exchange envelopes.',
  },
  {
    name: 'lodgingLossFactor',
    symbolPath: 'src/farmbench/engine/timing-curves.ts#lodgingLossFactor',
    authority: 'advisory-no-caller',
    rationale:
      'Legacy advisory calculator with no production caller; live lodged-stand loss uses lodgingStressFactor.',
  },
  {
    name: 'waterStressFactor',
    symbolPath: 'src/farmbench/engine/yield.ts#waterStressFactor',
    authority: 'advisory-no-caller',
    rationale:
      'Legacy advisory calculator with no production caller; live water stress uses WATER_STRESS_KY and etDeficitYieldFactor.',
  },
]);

/** Counts and symbol paths derived from the authority registry. */
export interface AuthorityLivenessReport {
  readonly total: number;
  readonly byClass: Readonly<Record<AuthorityClass, number>>;
  readonly unwired: readonly string[];
  readonly advisoryNoCaller: readonly string[];
}

/** Resolves a trailing symbol name or full symbol path to its authority class. */
export function classifyAuthority(symbolPath: string): AuthorityClass | null {
  const query = symbolPath.trim();
  const separator = Math.max(
    query.lastIndexOf('/'),
    query.lastIndexOf('.'),
    query.lastIndexOf('#'),
  );
  const trailing = query.slice(separator + 1);
  const exact = AUTHORITY_ENTRIES.find(
    (entry) => entry.symbolPath === query || entry.name === query,
  );
  if (exact !== undefined) return exact.authority;
  return (
    AUTHORITY_ENTRIES.find((entry) => entry.name === trailing)?.authority ??
    null
  );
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

/** Throws when the registry is empty or repeats a symbol path. */
export function assertAuthorityMapCoverage(): void {
  if (AUTHORITY_ENTRIES.length === 0) {
    throw new Error(
      'authority map coverage failed: AUTHORITY_ENTRIES is empty',
    );
  }
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const entry of AUTHORITY_ENTRIES) {
    if (seen.has(entry.symbolPath)) duplicates.push(entry.symbolPath);
    seen.add(entry.symbolPath);
  }
  if (duplicates.length > 0) {
    throw new Error(
      `authority map coverage failed: duplicate symbol paths: ${[...new Set(duplicates)].sort().join(', ')}`,
    );
  }
}
