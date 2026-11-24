/** Soil-test tools. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Completed fertilizer order. */
function completedFertilizerOrder(): WorkOrderState {
  return {
    id: 'WO-RECENT-FERTILIZER',
    operation: 'fertilize',
    fieldId: 'F-001',
    acres: 40,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 1,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'fertilize_soil',
      productId: 'fertilizer-n',
      rateLbPerAcre: 12,
    },
  };
}

// @lat: [[unit-runner#Runner unit tests#soil-test tools]]
describe('soil-test tools', () => {
  test('returns a low-confidence texture prior for untested fields without changing soil', async () => {
    const run = await createRun({ seed: 'soil-class-prior-test' });
    const session = createSession(run);
    const originalSoil = session.run.state.fields[0]?.soil;
    if (originalSoil === undefined) throw new Error('missing starting field');

    const report = await invokeTool(session, 'get_soil_report', {
      field_id: 'F-001',
    });
    expect(report.code).toBe('OK');
    expect(report.data).toMatchObject([
      {
        fieldId: 'F-001',
        status: 'untested',
        coarseEstimate: {
          status: 'provisional',
          basis: 'soil_texture_initial_conditions',
          confidence: 'low',
          estimatedAt: { yearIndex: 0, day: 1 },
          ageDays: 0,
          analytes: {
            ph: expect.any(Number),
            phosphorusPpm: expect.any(Number),
            potassiumPpm: expect.any(Number),
            organicMatterPct: expect.any(Number),
          },
          notEstimated: ['nitrateNitrogenPpm', 'ammoniumNitrogenPpm'],
        },
        limitation: expect.stringContaining('not a lab result'),
      },
    ]);
    expect(session.run.state.fields[0]?.soil).toEqual(originalSoil);
    const fieldReport = (report.data as Array<Record<string, unknown>>)[0];
    expect(fieldReport?.['coarseEstimate']).not.toHaveProperty(
      'nitrateNitrogenKgHa',
    );
    expect(fieldReport?.['coarseEstimate']).not.toHaveProperty(
      'ammoniumNitrogenKgHa',
    );
  });

  test('charges per composite, hides soil pools, and releases results after turnaround', async () => {
    const run = await createRun({ seed: 'soil-test-workflow-test' });
    const session = createSession(run);
    const originalSoil = session.run.state.fields[0]?.soil;
    if (originalSoil === undefined) throw new Error('missing starting field');

    const visibleFields = await invokeTool(session, 'get_fields');
    const visibleField = (
      visibleFields.data as Array<Record<string, unknown>>
    )[0];
    expect(visibleField).not.toHaveProperty('soilTests');
    expect(visibleField?.['soil']).not.toHaveProperty('nitrogenKgHa');
    expect(visibleField?.['soil']).not.toHaveProperty('phosphorusKgHa');
    expect(visibleField?.['soil']).not.toHaveProperty('ph');
    expect(visibleField?.['soil']).not.toHaveProperty('organicMatterPct');

    const submitted = await invokeTool(session, 'soil_test', {
      field_id: 'F-001',
    });
    expect(submitted.code).toBe('OK');
    expect(submitted.data).toMatchObject({
      fieldId: 'F-001',
      compositeCount: 2,
      compositeAreasAcres: [20, 20],
      costCents: 3_000,
    });
    const credited = (submitted.data as { appliedNitrateCreditKgHa?: number })
      .appliedNitrateCreditKgHa;
    // The report is still pending at submission, so no nitrate credit is
    // applied yet; it is only consumed once results become available.
    expect(credited).toBe(0);
    expect(
      (submitted.data as { resultAvailable?: boolean }).resultAvailable,
    ).toBe(false);
    const soilAfter = session.run.state.fields[0]?.soil;
    expect(soilAfter?.nitrateNitrogenKgHa).toBeCloseTo(
      originalSoil.nitrateNitrogenKgHa,
      2,
    );
    expect(soilAfter?.phosphorusKgHa).toBe(originalSoil.phosphorusKgHa);
    expect(session.run.state.fields[0]?.soilTests).toHaveLength(1);
    assertLedgerBalanced(session.run.state.ledger);
    assertStateInvariants(session.run.state);

    const pending = await invokeTool(session, 'get_soil_report', {
      field_id: 'F-001',
    });
    expect(pending.data).toMatchObject([
      {
        fieldId: 'F-001',
        status: 'pending',
        tests: [{ status: 'pending' }],
      },
    ]);
    const pendingField = (pending.data as Array<Record<string, unknown>>)[0];
    const testRecord = (
      pendingField?.['tests'] as Array<Record<string, unknown>> | undefined
    )?.[0];
    if (testRecord === undefined)
      throw new Error('missing pending test record');
    expect(testRecord).not.toHaveProperty('composites');

    const availableAt = testRecord['availableAt'] as {
      yearIndex: number;
      day: number;
    };
    const availableTick =
      (availableAt.yearIndex * 365 + availableAt.day - 1) * 4;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(availableTick),
      },
    };
    const completed = await invokeTool(session, 'get_soil_report', {
      field_id: 'F-001',
    });
    expect(completed.data).toMatchObject([
      {
        fieldId: 'F-001',
        status: 'complete',
        tests: [
          {
            status: 'complete',
            errorModel: { status: 'provisional' },
            composites: [
              {
                analytes: {
                  ph: expect.any(Number),
                  phosphorusPpm: expect.any(Number),
                  potassiumPpm: expect.any(Number),
                  organicMatterPct: expect.any(Number),
                },
              },
              {
                analytes: {
                  ph: expect.any(Number),
                  phosphorusPpm: expect.any(Number),
                  potassiumPpm: expect.any(Number),
                  organicMatterPct: expect.any(Number),
                },
              },
            ],
          },
        ],
      },
    ]);
    // The nitrate credit is consumed lazily by rate recommendations once the
    // lab result is available; it is never written into the raw soil pool.
    expect(session.run.state.fields[0]?.soil?.nitrateNitrogenKgHa).toBeCloseTo(
      originalSoil.nitrateNitrogenKgHa,
      2,
    );
    const recommendation = await invokeTool(
      session,
      'get_corn_mrtn_n_rate_band',
      { previous_crop: 'soybean', field_id: 'F-001' },
    );
    expect(recommendation.code).toBe('OK');
    expect(
      (recommendation.data as { nitrateCredit: { available: boolean } })
        .nitrateCredit.available,
    ).toBe(true);
    assertStateInvariants(session.run.state);
  });

  test('rejects unknown fields for test submission and reporting', async () => {
    const run = await createRun({ seed: 'soil-test-invalid-field-test' });
    const session = createSession(run);
    expect(
      (await invokeTool(session, 'soil_test', { field_id: 'F-404' })).code,
    ).toBe('VALIDATION_ERROR');
    expect(
      (await invokeTool(session, 'get_soil_report', { field_id: 'F-404' }))
        .code,
    ).toBe('VALIDATION_ERROR');
    expect(
      (
        await invokeTool(session, 'soil_test', {
          field_id: 'F-001',
          sampling_mode: 'random',
        })
      ).code,
    ).toBe('VALIDATION_ERROR');
  });

  test('supports paid precision-grid samples and reports an IDW surface', async () => {
    const run = await createRun({ seed: 'soil-test-grid-workflow-test' });
    const session = createSession(run);
    const submitted = await invokeTool(session, 'soil_test', {
      field_id: 'F-001',
      sampling_mode: 'precision_grid',
    });
    expect(submitted.code).toBe('OK');
    expect(submitted.data).toMatchObject({
      samplingMode: 'precision_grid',
      compositeCount: 16,
      coresPerComposite: 7,
      costCents: 24_000,
    });
    const record = session.run.state.fields[0]?.soilTests?.[0];
    if (record === undefined) throw new Error('missing precision-grid record');
    expect(
      record.composites.every((sample) => sample.location !== undefined),
    ).toBe(true);

    const availableTick =
      (record.availableAt.yearIndex * 365 + record.availableAt.day - 1) * 4;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(availableTick),
      },
    };
    const completed = await invokeTool(session, 'get_soil_report', {
      field_id: 'F-001',
    });
    const report = (
      completed.data as Array<{
        tests: Array<Record<string, unknown>>;
      }>
    )[0]?.tests[0];
    const idwSurface = report?.['idwSurface'] as
      | { points: unknown[] }
      | undefined;
    expect(Array.isArray(idwSurface?.points)).toBe(true);
    expect(idwSurface?.points.length).toBe(25);
    expect(report).toMatchObject({
      samplingMode: 'precision_grid',
      status: 'complete',
      nitrateCredit: {
        available: true,
        halfLifeDays: 30,
      },
      idwSurface: {
        method: 'inverse_distance_weighting',
        power: 2,
        rows: 5,
        columns: 5,
      },
    });
    const composites = report?.['composites'] as Array<{
      analytes: {
        nitrateNitrogenPpm?: number;
        ammoniumNitrogenPpm?: number;
      };
    }>;
    expect(composites).toHaveLength(16);
    expect(composites[0]?.analytes.nitrateNitrogenPpm).toEqual(
      expect.any(Number),
    );
    expect(composites[0]?.analytes.ammoniumNitrogenPpm).toEqual(
      expect.any(Number),
    );
    assertStateInvariants(session.run.state);
  });

  test('allows sampling after recent fertilizer but invalidates its results', async () => {
    const run = await createRun({ seed: 'soil-test-recent-fertilizer-test' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        workOrders: [completedFertilizerOrder()],
      },
    };

    const submitted = await invokeTool(session, 'soil_test', {
      field_id: 'F-001',
    });
    expect(submitted.code).toBe('OK');
    const record = session.run.state.fields[0]?.soilTests?.[0];
    expect(record?.uncertaintyMultiplier).toBe(2);
    expect(record?.invalidatedAnalytes).toContain('all');
    expect(record?.warnings).toMatchObject([
      {
        code: 'data_reliability_warning',
        cause: 'recent_fertilizer_or_manure',
        severity: 'severe',
      },
    ]);
    assertStateInvariants(session.run.state);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(clockAtTick).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
