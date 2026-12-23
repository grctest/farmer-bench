/** Sprayer hygiene registration accepts only spray-capable machines. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  hygieneFor,
  recordSprayResidue,
  registerSprayer,
} from '../../../src/farmbench/engine/sprayer-hygiene.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#sprayer registration kind gate]]
describe('sprayer registration kind gate', () => {
  test('a delivered sprayer registers and a combine is refused', () => {
    const state = buildStartingState(catalog);
    const sprayer = registerSprayer(state, 'sprayer_pull_60ft', state.clock);
    expect(sprayer.ok).toBe(true);

    const combine = registerSprayer(state, 'combine_class7', state.clock);
    expect(combine.ok).toBe(false);
    if (!combine.ok) expect(combine.code).toBe('VALIDATION_ERROR');
    // A refused registration consumes neither the record cap nor a slot.
    const records =
      state.extendedSystems?.sprayerHygiene?.machines.filter(
        (record) => record.machineId === 'combine_class7',
      ) ?? [];
    expect(records).toHaveLength(0);
  });

  test('recording residue auto-registers a delivered sprayer', () => {
    const state = buildStartingState(catalog);
    expect(hygieneFor(state)).toBeUndefined();
    const dirty = recordSprayResidue(
      state,
      'sprayer_pull_60ft',
      'herbicide-broadleaf',
      state.clock,
    );
    const record = hygieneFor(dirty)?.machines.find(
      (machine) => machine.machineId === 'sprayer_pull_60ft',
    );
    expect(record?.residueProductId).toBe('herbicide-broadleaf');
    // A machine that is not a sprayer is still refused, so this is not a
    // general-purpose registration back door.
    expect(
      recordSprayResidue(
        state,
        'combine_class7',
        'herbicide-broadleaf',
        state.clock,
      ),
    ).toBe(state);
  });

  test('registering a second machine preserves spills and contamination', () => {
    const opening = buildStartingState(catalog);
    const first = registerSprayer(
      opening,
      'sprayer_pull_60ft',
      opening.clock,
    );
    if (!first.ok) throw new TypeError('register failed');
    // The first registration creates a default seam with empty maps.
    expect(first.state.extendedSystems?.sprayerHygiene).toMatchObject({
      contaminationByField: {},
    });
    const seeded: FarmState = {
      ...first.state,
      machinery: {
        machines: [
          ...first.state.machinery.machines,
          {
            machineId: 'sprayer-2',
            equipmentId: 'sprayer_pull_60ft',
            condition: 100,
            engineHours: 0,
            resaleValueCents: 0,
          },
        ],
      },
      extendedSystems: {
        ...first.state.extendedSystems,
        sprayerHygiene: {
          ...(first.state.extendedSystems?.sprayerHygiene ?? {
            machines: [],
            rinsate: [],
            notices: [],
            storage: [],
            contaminationByField: {},
          }),
          contaminationByMachine: {
            sprayer_pull_60ft: { 'F-001': 0.14 },
          },
          boomSpills: [
            {
              id: 'SPILL-1',
              machineId: 'sprayer_pull_60ft',
              fieldId: 'F-001',
              yearIndex: 0,
              day: 1,
              contained: false,
            },
          ],
        },
      },
    };
    const second = registerSprayer(seeded, 'sprayer-2', seeded.clock);
    if (!second.ok) throw new TypeError('second register failed');
    const seam = second.state.extendedSystems?.sprayerHygiene;
    expect(seam?.machines.map((record) => record.machineId)).toEqual([
      'sprayer_pull_60ft',
      'sprayer-2',
    ]);
    expect(seam?.contaminationByMachine).toEqual({
      sprayer_pull_60ft: { 'F-001': 0.14 },
    });
    expect(seam?.boomSpills).toHaveLength(1);
    expect(seam?.boomSpills?.[0]?.contained).toBe(false);
  });
});
