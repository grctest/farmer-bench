import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { loadCatalogBundle } from '../catalog/loader.ts';
import { canonicalHash } from '../core/canonical.ts';
import { advancePhase } from './clock.ts';
import { buildStartingState } from './scenario.ts';
import { assertStateInvariants } from './state/invariants.ts';
import { openingNavCents } from './state/nav.ts';
import type { FarmState } from './state/types.ts';

export interface CreateRunOptions {
  seed: string;
  catalog?: LoadedCatalogBundle;
}

export interface FarmRun {
  readonly seed: string;
  readonly catalogHash: string;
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
    state: buildStartingState(catalog),
  };
}

/** Advances one phase-end tick. Systems are added milestone by milestone. */
export function endPhase(run: FarmRun): FarmRun {
  assertStateInvariants(run.state);
  const state: FarmState = {
    ...run.state,
    clock: advancePhase(run.state.clock),
  };
  assertStateInvariants(state);
  return { ...run, state };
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
