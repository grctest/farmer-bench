/** Wave A: owner-only farms must still run the shared nightly domain passes. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  enableGreenhouseClimate,
  greenhouseFor,
  setGreenhouseClimate,
} from '../../../src/farmbench/engine/greenhouse-climate.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import {
  registerPoultryCycle,
  setIncubatorEggs,
} from '../../../src/farmbench/engine/poultry.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  buildProcessingLine,
  processValueAddedBatch,
} from '../../../src/farmbench/engine/value-added-processing.ts';

const SEED = 'wave-a-night-passes';
const HERD = 'H-001';

const catalog = await loadCatalogBundle();

function ownerOnly(): FarmState {
  return buildStartingState(catalog);
}

function withGreenhouse(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('no field');
  const structured: FarmState = {
    ...state,
    fields: [
      {
        ...field,
        protectedStructure: {
          kind: 'greenhouse',
          installedYearIndex: 0,
          installedDay: 1,
        },
      },
      ...state.fields.slice(1),
    ],
  };
  const fieldId = structured.fields[0]?.id ?? '';
  const enabled = enableGreenhouseClimate(
    structured,
    fieldId,
    structured.clock,
  );
  if (!enabled.ok) throw new TypeError('enable greenhouse failed');
  const set = setGreenhouseClimate(enabled.state, fieldId, 'heat', 20);
  if (!set.ok) throw new TypeError('set greenhouse failed');
  return set.state;
}

function withIncubatingEggs(state: FarmState): FarmState {
  const registered =
    state.livestock[0]?.poultryCycle === undefined
      ? registerPoultryCycle(state, HERD)
      : { ok: true as const, state };
  if (!registered.ok) throw new TypeError('register poultry failed');
  const set = setIncubatorEggs(
    registered.state,
    HERD,
    200,
    registered.state.clock,
  );
  if (!set.ok) throw new TypeError('set incubator failed');
  return set.state;
}

function withExpiredProcessingBatch(state: FarmState): FarmState {
  const wealthy: FarmState = {
    ...state,
    finance: { ...state.finance, cashCents: 100_000_000 },
  };
  const built = buildProcessingLine(wealthy, 'cheese', wealthy.clock);
  if (!built.ok) throw new TypeError('build processing line failed');
  const lineId = built.data.id;
  const withLot: FarmState = {
    ...built.state,
    inventory: [
      ...built.state.inventory,
      {
        id: 'LOT-MILK-WAVE-A',
        productId: 'milk',
        quantity: 10,
        unit: 'kg',
        valueCents: 100_000,
      },
    ],
  };
  const processed = processValueAddedBatch(
    withLot,
    lineId,
    'LOT-MILK-WAVE-A',
    withLot.clock,
  );
  if (!processed.ok) throw new TypeError('process batch failed');
  return processed.state;
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Labor]]
describe('Wave A night passes for owner-only farms', () => {
  test('owner-only night advances greenhouse, hatchery and processing domains', async () => {
    let state = ownerOnly();
    expect(state.labour).toBeUndefined();
    state = withGreenhouse(state);
    state = withIncubatingEggs(state);
    state = withExpiredProcessingBatch(state);

    const fieldId = state.fields[0]?.id ?? '';
    const batch = state.extendedSystems?.valueAdded?.batches[0];
    if (batch === undefined) throw new TypeError('no processing batch');
    const outputLotId = batch.outputLotId;
    const lotValueBefore = state.inventory.find(
      (lot) => lot.id === outputLotId,
    )?.valueCents;
    if (lotValueBefore === undefined) throw new TypeError('no output lot');
    expect(batch.spoiled).toBe(false);
    expect(greenhouseFor(state, fieldId)?.degreeHours ?? 0).toBe(0);
    expect(
      state.livestock[0]?.poultryCycle?.batches.find(
        (candidate) => candidate.phase === 'incubating',
      )?.phase,
    ).toBe('incubating');

    const nightClock = {
      ...state.clock,
      yearIndex: batch.producedYearIndex,
      day: batch.producedDay + batch.shelfLifeDays + 1,
      phase: 'night' as const,
    };
    const next = createLaborSystem().run(
      { ...state, clock: nightClock },
      { completedClock: nightClock, seed: SEED },
    );

    expect(next.labour).toBeUndefined();

    // Greenhouse climate pass: degree hours accrue and energy is charged.
    expect(greenhouseFor(next, fieldId)?.degreeHours ?? 0).toBeGreaterThan(0);

    // Hatchery pass: the incubating batch resolves into a placed-ready cohort.
    expect(
      next.livestock[0]?.poultryCycle?.batches.find(
        (candidate) => candidate.phase === 'rearing',
      )?.phase,
    ).toBe('rearing');
    expect(
      next.notices.some((notice) => notice.code === 'HATCH_COMPLETE'),
    ).toBe(true);

    // Value-added processing pass: the expired batch spoils and loses value.
    expect(next.extendedSystems?.valueAdded?.batches[0]?.spoiled).toBe(true);
    expect(
      next.inventory.find((lot) => lot.id === outputLotId)?.valueCents,
    ).toBeLessThan(lotValueBefore);
  });
});

expectTypeOf(createLaborSystem).not.toBeAny();
