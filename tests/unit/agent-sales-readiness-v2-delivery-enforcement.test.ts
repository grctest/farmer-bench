/**
 * Regression coverage for the delivery-enforcement sales-readiness lens:
 * default-run delivery gate, observation policy exposure, engine-derived
 * response echo, caller-price rejection spelling, schema discoverability and
 * the delivery-miss enabling tool.
 */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  applyDeliveryWindowMisses,
  deliveryEnforcementEnabled,
} from '../../src/farmbench/engine/market-system.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { sellSpotToolEntries } from '../../src/farmbench/tools/registry/markets-tool-sell-spot.ts';

let seq = 0;
async function call(
  session: ReturnType<typeof createSession>,
  name: string,
  args: unknown,
) {
  (session as unknown as { roundsUsed: number }).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `delivery-enforcement-${seq}`);
}

async function runWithBinLot(storageStructureId = 'grain_bin_hopper') {
  const run = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  const state = {
    ...run.state,
    clock: clockAtTick((200 - 1) * 4 + 2),
    inventory: [
      ...run.state.inventory,
      {
        id: 'L-DELIVERY-ENFORCEMENT',
        productId: 'corn',
        quantity: 1000,
        unit: 'bu',
        valueCents: 500000,
        grade: 'US No. 1',
        moisturePct: 14,
        storageStructureId,
      },
    ],
  };
  return createSession({ ...run, state });
}

describe('delivery enforcement sales readiness', () => {
  test('F-01 default standard run refuses an undelivered spot sale', async () => {
    const session = await runWithBinLot();
    const state = session.run.state;
    expect(state.configId).toBe('standard');
    expect(state.elevator).toBeUndefined();
    expect(deliveryEnforcementEnabled(state)).toBe(true);
    const cashBefore = state.finance.cashCents;
    const result = await call(session, 'sell_spot', {
      crop: 'corn',
      lotId: 'L-DELIVERY-ENFORCEMENT',
      quantity: 100,
    });
    expect(result.code).toBe('DELIVERY_REQUIRED');
    expect(result.data).toMatchObject({ enablingTool: 'haul_load' });
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    expect(
      session.run.state.inventory.find(
        (lot) => lot.id === 'L-DELIVERY-ENFORCEMENT',
      )?.storageStructureId,
    ).toBe('grain_bin_hopper');
  });

  test('F-03 a delivered lot settles with the engine-derived enforcement echo', async () => {
    const session = await runWithBinLot('elevator');
    const result = await call(session, 'sell_spot', {
      crop: 'corn',
      lotId: 'L-DELIVERY-ENFORCEMENT',
      quantity: 100,
    });
    expect(result.code).toBe('OK');
    expect(
      (result.data as { deliveryEnforcementEnabled?: boolean })
        .deliveryEnforcementEnabled,
    ).toBe(true);
  });

  test('F-04 priceCentsPerBu is rejected instead of silently ignored', async () => {
    const session = await runWithBinLot();
    const result = await call(session, 'sell_spot', {
      crop: 'corn',
      lotId: 'L-DELIVERY-ENFORCEMENT',
      quantity: 10,
      priceCentsPerBu: 99999,
    });
    expect(result.code).toBe('INVALID_SALE');
    expect(result.data).toMatchObject({
      rejectionCode: 'CALLER_PRICING_IGNORED',
      field: 'priceCentsPerBu',
    });
  });

  test('F-02 observation exposes the enforcement policy and haul requirement', async () => {
    const session = await runWithBinLot();
    const observation = await call(session, 'get_observation', {});
    const sales = (observation.data as { sales?: Record<string, unknown> })
      .sales;
    expect(sales?.['deliveryEnforcementEnabled']).toBe(true);
    expect(sales?.['deliveryEnablingTool']).toBe('haul_load');
    const lot = (
      sales?.['saleableLots'] as
        | readonly {
            lotId: string;
            enablingTool: string;
            requiresDelivery?: boolean;
          }[]
        | undefined
    )?.find((row) => row.lotId === 'L-DELIVERY-ENFORCEMENT');
    expect(lot?.requiresDelivery).toBe(true);
    expect(lot?.enablingTool).toBe('haul_load');
  });

  test('F-02 an elevator-stored lot is not flagged as requiring delivery', async () => {
    const session = await runWithBinLot('elevator');
    const observation = await call(session, 'get_observation', {});
    const sales = (observation.data as { sales?: Record<string, unknown> })
      .sales;
    expect(sales?.['deliveryEnforcementEnabled']).toBe(true);
    const lot = (
      sales?.['saleableLots'] as
        | readonly {
            lotId: string;
            enablingTool: string;
            requiresDelivery?: boolean;
          }[]
        | undefined
    )?.find((row) => row.lotId === 'L-DELIVERY-ENFORCEMENT');
    expect(lot?.requiresDelivery).toBeUndefined();
    expect(lot?.enablingTool).toBe('sell_spot');
  });

  test('F-06 scheduleHaul and enforceDelivery are accepted on the sell_spot surface', async () => {
    const session = await runWithBinLot();
    const scheduled = await call(session, 'sell_spot', {
      crop: 'corn',
      lotId: 'L-DELIVERY-ENFORCEMENT',
      quantity: 100,
      scheduleHaul: true,
      enforceDelivery: true,
    });
    expect(scheduled.code).not.toContain('UNSUPPORTED');
    expect(scheduled.code).toBe('DELIVERY_SCHEDULED');
    const entry = sellSpotToolEntries.find(
      (item) => item.tool.name === 'sell_spot',
    );
    expect(entry?.tool.description).toContain('DELIVERY_REQUIRED');
    expect(entry?.tool.description).toContain('scheduleHaul');
  });

  test('F-07 a delivery miss notice points at schedule_delivery', async () => {
    const session = await runWithBinLot();
    const state = session.run.state;
    const missState = {
      ...state,
      clock: { ...state.clock, day: 3, phase: 'night' as const },
      scheduled: [
        {
          id: 'DELIVERY-ENF-MISS',
          dueDay: 1,
          dueYearIndex: state.clock.yearIndex,
          kind: 'delivery' as const,
          amountCents: null,
          productId: 'elevator',
          quantity: 100,
          unit: 'bu' as const,
        },
      ],
    };
    const after = applyDeliveryWindowMisses(missState, missState.clock);
    const notice = after.notices.find(
      (item) => item.code === 'DELIVERY_WINDOW_MISSED',
    );
    expect(notice?.enablingTool).toBe('schedule_delivery');
  });

  test('get_market_standing reports the run delivery policy', async () => {
    const session = await runWithBinLot();
    const standing = await call(session, 'get_market_standing', {});
    expect(standing.code).toBe('OK');
    const data = standing.data as {
      deliveryEnforcementEnabled?: boolean;
      deliveryEnablingTool?: string;
    };
    expect(data.deliveryEnforcementEnabled).toBe(true);
    expect(data.deliveryEnablingTool).toBe('haul_load');
  });

  test('F-03 a ticket above the destination daily throughput is deferred', async () => {
    const run = await createRun({
      seed: '1',
      spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
    });
    const state = {
      ...run.state,
      elevator: { tickets: 0 },
      clock: clockAtTick((200 - 1) * 4 + 2),
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-DELIVERY-DEFER',
          productId: 'corn',
          quantity: 8000,
          unit: 'bu',
          valueCents: 4000000,
          grade: 'US No. 1',
          moisturePct: 14,
          storageStructureId: 'elevator',
        },
      ],
    };
    const session = createSession({ ...run, state });
    const result = await call(session, 'sell_spot', {
      crop: 'corn',
      lotId: 'L-DELIVERY-DEFER',
      quantity: 7000,
    });
    expect(result.code).toBe('DELIVERY_DEFERRED');
    expect((result.data as { deferredBu?: number }).deferredBu).toBeGreaterThan(
      0,
    );
  });
});
