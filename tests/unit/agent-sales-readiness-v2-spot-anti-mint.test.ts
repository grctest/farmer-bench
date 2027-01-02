/**
 * Regression coverage for the spot-sale anti-mint sales-readiness lens:
 * caller price rejection (with an enabling tool), alias coverage, engine
 * quote authority, friction deduction, no-mint reconciliation, observation
 * visibility of a harvested lot and buyer standing before the first sale.
 */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  counterpartySalePriceCents,
  sellSpotLot,
  spotQuoteForLot,
} from '../../src/farmbench/engine/markets.ts';
import { COUNTERPARTY } from '../../src/farmbench/engine/reputation.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import { spotSaleFrictionCents } from '../../src/farmbench/engine/transaction-friction.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const harvestLot = {
  id: 'L-ANTIMINT-CORN',
  productId: 'corn',
  quantity: 10000,
  unit: 'bu',
  valueCents: 4600000,
  moisturePct: 15.5,
  grade: 'US No. 1',
  storageStructureId: 'elevator',
  harvestReport: {
    fieldId: 'F-001',
    cropId: 'corn',
    harvestYearIndex: 0,
    day: 1,
    yieldBu: 10000,
  },
};

let seq = 0;
async function call(
  session: ReturnType<typeof createSession>,
  name: string,
  args: unknown,
) {
  (session as unknown as { roundsUsed: number }).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `antimint-test-${seq}`);
}

async function runWithLot() {
  const run = await createRun({ seed: '1' });
  const state = {
    ...run.state,
    clock: clockAtTick(2),
    inventory: [...run.state.inventory, harvestLot],
  };
  return createSession({ ...run, state });
}

describe('spot-sale anti-mint sales readiness', () => {
  test('caller pricing rejection names the enabling tool and retry hint', async () => {
    const session = await runWithLot();
    const result = await call(session, 'sell_spot', {
      crop: 'corn',
      lotId: harvestLot.id,
      quantity: 100,
      priceCents: 9999,
    });
    expect(result.code).toBe('INVALID_SALE');
    const data = result.data as {
      rejectionCode: string;
      ignoredArgs: string[];
      enablingTool: string;
      retryWithoutArgs: string[];
    };
    expect(data.rejectionCode).toBe('CALLER_PRICING_IGNORED');
    expect(data.ignoredArgs).toEqual(['priceCents']);
    expect(data.enablingTool).toBe('sell_spot');
    expect(data.retryWithoutArgs).toEqual(['priceCents']);
  });

  test('a family of caller price aliases is refused before settlement', async () => {
    const session = await runWithLot();
    const aliases = [
      'priceCents',
      'price',
      'priceCentsPerUnit',
      'unitPriceCents',
      'priceCentsPerKg',
      'priceCentsPerHead',
      'priceCentsPerLb',
      'priceCentsPerBu',
      'salePriceCents',
      'premiumCentsPerUnit',
    ];
    const cashBefore = (session.run.state as { finance: { cashCents: number } })
      .finance.cashCents;
    for (const alias of aliases) {
      const result = await call(session, 'sell_spot', {
        crop: 'corn',
        lotId: harvestLot.id,
        quantity: 100,
        [alias]: 99999,
      });
      expect(result.code).not.toBe('OK');
    }
    expect(
      (session.run.state as { finance: { cashCents: number } }).finance
        .cashCents,
    ).toBe(cashBefore);
  });

  test('a clean sale settles at the engine quote with friction deducted and no mint', async () => {
    const session = await runWithLot();
    const stateBefore = session.run.state as any;
    const cashBefore = stateBefore.finance.cashCents;
    const lotBefore = stateBefore.inventory.find(
      (lot: any) => lot.id === harvestLot.id,
    ).quantity;
    const navBefore = computeNav(stateBefore).total;
    const quote = spotQuoteForLot(stateBefore, harvestLot.id);
    const result = await call(session, 'sell_spot', {
      crop: 'corn',
      lotId: harvestLot.id,
      quantity: 2500,
    });
    expect(result.code).toBe('OK');
    const data = result.data as any;
    expect(data.effectivePriceCentsPerUnit).toBe(quote.priceCentsPerUnit);
    const stateAfter = session.run.state as any;
    const cashDelta = stateAfter.finance.cashCents - cashBefore;
    const friction = spotSaleFrictionCents({
      quantity: data.paidQuantity,
      bidUnitCents: data.effectivePriceCentsPerUnit,
      askUnitCents: data.effectivePriceCentsPerUnit,
      revenueCents: data.revenueCents,
    });
    expect(data.frictionCents).toBe(friction.totalCents);
    expect(cashDelta).toBe(data.netRevenueCents);
    expect(cashDelta).toBe(data.revenueCents - data.frictionCents);
    const lotAfter = stateAfter.inventory.find(
      (lot: any) => lot.id === harvestLot.id,
    ).quantity;
    expect(lotBefore - lotAfter).toBe(2500);
    expect(computeNav(stateAfter).total - navBefore).toBe(
      cashDelta -
        Math.round((lotBefore - lotAfter) * (harvestLot.valueCents / 10000)),
    );
  });

  test('sellSpotLot clamps a non-state-derived caller price to the canonical quote', async () => {
    const session = await runWithLot();
    const state = session.run.state as any;
    const quote = spotQuoteForLot(state, harvestLot.id);
    const clamped = sellSpotLot(
      state,
      harvestLot.id,
      'corn',
      100,
      9999,
      state.clock,
      0,
      100,
      'test clamp',
      'cash',
      false,
      false,
    );
    expect(clamped.revenueCents).toBe(
      Math.round(100 * quote.priceCentsPerUnit),
    );
  });

  test('observation surfaces a harvested corn lot and buyer standing before the first sale', async () => {
    const session = await runWithLot();
    const obs = await call(session, 'get_observation', {});
    expect(obs.code).toBe('OK');
    const sales = (obs.data as any).sales;
    const lotIds = (sales?.saleableLots ?? []).map((lot: any) => lot.lotId);
    expect(lotIds).toContain(harvestLot.id);
    const corn = sales.saleableLots.find(
      (lot: any) => lot.lotId === harvestLot.id,
    );
    expect(corn.spotQuoteCentsPerUnit).toBeGreaterThan(0);
    expect(corn.grade).toBe('US No. 1');
    expect(corn.enablingTool).toBe('sell_spot');
    const elevatorStanding = sales.buyerStanding?.counterparties?.find(
      (row: any) => row.counterpartyId === COUNTERPARTY.elevator,
    );
    expect(elevatorStanding).toBeDefined();
    expect(elevatorStanding.score).toBe(50);
  });

  test('counterpartySalePriceCents matches the live spot quote authority', async () => {
    const session = await runWithLot();
    const state = session.run.state as any;
    const helper = counterpartySalePriceCents(
      state,
      COUNTERPARTY.elevator,
      'corn',
    );
    const quote = spotQuoteForLot(state, harvestLot.id);
    expect(helper).toBe(quote.priceCentsPerUnit);
  });
});

describe('harvest loop into a saleable corn lot', () => {
  test('an activated harvest work order on a mature stand yields a corn lot', async () => {
    const run = await createRun({
      seed: '1',
      spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
    });
    const state = {
      ...run.state,
      clock: clockAtTick((110 - 1) * 4),
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-ANTIMINT-SEED',
          productId: 'seed-corn',
          quantity: 1340000,
          unit: 'seeds',
          valueCents: 5360000,
          seedLot: {
            lotKey: 'ANTIMINT-SEED',
            purity: 0.99,
            traitLicensed: true,
            certified: true,
          },
        },
      ],
    };
    const session = createSession({ ...run, state });
    await call(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
    });
    const plant = await call(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
      seed_units: 1340000,
      seedLotId: 'L-ANTIMINT-SEED',
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(plant.code).toBe('OK');
    for (let tick = 0; tick < 16; tick += 1) {
      session.run = (
        await import('../../src/farmbench/engine/facade.ts')
      ).endPhase(
        session.run,
        session.run.systems,
        session.run.expectedSystems,
        { validate: false },
      );
    }
    const fields = (session.run.state as any).fields.map((field: any) =>
      field.id !== 'F-001'
        ? field
        : {
            ...field,
            zones: field.zones.map((zone: any) =>
              zone.cropStand === undefined
                ? zone
                : {
                    ...zone,
                    cropStand: { ...zone.cropStand, stage: 'mature' },
                  },
            ),
          },
    );
    session.run = {
      ...session.run,
      state: {
        ...(session.run.state as any),
        fields,
        // The corn harvest window is Sep 20 - Nov 10 (run days ~249-255);
        // plant and grow at day 110, then harvest inside the published window.
        clock: clockAtTick((245 - 1) * 4),
        // Jumping the clock past the open seed-shortage shock invalidates its
        // record; clear it so the invariant stays satisfied.
        supplyShocks: { records: [] },
      },
    } as typeof session.run;
    await call(session, 'configure_machine', {
      machineId: 'combine_class7',
      attachmentId: 'corn_header_8row',
    });
    const harvest = await call(session, 'harvest_field', {
      field_id: 'F-001',
      machine_id: 'combine_class7',
      operator: 'W-owner',
      frostOverride: true,
    });
    expect(['OK', 'QUEUED']).toContain(harvest.code);
    const workOrderId =
      (harvest.data as any)?.workOrderId ?? (harvest.data as any)?.id;
    expect(typeof workOrderId).toBe('string');
    if (harvest.code === 'QUEUED') {
      const activated = await call(session, 'activate_work_order', {
        workOrderId,
        machineId: 'combine_class7',
        operatorId: 'W-owner',
      });
      expect(activated.code).toBe('OK');
    }
    for (let tick = 0; tick < 8; tick += 1) {
      session.run = (
        await import('../../src/farmbench/engine/facade.ts')
      ).endPhase(
        session.run,
        session.run.systems,
        session.run.expectedSystems,
        { validate: false },
      );
    }
    const cornLots = (session.run.state as any).inventory.filter(
      (lot: any) => lot.productId === 'corn' && lot.harvestReport !== undefined,
    );
    expect(cornLots.length).toBeGreaterThan(0);
  });
});

describe('spot-sale inventory guard', () => {
  test('sell_spot refuses a crop the farm does not hold with a stable code', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession({
      ...run,
      state: { ...run.state, clock: clockAtTick(2) },
    });
    const result = await call(session, 'sell_spot', {
      crop: 'corn',
      quantity: 10,
    });
    expect(result.code).toBe('INSUFFICIENT_INVENTORY');
    const data = result.data as Record<string, unknown>;
    expect(data['message']).toBeUndefined();
    expect(data['enablingTool']).toBe('harvest');
  });
});
