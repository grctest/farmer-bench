/** Exposes the run lifecycle: creation, restoration, ticking, and state snapshots. */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { loadCatalogBundle } from '../catalog/loader.ts';
import { canonicalHash } from '../core/canonical.ts';
import { buildStartingState } from './scenario.ts';
import { isBankrupt } from './scoring.ts';
import { migrateLegacySoilState } from './soil.ts';
import { assertStateInvariants } from './state/invariants.ts';
import { openingNavCents } from './state/nav.ts';
import type { FarmState } from './state/types.ts';
import { createStandardSystems } from './systems.ts';
import type { TickSystem } from './tick.ts';
import { runTick } from './tick.ts';

export interface CreateRunOptions {
  seed: string;
  catalog?: LoadedCatalogBundle;
}

export interface RestoreRunOptions {
  seed: string;
  state: FarmState;
  catalogHash: string;
  catalog?: LoadedCatalogBundle;
}

export interface FarmRun {
  readonly seed: string;
  readonly catalogHash: string;
  readonly catalog: LoadedCatalogBundle;
  readonly state: FarmState;
}

export interface RunSnapshot {
  readonly clock: FarmState['clock'];
  readonly stateHash: string;
  readonly navCents: number;
}

/** Creates a run from the canonical starting farm and the shipped catalogs. */
export async function createRun(options: CreateRunOptions): Promise<FarmRun> {
  const catalog = options.catalog ?? (await loadCatalogBundle());
  return {
    seed: options.seed,
    catalogHash: catalog.hash,
    catalog,
    state: buildStartingState(catalog),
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
