/** Canonical omission: cleared optional fields are deleted, not set to undefined. */
import { describe, expect, test } from 'bun:test';
import { canonicalHash } from '../../../src/farmbench/core/canonical.ts';
import {
  createRun,
  endPhase,
  restoreRun,
  snapshot,
  stateHash,
} from '../../../src/farmbench/engine/facade.ts';
import {
  advanceLayerProgramNight,
  MOLT_RECOVERY_DAYS,
} from '../../../src/farmbench/engine/poultry.ts';
import type {
  FarmState,
  PoultryBatchState,
} from '../../../src/farmbench/engine/state/types.ts';

const SEED = 'canonical-omission-fixed';

/** Canonical hashing rejects any own key whose value is undefined. */
function expectNoUndefinedOwnKeys(value: object): void {
  expect(Object.values(value).every((entry) => entry !== undefined)).toBe(true);
}

describe('canonical omission of cleared state fields', () => {
  // @lat: [[design-decisions#Design decisions#Immutable state]]
  test('expired newbornHead is deleted after the three-day window', async () => {
    const base = await createRun({ seed: SEED });
    const state: FarmState = {
      ...base.state,
      livestock: base.state.livestock.map((herd) =>
        herd.id === 'H-001'
          ? { ...herd, newbornHead: 2, daysSinceBirth: 3 }
          : herd,
      ),
    };
    let run = await restoreRun({
      seed: base.seed,
      state,
      catalogHash: base.catalogHash,
    });
    for (let phase = 0; phase < 4; phase += 1) run = endPhase(run);
    const herd = run.state.livestock.find((entry) => entry.id === 'H-001');
    expect(herd).toBeDefined();
    if (herd === undefined) return;
    expect(Object.hasOwn(herd, 'newbornHead')).toBe(false);
    expectNoUndefinedOwnKeys(herd);
    expect(snapshot(run).stateHash).toBe(stateHash(run.state));
    expect(snapshot(run).stateHash).toBe(canonicalHash(run.state));
  });

  // @lat: [[design-decisions#Design decisions#Immutable state]]
  test('recovered molt fields are deleted after MOLT_RECOVERY_DAYS', async () => {
    const base = await createRun({ seed: SEED });
    const batch: PoultryBatchState = {
      id: 'B-MOLT',
      kind: 'layers',
      phase: 'laying',
      eggsSet: 0,
      hatched: 0,
      birdCount: 10,
      moltYearIndex: 0,
      moltDay: 1,
      shellQualityPct: 90,
    };
    const state: FarmState = {
      ...base.state,
      livestock: base.state.livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              poultryCycle: {
                batches: [batch],
                incubatorCapacityEggs: 500,
                moltCount: 1,
              },
            }
          : herd,
      ),
    };
    const clock = { ...state.clock, yearIndex: 0, day: 1 + MOLT_RECOVERY_DAYS };
    const advanced = advanceLayerProgramNight(state, clock);
    const recovered = advanced.livestock[0]?.poultryCycle?.batches[0];
    expect(recovered).toBeDefined();
    if (recovered === undefined) return;
    expect(Object.hasOwn(recovered, 'moltDay')).toBe(false);
    expect(Object.hasOwn(recovered, 'moltYearIndex')).toBe(false);
    expect(recovered.shellQualityPct).toBe(94);
    expectNoUndefinedOwnKeys(recovered);
    const run = await restoreRun({
      seed: base.seed,
      state: advanced,
      catalogHash: base.catalogHash,
    });
    expect(snapshot(run).stateHash).toBe(stateHash(run.state));
    expect(snapshot(run).stateHash).toBe(canonicalHash(run.state));
  });
});
