/** Wave A regression: richer opportunity projection, named deadlines and value-added visibility. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { visibleProfitOpportunities } from '../../../src/farmbench/engine/profit-opportunities.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#wave-a-observability]]
const catalog = await loadCatalogBundle();

/** A farm with a processing line, finished goods and a booked delivery window. */
function waveAState() {
  const base = buildStartingState(catalog);
  const { yearIndex, day } = base.clock;
  const lineId = 'VAL-cheese-test';
  const finishedLotId = 'VAL-LOT-cheese-test';
  return {
    ...base,
    inventory: [
      ...base.inventory,
      {
        id: 'RAW-MILK-1',
        productId: 'milk',
        quantity: 100,
        unit: 'kg',
        valueCents: 10_000,
      },
      {
        id: finishedLotId,
        productId: 'processed_cheese',
        quantity: 10,
        unit: 'kg',
        valueCents: 5_000,
        grade: 'artisan',
      },
    ],
    extendedSystems: {
      ...base.extendedSystems,
      valueAdded: {
        lines: [
          {
            id: lineId,
            kind: 'cheese' as const,
            installedYearIndex: yearIndex,
            installedDay: day,
          },
        ],
        batches: [
          {
            id: 'VAL-BATCH-1',
            lineId,
            outputLotId: finishedLotId,
            kind: 'cheese' as const,
            producedYearIndex: yearIndex,
            producedDay: day,
            shelfLifeDays: 60,
            spoiled: true,
          },
          {
            id: 'VAL-BATCH-2',
            lineId,
            outputLotId: 'VAL-LOT-2',
            kind: 'cheese' as const,
            producedYearIndex: yearIndex,
            producedDay: day,
            shelfLifeDays: 60,
            spoiled: false,
          },
        ],
      },
    },
    market: {
      pricesCents: {},
      contracts: [
        {
          id: 'FC-TEST',
          cropId: 'corn',
          buyer: 'elevator',
          quantity: 100,
          unit: 'bu',
          priceCentsPerUnit: 500,
          deliveryYearIndex: yearIndex,
          deliveryDay: day + 12,
          status: 'open' as const,
          deliveredQuantity: 0,
          shortfallQuantity: 0,
          settlementCents: null,
        },
      ],
    },
  };
}

describe('wave A observability', () => {
  test('observation exposes opportunity labels and prerequisites beyond three levers', () => {
    const observation = buildObservation(waveAState());
    const opportunities = observation.opportunities ?? [];
    expect(opportunities.length).toBeGreaterThan(3);
    expect(opportunities.length).toBeLessThanOrEqual(8);
    const crop = opportunities.find((item) => item.tool === 'plant_field');
    expect(crop?.label.length).toBeGreaterThan(0);
    expect(crop?.requires.length).toBeGreaterThan(0);
    expect(opportunities.map((item) => item.tool)).toContain(
      'process_value_added_batch',
    );
  });

  test('value-added and finished-good levers are visible to get_profit_levers', () => {
    const state = waveAState();
    const expected = [
      'build_processing_line',
      'process_value_added_batch',
      'sell_direct',
      'settle_specialty_contract',
    ];
    expect(visibleProfitOpportunities(state).map((item) => item.tool)).toEqual(
      expect.arrayContaining(expected),
    );
    const tool = findTool('get_profit_levers');
    if (tool === undefined) throw new Error('tool missing');
    const result = tool.invoke(state, {});
    const levers = (result.data as { levers: readonly { tool: string }[] })
      .levers;
    expect(levers.map((lever) => lever.tool)).toEqual(
      expect.arrayContaining(expected),
    );
  });

  test('named contract delivery deadline uses a wider horizon than payables', () => {
    const state = waveAState();
    const deadline = buildObservation(state).deadlines.find(
      (item) => item.id === 'contract:delivery:FC-TEST',
    );
    expect(deadline).toMatchObject({
      kind: 'contract_delivery',
      daysUntil: 12,
      amountCents: null,
    });
  });

  test('value-added state is exposed with spoilage alert only when present', () => {
    const observation = buildObservation(waveAState());
    expect(observation.valueAdded).toMatchObject({
      hasLines: true,
      lineCount: 1,
      batchCount: 2,
      batchesInFlight: 1,
      spoiledBatches: 1,
    });
    expect(
      observation.alerts.some((alert) => alert.id === 'value_added:spoilage'),
    ).toBe(true);
    expect(
      buildObservation(buildStartingState(catalog)).valueAdded,
    ).toBeUndefined();
  });
});
