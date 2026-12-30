/** Shared helpers for the crash-consistent write-ahead replay probe. */
import { writeFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  createRun,
  endPhase,
  type FarmRun,
} from '../../../../src/farmbench/engine/facade.ts';
import { openRunStore, type RunStore } from '../../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../../src/farmbench/runner/dispatcher.ts';

export const RUN_SEED = '1';
export const RUN_ID = 'crash-wal-probe';
export const OPENED_AT = '2026-01-01T00:00:00.000Z';

export interface Bootstrapped {
  readonly store: RunStore;
  readonly session: ToolSession;
  readonly catalogHash: string;
}

/** Creates a fresh run store with seed 1 and opens a persisted dispatcher session. */
export async function bootstrap(dbPath: string): Promise<Bootstrapped> {
  const catalog = await loadCatalogBundle();
  const opening: FarmRun = await createRun({ seed: RUN_SEED });
  const store = openRunStore(dbPath);
  store.createRun(
    {
      runId: RUN_ID,
      seed: RUN_SEED,
      catalogHash: catalog.hash,
      createdAt: OPENED_AT,
      status: 'running',
    },
    opening.state,
  );
  const session = createSession(opening, undefined, { runId: RUN_ID, store });
  return { store, session, catalogHash: catalog.hash };
}

/** Advances the session via the public tool path until the clock reaches `targetTick`. */
export async function advanceToTick(
  session: ToolSession,
  targetTick: number,
): Promise<number> {
  let phases = 0;
  while (
    session.run.state.clock.ticks < targetTick &&
    phases < 64
  ) {
    await invokeTool(session, 'end_phase');
    phases += 1;
  }
  return phases;
}

/** Writes a small JSON side file so the orchestrator can read child evidence. */
export function writeMarker(path: string, value: unknown): void {
  writeFileSync(path, JSON.stringify(value, null, 2));
}

/** Ends the Night pass in memory only (no commit) — the crash window. */
export function computeNightInMemory(session: ToolSession): FarmRun {
  return endPhase(session.run, session.systems, session.expectedSystems);
}
