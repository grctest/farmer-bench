/**
 * Resolves catalog-backed run configuration and applies it to the opening farm.
 *
 * Difficulty and observability are explicit run inputs. They change starting
 * capital, event frequency and observation fidelity, never rules or scoring.
 * The canonical `standard` selection is byte-for-byte identical to the old
 * opening state because its catalog values match the frozen start.
 */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { post } from './ledger.ts';
import type {
  DifficultyTier,
  FarmState,
  ObservabilityLevel,
  PerturbationProfileId,
  RunConfigState,
} from './state/types.ts';

export interface RunConfigSelection {
  readonly rulesetId?: string;
  readonly difficulty?: DifficultyTier;
  readonly observability?: ObservabilityLevel;
  readonly perturbationProfile?: PerturbationProfileId;
  readonly profileIds?: readonly string[];
}

const FALLBACK_SHOCK_MULTIPLIER: Readonly<Record<DifficultyTier, number>> = {
  standard: 1,
  hard: 1.5,
  stress: 2.5,
};

const FALLBACK_STARTING_CAPITAL: Readonly<Record<DifficultyTier, number>> = {
  standard: 10_000_000,
  hard: 6_500_000,
  stress: 4_000_000,
};

const FALLBACK_OBSERVABILITY: Readonly<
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

/**
 * Resolves a complete run config from the loaded run-modes catalog.
 * Unknown labels fail closed instead of silently falling back to standard.
 */
export function resolveRunConfig(
  catalog: LoadedCatalogBundle,
  selection: RunConfigSelection = {},
): RunConfigState {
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
    rulesetId: selection.rulesetId ?? 'standard',
    difficulty,
    observability,
    ...(selection.perturbationProfile === undefined
      ? {}
      : { perturbationProfile: selection.perturbationProfile }),
    profileIds,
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
      : post(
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
  return {
    ...state,
    finance: { ...state.finance, cashCents: targetCash },
    ledger,
    runConfig: config,
  };
}
