/**
 * Resolves catalog-backed run configuration and applies it to the opening farm.
 *
 * Difficulty and observability are explicit run inputs. They change starting
 * capital, event frequency and observation fidelity, never rules or scoring.
 * The canonical `standard` selection is byte-for-byte identical to the old
 * opening state because its catalog values match the frozen start.
 */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { DEFAULT_ENABLED_EXTREME_PACK } from './calibrated-weather.ts';
import { postLedgerEntry } from './ledger.ts';
import type {
  DifficultyTier,
  FarmState,
  LivestockDetail,
  ObservabilityLevel,
  PerturbationProfileId,
  RulesetId,
  RunConfigState,
  SpatialCellM,
  SpatialConfig,
} from './state/types.ts';

/** Structured run config selection exchanged between run config callers. */
export interface RunConfigSelection {
  readonly rulesetId?: RulesetId;
  readonly spatial?: Partial<SpatialConfig>;
  readonly livestockDetail?: LivestockDetail;
  readonly difficulty?: DifficultyTier;
  readonly observability?: ObservabilityLevel;
  readonly perturbationProfile?: PerturbationProfileId;
  readonly profileIds?: readonly string[];
  /** Calibrated extreme ids to arm; defaults to every calibrated extreme. */
  readonly enabledExtremePack?: readonly string[];
  readonly disasterCampaign?: {
    readonly campaignId: string;
    readonly startDay: number;
  };
  /**
   * Opt-in flag enabling the nightly disposal-compounding clock under the
   * `standard` ruleset. Default off: the canonical `standard` scenario keeps
   * the flat-15k dispose path byte-identical for comparability, while the
   * Night tick still publishes the deadline/would-be charge/enteric pressure
   * via `disposalCompoundingPreview`. Set true only for opt-in runs.
   */
  readonly enableDisposalCompounding?: boolean;
}

declare module './state/advanced-systems-state.ts' {
  interface RunConfigState {
    readonly enabledExtremePack?: readonly string[];
    readonly weatherSeed?: string;
    readonly activeDisasterCampaign?: {
      readonly campaignId: string;
      readonly startDay: number;
    };
    /**
     * Opt-in disposal-compounding flag threaded from `RunConfigSelection`.
     * Absent/false keeps `standard` on the flat dispose path; the resolved
     * config carries it so `applyRunConfigToState` can stamp extended state.
     */
    readonly enableDisposalCompounding?: boolean;
  }
}

// @lat: [[architecture#Architecture#Rulesets and comparability]]
// @lat: [[design-decisions#Design decisions#Realism behind data presence]]
/**
 * Legacy-identical spatial defaults for `standard`: no zones, no grid.
 *
 * Purpose: the absence-of-data contract that keeps standard runs hash-identical
 * with or without realism code. Owner: engine/run-config.ts.
 * Sync: cellM is in metres; keep aligned with REALISM_SPATIAL and the --ruleset
 * / --cellM flags. Never mix rulesets on one leaderboard.
 */
export const STANDARD_SPATIAL = {
  cellM: 10,
  zonesEnabled: false,
  gridEnabled: false,
} as const satisfies SpatialConfig;

/**
 * Full-fidelity spatial defaults for `realism_v1`: 1 m zones and grid on.
 *
 * Purpose: the opt-in presence contract for realism state and the 1 m cell
 * grid. Owner: engine/run-config.ts. Sync: cellM is in metres; keep in step
 * with STANDARD_SPATIAL, --ruleset / --cellM and resolveSpatialConfig. Never
 * mix rulesets on one leaderboard.
 */
export const REALISM_SPATIAL = {
  cellM: 1,
  zonesEnabled: true,
  gridEnabled: true,
} as const satisfies SpatialConfig;

const VALID_RULESETS: ReadonlySet<string> = new Set(['standard', 'realism_v1']);
const VALID_LIVESTOCK: ReadonlySet<string> = new Set([
  'herd',
  'cohort',
  'individual',
]);

// @lat: [[catalog#Catalogs and run configuration#Run configuration]]
/** Crops whose catalog harvest window opens in the following crop year. */
export const HARVEST_HORIZON_REQUIREMENTS: Readonly<Record<string, number>> = {
  winter_wheat: 730,
};

/** Published run horizon (days) needed to reach a crop's harvest window. */
export function requiredHarvestHorizonDays(
  cropId: string,
  yearOffset: number = 0,
): number | undefined {
  const published = HARVEST_HORIZON_REQUIREMENTS[cropId];
  if (published !== undefined) return published;
  if (yearOffset >= 1) return (yearOffset + 1) * 365;
  return undefined;
}

/**
 * Parses the ruleset id at the CLI/trust boundary, failing closed.
 *
 * Purpose: decides which systems may allocate extended state, so a misspelled
 * ruleset can never silently yield a non-comparable run. Owner:
 * engine/run-config.ts. Sync: accept only 'standard' | 'realism_v1'
 * (VALID_RULESETS, the --ruleset flag); keep in step with the spatial defaults
 * and never mix rulesets on one leaderboard.
 */
export function parseRulesetId(value: string): RulesetId {
  if (!VALID_RULESETS.has(value)) {
    throw new RangeError('--ruleset must be one of standard, realism_v1.');
  }
  return value as RulesetId;
}

/**
 * Parses the grid cell size in metres, failing closed.
 *
 * Purpose: bounds the opt-in spatial grid to published resolutions before it
 * reaches resolveSpatialConfig. Owner: engine/run-config.ts.
 * Sync: accept only 1 | 5 | 10 metres (--cellM, SpatialCellM and the inline
 * guards); realism_v1 defaults to 1 m, standard to 10 m with grid off.
 */
export function parseSpatialCellM(value: string): SpatialCellM {
  const parsed = Number(value);
  if (parsed !== 1 && parsed !== 5 && parsed !== 10) {
    throw new RangeError('--cellM must be one of 1, 5, 10.');
  }
  return parsed;
}

/**
 * Parses the livestock fidelity level, failing closed.
 *
 * Purpose: selects herd/cohort/individual detail before extended herd state is
 * allocated. Owner: engine/run-config.ts.
 * Sync: accept only 'herd' | 'cohort' | 'individual' (VALID_LIVESTOCK and the
 * --livestock-detail flag); standard runs must stay herd-identical.
 */
export function parseLivestockDetail(value: string): LivestockDetail {
  if (!VALID_LIVESTOCK.has(value)) {
    throw new RangeError(
      '--livestock-detail must be one of herd, cohort, individual.',
    );
  }
  return value as LivestockDetail;
}

/**
 * Resolves spatial config with legacy-identical defaults:
 * `standard` forces zones/grid off; `realism_v1` defaults to 1m + enabled.
 * An explicit cellM is honored only for `realism_v1`; standard always keeps
 * the canonical 10 m so an explicit flag stays bit-identical to the default.
 */
export function resolveSpatialConfig(
  ruleset: RulesetId,
  override?: Partial<SpatialConfig>,
): SpatialConfig {
  const base = ruleset === 'realism_v1' ? REALISM_SPATIAL : STANDARD_SPATIAL;
  const cellM = override?.cellM ?? base.cellM;
  if (cellM !== 1 && cellM !== 5 && cellM !== 10) {
    throw new RangeError('spatial.cellM must be one of 1, 5, 10.');
  }
  if (ruleset === 'standard') {
    return {
      cellM: STANDARD_SPATIAL.cellM,
      zonesEnabled: false,
      gridEnabled: false,
    };
  }
  return {
    cellM,
    zonesEnabled: override?.zonesEnabled ?? base.zonesEnabled,
    gridEnabled: override?.gridEnabled ?? base.gridEnabled,
  };
}

// @lat: [[livestock#Livestock and apiary#Detail levels]]
/** Resolves livestock fidelity with legacy-identical default (`herd`). */
export function resolveLivestockDetail(
  ruleset: RulesetId,
  override?: LivestockDetail,
): LivestockDetail {
  if (override !== undefined) {
    if (!VALID_LIVESTOCK.has(override)) {
      throw new RangeError(
        'livestock.detail must be herd, cohort or individual.',
      );
    }
    if (ruleset === 'standard' && override !== 'herd') {
      throw new RangeError(
        "standard ruleset requires livestock.detail 'herd'; use realism_v1 for cohort or individual detail.",
      );
    }
    return override;
  }
  return ruleset === 'realism_v1' ? 'cohort' : 'herd';
}

/** Shared fallback shock multiplier constant used across run config calculations. */
export const FALLBACK_SHOCK_MULTIPLIER = {
  standard: 1,
  hard: 1.5,
  stress: 2.5,
} as const satisfies Readonly<Record<DifficultyTier, number>>;

/**
 * Fallback parcel-quality multiplier by difficulty. Standard is frozen at 1;
 * harder tiers reduce owned-parcel market values.
 */
export const FALLBACK_PARCEL_QUALITY = {
  standard: 1,
  hard: 0.9,
  stress: 0.8,
} as const satisfies Readonly<Record<DifficultyTier, number>>;

/** Shared fallback starting capital constant used across run config calculations. */
export const FALLBACK_STARTING_CAPITAL = {
  standard: 10_000_000,
  hard: 6_500_000,
  stress: 4_000_000,
} as const satisfies Readonly<Record<DifficultyTier, number>>;

/** Shared fallback observability constant used across run config calculations. */
export const FALLBACK_OBSERVABILITY: Readonly<
  Record<
    ObservabilityLevel,
    {
      readonly noisePct: number;
      readonly delayHours: number;
      readonly missingRecordPct: number;
      readonly ambiguousAlertPct: number;
    }
  >
> = {
  full: {
    noisePct: 0,
    delayHours: 0,
    missingRecordPct: 0,
    ambiguousAlertPct: 0,
  },
  noisy: {
    noisePct: 8,
    delayHours: 0,
    missingRecordPct: 5,
    ambiguousAlertPct: 50,
  },
  delayed: {
    noisePct: 5,
    delayHours: 24,
    missingRecordPct: 10,
    ambiguousAlertPct: 25,
  },
};

// @lat: [[catalog#Catalogs and run configuration#Run configuration]]
// @lat: [[navigation#Navigation guide#Data and configuration]]
/**
 * Resolves a complete run config from the loaded run-modes catalog.
 * Unknown labels fail closed instead of silently falling back to standard.
 */
export function resolveRunConfig(
  catalog: LoadedCatalogBundle,
  selection: RunConfigSelection = {},
): RunConfigState {
  const rulesetId: RulesetId = selection.rulesetId ?? 'standard';
  if (!VALID_RULESETS.has(rulesetId)) {
    throw new RangeError(`unknown ruleset: ${rulesetId}`);
  }
  const spatial = resolveSpatialConfig(rulesetId, selection.spatial);
  const livestockDetail = resolveLivestockDetail(
    rulesetId,
    selection.livestockDetail,
  );
  const difficulty = selection.difficulty ?? 'standard';
  const tier = catalog.runModes?.difficulty_tiers.find(
    (candidate) => candidate.id === difficulty,
  );
  if (catalog.runModes !== undefined && tier === undefined) {
    throw new RangeError(`unknown difficulty tier: ${difficulty}`);
  }
  const observability =
    selection.observability ?? tier?.default_observability ?? 'full';
  const level = catalog.runModes?.observability_levels.find(
    (candidate) => candidate.id === observability,
  );
  if (catalog.runModes !== undefined && level === undefined) {
    throw new RangeError(`unknown observability level: ${observability}`);
  }
  const noise = FALLBACK_OBSERVABILITY[observability];
  const shockMultiplier =
    tier?.shock_frequency_multiplier ?? FALLBACK_SHOCK_MULTIPLIER[difficulty];
  const profileIds = [
    ...new Set([
      ...(selection.profileIds ?? []),
      `difficulty:${difficulty}`,
      `observability:${observability}`,
    ]),
  ];
  return {
    rulesetId,
    spatial,
    livestock: { detail: livestockDetail },
    difficulty,
    ...(selection.enableDisposalCompounding === undefined
      ? {}
      : { enableDisposalCompounding: selection.enableDisposalCompounding }),
    observability,
    ...(selection.perturbationProfile === undefined
      ? {}
      : { perturbationProfile: selection.perturbationProfile }),
    profileIds,
    enabledExtremePack:
      selection.enabledExtremePack ?? DEFAULT_ENABLED_EXTREME_PACK,
    ...(selection.disasterCampaign === undefined
      ? {}
      : { activeDisasterCampaign: selection.disasterCampaign }),
    // The run-config invariant bounds the stored multiplier to [0, 1]. Higher
    // tier multipliers are derived from `difficulty` by the event system.
    ...(shockMultiplier <= 1
      ? { shockFrequencyMultiplier: shockMultiplier }
      : {}),
    forecastSkillPct: tier?.forecast_skill_pct ?? 65,
    noisePct: level?.noise_pct ?? noise.noisePct,
    delayHours: level?.delay_hours ?? noise.delayHours,
    missingRecordPct: level?.missing_record_pct ?? noise.missingRecordPct,
    ambiguousAlertPct: level?.ambiguous_alert_pct ?? noise.ambiguousAlertPct,
  };
}

/**
 * True when a resolved config only restates canonical standard defaults.
 * Such a config must not be stamped onto hashed farm state: an explicitly
 * selected standard run has to stay bit-identical to the default opening.
 */
export function isCanonicalStandardConfig(config: RunConfigState): boolean {
  const canonicalProfiles = new Set([
    'difficulty:standard',
    'observability:full',
  ]);
  return (
    config.rulesetId === 'standard' &&
    (config.difficulty ?? 'standard') === 'standard' &&
    (config.observability ?? 'full') === 'full' &&
    config.perturbationProfile === undefined &&
    config.spatial?.cellM === 10 &&
    config.spatial?.zonesEnabled === false &&
    config.spatial?.gridEnabled === false &&
    (config.livestock?.detail ?? 'herd') === 'herd' &&
    (config.profileIds ?? []).every((id) => canonicalProfiles.has(id)) &&
    (config.shockFrequencyMultiplier ?? 1) === 1 &&
    (config.enableDisposalCompounding ?? false) === false
  );
}

/** Event-frequency multiplier for a run, deriving higher tiers from `difficulty`. */
export function shockFrequencyMultiplierFor(
  config: RunConfigState | undefined,
): number {
  const stored = config?.shockFrequencyMultiplier;
  if (
    stored !== undefined &&
    Number.isFinite(stored) &&
    stored >= 0 &&
    stored <= 1
  ) {
    return stored;
  }
  return FALLBACK_SHOCK_MULTIPLIER[config?.difficulty ?? 'standard'] ?? 1;
}

/** Starting cash published for a difficulty tier in the run-modes catalog. */
export function startingCapitalCentsFor(
  catalog: LoadedCatalogBundle,
  difficulty: DifficultyTier,
): number {
  return (
    catalog.runModes?.difficulty_tiers.find(
      (candidate) => candidate.id === difficulty,
    )?.starting_capital_cents ?? FALLBACK_STARTING_CAPITAL[difficulty]
  );
}

export function publishWeatherSeed(state: FarmState, seed: string): FarmState {
  if (state.runConfig?.weatherSeed === seed) return state;
  return {
    ...state,
    runConfig: { ...state.runConfig, weatherSeed: seed },
  };
}

/**
 * Applies a resolved run config to an opening state. Ledger cash and owner
 * equity move together so the opening balance still reconciles.
 */
export function applyRunConfigToState(
  state: FarmState,
  config: RunConfigState,
  catalog: LoadedCatalogBundle,
): FarmState {
  const targetCash = startingCapitalCentsFor(
    catalog,
    config.difficulty ?? 'standard',
  );
  const delta = targetCash - state.finance.cashCents;
  const ledger =
    delta === 0
      ? state.ledger
      : postLedgerEntry(
          state.ledger,
          state.clock,
          'Run configuration capital adjustment',
          [
            {
              accountId: 'cash',
              direction: delta > 0 ? 'debit' : 'credit',
              amountCents: Math.abs(delta),
            },
            {
              accountId: 'owner_equity',
              direction: delta > 0 ? 'credit' : 'debit',
              amountCents: Math.abs(delta),
            },
          ],
        );
  const parcelMultiplier =
    FALLBACK_PARCEL_QUALITY[config.difficulty ?? 'standard'];
  const land =
    parcelMultiplier === 1
      ? state.land
      : {
          ...state.land,
          parcels: state.land.parcels.map((parcel) =>
            parcel.tenure === 'owned' && parcel.marketValueCents !== undefined
              ? {
                  ...parcel,
                  marketValueCents: Math.round(
                    parcel.marketValueCents * parcelMultiplier,
                  ),
                }
              : parcel,
          ),
        };
  const climate =
    config.enabledExtremePack === undefined
      ? state.climate
      : {
          ...state.climate,
          enabledExtremePack: config.enabledExtremePack,
        };
  const extendedSystems =
    config.enableDisposalCompounding === undefined
      ? state.extendedSystems
      : {
          ...state.extendedSystems,
          enableDisposalCompounding: config.enableDisposalCompounding,
        };
  return {
    ...state,
    finance: { ...state.finance, cashCents: targetCash },
    ledger,
    land,
    ...(climate === undefined ? {} : { climate }),
    ...(extendedSystems === undefined ? {} : { extendedSystems }),
    runConfig: config,
  };
}
