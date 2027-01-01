/** Nitrate credit settlement: one measured stock, one credit. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { nitrateCreditDecay } from '../../../src/farmbench/engine/nutrient-timing.ts';
import type { CropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createSoilTestRecord,
  SOIL_TEST_SAMPLE_DEPTH_CM,
  type SoilTestRecord,
  settleSoilTestNitrateCredits,
  soilTestNitrateCreditForDecision,
} from '../../../src/farmbench/engine/soil-test.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-nitrate-credit]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

function fieldOf(state: FarmState): FarmState['fields'][number] {
  const field = state.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new TypeError('missing field');
  return field;
}

function withTests(
  state: FarmState,
  tests: readonly SoilTestRecord[],
  day: number,
): FarmState {
  return {
    ...state,
    clock: { ...state.clock, day },
    fields: state.fields.map((field) =>
      field.id === FIELD ? { ...field, soilTests: tests } : field,
    ),
  };
}

function withStand(state: FarmState): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD
        ? {
            ...field,
            cropStand: { cropId: 'corn' } as unknown as CropStand,
          }
        : field,
    ),
  };
}

function testRecord(
  state: FarmState,
  id: string,
  measuredKgHa: number,
): SoilTestRecord {
  const field = fieldOf(state);
  const record = createSoilTestRecord({
    id,
    fieldId: field.id,
    acres: field.acres,
    soil: field.soil,
    clock: state.clock,
    seed: `enh-nitrate-credit:${id}`,
  });
  const nitrateNitrogenPpm =
    (measuredKgHa * 10_000) /
    (SOIL_TEST_SAMPLE_DEPTH_CM * field.soil.bulkDensityGcm3 * 1_000);
  return {
    ...record,
    composites: record.composites.map((composite) => ({
      ...composite,
      analytes: { ...composite.analytes, nitrateNitrogenPpm },
    })),
  };
}

describe('nitrate credit settlement', () => {
  test('does not re-add the nitrate stock it measured', () => {
    const state = base();
    const before = fieldOf(state).soil.nitrateNitrogenKgHa;
    const record = testRecord(state, 'ST-ENH-ONCE', before);
    const settled = settleSoilTestNitrateCredits(
      withTests(state, [record], 20),
    );
    const field = fieldOf(settled);
    expect(field.soil.nitrateNitrogenKgHa).toBeCloseTo(before, 6);
    expect(field.soil.nitrateNitrogenKgHa).toBeLessThan(before * 2);
    const expectedCredit = soilTestNitrateCreditForDecision(
      record,
      settled.clock,
    );
    expect(
      field.soilTests?.[0]?.nitrateCreditSettlement?.creditedKgHa,
    ).toBeCloseTo(expectedCredit?.creditedKgHa ?? 0, 6);
    expect(field.soilTests?.[0]?.nitrateCreditSettlement?.appliedKgHa).toBe(0);
    expect(
      field.soilTests?.[0]?.nitrateCreditSettlement?.poolBeforeKgHa,
    ).toBeCloseTo(before, 6);
    expect(
      field.soilTests?.[0]?.nitrateCreditSettlement?.poolAfterKgHa,
    ).toBeCloseTo(before, 6);
    expect(settleSoilTestNitrateCredits(settled)).toBe(settled);
  });

  test('tops the pool up to the measured stock instead of stacking it', () => {
    const state = base();
    const before = fieldOf(state).soil.nitrateNitrogenKgHa;
    const measured = before + 25;
    const record = testRecord(state, 'ST-ENH-REPLACE', measured);
    const settled = settleSoilTestNitrateCredits(
      withTests(state, [record], 20),
    );
    const after = fieldOf(settled).soil.nitrateNitrogenKgHa;
    expect(after).toBeCloseTo(measured, 6);
    expect(after).toBeLessThan(before + measured);
  });

  test('two filed tests settle to one bounded pool', () => {
    const state = base();
    const before = fieldOf(state).soil.nitrateNitrogenKgHa;
    const measured = before + 20;
    const first = testRecord(state, 'ST-ENH-A', measured);
    const second = testRecord(state, 'ST-ENH-B', measured);
    const settled = settleSoilTestNitrateCredits(
      withTests(state, [first, second], 20),
    );
    const field = fieldOf(settled);
    expect(field.soil.nitrateNitrogenKgHa).toBeCloseTo(measured, 6);
    expect(field.soil.nitrateNitrogenKgHa).toBeLessThan(before + measured);
    expect(field.soilTests).toHaveLength(2);
    for (const record of field.soilTests ?? []) {
      expect(record.nitrateCreditSettlement).toBeDefined();
    }
    expect(settleSoilTestNitrateCredits(settled)).toBe(settled);
  });

  test('decay still reduces the credit over time', () => {
    const state = withStand(base());
    const before = fieldOf(state).soil.nitrateNitrogenKgHa;
    const record = testRecord(state, 'ST-ENH-DECAY', 200);
    const early = settleSoilTestNitrateCredits(withTests(state, [record], 20));
    const late = settleSoilTestNitrateCredits(withTests(state, [record], 50));
    const earlyCredit =
      fieldOf(early).soilTests?.[0]?.nitrateCreditSettlement?.creditedKgHa ?? 0;
    const lateCredit =
      fieldOf(late).soilTests?.[0]?.nitrateCreditSettlement?.creditedKgHa ?? 0;
    expect(earlyCredit).toBeGreaterThan(0);
    expect(lateCredit).toBeCloseTo(earlyCredit / 2, 9);
    expect(fieldOf(late).soil.nitrateNitrogenKgHa - before).toBeCloseTo(
      (fieldOf(early).soil.nitrateNitrogenKgHa - before) / 2,
      9,
    );
    expect(nitrateCreditDecay(100, 60)).toBe(50);
    expect(nitrateCreditDecay(100, 30, 30)).toBe(50);
  });
});
