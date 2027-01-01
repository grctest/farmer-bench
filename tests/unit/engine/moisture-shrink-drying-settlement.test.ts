/** Moisture shrink, drying decision and settlement evidence: sales-readiness report 14. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { grainGradeAfterDrying } from '../../../src/farmbench/engine/crop-quality.ts';
import {
  createRun,
  type FarmRun,
} from '../../../src/farmbench/engine/facade.ts';
import {
  FIELD_DRYDOWN_FORECAST_DAYS,
  moistureSettlementPreview,
} from '../../../src/farmbench/engine/harvest.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#Moisture shrink and drying settlement]]

const WET_LOT_ID = 'L-CORN-WET';

function wetCornLot(): FarmState['inventory'][number] {
  return {
    id: WET_LOT_ID,
    productId: 'corn',
    quantity: 1000,
    unit: 'bu',
    valueCents: 460_000,
    grade: 'high moisture',
    moisturePct: 20,
    storageStructureId: 'elevator',
  };
}

/** Evening seed-1 run with a 460c corn quote and one wet lot at the elevator. */
async function wetSession(): Promise<ReturnType<typeof createSession>> {
  const run: FarmRun = await createRun({ seed: '1' });
  const state: FarmState = {
    ...run.state,
    clock: clockAtTick(run.state.clock.ticks + 2),
    market: {
      ...(run.state.market ?? {}),
      pricesCents: { ...(run.state.market?.pricesCents ?? {}), corn: 460 },
    } as FarmState['market'],
    inventory: [
      ...run.state.inventory.filter((lot) => lot.id !== WET_LOT_ID),
      wetCornLot(),
    ],
  };
  return createSession({ ...run, state });
}

describe('moisture shrink and drying settlement', () => {
  test('grainGradeAfterDrying reaches US No. 1 inside the crop safe band', () => {
    expect(grainGradeAfterDrying('high moisture', 13, 15)).toBe('US No. 1');
    expect(grainGradeAfterDrying('high moisture', 14, 15)).toBe('US No. 1');
    expect(grainGradeAfterDrying('high moisture', 15, 15)).toBe('US No. 1');
    expect(grainGradeAfterDrying('high moisture', 16, 15)).toBe('US No. 3');
  });

  test('moisture preview projection actually forecasts drydown', () => {
    const preview = moistureSettlementPreview(460, 20, 15, 5, 0.65);
    expect(preview.moistureDiscountCents).toBe(46);
    expect(preview.projectedMoisturePct).toBeLessThan(20);
    expect(FIELD_DRYDOWN_FORECAST_DAYS).toBeGreaterThan(0);
  });

  test('wet grain lot stays visible in the sales slice with shrink and settlement preview', async () => {
    const session = await wetSession();
    const result = await invokeTool(session, 'get_observation', {});
    const sales = (
      result.data as {
        sales?: {
          saleableLots?: readonly Record<string, unknown>[];
          saleableLotsDropped?: number;
        };
      }
    ).sales;
    const row = sales?.saleableLots?.find(
      (entry) => entry['lotId'] === WET_LOT_ID,
    );
    expect(row).toBeDefined();
    expect(row?.['moisturePct']).toBe(20);
    expect(row?.['moistureDiscountCents']).toBe(46);
    expect(row?.['moistureDiscountAdvisory']).toBe(true);
    expect(row?.['projectedMoisturePct']).toBeLessThan(20);
    expect(row?.['scaleShrinkQuantityBu']).toBeCloseTo(67.5, 5);
    expect(row?.['dryingFeeCents']).toBe(30_000);
    expect(row?.['settlementPreviewCents']).toBe(347_663);
    expect(row?.['wetBookValueOverstatementCents']).toBeGreaterThan(0);
  });

  test('storage drying slice defaults to safe max and prices fuel in total cost', async () => {
    const session = await wetSession();
    const result = await invokeTool(session, 'get_observation', {});
    const row = (
      result.data as {
        storage?: {
          drying?: readonly Record<string, unknown>[];
        };
      }
    ).storage?.drying?.find((entry) => entry['lotId'] === WET_LOT_ID);
    expect(row).toBeDefined();
    expect(row?.['safeMinPct']).toBe(13);
    expect(row?.['safeMaxPct']).toBe(15);
    expect(row?.['targetMoisturePct']).toBe(15);
    expect(row?.['totalCostCents']).toBe(
      (row?.['dryerFeeCents'] as number) + (row?.['fuelCostCents'] as number),
    );
    const minScenario = row?.['safeMinScenario'] as { totalCostCents: number };
    const maxScenario = row?.['safeMaxScenario'] as { totalCostCents: number };
    expect(maxScenario.totalCostCents).toBeLessThan(minScenario.totalCostCents);
  });

  test('get_elevator_matrix and settle_elevator agree and print the shrink line', async () => {
    for (const dest of ['spot_elevator', 'coop_contract']) {
      const matrix = await invokeTool(
        await wetSession(),
        'get_elevator_matrix',
        {
          lotId: WET_LOT_ID,
          dest,
        },
      );
      const settleSession = await wetSession();
      const beforeCash = settleSession.run.state.finance.cashCents;
      const settle = await invokeTool(settleSession, 'settle_elevator', {
        lotId: WET_LOT_ID,
        dest,
      });
      expect(settle.code).toBe('OK');
      expect((matrix.data as { settlementCents: number }).settlementCents).toBe(
        (settle.data as { settlementCents: number }).settlementCents,
      );
      const ticket = (
        settle.data as {
          settlementTicket: {
            lines: readonly { label: string; amountCents: number }[];
            netCents: number;
            grossQuantityBu: number;
            paidQuantityBu: number;
            shrinkQuantityBu: number;
          };
        }
      ).settlementTicket;
      expect(
        ticket.lines.some((line) => line.label === 'moisture_shrink'),
      ).toBe(true);
      expect(ticket.grossQuantityBu).toBe(1000);
      expect(ticket.paidQuantityBu).toBeCloseTo(932.5, 5);
      expect(ticket.shrinkQuantityBu).toBeCloseTo(67.5, 5);
      expect(ticket.netCents).toBe(
        settleSession.run.state.finance.cashCents - beforeCash,
      );
      const data = settle.data as Record<string, unknown>;
      expect(data['advisoryMoistureDiscountPreviewCents']).toBe(
        dest === 'spot_elevator' ? 46 : 47,
      );
      expect(data['moistureDiscountPreviewCents']).toBeUndefined();
    }
  });

  test('dry_batch defaults to the safe max and reports the full cash outlay', async () => {
    const session = await wetSession();
    const beforeCash = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'manage_storage', {
      action: 'dry_batch',
      lotId: WET_LOT_ID,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, number>;
    expect(data['targetMoisturePct']).toBe(15);
    expect(data['totalCostCents']).toBe(81_165);
    expect(data['totalCostCents']).toBe(
      (data['dryerFeeCents'] as number) + (data['fuelCostCents'] as number),
    );
    expect(session.run.state.finance.cashCents - beforeCash).toBe(-81_165);
    const lot = session.run.state.inventory.find(
      (entry) => entry.id === WET_LOT_ID,
    );
    expect(lot?.moisturePct).toBe(15);
    expect(lot?.grade).toBe('US No. 1');
  });

  test('sell_spot rejects the priceCentsPerBu caller alias', async () => {
    const session = await wetSession();
    const result = await invokeTool(session, 'sell_spot', {
      lotId: WET_LOT_ID,
      crop: 'corn',
      priceCentsPerBu: 999_999,
    });
    expect(result.code).toBe('INVALID_SALE');
    expect(result.data).toMatchObject({
      rejectionCode: 'CALLER_PRICING_IGNORED',
      ignoredArgs: ['priceCentsPerBu'],
    });
  });
});
