/**
 * Resolves catalog-backed run configuration and applies it to the opening farm.
 * Runs use one realism mode (1 m spatial truth, zones and grid on, individual
 * livestock detail); difficulty and observability never change rules or scoring.
 */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { hashCatalogBundle } from '../catalog/loader.ts';
import { DEFAULT_ENABLED_EXTREME_PACK } from './calibrated-weather.ts';
import { postLedgerEntry } from './ledger.ts';
import type {
  DifficultyTier,
  FarmState,
  LivestockDetail,
  ObservabilityLevel,
  PerturbationProfileId,
  RunConfigState,
  SpatialConfig,
} from './state/types.ts';

/** Structured run config selection exchanged between run config callers. */
export interface RunConfigSelection {
  readonly spatial?: Partial<SpatialConfig>;
  readonly livestockDetail?: LivestockDetail;
  readonly difficulty?: DifficultyTier;
  readonly observability?: ObservabilityLevel;
  readonly perturbationProfile?: PerturbationProfileId;
  readonly profileIds?: readonly string[];
  /** Calibrated extreme ids to arm; defaults to every calibrated extreme. */
  readonly enabledExtremePack?: readonly string[];
  /**
   * Seeded summer heat-spike draw; defaults on. Set false for a same-seed
   * counterfactual with the spike cancelled.
   */
  readonly heatSpikeEnabled?: boolean;
  /** Opt in to advancing the reserved per-cell raster layers on grid ticks. */
  readonly enableReservedRasterKernels?: boolean;
  /** Opt in to deriving the NAV power availability bucket from power state. */
  readonly enablePowerAvailabilityBucket?: boolean;
  readonly polygonCoverageMaskingEnabled?: boolean;
  readonly coverageGeometryFromFieldEnabled?: boolean;
  readonly liveHazardTriggersEnabled?: boolean;
  readonly strictResumeObservedEnabled?: boolean;
  readonly autoActivateIrrigationEnabled?: boolean;
  /** Reserve one-off chore hours from scheduling; false preserves legacy capacity. */
  readonly choreReserveEnabled?: boolean;
  readonly sprayStandingPricingEnabled?: boolean;
  readonly strictLODEnforcementEnabled?: boolean;
  /** Spray label policy; standard (the default) prices cuts, strict refuses. */
  readonly labelPolicy?: 'strict' | 'standard';
  /**
   * Refuse a spray booking whose ticket is incomplete. Off by default so
   * legacy runs still book blank tickets; on, an incomplete ticket returns
   * `INCOMPLETE_TICKET` with the missing fields.
   */
  readonly requireSprayTicketComplete?: boolean;
  readonly shardParityCheckEnabled?: boolean;
  readonly microclimateGridCouplingEnabled?: boolean;
  readonly variableRegimeEnabled?: boolean;
  readonly enableVariableRegime?: boolean;
  /**
   * Seed-varied opening scenario id. Purpose: lets the public run surface
   * select a deterministic non-canonical opening; defaults to `standard`.
   * Owner: run-config; Sync: resolved from `opening-scenarios.ts` and recorded
   * here as provenance.
   */
  readonly openingScenarioId?: string;
  /**
   * Scored run horizon in days. Purpose: a longer multi-year horizon lets
   * perennial blocks reach bearing instead of treating one 365-day year as the
   * only horizon. Owner: run-config; Sync: read by `perennialRunHorizonYears`.
   */
  readonly runHorizonDays?: number;
  readonly disasterCampaign?: {
    readonly campaignId: string;
    readonly startDay: number;
  };
  /**
   * Arms one calibrated major flood on a chosen day so a fixed-seed year can
   * exercise the flood-recovery loop even when the 8% natural draw misses.
   */
  readonly floodScenario?: {
    readonly startDay: number;
  };
  /**
   * Arms one catalog `price_spike` on a chosen day so a fixed-seed year can
   * exercise the price-spike sale loop even when the 20% natural draw misses.
   */
  readonly priceSpikeScenario?: {
    readonly startDay: number;
  };
  /**
   * Arms a named catalog supply shock at run creation so a fixed-seed
   * validation year exercises an input shock even when the annual draw misses.
   */
  readonly supplyShockScenario?: {
    readonly shockId: string;
  };
}

declare module './state/advanced-systems-state.ts' {
  interface RunConfigState {
    readonly enabledExtremePack?: readonly string[];
    readonly heatSpikeEnabled?: boolean;
    readonly enableReservedRasterKernels?: boolean;
    readonly enablePowerAvailabilityBucket?: boolean;
    readonly liveHazardTriggersEnabled?: boolean;
    readonly polygonCoverageMaskingEnabled?: boolean;
    readonly coverageGeometryFromFieldEnabled?: boolean;
    readonly strictResumeObservedEnabled?: boolean;
    readonly autoActivateIrrigationEnabled?: boolean;
    readonly choreReserveEnabled?: boolean;
    readonly sprayStandingPricingEnabled?: boolean;
    readonly strictLODEnforcementEnabled?: boolean;
    readonly labelPolicy?: 'strict' | 'standard';
    readonly requireSprayTicketComplete?: boolean;
    readonly shardParityCheckEnabled?: boolean;
    readonly microclimateGridCouplingEnabled?: boolean;
    readonly variableRegimeEnabled?: boolean;
    readonly enableVariableRegime?: boolean;
    readonly openingScenarioId?: string;
    readonly weatherSeed?: string;
    readonly runHorizonDays?: number;
    readonly activeDisasterCampaign?: {
      readonly campaignId: string;
      readonly startDay: number;
    };
    readonly activeFloodScenario?: {
      readonly startDay: number;
    };
    readonly activePriceSpikeScenario?: {
      readonly startDay: number;
    };
    readonly activeSupplyShockScenario?: {
      readonly shockId: string;
    };
  }
}

// @lat: [[architecture#Architecture#Rulesets and comparability]]
// @lat: [[design-decisions#Design decisions#Realism behind data presence]]
/**
 * Spatial defaults for the single realism mode: 1 m zones and grid on.
 */
export const SPATIAL_DEFAULTS = {
  cellM: 1,
  zonesEnabled: true,
  gridEnabled: true,
} as const satisfies SpatialConfig;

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

/** Resolves spatial config from realism defaults with a clamped cell size. */
export function resolveSpatialConfig(
  override?: Partial<SpatialConfig>,
): SpatialConfig {
  const cellM = override?.cellM ?? SPATIAL_DEFAULTS.cellM;
  if (cellM !== 1 && cellM !== 5 && cellM !== 10) {
    throw new RangeError('spatial.cellM must be one of 1, 5, 10.');
  }
  // Single realism mode: zones and grid are always on, so a caller cannot
  // disable them into a stored-but-unread toggle. Any override is ignored.
  return {
    cellM,
    zonesEnabled: SPATIAL_DEFAULTS.zonesEnabled,
    gridEnabled: SPATIAL_DEFAULTS.gridEnabled,
  };
}

// @lat: [[livestock#Livestock and apiary#Detail levels]]
/** Resolves livestock fidelity with the realism default (`individual`). */
export function resolveLivestockDetail(
  override?: LivestockDetail,
): LivestockDetail {
  if (override !== undefined) {
    if (!VALID_LIVESTOCK.has(override)) {
      throw new RangeError(
        'livestock.detail must be herd, cohort or individual.',
      );
    }
    return override;
  }
  return 'individual';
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
  missing: {
    noisePct: 0,
    delayHours: 0,
    missingRecordPct: 20,
    ambiguousAlertPct: 0,
  },
};

/** Validates a positive integer run horizon in days. */
function normalizeRunHorizonDays(days: number): number {
  if (!Number.isSafeInteger(days) || days < 1) {
    throw new RangeError('runHorizonDays must be a positive integer');
  }
  return days;
}

/** Validates a fixed-seed flood arm day against the 365-day horizon. */
export function normalizeFloodScenario(input: { readonly startDay: number }): {
  readonly startDay: number;
} {
  if (
    !Number.isSafeInteger(input.startDay) ||
    input.startDay < 1 ||
    input.startDay > 365
  ) {
    throw new RangeError('floodScenario.startDay must be an integer in 1..365');
  }
  return { startDay: input.startDay };
}

/** Validates a fixed-seed price-spike arm day against the 365-day horizon. */
export function normalizePriceSpikeScenario(input: {
  readonly startDay: number;
}): { readonly startDay: number } {
  if (
    !Number.isSafeInteger(input.startDay) ||
    input.startDay < 1 ||
    input.startDay > 365
  ) {
    throw new RangeError(
      'priceSpikeScenario.startDay must be an integer in 1..365',
    );
  }
  return { startDay: input.startDay };
}

/** Validates a fixed-seed supply-shock scenario's catalog shock id. */
export function normalizeSupplyShockScenario(input: {
  readonly shockId: string;
}): { readonly shockId: string } {
  if (typeof input.shockId !== 'string' || input.shockId.length === 0) {
    throw new RangeError(
      'supplyShockScenario.shockId must be a non-empty catalog shock id',
    );
  }
  return { shockId: input.shockId };
}

/** Shock-frequency multiplier published for a difficulty tier in the catalog. */
export function shockMultiplierForTier(
  catalog: LoadedCatalogBundle,
  difficulty: DifficultyTier,
): number {
  const tier = catalog.runModes?.difficulty_tiers.find(
    (candidate) => candidate.id === difficulty,
  );
  if (catalog.runModes !== undefined && tier === undefined) {
    throw new RangeError(`unknown difficulty tier: ${difficulty}`);
  }
  return (
    tier?.shock_frequency_multiplier ?? FALLBACK_SHOCK_MULTIPLIER[difficulty]
  );
}

/**
 * Bakes a difficulty tier's shock-frequency weighting into the catalog's event
 * annual probabilities (clamped to 1) and records the tier on the bundle so the
 * event system skips its own dynamic multiplier instead of applying the shock
 * weighting twice. The returned bundle is a deep copy with an updated content
 * hash so the run record never claims a tier used the standard catalog. Only
 * event probabilities are reweighted; rules and scoring are untouched.
 */
export function weightCatalogEventsForDifficulty(
  catalog: LoadedCatalogBundle,
  difficulty: DifficultyTier,
): LoadedCatalogBundle {
  const weightedFor = catalog.events.weighted_for_tier;
  if (weightedFor === difficulty) return catalog;
  if (weightedFor !== undefined) {
    throw new RangeError(
      `catalog is already weighted for difficulty tier ${weightedFor}, not ${difficulty}`,
    );
  }
  const multiplier = shockMultiplierForTier(catalog, difficulty);
  if (multiplier === 1) return catalog;
  const clone = structuredClone(catalog) as LoadedCatalogBundle;
  const events = {
    ...clone.events,
    events: clone.events.events.map((event) => ({
      ...event,
      annual_probability: Math.min(1, event.annual_probability * multiplier),
    })),
    weighted_for_tier: difficulty,
  };
  return {
    ...clone,
    events,
    hash: hashCatalogBundle({ ...clone, events }),
  };
}

/**
 * Resolves a complete run config from the loaded run-modes catalog.
 * Unknown labels fail closed instead of silently falling back to a default.
 */
export function resolveRunConfig(
  catalog: LoadedCatalogBundle,
  selection: RunConfigSelection = {},
): RunConfigState {
  const spatial = resolveSpatialConfig(selection.spatial);
  const openingScenarioId = selection.openingScenarioId;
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
    rulesetId: 'realism_v1',
    spatial,
    livestock: { detail: resolveLivestockDetail(selection.livestockDetail) },
    difficulty,
    observability,
    ...(openingScenarioId === undefined ? {} : { openingScenarioId }),
    ...(selection.runHorizonDays === undefined
      ? {}
      : { runHorizonDays: normalizeRunHorizonDays(selection.runHorizonDays) }),
    ...(selection.perturbationProfile === undefined
      ? {}
      : { perturbationProfile: selection.perturbationProfile }),
    profileIds,
    enabledExtremePack:
      selection.enabledExtremePack ?? DEFAULT_ENABLED_EXTREME_PACK,
    ...(selection.heatSpikeEnabled === undefined
      ? {}
      : { heatSpikeEnabled: selection.heatSpikeEnabled }),
    ...(selection.enableReservedRasterKernels === true
      ? { enableReservedRasterKernels: true }
      : {}),
    ...(selection.enablePowerAvailabilityBucket === true
      ? { enablePowerAvailabilityBucket: true }
      : {}),
    ...(selection.polygonCoverageMaskingEnabled === true
      ? { polygonCoverageMaskingEnabled: true }
      : {}),
    ...(selection.coverageGeometryFromFieldEnabled === false
      ? { coverageGeometryFromFieldEnabled: false }
      : selection.coverageGeometryFromFieldEnabled === true
        ? { coverageGeometryFromFieldEnabled: true }
        : {}),
    ...(selection.liveHazardTriggersEnabled === true
      ? { liveHazardTriggersEnabled: true }
      : {}),
    ...(selection.strictResumeObservedEnabled === true
      ? { strictResumeObservedEnabled: true }
      : {}),
    ...(selection.autoActivateIrrigationEnabled === true
      ? { autoActivateIrrigationEnabled: true }
      : {}),
    choreReserveEnabled: selection.choreReserveEnabled ?? true,
    ...(selection.sprayStandingPricingEnabled === true
      ? { sprayStandingPricingEnabled: true }
      : {}),
    ...(selection.strictLODEnforcementEnabled === true
      ? { strictLODEnforcementEnabled: true }
      : {}),
    ...(selection.labelPolicy === undefined
      ? {}
      : { labelPolicy: selection.labelPolicy }),
    ...(selection.requireSprayTicketComplete === true
      ? { requireSprayTicketComplete: true }
      : {}),
    ...(selection.shardParityCheckEnabled === true
      ? { shardParityCheckEnabled: true }
      : {}),
    ...(selection.microclimateGridCouplingEnabled === undefined
      ? {}
      : {
          microclimateGridCouplingEnabled:
            selection.microclimateGridCouplingEnabled,
        }),
    ...(selection.variableRegimeEnabled === true ||
    selection.enableVariableRegime === true
      ? { variableRegimeEnabled: true }
      : {}),
    // A disasterCampaign selection is armed (and its retainer charged) once
    // by createRun; it is not stamped into the resolved config so the arm
    // path cannot see a pre-existing campaign and skip the retainer.
    ...(selection.floodScenario === undefined
      ? {}
      : {
          activeFloodScenario: normalizeFloodScenario(selection.floodScenario),
        }),
    ...(selection.priceSpikeScenario === undefined
      ? {}
      : {
          activePriceSpikeScenario: normalizePriceSpikeScenario(
            selection.priceSpikeScenario,
          ),
        }),
    ...(selection.supplyShockScenario === undefined
      ? {}
      : {
          activeSupplyShockScenario: normalizeSupplyShockScenario(
            selection.supplyShockScenario,
          ),
        }),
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

/** True only for an explicit opt-in; absent flags stay off and byte-identical. */
export function reservedRasterKernelsEnabled(config?: RunConfigState): boolean {
  return config?.enableReservedRasterKernels === true;
}

/** True when the run refuses spray bookings with an incomplete ticket. */
export function requireSprayTicketCompleteEnabledFor(
  config?: RunConfigState,
): boolean {
  return config?.requireSprayTicketComplete === true;
}

/** True only for an explicit opt-in; absent flags stay off and byte-identical. */
export function powerAvailabilityBucketEnabled(
  config?: RunConfigState,
): boolean {
  return config?.enablePowerAvailabilityBucket === true;
}

export function liveHazardTriggersEnabledFor(config?: RunConfigState): boolean {
  return config?.liveHazardTriggersEnabled === true;
}

export function polygonCoverageMaskingEnabledFor(
  config?: RunConfigState,
): boolean {
  return config?.polygonCoverageMaskingEnabled === true;
}

/**
 * Field-geometry coverage masks are on by default: the scheduler passes the
 * real field width/length so cell masks match field shape; explicit `false`
 * keeps the legacy synthetic square for byte-identical replays.
 */
export function coverageGeometryFromFieldEnabledFor(
  config?: RunConfigState,
): boolean {
  return config?.coverageGeometryFromFieldEnabled !== false;
}

export function strictResumeObservedEnabled(config?: RunConfigState): boolean {
  return config?.strictResumeObservedEnabled === true;
}

export function autoActivateIrrigationEnabled(
  config?: RunConfigState,
): boolean {
  return config?.autoActivateIrrigationEnabled === true;
}

export function sprayStandingPricingEnabledFor(
  config?: RunConfigState,
): boolean {
  return config?.sprayStandingPricingEnabled === true;
}

export function strictLODEnforcementEnabledFor(
  config?: RunConfigState,
): boolean {
  return config?.strictLODEnforcementEnabled === true;
}

export function shardParityCheckEnabledFor(config?: RunConfigState): boolean {
  return config?.shardParityCheckEnabled === true;
}

export function microclimateGridCouplingEnabledFor(
  config?: RunConfigState,
): boolean {
  return config?.microclimateGridCouplingEnabled !== false;
}

export function variableRegimeEnabledFor(config?: RunConfigState): boolean {
  return (
    config?.variableRegimeEnabled === true ||
    config?.enableVariableRegime === true
  );
}

/** Seeded summer heat-spike draw; on unless a caller explicitly disables it. */
export function heatSpikeEnabledFor(config?: RunConfigState): boolean {
  return config?.heatSpikeEnabled !== false;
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
  return {
    ...state,
    finance: { ...state.finance, cashCents: targetCash },
    ledger,
    land,
    ...(climate === undefined ? {} : { climate }),
    runConfig: config,
  };
}
