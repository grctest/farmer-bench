/** Regression coverage for the agent-readiness v6 label-compliant applicator findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CROP_PROTECTION_LABELS,
  protectionProductLabel,
} from '../../../src/farmbench/engine/application-constraints.ts';
import { fieldPhiClock } from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import { applyZonedSprayFieldSettlement } from '../../../src/farmbench/engine/crop-operations.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { fieldWorkToolEntries } from '../../../src/farmbench/tools/registry/field-work.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createHarvestWorkOrder } from '../../../src/farmbench/tools/registry-work-order-harvest.ts';
import { createSprayWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';
import { checkZoneSprayBlocks } from '../../../src/farmbench/tools/work-order-label-checks.ts';
import { sprayLegalContextWithBuffer } from '../../../src/farmbench/tools/work-order-planning.ts';

const catalog = await loadCatalogBundle();
const SEED = 'v6-label-applicator';
const FIELD_ID = 'F-001';

function zonedState(): FarmState {
  const state = buildStartingState(catalog);
  const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
  if (field === undefined) throw new Error('missing field');
  const half = Math.floor(field.acres / 2);
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-HB',
        productId: 'herbicide-broadleaf',
        quantity: 500,
        unit: 'L',
        valueCents: 100_000,
      },
      {
        id: 'L-INS',
        productId: 'insecticide-generic',
        quantity: 500,
        unit: 'L',
        valueCents: 100_000,
      },
    ],
    fields: state.fields.map((candidate) =>
      candidate.id === FIELD_ID
        ? {
            ...candidate,
            zones: [
              { id: 'Z-01', acres: half },
              { id: 'Z-02', acres: candidate.acres - half },
            ],
          }
        : candidate,
    ),
    clock: { ...state.clock, day: 30 },
  };
}

describe('v6 label-compliant applicator: label table and readout', () => {
  test('label table publishes per-SKU REI and L/ac units (F-10, F-11)', () => {
    for (const [productId, label] of Object.entries(CROP_PROTECTION_LABELS)) {
      expect(label.reiHours, productId).toBeDefined();
      const product = protectionProductLabel(productId, label);
      expect(product.reiHours).toBe(label.reiHours);
      expect(product.maxRateLPerAcre).toBe(label.maxRateLPerAcre);
      expect(product.rateUnit).toBe('L/ac');
    }
    expect(CROP_PROTECTION_LABELS['insecticide-generic']?.reiHours).toBe(24);
  });

  test('get_crop_protection_label publishes L/ac unit and per-SKU REI', () => {
    const base = buildStartingState(catalog);
    const tool = findTool('get_crop_protection_label');
    if (tool === undefined)
      throw new Error('missing get_crop_protection_label');
    const result = tool.invoke(base, {}, { catalog, seed: SEED });
    const data = result.data as {
      labels: readonly {
        productId: string;
        rateUnit?: string;
        reiHours?: number;
        productLabel: { rateUnit?: string; reiHours?: number };
      }[];
    };
    expect(data.labels.length).toBe(5);
    for (const row of data.labels) {
      expect(row.rateUnit).toBe('L/ac');
      expect(row.productLabel.rateUnit).toBe('L/ac');
      expect(typeof row.reiHours).toBe('number');
      expect(row.productLabel.reiHours).toBe(row.reiHours);
    }
  });
});

describe('v6 label-compliant applicator: booking policy', () => {
  test('a caller harvest day cannot hide a pending harvest PHI (F-02)', () => {
    const state = zonedState();
    const pendingHarvest = {
      id: 'WO-H-PENDING',
      fieldId: FIELD_ID,
      operation: 'harvest',
      status: 'queued',
      dueDay: 30,
      dueYearIndex: state.clock.yearIndex,
    };
    const withHarvest: FarmState = {
      ...state,
      workOrders: [
        ...state.workOrders,
        pendingHarvest as unknown as FarmState['workOrders'][number],
      ],
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD_ID
          ? { ...candidate, distanceToWaterM: 8 }
          : candidate,
      ),
    };
    const legal = sprayLegalContextWithBuffer(
      {
        harvestDay: 999,
        hoursSinceApplication: 999,
        distanceToSensitiveM: 999_999,
      },
      withHarvest,
      withHarvest.fields[0],
      'herbicide-broadleaf',
    );
    expect(legal['harvestDay']).toBe(30);
    expect(legal['distanceToSensitiveM']).toBe(8);
    const blocks = checkZoneSprayBlocks({
      state: withHarvest,
      field: withHarvest.fields[0] as FarmState['fields'][number],
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      targetZoneIds: ['Z-01'],
      seed: SEED,
      operatorId: 'W-owner',
      legal,
    }).blocks.map((block) => block.reason);
    expect(blocks).toContain('PHI');
  });

  test('the buffer authority is the minimum state distance, not the 400 m neighbour (F-03)', () => {
    const state: FarmState = {
      ...zonedState(),
      fields: zonedState().fields.map((candidate) =>
        candidate.id === FIELD_ID
          ? { ...candidate, distanceToWaterM: 8 }
          : candidate,
      ),
    };
    const blocks = checkZoneSprayBlocks({
      state,
      field: state.fields[0] as FarmState['fields'][number],
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      targetZoneIds: ['Z-01'],
      seed: SEED,
      operatorId: 'W-owner',
      legal: { distanceToSensitiveM: 500 },
    }).blocks.map((block) => block.reason);
    // herbicide-broadleaf buffer is 15 m; the 8 m water setback breaches it.
    expect(blocks).toContain('BUFFER');
  });

  test('strict booking rejects over-rate and names enabling tools (F-05, F-16)', () => {
    const state = zonedState();
    const result = createSprayWorkOrder(
      state,
      {
        field_id: FIELD_ID,
        product_id: 'herbicide-broadleaf',
        rate_l_ac: 5,
        zoneId: 'Z-01',
        labelPolicy: 'strict',
      },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('LABEL_VIOLATION');
    const data = result.data as {
      enablingTool?: string;
      enablingTools?: readonly string[];
      blocks: readonly { reason: string }[];
    };
    expect(data.blocks.map((block) => block.reason)).toContain('MAX_RATE');
    expect(data.enablingTool).toBe('get_crop_protection_label');
    expect(data.enablingTools).toContain('get_crop_protection_label');
  });

  test('plant-back is not a re-spray gate (F-06)', () => {
    const state: FarmState = {
      ...zonedState(),
      fields: zonedState().fields.map((candidate) =>
        candidate.id === FIELD_ID
          ? {
              ...candidate,
              plantBackAppliedDay: 29,
              plantBackAppliedYear: 0,
              plantBackRequiredDays: 14,
              distanceToWaterM: 100,
            }
          : candidate,
      ),
    };
    const blocks = checkZoneSprayBlocks({
      state,
      field: state.fields[0] as FarmState['fields'][number],
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      targetZoneIds: ['Z-01'],
      seed: SEED,
      operatorId: 'W-owner',
      legal: { labelPolicy: 'strict', distanceToSensitiveM: 100 },
    }).blocks.map((block) => block.reason);
    expect(blocks).not.toContain('PLANT_BACK');
  });

  test('strict label policy is persisted on the spray effect (F-02)', () => {
    const state = zonedState();
    const result = createSprayWorkOrder(
      state,
      {
        field_id: FIELD_ID,
        product_id: 'herbicide-broadleaf',
        rate_l_ac: 1,
        zoneId: 'Z-01',
        labelPolicy: 'strict',
      },
      { catalog, seed: SEED },
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    const order = result.state.workOrders.at(-1);
    expect(order?.effectData?.kind).toBe('spray_field');
    const effect = order?.effectData as { labelPolicy?: string };
    expect(effect.labelPolicy).toBe('strict');
  });
});

describe('v6 label-compliant applicator: schema and readouts', () => {
  test('spray_field schema is hand-written, L/ac-only and free of unrelated keys (F-10, F-13)', () => {
    const tool = findTool('spray_field');
    if (tool === undefined) throw new Error('missing spray_field');
    const properties = Object.keys(
      (tool.inputSchema?.['properties'] ?? {}) as Record<string, unknown>,
    );
    expect(properties).toContain('field_id');
    expect(properties).toContain('product_id');
    expect(properties).toContain('rate_l_ac');
    expect(properties).not.toContain('rateLbPerAcre');
    expect(properties).not.toContain('cullRate');
    expect(properties).not.toContain('airflowHours');
    expect(properties.length).toBeLessThan(120);
  });

  test('published sprayLabelPolicy follows runConfig.labelPolicy (F-18)', () => {
    const base = buildStartingState(catalog);
    const strict: FarmState = {
      ...base,
      runConfig: {
        ...(base.runConfig ?? {}),
        labelPolicy: 'strict',
      } as FarmState['runConfig'],
    };
    const tool = fieldWorkToolEntries
      .map((entry) => entry.tool)
      .find((candidate) => candidate.name === 'scout_field');
    if (tool === undefined) throw new Error('missing scout_field');
    const planted = {
      ...strict,
      fields: strict.fields.map((field) =>
        field.id === FIELD_ID
          ? {
              ...field,
              cropStand: createCropStand({
                cropId: 'corn',
                baseTempC: 10,
                gddTarget: 1425,
                plantingDay: 1,
                plantingYear: 0,
                populationFactor: 1,
                seedQuality: 1,
                soilClassMultiplier: 1,
                plantingFitness: 1,
                yieldPotentialPerAcre: 200,
                yieldUnit: 'bu',
                valuation: {
                  kind: 'annual',
                  referencePriceCentsPerUnit: 460,
                  harvestCostCentsPerUnit: 92,
                  expectedCutsPerYear: 1,
                  standLifeYears: 1,
                  establishmentCostCentsPerAcre: 0,
                },
              }),
            }
          : field,
      ),
    };
    const result = tool.invoke(
      planted,
      { fieldId: FIELD_ID },
      {
        catalog,
        seed: SEED,
      },
    );
    const data = result.data as { sprayLabelPolicy?: { mode?: string } };
    expect(data.sprayLabelPolicy?.mode).toBe('strict');
  });
});

describe('v6 label-compliant applicator: zoned settlement', () => {
  test('zoned field settlement posts one balanced crop_protection ledger entry (F-01)', () => {
    const state = zonedState();
    const order = {
      id: 'WO-ZSPRAY',
      fieldId: FIELD_ID,
      operation: 'spray',
      status: 'complete',
      acres: 40,
      machineId: null,
      operatorId: null,
      lastProgressTick: state.clock.ticks,
    } as unknown as FarmState['workOrders'][number];
    const effect = {
      kind: 'spray_field' as const,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      sprayUnitValueCentsPerL: 200,
    };
    const settled = applyZonedSprayFieldSettlement(
      state,
      order,
      effect as never,
      state.clock,
      SEED,
    );
    const sprayPostings = settled.ledger.postings.filter((posting) =>
      posting.memo.includes('Spray herbicide-broadleaf'),
    );
    expect(sprayPostings.length).toBe(1);
    expect(
      sprayPostings[0]?.entries.some(
        (entry) =>
          entry.accountId === 'crop_protection' && entry.direction === 'debit',
      ),
    ).toBe(true);
    expect(
      sprayPostings[0]?.entries.some(
        (entry) =>
          entry.accountId === 'inventory' && entry.direction === 'credit',
      ),
    ).toBe(true);
    const field = settled.fields.find((candidate) => candidate.id === FIELD_ID);
    expect(field?.rei?.untilTick).toBeGreaterThan(state.clock.ticks);
    expect(field?.sprayRateByProduct?.['herbicide-broadleaf']).toBe(1);
    // Replay with the settled marker is a no-op.
    const replay = applyZonedSprayFieldSettlement(
      settled,
      order,
      { ...effect, spraySettled: true } as never,
      state.clock,
      SEED,
    );
    expect(replay).toBe(settled);
  });
});

describe('v6 label-compliant applicator: invariants and harvest PHI', () => {
  test('corrupt REI or spray-rate state fails the invariant hub (F-15)', async () => {
    const run = await createRun({ seed: SEED });
    const state = run.state;
    const badRei: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD_ID
          ? { ...field, rei: { untilTick: Number.NaN } }
          : field,
      ),
    };
    expect(() => assertStateInvariants(badRei)).toThrow(/REI/);
    const badRate: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD_ID
          ? { ...field, sprayRateByProduct: { 'herbicide-broadleaf': -1 } }
          : field,
      ),
    };
    expect(() => assertStateInvariants(badRate)).toThrow(/spray rate/);
  });

  test('strict harvest booking refuses an open PHI window (F-04)', () => {
    const state = zonedState();
    const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
    if (field === undefined) throw new Error('missing field');
    const stand = {
      ...createCropStand({
        cropId: 'corn',
        baseTempC: 10,
        gddTarget: 1425,
        plantingDay: 1,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 200,
        yieldUnit: 'bu',
        valuation: {
          kind: 'annual',
          referencePriceCentsPerUnit: 460,
          harvestCostCentsPerUnit: 92,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      stage: 'mature' as const,
    };
    const completedSpray = {
      id: 'WO-SPRAY-DONE',
      fieldId: FIELD_ID,
      operation: 'spray',
      status: 'complete',
      lastProgressTick: (state.clock.day - 1) * 4,
      effectData: {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
      },
    };
    const withSpray: FarmState = {
      ...state,
      workOrders: [
        completedSpray as unknown as FarmState['workOrders'][number],
      ],
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD_ID
          ? { ...candidate, cropStand: stand }
          : candidate,
      ),
    };
    const sprayField = withSpray.fields.find(
      (candidate) => candidate.id === FIELD_ID,
    );
    if (sprayField === undefined) throw new Error('missing field');
    expect(fieldPhiClock(withSpray, sprayField)).toBeDefined();
    const result = createHarvestWorkOrder(
      withSpray,
      { field_id: FIELD_ID, labelPolicy: 'strict' },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('LABEL_VIOLATION');
    expect((result.data as { reason?: string }).reason).toBe('PHI');
    expect((result.data as { enablingTool?: string }).enablingTool).toBe(
      'get_field_status',
    );
  });
});
