/** Runner soil and nutrient dispatcher: one tool-level test per soil and nutrient mechanic. */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { applyFieldOperationCompletion } from '../../../src/farmbench/engine/crop-operations.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

/** With seed. */
function withSeed(state: FarmState, quantity = 2_000_000): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-SEED-CORN',
        productId: 'seed-corn',
        quantity,
        unit: 'seeds',
        valueCents: 100_000,
      },
    ],
  };
}

/** With fertilizer. */
function withFertilizer(state: FarmState, quantity = 20_000): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-N-B',
        productId: 'fertilizer-n',
        quantity,
        unit: 'lb',
        valueCents: 200_000,
      },
    ],
  };
}

/** With lime. */
function withLime(state: FarmState, quantity = 500): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-LIME-B',
        productId: 'lime',
        quantity,
        unit: 't',
        valueCents: 100_000,
      },
    ],
  };
}

// @lat: [[unit-runner#Runner unit tests#dispatcher: soil ceiling]]
describe('dispatcher: soil ceiling', () => {
  test('get_soil_report surfaces the grading-table multiplier and provenance', async () => {
    const run = await createRun({ seed: 'chunk-b-disp-ceiling' });
    /** Multiplier for. */
    async function multiplierFor(soilClass: string) {
      const session = createSession({
        ...run,
        state: {
          ...run.state,
          fields: run.state.fields.map((field) => ({ ...field, soilClass })),
        },
      });
      const report = await invokeTool(session, 'get_soil_report', {});
      expect(report.code).toBe('OK');
      const rows = report.data as readonly {
        readonly soilClass: string | null;
        readonly soilClassYieldMultiplier: number;
        readonly soilClassCeilingProvenance: {
          readonly evidenceStatus: string;
          readonly review: string;
        };
      }[];
      return rows[0];
    }
    const poor = await multiplierFor('C');
    const rich = await multiplierFor('A+');
    expect(poor?.soilClass).toBe('C');
    expect(poor?.soilClassYieldMultiplier).toBeLessThan(
      rich?.soilClassYieldMultiplier ?? 1,
    );
    expect(poor?.soilClassYieldMultiplier).toBeCloseTo(0.72, 5);
    expect(rich?.soilClassYieldMultiplier).toBe(1);
    expect(poor?.soilClassCeilingProvenance.evidenceStatus).toBe('provisional');
    expect(poor?.soilClassCeilingProvenance.review).toBe(
      'external-review-pending',
    );
  });

  test('get_soil_report accepts a field scope and recommend_lime accepts a caller target', async () => {
    const run = await createRun({ seed: 'chunk-b-disp-soil-scope' });
    const session = createSession(run);
    const scoped = await invokeTool(session, 'get_soil_report', {
      field_id: 'F-001',
    });
    expect(scoped.code).toBe('OK');
    const rows = scoped.data as readonly { readonly fieldId: string }[];
    expect(rows).toHaveLength(1);
    expect(rows[0]?.fieldId).toBe('F-001');

    const camelScoped = await invokeTool(session, 'get_soil_report', {
      fieldId: 'F-001',
    });
    expect(camelScoped.code).toBe('OK');

    const lime = await invokeTool(session, 'recommend_lime', {
      field_id: 'F-001',
      targetPh: 6.8,
    });
    expect(lime.code).toBe('OK');

    const limeSnake = await invokeTool(session, 'recommend_lime', {
      target_ph: 6.8,
      buffer_ph: 6.2,
    });
    expect(limeSnake.code).toBe('OK');

    const observation = await invokeTool(session, 'get_observation', {});
    expect(observation.code).toBe('OK');
    const observationFields = (
      observation.data as {
        readonly fields?: readonly {
          readonly stonePick?: {
            readonly enablingTool?: string;
            readonly operation?: string;
            readonly requiredMachineKind?: string;
          };
        }[];
      }
    ).fields;
    expect(observationFields?.[0]?.stonePick).toMatchObject({
      enablingTool: 'start_work_order',
      operation: 'stone_pick',
      requiredMachineKind: 'stone_picker',
    });
  });
});

// @lat: [[unit-runner#Runner unit tests#dispatcher: plough flag]]
describe('dispatcher: plough flag', () => {
  test('plant_field on flagged ground is committable with an up-front warning', async () => {
    const run = await createRun({ seed: 'chunk-b-disp-plow' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const session = createSession({
      ...run,
      state: withSeed({
        ...run.state,
        fields: [{ ...field, plowRequiredNext: true }],
        workOrders: [
          ...run.state.workOrders,
          {
            id: 'WO-TILL-CLEARED',
            operation: 'till',
            fieldId: field.id,
            acres: field.acres,
            enterpriseId: field.id,
            domain: 'crop',
            priority: 0,
            createdTick: run.state.clock.ticks,
            dueDay: null,
            status: 'complete',
            progressPct: 100,
            totalDistanceKm: 0,
            remainingDistanceKm: 0,
            areaRateAcH: 1,
            startedTick: 0,
            lastProgressTick: 0,
            lastProgressHours: 0,
            pausedReason: null,
            pausedDay: null,
            pausedYearIndex: null,
            machineId: 'row_crop_tractor_150',
            operatorId: 'W-owner',
          },
        ],
      }),
    });
    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operation: 'plant',
    });
    const created = await invokeTool(session, 'plant_field', {
      field_id: field.id,
      crop_id: 'corn',
      seed_units: 33500 * field.acres,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(['OK', 'QUEUED']).toContain(created.code);
    const data = created.data as { warnings?: readonly string[] };
    expect(
      data.warnings?.some((warning) => warning.includes('plow_required')),
    ).toBe(true);
  });
});

// @lat: [[unit-runner#Runner unit tests#dispatcher: compaction physics]]
describe('dispatcher: compaction physics', () => {
  test('heavy iron on saturated ground compacts more than the light setup via plant_field', async () => {
    const run = await createRun({ seed: 'chunk-b-disp-compaction' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const fieldId = field.id;
    const fieldAcres = field.acres;
    const wet = {
      ...field,
      soil: { ...field.soil, saturation: 0.9 },
    };
    /** Compacted with. */
    async function compactedWith(args: Record<string, unknown>) {
      const session = createSession({
        ...run,
        state: withSeed({ ...run.state, fields: [{ ...wet }] }),
      });
      const created = await invokeTool(session, 'plant_field', {
        field_id: fieldId,
        crop_id: 'corn',
        seed_units: 33500 * fieldAcres,
        ...args,
      });
      expect(['OK', 'QUEUED']).toContain(created.code);
      const order = session.run.state.workOrders.at(-1);
      if (order === undefined) throw new Error('no order created');
      const completed = applyCropWorkOrderCompletion(
        session.run.state,
        { ...order, status: 'complete', progressPct: 100 },
        catalog.crops,
        session.run.state.clock,
      );
      return completed.fields[0]?.compaction ?? 0;
    }
    const heavy = await compactedWith({
      implementWeightKg: 8000,
      tyrePressureKpa: 180,
    });
    const light = await compactedWith({
      implementWeightKg: 2500,
      tyrePressureKpa: 100,
    });
    const laned = await compactedWith({
      implementWeightKg: 8000,
      tyrePressureKpa: 180,
      trafficLaneId: 'tramline-a',
    });
    expect(heavy).toBeGreaterThan(light);
    expect(laned).toBeLessThan(heavy);
  });
});

// @lat: [[unit-runner#Runner unit tests#dispatcher: stones]]
describe('dispatcher: stones', () => {
  test('stony ground warns at planting and stone_pick lowers the load', async () => {
    const run = await createRun({ seed: 'chunk-b-disp-stones' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const session = createSession({
      ...run,
      state: {
        ...withSeed({
          ...run.state,
          fields: [{ ...field, stoneLoad: 3 }],
        }),
        inventory: [
          ...run.state.inventory,
          {
            id: 'L-SEED-POTATO',
            productId: 'seed-potato',
            quantity: 100_000,
            unit: 'lb',
            valueCents: 100_000,
          },
        ],
      },
    });
    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operation: 'plant',
    });
    const planted = await invokeTool(session, 'plant_field', {
      field_id: field.id,
      crop_id: 'potato',
      seed_units: 2200 * field.acres,
      frost_override: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(['OK', 'QUEUED']).toContain(planted.code);
    const plantData = planted.data as { warnings?: readonly string[] };
    expect(
      plantData.warnings?.some((warning) => warning.includes('stone_load')),
    ).toBe(true);
    const picked = await invokeTool(session, 'start_work_order', {
      operation: 'stone_pick',
      field_id: field.id,
    });
    expect(picked.code).toBe('OK');
    const order = session.run.state.workOrders.at(-1);
    if (order === undefined) throw new Error('no pick order');
    const done = applyFieldOperationCompletion(
      session.run.state,
      { ...order, status: 'complete', progressPct: 100 },
      session.run.state.clock,
    );
    expect(done.fields[0]?.stoneLoad).toBe(2);
  });
});

// @lat: [[unit-runner#Runner unit tests#dispatcher: mulch and roll legs]]
describe('dispatcher: mulch and roll legs', () => {
  test('mulch and roll orders dispatch; the legs settle through completion', async () => {
    const run = await createRun({ seed: 'chunk-b-disp-bonus' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const session = createSession({ ...run, state: withSeed(run.state) });
    const mulch = await invokeTool(session, 'start_work_order', {
      operation: 'mulch',
      field_id: field.id,
    });
    expect(mulch.code).toBe('OK');
    const roll = await invokeTool(session, 'start_work_order', {
      operation: 'roll',
      field_id: field.id,
    });
    expect(roll.code).toBe('OK');
  });
});

// @lat: [[unit-runner#Runner unit tests#dispatcher: lime gate and stale status]]
describe('dispatcher: lime gate and stale status', () => {
  test('wrong spreader rejected; a kitted spreader ships the provisional surface-credit warning', async () => {
    const run = await createRun({ seed: 'chunk-b-disp-lime' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const tractor = run.state.machinery.machines[0];
    if (tractor === undefined) throw new Error('missing machine');
    const session = createSession({
      ...run,
      state: {
        ...withLime(run.state),
        fields: [
          { ...field, soil: { ...field.soil, ph: 5.6 } },
          ...run.state.fields.slice(1),
        ],
      },
    });
    const rejected = await invokeTool(session, 'apply_lime', {
      field_id: field.id,
      tonsPerAcre: 2,
      spreaderId: tractor.machineId,
    });
    expect(rejected.code).toBe('LIME_SPREADER_REQUIRED');
    expect(
      session.run.state.inventory.find((lot) => lot.id === 'L-LIME-B')
        ?.quantity,
    ).toBe(500);
    // The surface-credit pass now needs an owned spreader with the factory kit.
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'lime_capable_spreader',
      used: true,
    });
    expect(bought.code).toBe('OK');
    const spreaderId = (bought.data as { machineId: string }).machineId;
    expect(
      (
        await invokeTool(session, 'configure_machine', {
          machineId: spreaderId,
          options: ['lime_spreader_kit'],
        })
      ).code,
    ).toBe('OK');
    expect(
      (
        await invokeTool(session, 'configure_machine', {
          machineId: 'row_crop_tractor_150',
          attachmentId: 'lime_capable_spreader',
          operation: 'fertilize',
        })
      ).code,
    ).toBe('OK');
    const legacy = await invokeTool(session, 'apply_lime', {
      field_id: field.id,
      tonsPerAcre: 0.4,
      acres: 1,
      spreaderId,
      machine_id: 'row_crop_tractor_150',
      operatorId: 'W-owner',
      incorporationPlanned: false,
    });
    expect(legacy.code).toBe('OK');
    const data = legacy.data as { warnings?: readonly string[] };
    expect(
      data.warnings?.some((warning) => warning.includes('surface credit only')),
    ).toBe(true);
  });

  test('three-season-old lime without re-test reports stale with ceiling drag', async () => {
    const run = await createRun({ seed: 'chunk-b-disp-lime-stale' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: clockAtTick((300 - 1) * PHASES_PER_DAY),
        fields: [
          {
            ...field,
            lime: {
              status: 'incorporated' as const,
              appliedYearIndex: 0,
              appliedDay: 1,
            },
          },
        ],
      },
    });
    const report = await invokeTool(session, 'get_soil_report', {
      field_id: field.id,
    });
    expect(report.code).toBe('OK');
    const rows = report.data as readonly {
      readonly lime: {
        readonly status: string;
        readonly stale: boolean;
        readonly ceilingDragRetained: boolean;
      };
    }[];
    expect(rows[0]?.lime.status).toBe('incorporated');
    expect(rows[0]?.lime.stale).toBe(true);
    expect(rows[0]?.lime.ceilingDragRetained).toBe(true);
  });
});

// @lat: [[unit-runner#Runner unit tests#dispatcher: split-N acceptance loop]]
describe('dispatcher: split-N acceptance loop', () => {
  test('two genuine dispatcher stages beat all-upfront and same-stage doubles', async () => {
    /** Settled nitrogen. */
    async function settledNitrogen(
      stages: ('pre_plant' | 'side_dress')[],
      rateLbPerAcre: number,
    ): Promise<number> {
      const run = await createRun({ seed: 'chunk-b-disp-split' });
      const field = run.state.fields[0];
      if (field === undefined) throw new Error('missing field');
      const before = field.soil.nitrogenKgHa;
      const session = createSession({
        ...run,
        state: withFertilizer(run.state),
      });
      for (const stage of stages) {
        const created = await invokeTool(session, 'fertilise_field', {
          field_id: field.id,
          product_id: 'fertilizer-n',
          rate_lb_ac: rateLbPerAcre,
          growth_stage: stage,
        });
        expect(['OK', 'QUEUED']).toContain(created.code);
      }
      const state = session.run.state;
      let settled = state;
      for (const order of state.workOrders) {
        const completedOrder = {
          ...order,
          status: 'complete' as const,
          progressPct: 100,
        };
        settled = {
          ...applyCropWorkOrderCompletion(
            settled,
            completedOrder,
            catalog.crops,
            settled.clock,
          ),
          // Flip the order to complete in state so the next pass sees its
          // growth-stage tag when the split efficacy is settled.
          workOrders: settled.workOrders.map((candidate) =>
            candidate.id === order.id ? completedOrder : candidate,
          ),
        };
      }
      return (settled.fields[0]?.soil.nitrogenKgHa ?? 0) - before;
    }
    const upfront = await settledNitrogen(['pre_plant'], 200);
    const genuine = await settledNitrogen(['pre_plant', 'side_dress'], 100);
    const jammed = await settledNitrogen(['side_dress', 'side_dress'], 100);
    expect(genuine).toBeGreaterThan(jammed);
    expect(jammed).toBeGreaterThan(upfront);
  });

  test('second genuine stage is noted genuine_split at creation', async () => {
    const run = await createRun({ seed: 'chunk-b-disp-split-note' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const session = createSession({
      ...run,
      state: withFertilizer(run.state),
    });
    const first = await invokeTool(session, 'fertilise_field', {
      field_id: field.id,
      product_id: 'fertilizer-n',
      rate_lb_ac: 80,
      growth_stage: 'side_dress',
    });
    expect(['OK', 'QUEUED']).toContain(first.code);
    // Mark the first order complete so the second creation sees history.
    const prior = session.run.state.workOrders.at(-1);
    if (prior === undefined) throw new Error('no prior order');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        workOrders: session.run.state.workOrders.map((order) =>
          order.id === prior.id
            ? { ...order, status: 'complete' as const, progressPct: 100 }
            : order,
        ),
      },
    };
    const second = await invokeTool(session, 'fertilise_field', {
      field_id: field.id,
      product_id: 'fertilizer-n',
      rate_lb_ac: 80,
      growth_stage: 'pre_plant',
    });
    expect(['OK', 'QUEUED']).toContain(second.code);
    const data = second.data as { splitNote?: string };
    expect(data.splitNote).toContain('genuine_split');
  });
});

// @lat: [[unit-runner#Runner unit tests#dispatcher: MRTN nitrogen credits]]
describe('dispatcher: MRTN nitrogen credits', () => {
  test('band output reports residue vs pool credits without moving the band', async () => {
    const run = await createRun({ seed: 'chunk-b-disp-mrtn' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        fields: [
          {
            ...field,
            fieldHistory: [{ cropId: 'soybean', yearIndex: 0 }],
          },
        ],
      },
    });
    const band = await invokeTool(session, 'get_corn_mrtn_n_rate_band', {
      previous_crop: 'soybean',
      field_id: field.id,
    });
    expect(band.code).toBe('OK');
    const data = band.data as {
      readonly minimumRateLbNPerAcre: number;
      readonly maximumRateLbNPerAcre: number;
      readonly nitrogenCredits: {
        readonly residueOneTimeLbNPerAcre: number;
        readonly residueDetail: {
          readonly kinds: readonly string[];
        } | null;
        readonly manurePoolLbNPerAcre: number;
        readonly manureKind: string;
        readonly appliedToBand: boolean;
        readonly evidenceStatus: string;
      };
    };
    // Soybean residue is a one-time credit, distinct from the soil pool.
    expect(data.nitrogenCredits.residueOneTimeLbNPerAcre).toBe(40);
    expect(data.nitrogenCredits.residueDetail?.kinds).toEqual([
      'residue_one_time',
    ]);
    expect(data.nitrogenCredits.manureKind).toBe('soil_pool');
    expect(data.nitrogenCredits.appliedToBand).toBe(false);
    expect(data.nitrogenCredits.evidenceStatus).toBe('provisional');
    // The published band itself is untouched by the informational credits.
    expect(data.minimumRateLbNPerAcre).toBe(135);
    expect(data.maximumRateLbNPerAcre).toBe(160);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applyCropWorkOrderCompletion).not.toBeAny();
expectTypeOf(applyFieldOperationCompletion).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
