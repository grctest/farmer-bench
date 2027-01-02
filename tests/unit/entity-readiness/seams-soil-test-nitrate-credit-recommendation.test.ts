/**
 * Entity-readiness regressions for the soil-test -> nitrate credit ->
 * recommendation -> fertiliser -> quality seam
 * (prompt_results/entity-readiness/seams/soil-test-nitrate-credit-recommendation).
 *
 * STN-01: one measurement has one accounting authority (settlement top-up plus
 *         recommendation credit never exceeds the measured stock).
 * STN-03: unbound sampling charges owner hours; an exhausted owner is refused.
 * STN-04: soil_test cash is derived from the ledger through applyEffects.
 * STN-05: a zone-scoped test sizes composites and credit to the zone.
 * STN-10: soil-test settlement owns its own Night pass, not the strip-trial one.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { FINANCE_NIGHT_PASSES } from '../../../src/farmbench/engine/finance-system.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createSoilTestRecord,
  SOIL_TEST_SAMPLE_DEPTH_CM,
  type SoilTestRecord,
  settleSoilTestNitrateCredits,
  soilTestNitrateCreditForDecision,
  soilTestNitrateCreditForRecommendation,
} from '../../../src/farmbench/engine/soil-test.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { settleStripTrialsNight } from '../../../src/farmbench/engine/strip-trials.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const FIELD = 'F-001';
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function fieldOf(state: FarmState): FarmState['fields'][number] {
  const field = state.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new TypeError('missing field');
  return field;
}

function onDay(state: FarmState, day: number): FarmState {
  return { ...state, clock: { ...state.clock, day } };
}

function withTests(
  state: FarmState,
  tests: readonly SoilTestRecord[],
  day: number,
): FarmState {
  return {
    ...onDay(state, day),
    fields: state.fields.map((field) =>
      field.id === FIELD ? { ...field, soilTests: tests } : field,
    ),
  };
}

function testRecord(
  state: FarmState,
  id: string,
  measuredKgHa: number,
  acres = fieldOf(state).acres,
): SoilTestRecord {
  const field = fieldOf(state);
  const record = createSoilTestRecord({
    id,
    fieldId: field.id,
    acres,
    soil: field.soil,
    clock: state.clock,
    seed: `seams-soil-test:${id}`,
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

describe('STN-01: one measurement, one accounting authority', () => {
  test('settlement top-up and recommendation credit never exceed the measurement', () => {
    const state = base();
    const poolBefore = fieldOf(state).soil.nitrateNitrogenKgHa;
    const measured = poolBefore + 25;
    const record = testRecord(state, 'ST-STN-01', measured);
    const settled = settleSoilTestNitrateCredits(
      withTests(state, [record], 20),
    );
    const settledField = fieldOf(settled);
    const settlement =
      settledField.soilTests?.[0]?.nitrateCreditSettlement ?? undefined;
    if (settlement === undefined) throw new TypeError('missing settlement');
    expect(settlement.appliedKgHa).toBeGreaterThan(0);
    expect(settledField.soil.nitrateNitrogenKgHa).toBeCloseTo(measured, 6);
    const decision = soilTestNitrateCreditForDecision(
      record,
      settled.clock,
      settledField.acres,
    );
    expect(decision).not.toBeNull();
    const recommendation = soilTestNitrateCreditForRecommendation(
      settledField.soilTests?.[0] as SoilTestRecord,
      settled.clock,
      settledField.acres,
    );
    expect(recommendation).not.toBeNull();
    const freshness = decision?.freshnessFactor ?? 1;
    expect(recommendation?.creditedKgHa ?? 0).toBeCloseTo(
      (measured - (settlement.appliedKgHa ?? 0)) * freshness,
      9,
    );
    expect(
      (settlement.appliedKgHa ?? 0) +
        (recommendation?.creditedKgHa ?? 0) / freshness,
    ).toBeLessThanOrEqual(measured + 1e-9);
  });

  test('an already-settled record keeps its recommendation credit on re-settle', () => {
    const state = base();
    const measured = fieldOf(state).soil.nitrateNitrogenKgHa + 30;
    const record = testRecord(state, 'ST-STN-01-REPEAT', measured);
    const settled = settleSoilTestNitrateCredits(
      withTests(state, [record], 20),
    );
    const settledField = fieldOf(settled);
    const first = soilTestNitrateCreditForRecommendation(
      settledField.soilTests?.[0] as SoilTestRecord,
      settled.clock,
      settledField.acres,
    );
    const again = settleSoilTestNitrateCredits(settled);
    expect(again).toBe(settled);
    const second = soilTestNitrateCreditForRecommendation(
      fieldOf(again).soilTests?.[0] as SoilTestRecord,
      again.clock,
      settledField.acres,
    );
    expect(second?.creditedKgHa ?? 0).toBeCloseTo(first?.creditedKgHa ?? 0, 9);
  });
});

describe('STN-03: sampling labour is charged', () => {
  test('unbound sampling charges owner hours and reports the owner source', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const before =
      session.run.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
    const result = await invokeTool(session, 'soil_test', {
      fieldId: FIELD,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      workerHours: number;
      workerSource: string;
    };
    expect(data.workerSource).toBe('owner');
    expect(data.workerHours).toBeGreaterThan(0);
    expect(
      session.run.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0,
    ).toBeCloseTo(before + data.workerHours, 6);
  });

  test('an owner at the daily hour ceiling is refused with an enabling tool', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const state = session.run.state;
    const wellbeing = state.extendedSystems?.wellbeing;
    if (wellbeing === undefined) throw new TypeError('missing wellbeing');
    session.run = {
      ...session.run,
      state: {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          wellbeing: { ...wellbeing, workedHoursToday: 24 },
        },
      },
    };
    const cashBefore = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'soil_test', {
      fieldId: FIELD,
    });
    expect(result.code).toBe('NO_OPERATOR');
    expect((result.data as { enablingTool?: string }).enablingTool).toBe(
      'hire_worker',
    );
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    expect(fieldOf(session.run.state).soilTests ?? []).toHaveLength(0);
  });
});

describe('STN-04: soil-test cash follows the ledger', () => {
  test('cashCents equals the cash account balance after a soil test', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const cashBefore = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'soil_test', {
      fieldId: FIELD,
    });
    expect(result.code).toBe('OK');
    const state = session.run.state;
    expect(state.finance.cashCents).toBe(
      accountBalanceCents(state.ledger, 'cash'),
    );
    expect(cashBefore - state.finance.cashCents).toBe(
      (result.data as { costCents: number }).costCents,
    );
  });

  test('insufficient cash refuses without posting or mutating cash', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const state = session.run.state;
    const drained = postLedgerEntry(state.ledger, state.clock, 'drain cash', [
      {
        accountId: 'professional_fees',
        direction: 'debit',
        amountCents: state.finance.cashCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: state.finance.cashCents,
      },
    ]);
    session.run = {
      ...session.run,
      state: {
        ...state,
        ledger: drained,
        finance: { ...state.finance, cashCents: 0 },
      },
    };
    const ledgerBefore = session.run.state.ledger.postings.length;
    const result = await invokeTool(session, 'soil_test', {
      fieldId: FIELD,
    });
    expect(result.code).toBe('INSUFFICIENT_CASH');
    expect(session.run.state.ledger.postings.length).toBe(ledgerBefore);
    expect(session.run.state.finance.cashCents).toBe(0);
  });
});

describe('STN-05: zone-scoped soil tests are bounded to the zone', () => {
  function withZones(state: FarmState): FarmState {
    return {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              zones: [
                { id: 'Z-1', acres: 10 },
                { id: 'Z-2', acres: 30 },
              ],
            }
          : field,
      ),
    };
  }

  test('composites are sized from the zone and the credit is bounded by its share', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    session.run = {
      ...session.run,
      state: withZones(session.run.state),
    };
    const result = await invokeTool(session, 'soil_test', {
      fieldId: FIELD,
      zoneId: 'Z-1',
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      compositeAreasAcres: readonly number[];
      compositeCount: number;
    };
    const totalAcres = data.compositeAreasAcres.reduce(
      (total, acres) => total + acres,
      0,
    );
    expect(totalAcres).toBeCloseTo(10, 6);
    const record = fieldOf(session.run.state).soilTests?.[0];
    if (record === undefined) throw new TypeError('missing record');
    expect(record.zoneId).toBe('Z-1');
    const field = fieldOf(session.run.state);
    const credit = soilTestNitrateCreditForDecision(
      record,
      onDay(session.run.state, 10).clock,
      field.acres,
    );
    const wholeField = soilTestNitrateCreditForDecision(
      { ...record, zoneId: undefined },
      onDay(session.run.state, 10).clock,
      field.acres,
    );
    expect(credit?.creditedKgHa ?? 0).toBeCloseTo(
      (wholeField?.creditedKgHa ?? 0) * 0.25,
      9,
    );
  });

  test('an unknown zone is refused without charging', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    session.run = {
      ...session.run,
      state: withZones(session.run.state),
    };
    const cashBefore = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'soil_test', {
      fieldId: FIELD,
      zoneId: 'Z-NOPE',
    });
    expect(result.code).toBe('ZONE_NOT_FOUND');
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
  });
});

describe('STN-10: soil-test settlement owns its own Night pass', () => {
  test('the soilTests Night pass settles an available test without strip trials', () => {
    const state = base();
    const record = testRecord(
      state,
      'ST-STN-10',
      fieldOf(state).soil.nitrateNitrogenKgHa + 20,
    );
    const available = withTests(state, [record], 20);
    const pass = FINANCE_NIGHT_PASSES.find((entry) => entry.id === 'soilTests');
    if (pass === undefined) throw new TypeError('missing soilTests pass');
    const next = pass.run(available, {
      night: {
        clock: available.clock,
        seed: 'seams-soil-test',
        inspectionProbability: 0.1,
      },
    });
    expect(fieldOf(next).soilTests?.[0]?.nitrateCreditSettlement).toBeDefined();
    // The strip-trial Night helper no longer owns soil-test settlement.
    expect(settleStripTrialsNight(available, 'seams-soil-test')).toBe(
      available,
    );
  });
});
