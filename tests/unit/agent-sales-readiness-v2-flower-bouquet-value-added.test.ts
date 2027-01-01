/** Regression tests for the 61-flower-bouquet-value-added-farmer findings. */
import { describe, expect, test } from 'bun:test';
import type { FarmRun } from '../../src/farmbench/engine/facade.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { evaluateFlowerQuality } from '../../src/farmbench/engine/flower-quality.ts';
import { harvestToInventory } from '../../src/farmbench/engine/harvest.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { sellFinishedGoodLot } from '../../src/farmbench/tools/registry/markets.ts';

async function flowerRunWithLot(
  suffix: string,
  grade: 'florist_a' | 'florist_c',
): Promise<FarmRun> {
  const run = await createRun({ seed: '1' });
  const quality = evaluateFlowerQuality({
    cropId: 'cut_flowers',
    cumulativeQuality: grade === 'florist_c' ? 0.6 : 0.95,
  });
  const lot = harvestToInventory({
    id: `FL-61-${suffix}`,
    cropId: 'cut_flowers',
    harvestedQuantity: 200,
    unit: 'bunch',
    grade,
    valueCentsPerUnit: 650,
    basePriceCentsPerUnit: 650,
    handlingClass: 'ornamental',
    storageQuality: {
      handlingClass: 'ornamental',
      storability: 1,
      storageLossPct: 0,
      flowerQuality: quality,
      storedYearIndex: 0,
      storedDay: 1,
    },
    harvestReport: {
      yieldPotentialPerAcre: 12000,
      biologicalYieldPerAcre: 12000,
      harvestedYieldPerAcre: 12000,
      cumulativeDailyQuality: 0.95,
      qualityHistory: [],
    },
  });
  return {
    ...run,
    state: { ...run.state, inventory: [...run.state.inventory, lot] },
  };
}

async function processedFlowerSession(
  suffix: string,
  grade: 'florist_a' | 'florist_c',
) {
  const run = await flowerRunWithLot(suffix, grade);
  const session = createSession(run);
  const built = await invokeTool(session, 'build_processing_line', {
    kind: 'bouquet',
  });
  const lineId = (built.data as Record<string, unknown>)['id'] as string;
  const processed = await invokeTool(session, 'process_value_added_batch', {
    lineId,
    lotId: `FL-61-${suffix}`,
  });
  expect(processed.code).toBe('OK');
  const finished = session.run.state.inventory.find(
    (lot) => lot.productId === 'processed_bouquet',
  );
  if (finished === undefined) throw new TypeError('no finished bouquet lot');
  return { session, finished };
}

function atDay(state: FarmState, day: number): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      ticks: state.clock.yearIndex * 1460 + (day - 1) * 4,
      phase: 'morning' as const,
    },
  };
}

describe('flower bouquet value-added sales readiness', () => {
  test('the pending-expiry alert points at the tool that settles the lot', async () => {
    const { session, finished } = await processedFlowerSession(
      'alert',
      'florist_a',
    );
    session.run = {
      ...session.run,
      state: atDay(session.run.state, 6),
    };
    const observation = buildObservation(session.run.state);
    const alert = observation.alerts?.find((row) =>
      row.id.startsWith('value_added:pending_expiry:'),
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('sell_product');
    const sale = await invokeTool(session, alert?.enablingTool ?? '', {
      product: finished.productId,
      quantity: finished.quantity,
    });
    expect(sale.code).toBe('OK');
    expect(sale.data).toMatchObject({ priceCentsPerKg: 4200 });
  });

  test('sell_direct settles a kg-denominated processed bouquet on direct channels', async () => {
    const { session, finished } = await processedFlowerSession(
      'direct',
      'florist_a',
    );
    for (const channel of ['florist_direct', 'direct_local', 'direct_csa']) {
      const sale = await invokeTool(session, 'sell_direct', {
        channel,
        crop: 'processed_bouquet',
        lotId: finished.id,
        quantity: 5,
      });
      expect(sale.code).toBe('OK');
      expect(sale.data).toMatchObject({ saleUnit: 'kg', grade: 'florist_a' });
      expect(
        (sale.data as { revenueCents: number }).revenueCents,
      ).toBeGreaterThan(0);
    }
  });

  test('food-safety readout reports EXPIRED_PRODUCT matching the sale gate', async () => {
    const { session, finished } = await processedFlowerSession(
      'expired',
      'florist_a',
    );
    session.run = {
      ...session.run,
      state: atDay(session.run.state, 12),
    };
    const sale = await invokeTool(session, 'sell_product', {
      product: finished.productId,
      quantity: finished.quantity,
    });
    expect(sale.code).toBe('EXPIRED_PRODUCT');
    const readout = await invokeTool(session, 'get_food_safety_status', {});
    const row = (
      (readout.data as Record<string, unknown>)?.['lots'] as
        | Array<Record<string, unknown>>
        | undefined
    )?.find((entry) => entry['lotId'] === finished.id);
    expect(row?.['saleBlock']).toBe('EXPIRED_PRODUCT');
    expect(row?.['enablingTool']).toBe('dispose_expired_finished_good');
    const disposal = await invokeTool(
      session,
      'dispose_expired_finished_good',
      {
        lotId: finished.id,
      },
    );
    expect(disposal.code).toBe('OK');
  });

  test('sellFinishedGoodLot is an exported anchor', () => {
    expect(typeof sellFinishedGoodLot).toBe('function');
  });
});
