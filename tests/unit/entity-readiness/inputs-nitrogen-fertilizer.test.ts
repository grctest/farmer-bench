/** Entity-readiness regressions for the nitrogen fertilizer input (F-N1..F-N9). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { applyFertilizerWorkOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import { applyZoneDECommit } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  FERTILIZER_SHELF_LIFE_DAYS,
  fertilizerExpiryDayForDelivery,
  NITROGEN_INHIBITOR_CENTS_PER_ACRE,
  nitrogenApplicationWindows,
} from '../../../src/farmbench/engine/nutrient-timing.ts';
import { environmentalReadinessAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { acidificationPhDelta } from '../../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { createFertilizerWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function withNitrogen(
  state: FarmState,
  quantity: number,
  overrides: Partial<FarmState['inventory'][number]> = {},
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory.filter((lot) => lot.productId !== 'fertilizer-n'),
      {
        id: 'L-N-REGRESSION',
        productId: 'fertilizer-n',
        quantity,
        unit: 'lb',
        valueCents: quantity * 55,
        ...overrides,
      },
    ],
  };
}

function withP2O5(state: FarmState, quantity: number): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory.filter((lot) => lot.productId !== 'fertilizer-p2o5'),
      {
        id: 'L-P-REGRESSION',
        productId: 'fertilizer-p2o5',
        quantity,
        unit: 'lb',
        valueCents: quantity * 60,
      },
    ],
  };
}

function fertilizeOrder(
  overrides: Partial<WorkOrderState> = {},
  effectData: Record<string, unknown> = {},
): WorkOrderState {
  const base: WorkOrderState = {
    id: 'WO-N-1',
    operation: 'fertilize',
    fieldId: FIELD,
    acres: 40,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'in_progress',
    progressPct: 50,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 10,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'fertilize_soil',
      productId: 'fertilizer-n',
      rateLbPerAcre: 148,
      ...effectData,
    },
  };
  return { ...base, ...overrides };
}

const CORN_STAND = {
  cropId: 'corn',
  baseTempC: 10,
  gddTarget: 1_400,
  plantingDay: 120,
  plantingYear: 0,
  stage: 'vegetative' as const,
  gddAccrued: 600,
  dailyQuality: 1,
  cumulativeQuality: 1,
  qualityAccumulator: null,
  qualityHistory: [],
  populationFactor: 1,
  seedQuality: 1,
  soilClassMultiplier: 1,
  plantingFitness: 1,
  sensitivities: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6] as const,
  yieldPotentialPerAcre: 180,
  yieldUnit: 'bu',
} as const;

function withStand(
  state: FarmState,
  stand: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD ? { ...field, cropStand: stand as never } : field,
    ),
  };
}

describe('nitrogen fertilizer entity readiness (F-N1..F-N9)', () => {
  test('F-N1: a zoned whole-field pass consumes the full zone-acre quantity', () => {
    const before = withNitrogen(buildStartingState(catalog), 6000);
    const clock = before.clock;
    const order = fertilizeOrder();
    let after = applyZoneDECommit(before, order, 'Z-01', clock);
    after = applyZoneDECommit(after, order, 'Z-02', clock);
    const lot = after.inventory.find(
      (candidate) => candidate.productId === 'fertilizer-n',
    );
    // 40 ac × 148 lb/ac = 5,920 lb consumed, not 2 × 148 = 296 lb.
    expect(lot?.quantity).toBe(80);
    expect(lot?.valueCents).toBe(80 * 55);
  });

  test('F-N1: a zone-targeted pass consumes only the targeted zone quantity', () => {
    const before = withNitrogen(buildStartingState(catalog), 6000);
    const order = fertilizeOrder(
      { acres: 20, zones: [{ id: 'Z-01', acres: 20 }] },
      { prescriptionIds: undefined },
    );
    const after = applyZoneDECommit(before, order, 'Z-01', before.clock);
    const lot = after.inventory.find(
      (candidate) => candidate.productId === 'fertilizer-n',
    );
    expect(lot?.quantity).toBe(6000 - 2960);
  });

  test('F-N2: zoned completion posts one fertilizer expense per zone and never double-posts', () => {
    const before = withNitrogen(buildStartingState(catalog), 6000);
    const clock = before.clock;
    const order = fertilizeOrder();
    const first = applyZoneDECommit(before, order, 'Z-01', clock);
    const second = applyZoneDECommit(first, order, 'Z-02', clock);
    const applyPostings = second.ledger.postings.filter((posting) =>
      posting.memo.includes('Apply fertilizer-n'),
    );
    expect(applyPostings).toHaveLength(2);
    const debits = applyPostings.flatMap((posting) =>
      posting.entries
        .filter((entry) => entry.accountId === 'fertilizer')
        .map((entry) => entry.amountCents),
    );
    expect(debits.reduce((total, amount) => total + amount, 0)).toBe(5920 * 55);
    const credits = applyPostings.flatMap((posting) =>
      posting.entries
        .filter((entry) => entry.accountId === 'inventory')
        .map((entry) => entry.amountCents),
    );
    expect(credits.reduce((total, amount) => total + amount, 0)).toBe(
      5920 * 55,
    );
    // Replaying the same zone commit is idempotent on the ledger and inventory.
    const replay = applyZoneDECommit(second, order, 'Z-02', clock);
    expect(
      replay.ledger.postings.filter((posting) =>
        posting.memo.includes('Apply fertilizer-n'),
      ),
    ).toHaveLength(2);
    expect(
      replay.inventory.find((lot) => lot.productId === 'fertilizer-n')
        ?.quantity,
    ).toBe(80);
  });

  test('F-N3: zoned completion drifts pH, records the protein program and marks prescriptions', () => {
    const base = buildStartingState(catalog);
    const before: FarmState = {
      ...withNitrogen(base, 6000),
      fields: base.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              prescriptions: [
                {
                  id: 'RX-N-1',
                  zoneId: 'Z-01',
                  productId: 'fertilizer-n',
                  ratePerAcre: 148,
                  unit: 'lb',
                  status: 'planned' as const,
                },
              ],
            }
          : field,
      ),
    };
    const order = fertilizeOrder({}, { prescriptionIds: ['RX-N-1'] });
    let after = applyZoneDECommit(before, order, 'Z-01', before.clock);
    after = applyZoneDECommit(after, order, 'Z-02', before.clock);
    const field = after.fields.find((candidate) => candidate.id === FIELD);
    const zoneSoil = field?.zoneSoils?.['Z-01'];
    expect(zoneSoil).toBeDefined();
    expect(zoneSoil?.ph).toBeCloseTo(
      Math.max(4.5, 6.5 - acidificationPhDelta(148)),
      3,
    );
    expect(field?.soil.ph).toBeLessThan(6.5);
    expect(field?.proteinInputs?.passes?.length).toBe(1);
    expect(field?.proteinInputs?.nitrogenRateLbAc).toBe(148);
    expect(field?.prescriptions?.[0]?.status).toBe('applied');
  });

  test('F-N3: a zoned P2O5 pass stratifies field phosphorus', () => {
    const before = withP2O5(buildStartingState(catalog), 6000);
    const order = fertilizeOrder(
      {},
      { productId: 'fertilizer-p2o5', rateLbPerAcre: 100 },
    );
    let after = applyZoneDECommit(before, order, 'Z-01', before.clock);
    after = applyZoneDECommit(after, order, 'Z-02', before.clock);
    const field = after.fields.find((candidate) => candidate.id === FIELD);
    expect(field?.phosphorusStratification).toBeCloseTo(0.22, 5);
  });

  test('F-N4: expiry is stamped at delivery and the caller flag no longer blocks', () => {
    expect(FERTILIZER_SHELF_LIFE_DAYS).toBeGreaterThan(0);
    expect(fertilizerExpiryDayForDelivery('fertilizer-n', 10)).toBe(
      10 + FERTILIZER_SHELF_LIFE_DAYS,
    );
    expect(fertilizerExpiryDayForDelivery('fertilizer-n', 300)).toBeUndefined();
    expect(fertilizerExpiryDayForDelivery('diesel', 10)).toBeUndefined();
  });

  test('F-N4: a delivered lot past its stamped expiry blocks, a caller flag does not', () => {
    const base = withNitrogen(buildStartingState(catalog), 6000);
    const fresh = createFertilizerWorkOrder(
      base,
      {
        fieldId: FIELD,
        productId: 'fertilizer-n',
        rateLbPerAc: 100,
        expiredStock: true,
      },
      { catalog, seed: 'n4-caller' },
    );
    expect(['OK', 'QUEUED']).toContain(fresh.code);
    const stampedExpired: FarmState = {
      ...withNitrogen(buildStartingState(catalog), 6000, {
        productExpiryDay: 1,
      }),
      clock: clockAtTick(16),
    };
    const blocked = createFertilizerWorkOrder(
      stampedExpired,
      { fieldId: FIELD, productId: 'fertilizer-n', rateLbPerAc: 100 },
      { catalog, seed: 'n4-stamped' },
    );
    expect(blocked.code).toBe('EXPIRED_PRODUCT');
  });

  test('F-N5: spring rain comes from the seeded weather, not the caller hint', () => {
    const base: FarmState = {
      ...withNitrogen(buildStartingState(catalog), 6000),
      clock: clockAtTick(1196),
    };
    const withoutHint = createFertilizerWorkOrder(
      base,
      { fieldId: FIELD, productId: 'fertilizer-n', rateLbPerAc: 100 },
      { catalog, seed: 'n5-seed' },
    );
    const withHint = createFertilizerWorkOrder(
      base,
      {
        fieldId: FIELD,
        productId: 'fertilizer-n',
        rateLbPerAc: 100,
        springPrecipMm: 0,
      },
      { catalog, seed: 'n5-seed' },
    );
    const factor = (result: typeof withoutHint): number | undefined =>
      (
        result.data as
          | { retentionFactors?: { persistedRetentionFactor?: number } }
          | undefined
      )?.retentionFactors?.persistedRetentionFactor;
    expect(factor(withHint)).toBe(factor(withoutHint));
    expect(
      (withHint.data as { ignoredArgs?: Record<string, unknown> }).ignoredArgs,
    ).toMatchObject({ springPrecipMm: 0 });
  });

  test('F-N5: the inhibitor credit is a bought charge, not a free flag', () => {
    const base: FarmState = {
      ...withNitrogen(buildStartingState(catalog), 6000),
      clock: clockAtTick(1196),
    };
    const result = createFertilizerWorkOrder(
      base,
      {
        fieldId: FIELD,
        productId: 'fertilizer-n',
        rateLbPerAc: 100,
        inhibitorUsed: true,
      },
      { catalog, seed: 'n5-inhibitor' },
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    expect(
      (result.data as { inhibitorCostCents?: number }).inhibitorCostCents,
    ).toBe(NITROGEN_INHIBITOR_CENTS_PER_ACRE * 40);
    const charge = result.state.ledger.postings.find((posting) =>
      posting.memo.includes('stabiliser'),
    );
    expect(charge?.entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          accountId: 'fertilizer',
          direction: 'debit',
          amountCents: NITROGEN_INHIBITOR_CENTS_PER_ACRE * 40,
        }),
      ]),
    );
  });

  test('F-N6: a worn spreader factor script is persisted and scales the settled N', () => {
    const base: FarmState = {
      ...withNitrogen(buildStartingState(catalog), 6000),
      clock: clockAtTick(1196),
    };
    const calibrated = createFertilizerWorkOrder(
      base,
      { fieldId: FIELD, productId: 'fertilizer-n', rateLbPerAc: 100 },
      { catalog, seed: 'n6-seed' },
    );
    const worn = createFertilizerWorkOrder(
      base,
      {
        fieldId: FIELD,
        productId: 'fertilizer-n',
        rateLbPerAc: 100,
        wornSpreader: true,
      },
      { catalog, seed: 'n6-seed' },
    );
    const wornOrder = worn.state.workOrders.at(-1);
    const calibratedOrder = calibrated.state.workOrders.at(-1);
    if (wornOrder === undefined || calibratedOrder === undefined) {
      throw new TypeError('missing fertilizer work order');
    }
    const wornEffect = wornOrder.effectData as Extract<
      NonNullable<WorkOrderState['effectData']>,
      { kind: 'fertilize_soil' }
    >;
    expect(wornEffect.spreaderUniformityFactor).toBeCloseTo(0.67, 2);
    const wornBefore = worn.state.fields[0];
    const wornAfter = applyFertilizerWorkOrder(
      worn.state,
      wornOrder,
      wornEffect,
      worn.state.clock,
    ).fields[0];
    const calibratedBefore = calibrated.state.fields[0];
    const calibratedAfter = applyFertilizerWorkOrder(
      calibrated.state,
      calibratedOrder,
      calibratedOrder.effectData as Extract<
        NonNullable<WorkOrderState['effectData']>,
        { kind: 'fertilize_soil' }
      >,
      calibrated.state.clock,
    ).fields[0];
    if (
      wornBefore === undefined ||
      wornAfter === undefined ||
      calibratedBefore === undefined ||
      calibratedAfter === undefined
    ) {
      throw new TypeError('missing field');
    }
    const wornDelta =
      wornAfter.soil.nitrogenKgHa - wornBefore.soil.nitrogenKgHa;
    const calibratedDelta =
      calibratedAfter.soil.nitrogenKgHa - calibratedBefore.soil.nitrogenKgHa;
    expect(wornDelta).toBeGreaterThan(0);
    expect(wornDelta / calibratedDelta).toBeCloseTo(0.67, 2);
  });

  test('F-N8: a fleet with no spreader queues the order and names buy_machine', () => {
    const bare = { ...buildStartingState(catalog) };
    const withoutFleet: FarmState = {
      ...withNitrogen(bare, 6000),
      machinery: { ...bare.machinery, machines: [] },
    };
    const result = createFertilizerWorkOrder(
      withoutFleet,
      { fieldId: FIELD, productId: 'fertilizer-n', rateLbPerAc: 100 },
      { catalog, seed: 'n8-no-fleet' },
    );
    expect(result.code).toBe('QUEUED');
    const data = result.data as {
      noCapableEquipment?: boolean;
      enablingTool?: string;
    };
    expect(data.noCapableEquipment).toBe(true);
    // The refusal names the tool that actually fixes a missing machine, never
    // the useless `activate_work_order` hint.
    expect(data.enablingTool).toBe('buy_machine');
  });

  test('F-N7: the top-dress cutoff and fall anhydrous window are published', () => {
    expect(
      nitrogenApplicationWindows({ cropId: 'corn', stage: 'flowering' }),
    ).toMatchObject({
      topDressAllowed: false,
      fallAnhydrousEarliestDay: 274,
      fallAnhydrousMaxSoilTempC: 10,
    });
    expect(
      nitrogenApplicationWindows({ cropId: 'corn', stage: 'vegetative' })
        .topDressAllowed,
    ).toBe(true);
  });

  test('F-N7: get_nutrient_status publishes the application windows', async () => {
    const run = await createRun({ seed: 'nf-window-read' });
    const session = createSession(run);
    const result = await invokeTool(session, 'get_nutrient_status', {
      fieldId: FIELD,
    });
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      applicationWindows: {
        fallAnhydrousEarliestDay: 274,
        fallAnhydrousMaxSoilTempC: 10,
      },
    });
  });

  test('F-N4: get_inventory discloses the stamped fertilizer expiry verdict', async () => {
    const run = await createRun({ seed: 'nf-inventory-expiry' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-N-STAMPED',
            productId: 'fertilizer-n',
            quantity: 100,
            unit: 'lb',
            valueCents: 5500,
            productExpiryDay: 200,
          },
        ],
      },
    };
    const result = await invokeTool(session, 'get_inventory', {});
    expect(result.code).toBe('OK');
    const rows = result.data as unknown as Array<Record<string, unknown>>;
    const lot = rows.find((row) => row['id'] === 'L-N-STAMPED');
    expect(lot).toMatchObject({ expiryDay: 200 });
  });

  test('F-N7: a deficient standing crop raises a nitrogen alert', () => {
    const state = withStand(buildStartingState(catalog), CORN_STAND);
    const alerts = environmentalReadinessAlerts(state, undefined);
    expect(
      alerts.some((alert) => alert.id === `nutrient:status:nitrogen:${FIELD}`),
    ).toBe(true);
  });

  test('F-N7: a well-supplied field raises no nitrogen alert', () => {
    const state = withStand(
      {
        ...buildStartingState(catalog),
        fields: buildStartingState(catalog).fields.map((field) =>
          field.id === FIELD
            ? {
                ...field,
                cropStand: {
                  ...CORN_STAND,
                  soilNutrientUptakeKgHa: {
                    nitrogenKgHa: 2000,
                    phosphorusKgHa: 500,
                    potassiumKgHa: 500,
                  },
                } as never,
              }
            : field,
        ),
      },
      {},
    );
    const alerts = environmentalReadinessAlerts(state, undefined);
    expect(
      alerts.some((alert) => alert.id === `nutrient:status:nitrogen:${FIELD}`),
    ).toBe(false);
  });
});
