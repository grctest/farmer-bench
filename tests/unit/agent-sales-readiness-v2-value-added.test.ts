/**
 * Regression coverage for the value-added-goods sales-readiness report:
 * finished-lot visibility in observation, sale-tool refusal shape and
 * recovery tool, caller lot selection, expiry disposal at the sale boundary,
 * the added value-added sale lever and profile-grade stamping.
 */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  buildProcessingLine,
  processValueAddedBatch,
} from '../../src/farmbench/engine/value-added-processing.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { availableToolsForState } from '../../src/farmbench/tools/registry.ts';

interface FixtureOptions {
  readonly expired?: boolean;
  readonly traceable?: boolean;
  readonly twoLots?: boolean;
}

function finishedBatch(
  id: string,
  lineId: string,
  outputLotId: string,
  sourceLotId: string | undefined,
) {
  return {
    id,
    lineId,
    outputLotId,
    ...(sourceLotId === undefined ? {} : { sourceLotId }),
    sourceProductId: 'milk',
    sourceGrade: 'standard',
    kind: 'cheese' as const,
    producedYearIndex: 0,
    producedDay: 1,
    shelfLifeDays: 60,
    spoiled: false,
  };
}

async function finishedSession(seed: string, options: FixtureOptions = {}) {
  const session = createSession(await createRun({ seed }));
  const state = session.run.state;
  // Day 63 sits past the 60-day shelf life stamped on the fixture batch.
  const clock = options.expired ? clockAtTick(62 * 4) : state.clock;
  const line = {
    id: 'VAL-cheese-0-1-1',
    kind: 'cheese' as const,
    installedYearIndex: clock.yearIndex,
    installedDay: clock.day,
  };
  const baseLot = {
    productId: 'processed_cheese',
    quantity: 10,
    unit: 'kg',
    grade: 'artisan',
    ...(options.traceable === false ? {} : { processedFromLotId: 'L-RAW-1' }),
  };
  const batches = [finishedBatch('VAL-BATCH-1', line.id, 'L-FIN-1', 'L-RAW-1')];
  const inventory: FarmState['inventory'][number][] = [
    { id: 'L-FIN-1', valueCents: 50_000, ...baseLot },
  ];
  if (options.twoLots === true) {
    inventory.push({ id: 'L-FIN-2', valueCents: 60_000, ...baseLot });
    batches.push(finishedBatch('VAL-BATCH-2', line.id, 'L-FIN-2', 'L-RAW-1'));
  }
  session.run = {
    ...session.run,
    state: {
      ...state,
      clock,
      market: {
        ...state.market,
        pricesCents: {
          ...state.market?.pricesCents,
          processed_cheese: 11_000,
        },
      },
      inventory: [
        ...inventory,
        ...state.inventory.filter(
          (lot) => lot.id !== 'L-FIN-1' && lot.id !== 'L-FIN-2',
        ),
      ],
      structures: [
        ...state.structures,
        {
          id: line.id,
          name: 'Farmhouse cheese',
          capacity: 120,
          capacityUnit: 'kg/day',
          condition: 100,
          resaleValueCents: 9_000_000,
        },
      ],
      extendedSystems: {
        ...state.extendedSystems,
        valueAdded: {
          lines: [line],
          batches,
          batchSequence: batches.length,
        },
      },
    },
  };
  return session;
}

describe('value-added goods sales readiness', () => {
  test('an in-date finished lot is quoted in the saleable slice with an enabling tool', async () => {
    const session = await finishedSession('va-observation');
    const observation = buildObservation(session.run.state);
    const saleable = (
      observation.sales as {
        saleableLots?: readonly { readonly lotId: string }[];
      }
    )?.saleableLots;
    expect(saleable?.some((lot) => lot.lotId === 'L-FIN-1')).toBe(true);
    const finished = observation.valueAdded?.finishedLots.find(
      (lot) => lot.lotId === 'L-FIN-1',
    );
    expect(finished?.enablingTool).toBe('sell_product');
    const opportunity = observation.opportunities?.find(
      (entry) => entry.id === 'value_added_sale',
    );
    expect(opportunity?.tool).toBe('sell_product');
  });

  test('sell_product and sell_direct both refuse an expired lot with the disposal tool', async () => {
    const session = await finishedSession('va-expired', { expired: true });
    const cashBefore = session.run.state.finance.cashCents;
    const sellProduct = await invokeTool(session, 'sell_product', {
      product: 'processed_cheese',
      quantity: 10,
    });
    expect(sellProduct.code).toBe('EXPIRED_PRODUCT');
    expect(sellProduct.data).toMatchObject({
      enablingTool: 'dispose_expired_finished_good',
    });
    expect(String((sellProduct.data as { reason?: string }).reason)).toContain(
      'shelf life',
    );
    const sellDirect = await invokeTool(session, 'sell_direct', {
      channel: 'direct_local',
      crop: 'processed_cheese',
      quantity: 10,
    });
    expect(sellDirect.code).toBe('EXPIRED_PRODUCT');
    expect(sellDirect.data).toMatchObject({
      enablingTool: 'dispose_expired_finished_good',
    });
    expect(
      String((sellDirect.data as { reason?: string }).reason).length,
    ).toBeGreaterThan(0);
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    // Disposal accepts the same expiry boundary the sale gate refuses.
    const disposal = await invokeTool(
      session,
      'dispose_expired_finished_good',
      {
        lotId: 'L-FIN-1',
      },
    );
    expect(disposal.code).toBe('OK');
  });

  test('traceability failure keeps TRACEABILITY_INCOMPLETE and names record_chain_audit', async () => {
    const session = await finishedSession('va-traceability', {
      traceable: false,
    });
    const sellProduct = await invokeTool(session, 'sell_product', {
      product: 'processed_cheese',
      quantity: 10,
    });
    expect(sellProduct.code).toBe('TRACEABILITY_INCOMPLETE');
    expect(sellProduct.data).toMatchObject({
      enablingTool: 'record_chain_audit',
    });
    const sellDirect = await invokeTool(session, 'sell_direct', {
      channel: 'direct_local',
      crop: 'processed_cheese',
      quantity: 10,
    });
    expect(sellDirect.code).toBe('TRACEABILITY_INCOMPLETE');
    expect(sellDirect.data).toMatchObject({
      enablingTool: 'record_chain_audit',
    });
  });

  test('sell_product honours a caller lotId and rejects an unknown one', async () => {
    const session = await finishedSession('va-lotid', { twoLots: true });
    const unknown = await invokeTool(session, 'sell_product', {
      product: 'processed_cheese',
      quantity: 10,
      lotId: 'L-FIN-NOPE',
    });
    expect(unknown.code).toBe('NO_SUCH_LOT');
    const sale = await invokeTool(session, 'sell_product', {
      product: 'processed_cheese',
      quantity: 10,
      lotId: 'L-FIN-2',
    });
    expect(sale.code).toBe('OK');
    expect(sale.data).toMatchObject({
      lotId: 'L-FIN-2',
      lotSelection: 'requested',
      priceCentsPerKg: 11_000,
      revenueCents: 110_000,
    });
    expect(
      session.run.state.inventory.some(
        (lot) => lot.id === 'L-FIN-2' && lot.quantity > 0,
      ),
    ).toBe(false);
  });

  test('a downgraded raw grade stamps the profile grade and sells at the register', async () => {
    const run = await createRun({ seed: 'va-grade' });
    const built = buildProcessingLine(run.state, 'cheese', run.state.clock);
    if (!built.ok) throw new TypeError('line build failed');
    const state = {
      ...built.state,
      inventory: [
        ...built.state.inventory,
        {
          id: 'L-SAMPLE-MILK',
          productId: 'milk',
          quantity: 100,
          unit: 'kg',
          valueCents: 4_000,
          grade: 'sample',
        },
      ],
    };
    const processed = processValueAddedBatch(
      state,
      built.data.id,
      'L-SAMPLE-MILK',
      state.clock,
    );
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('process failed');
    const finished = processed.state.inventory.find((lot) =>
      lot.id.startsWith('VAL-LOT-'),
    );
    expect(finished?.grade).toBe('artisan');
    const session = createSession({
      ...run,
      state: processed.state,
    });
    const sale = await invokeTool(session, 'sell_product', {
      product: 'processed_cheese',
      quantity: finished?.quantity ?? 0,
    });
    expect(sale.code).toBe('OK');
    expect((sale.data as { priceCentsPerKg: number }).priceCentsPerKg).toBe(
      11_000,
    );
  });

  test('both value-added sale tools are admitted on the opening state', async () => {
    const run = await createRun({ seed: '1' });
    const names = availableToolsForState(run.state, 'morning').map(
      (tool) => tool.name,
    );
    expect(names).toContain('sell_product');
    expect(names).toContain('sell_direct');
    expect(names).toContain('dispose_expired_finished_good');
  });
});
