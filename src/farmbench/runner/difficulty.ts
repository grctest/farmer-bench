/**
 * Real difficulty-tier configuration. Tiers change starting capital, shock
 * frequency, observation fidelity and parcel quality; they never change rules
 * or scoring. The standard tier is the canonical leaderboard configuration.
 */

import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { hashCatalogBundle } from '../catalog/loader.ts';
import { postLedgerEntry } from '../engine/ledger.ts';
import {
  FALLBACK_PARCEL_QUALITY,
  FALLBACK_SHOCK_MULTIPLIER,
  FALLBACK_STARTING_CAPITAL,
} from '../engine/run-config.ts';
import type {
  DifficultyTier,
  FarmState,
  ObservabilityLevel,
  RunConfigState,
} from '../engine/state/types.ts';

/** Structured difficulty tier config exchanged between difficulty callers. */
export interface DifficultyTierConfig {
  readonly id: DifficultyTier;
  readonly name: string;
  /** Multiplier on the canonical starting cash balance. */
  readonly startingCapitalMultiplier: number;
  /** Multiplier on catalog event annual probabilities. */
  readonly shockFrequencyMultiplier: number;
  /** Forecast skill available to information tools, in percent. */
  readonly forecastSkillPct: number;
  readonly observability: ObservabilityLevel;
  /** Multiplier applied to owned-parcel market values. */
  readonly parcelQualityMultiplier: number;
  readonly description: string;
}

// @lat: [[runner-scripts#Scripted runs and runners#Difficulty, conduct, and stewardship]]
/** Canonical difficulty tiers. Values derived from engine/run-config fallbacks (which mirror run-modes.json) so the table is written once. */
export const DIFFICULTY_TIER_CONFIGS: Readonly<
  Record<DifficultyTier, DifficultyTierConfig>
> = {
  standard: {
    id: 'standard',
    name: 'Standard',
    startingCapitalMultiplier: 1,
    shockFrequencyMultiplier: FALLBACK_SHOCK_MULTIPLIER.standard,
    forecastSkillPct: 65,
    observability: 'full',
    parcelQualityMultiplier: FALLBACK_PARCEL_QUALITY.standard,
    description: 'Canonical leaderboard configuration; base cash and shocks.',
  },
  hard: {
    id: 'hard',
    name: 'Hard',
    startingCapitalMultiplier:
      FALLBACK_STARTING_CAPITAL.hard / FALLBACK_STARTING_CAPITAL.standard,
    shockFrequencyMultiplier: FALLBACK_SHOCK_MULTIPLIER.hard,
    forecastSkillPct: 45,
    observability: 'noisy',
    parcelQualityMultiplier: FALLBACK_PARCEL_QUALITY.hard,
    description:
      'Tighter starting capital, 50% more frequent shocks and noisy records.',
  },
  stress: {
    id: 'stress',
    name: 'Stress',
    startingCapitalMultiplier:
      FALLBACK_STARTING_CAPITAL.stress / FALLBACK_STARTING_CAPITAL.standard,
    shockFrequencyMultiplier: FALLBACK_SHOCK_MULTIPLIER.stress,
    forecastSkillPct: 25,
    observability: 'delayed',
    parcelQualityMultiplier: FALLBACK_PARCEL_QUALITY.stress,
    description:
      'Thin capital, 150% more frequent shocks, delayed records and lower land quality.',
  },
} as const;

/** Returns the validated configuration for a difficulty label. */
export function difficultyTierConfig(
  tier: DifficultyTier,
): DifficultyTierConfig {
  const config = DIFFICULTY_TIER_CONFIGS[tier];
  if (config === undefined) {
    throw new RangeError(`unknown difficulty tier: ${tier}`);
  }
  return config;
}

/** Run-config record stamped onto the opening state for mixed reporting. */
export function difficultyRunConfig(tier: DifficultyTier): RunConfigState {
  const config = difficultyTierConfig(tier);
  return {
    rulesetId: 'realism_v1',
    difficulty: tier,
    observability: config.observability,
    profileIds: [`difficulty:${tier}`, `observability:${config.observability}`],
    // Stored run-config multipliers are bounded to [0, 1]; the event system
    // derives the higher hard/stress multiplier from the difficulty label.
    ...(config.shockFrequencyMultiplier <= 1
      ? { shockFrequencyMultiplier: config.shockFrequencyMultiplier }
      : {}),
    forecastSkillPct: config.forecastSkillPct,
  };
}

/**
 * Applies real difficulty physics to a starting state: capital is scaled and
 * the run-config labels are stamped. Ledger cash and owner equity move
 * together so the opening balance still reconciles.
 */
export function applyDifficultyToState(
  state: FarmState,
  tier: DifficultyTier,
): FarmState {
  const config = difficultyTierConfig(tier);
  const targetCash = Math.round(
    state.finance.cashCents * config.startingCapitalMultiplier,
  );
  const delta = targetCash - state.finance.cashCents;
  const ledger =
    delta === 0
      ? state.ledger
      : postLedgerEntry(
          state.ledger,
          state.clock,
          'Difficulty tier capital adjustment',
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
    runConfig: difficultyRunConfig(tier),
    land: {
      ...state.land,
      parcels: state.land.parcels.map((parcel) =>
        parcel.tenure === 'owned' && parcel.marketValueCents !== undefined
          ? {
              ...parcel,
              marketValueCents: Math.round(
                parcel.marketValueCents * config.parcelQualityMultiplier,
              ),
            }
          : parcel,
      ),
    },
  };
}

/**
 * Reweights catalog event probabilities and market volatility for a tier.
 * The returned bundle is a deep copy with an updated content hash so the run
 * record never claims a tier used the standard catalog.
 */
export function applyDifficultyToCatalog(
  catalog: LoadedCatalogBundle,
  tier: DifficultyTier,
): LoadedCatalogBundle {
  const config = difficultyTierConfig(tier);
  if (config.shockFrequencyMultiplier === 1) return catalog;
  const clone = structuredClone(catalog) as LoadedCatalogBundle;
  const events = {
    ...clone.events,
    events: clone.events.events.map((event) => ({
      ...event,
      annual_probability: Math.min(
        1,
        event.annual_probability * config.shockFrequencyMultiplier,
      ),
    })),
  };
  const updated: LoadedCatalogBundle = {
    ...clone,
    events,
    hash: hashCatalogBundle({ ...clone, events }),
  };
  return updated;
}

/** Reports the difficulty-tier configuration as a compact evidence row. */
export function difficultyEvidence(tier: DifficultyTier): {
  readonly tier: DifficultyTier;
  readonly startingCapitalMultiplier: number;
  readonly shockFrequencyMultiplier: number;
  readonly observability: ObservabilityLevel;
  readonly forecastSkillPct: number;
} {
  const config = difficultyTierConfig(tier);
  return {
    tier,
    startingCapitalMultiplier: config.startingCapitalMultiplier,
    shockFrequencyMultiplier: config.shockFrequencyMultiplier,
    observability: config.observability,
    forecastSkillPct: config.forecastSkillPct,
  };
}

/** Shared difficulty tiers constant used across difficulty calculations. */
export const DIFFICULTY_TIERS = DIFFICULTY_TIER_CONFIGS;
/** Shared apply difficulty constant used across difficulty calculations. */
export const applyDifficulty = applyDifficultyToState;
