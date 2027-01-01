/**
 * Optional seed-varied opening pack for generalization tests.
 *
 * The canonical `standard` opening stays byte-for-byte identical to
 * `buildStartingState`; variants apply deterministic, invariant-safe variation
 * to soil water/nitrogen and machine condition without touching the ledger.
 */
import type { LoadedCatalogBundle } from '../../catalog/loader.ts';
import { uniform } from '../../core/rng.ts';
import { buildStartingState } from '../scenario.ts';
import type { SpatialCellM } from './advanced-systems-state.ts';
import type { FarmState, MachineState, ReputationState } from './types.ts';

/** Structured opening scenario exchanged between opening scenarios callers. */
export interface OpeningScenario {
  readonly id: string;
  readonly title: string;
  readonly seed: string;
  readonly note: string;
}

// @lat: [[state-model#State model#Opening scenarios]]
/** Stable id of the canonical opening used by every comparable run. */
export const CANONICAL_OPENING_ID = 'standard';

/** Optional seed-varied openings; the canonical standard remains fixed. */
export const SEED_VARIED_OPENINGS: readonly OpeningScenario[] = [
  {
    id: CANONICAL_OPENING_ID,
    title: 'Canonical standard opening',
    seed: '',
    note: 'Unmodified canonical opening shared by every model; never seed-varied.',
  },
  {
    id: 'seed-varied-a',
    title: 'Seed-varied opening A',
    seed: 'opening-variant-a',
    note: 'Deterministic soil moisture/nitrogen and machinery-condition variation.',
  },
  {
    id: 'seed-varied-b',
    title: 'Seed-varied opening B',
    seed: 'opening-variant-b',
    note: 'Second deterministic opening sample for generalization checks.',
  },
  {
    id: 'seed-varied-c',
    title: 'Seed-varied opening C',
    seed: 'opening-variant-c',
    note: 'Third deterministic opening sample for generalization checks.',
  },
];

/** Lists the opening pack in stable order. */
export function listOpeningScenarios(): readonly OpeningScenario[] {
  return SEED_VARIED_OPENINGS;
}

/** Loads one opening scenario definition, rejecting unknown ids. */
export function loadOpeningScenario(id: string): OpeningScenario {
  const scenario = SEED_VARIED_OPENINGS.find((entry) => entry.id === id);
  if (scenario === undefined) {
    throw new RangeError(`unknown opening scenario: ${id}`);
  }
  return scenario;
}

/**
 * Builds the canonical opening when `id` is `standard`, otherwise applies the
 * variant's deterministic variation on top of the canonical state.
 */
export function buildOpeningState(
  catalog: LoadedCatalogBundle,
  id: string = CANONICAL_OPENING_ID,
  options: {
    readonly reputationSeed?: ReputationState;
    readonly cellM?: SpatialCellM;
  } = {},
): FarmState {
  const scenario = loadOpeningScenario(id);
  const base = buildStartingState(catalog, options);
  if (scenario.id === CANONICAL_OPENING_ID) {
    return base;
  }
  return applyOpeningVariation(base, scenario.seed);
}

/** Applies invariant-safe deterministic opening variation for one seed. */
function applyOpeningVariation(state: FarmState, seed: string): FarmState {
  let draw = 0;
  const nextDraw = (): number =>
    uniform(seed, 'scenario', 0, 'opening', draw++);

  const fields = state.fields.map((field) => {
    const soil = field.soil;
    const waterRange = soil.fieldCapacityMm - soil.wiltingPointMm;
    const waterMm = clamp(
      soil.waterMm + (nextDraw() - 0.5) * 0.2 * waterRange,
      soil.wiltingPointMm,
      soil.fieldCapacityMm,
    );
    const nitrate = Math.max(
      0,
      soil.nitrateNitrogenKgHa * (0.85 + nextDraw() * 0.3),
    );
    const ammonium = Math.max(
      0,
      soil.ammoniumNitrogenKgHa * (0.85 + nextDraw() * 0.3),
    );
    return {
      ...field,
      soil: {
        ...soil,
        waterMm,
        nitrateNitrogenKgHa: nitrate,
        ammoniumNitrogenKgHa: ammonium,
        nitrogenKgHa: nitrate + ammonium,
      },
    };
  });

  const machines: MachineState[] = state.machinery.machines.map((machine) => ({
    ...machine,
    condition: clamp(machine.condition * (0.92 + nextDraw() * 0.16), 20, 95),
    engineHours:
      machine.engineHours === null
        ? null
        : machine.engineHours + Math.round(nextDraw() * 120),
  }));

  return {
    ...state,
    fields,
    machinery: { ...state.machinery, machines },
  };
}

/** Clamp. */
function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}
