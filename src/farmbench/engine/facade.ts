/** Exposes the run lifecycle: creation, restoration, ticking, and state snapshots. */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { loadCatalogBundle } from '../catalog/loader.ts';
import { canonicalHash } from '../core/canonical.ts';
import {
  createCompetitorArenaState,
  createCompetitorSystem,
} from './competitor-arena.ts';
import {
  applyRunConfigToState,
  type RunConfigSelection,
  resolveRunConfig,
} from './run-config.ts';
import { buildStartingState } from './scenario.ts';
import { isBankrupt } from './scoring.ts';
import { migrateLegacySoilState } from './soil.ts';
import { assertStateInvariants } from './state/invariants.ts';
import { openingNavCents } from './state/nav.ts';
import type { FarmState, RunConfigState } from './state/types.ts';
import { createStandardSystems } from './systems.ts';
import type { TickSystem } from './tick.ts';
import { runTick } from './tick.ts';

/** Structured create run options exchanged between facade callers. */
export interface CreateRunOptions extends RunConfigSelection {
  seed: string;
  catalog?: LoadedCatalogBundle;
  /** Full resolved config override; explicit selection fields win. */
  runConfig?: RunConfigState;
  /** Seed the NPC arena even when no non-default run label is supplied. */
  competitors?: boolean;
}

/** Structured restore run options exchanged between facade callers. */
export interface RestoreRunOptions {
  seed: string;
  state: FarmState;
  catalogHash: string;
  catalog?: LoadedCatalogBundle;
}

/** Structured farm run exchanged between facade callers. */
export interface FarmRun {
  readonly seed: string;
  readonly catalogHash: string;
  readonly catalog: LoadedCatalogBundle;
  readonly state: FarmState;
}

/** Structured run snapshot exchanged between facade callers. */
export interface RunSnapshot {
  readonly clock: FarmState['clock'];
  readonly stateHash: string;
  readonly navCents: number;
}

/** Creates a run from the canonical starting farm and the shipped catalogs. */
export async function createRun(options: CreateRunOptions): Promise<FarmRun> {
  const catalog = options.catalog ?? (await loadCatalogBundle());
  const explicitConfig =
    options.runConfig !== undefined ||
    options.difficulty !== undefined ||
    options.observability !== undefined ||
    options.perturbationProfile !== undefined ||
    options.rulesetId !== undefined ||
    options.spatial !== undefined ||
    options.livestockDetail !== undefined ||
    (options.profileIds !== undefined && options.profileIds.length > 0);
  let state = buildStartingState(catalog);
  if (explicitConfig) {
    const config = mergeRunConfig(
      resolveRunConfig(catalog, {
        ...(options.rulesetId === undefined
          ? {}
          : { rulesetId: options.rulesetId }),
        ...(options.spatial === undefined ? {} : { spatial: options.spatial }),
        ...(options.livestockDetail === undefined
          ? {}
          : { livestockDetail: options.livestockDetail }),
        ...(options.difficulty === undefined
          ? {}
          : { difficulty: options.difficulty }),
        ...(options.observability === undefined
          ? {}
          : { observability: options.observability }),
        ...(options.perturbationProfile === undefined
          ? {}
          : { perturbationProfile: options.perturbationProfile }),
        ...(options.profileIds === undefined
          ? {}
          : { profileIds: options.profileIds }),
      }),
      options.runConfig,
    );
    state = applyRunConfigToState(state, config, catalog);
  }
  if (
    catalog.competitors !== undefined &&
    (explicitConfig || options.competitors === true)
  ) {
    state = {
      ...state,
      competitors: createCompetitorArenaState(
        catalog.competitors,
        options.seed,
      ),
    };
  }
  assertStateInvariants(state);
  return {
    seed: options.seed,
    catalogHash: catalog.hash,
    catalog,
    state,
  };
}

/** Merge run config. */
function mergeRunConfig(
  base: RunConfigState,
  override: RunConfigState | undefined,
): RunConfigState {
  if (override === undefined) return base;
  const {
    shockFrequencyMultiplier: storedShock,
    difficulty: _difficulty,
    observability: _observability,
    ...rest
  } = override;
  return {
    ...base,
    ...rest,
    profileIds: [
      ...new Set([...(base.profileIds ?? []), ...(override.profileIds ?? [])]),
    ],
    ...(storedShock !== undefined && storedShock >= 0 && storedShock <= 1
      ? { shockFrequencyMultiplier: storedShock }
      : {}),
  };
}

/** Restores a validated snapshot only when its catalog matches the run record. */
export async function restoreRun(options: RestoreRunOptions): Promise<FarmRun> {
  const catalog = options.catalog ?? (await loadCatalogBundle());
  if (options.catalogHash !== catalog.hash) {
    throw new TypeError(
      'run snapshot catalog hash does not match loaded catalog',
    );
  }
  const state: FarmState = {
    ...options.state,
    fields: options.state.fields.map((field) => ({
      ...field,
      soil: migrateLegacySoilState(field.soil),
    })),
  };
  assertStateInvariants(state);
  return {
    seed: options.seed,
    catalogHash: catalog.hash,
    catalog,
    state,
  };
}

/** Advances one phase-end tick. Systems are added milestone by milestone. */
export function endPhase(
  run: FarmRun,
  systems: readonly TickSystem[] = createStandardSystems({
    animals: run.catalog.animals,
    apiary: run.catalog.apiary,
    crops: run.catalog.crops,
    events: run.catalog.events,
    grainHandling: run.catalog.grainHandling,
    ...(run.catalog.competitors === undefined
      ? {}
      : { competitors: createCompetitorSystem(run.catalog.competitors) }),
  }),
): FarmRun {
  assertStateInvariants(run.state);
  if (isBankrupt(run.state)) {
    return run;
  }
  return {
    ...run,
    state: runTick(run.state, systems, { seed: run.seed }),
  };
}

/** Returns the canonical hash and NAV for the current state. */
export function snapshot(run: FarmRun): RunSnapshot {
  return {
    clock: run.state.clock,
    stateHash: stateHash(run.state),
    navCents: openingNavCents(run.state),
  };
}

/** Hashes the complete canonical state. */
export function stateHash(state: FarmState): string {
  return canonicalHash(state);
}
