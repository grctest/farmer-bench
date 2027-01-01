/** Agent-readiness v6 regression coverage for the flower value-added chain. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { GRADE_DISCOUNTS } from '../../../src/farmbench/engine/grade-discounts.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { visibleProfitOpportunities } from '../../../src/farmbench/engine/profit-opportunities.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  effectiveShelfLifeDays,
  finishedGoodPriceCentsPerKg,
  PACKAGING_COST_CENTS_PER_KG,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';

const FLOWER_QUALITY = {
  grade: 'florist_a' as const,
  turgorPct: 96,
  stemLengthCm: 55,
  bloomCount: 5,
  damagePct: 2,
  initialVaseLifeDays: 8,
  remainingVaseLifeDays: 8,
};

function flowerRawLot(
  grade: string = 'florist_a',
  storageStructureId?: string,
): FarmState['inventory'][number] {
  return {
    id: 'L-FLOWER-RAW',
    productId: 'cut_flowers',
    quantity: 20,
    unit: 'bunch',
    valueCents: 13_000,
    grade,
    ...(storageStructureId === undefined ? {} : { storageStructureId }),
    storageQuality: {
      handlingClass: 'ornamental',
      flowerQuality: { ...FLOWER_QUALITY, grade: grade as 'florist_a' },
    },
  } as unknown as FarmState['inventory'][number];
}

async function flowerSession(
  seed: string,
  options: {
    readonly kind?: 'bouquet' | 'wreath' | 'dried_flowers';
    readonly grade?: string;
    readonly storageStructureId?: string;
    readonly addRawLot?: boolean;
  } = {},
): Promise<{ session: ToolSession; lineId: string }> {
  const session = createSession(await createRun({ seed }));
  const built = await invokeTool(session, 'build_processing_line', {
    kind: options.kind ?? 'bouquet',
  });
  expect(built.code).toBe('OK');
  const lineId = (built.data as { id: string }).id;
  if (options.addRawLot !== false) {
    const state = session.run.state;
    session.run = {
      ...session.run,
      state: {
        ...state,
        inventory: [
          ...state.inventory,
          flowerRawLot(
            options.grade ?? 'florist_a',
            options.storageStructureId,
          ),
        ],
        structures:
          options.storageStructureId === undefined
            ? state.structures
            : [
                ...state.structures,
                {
                  id: options.storageStructureId,
                  name: 'Test cooler',
                  capacity: 2_400,
                  capacityUnit: 'bunch',
                  bunchCapacity: 2_400,
                  condition: 100,
                  resaleValueCents: 500_000,
                  holdingTempC: 3.5,
                  holdingRhPct: 92.5,
                } as unknown as FarmState['structures'][number],
              ],
      },
    };
  }
  return { session, lineId };
}

async function processFlower(
  session: ToolSession,
  lineId: string,
  extra: Record<string, unknown> = {},
) {
  const processed = await invokeTool(session, 'process_value_added_batch', {
    lineId,
    lotId: 'L-FLOWER-RAW',
    ...extra,
  });
  expect(processed.code).toBe('OK');
  return processed;
}

function finishedLot(session: ToolSession): FarmState['inventory'][number] {
  const lot = session.run.state.inventory.find((candidate) =>
    candidate.productId.startsWith('processed_'),
  );
  if (lot === undefined) throw new TypeError('no finished lot');
  return lot;
}

describe('VA-11 flower direct channels settle kg finished goods', () => {
  test('sell_direct on florist_direct accepts a processed_bouquet lot', async () => {
    const { session, lineId } = await flowerSession('v6-florist-direct');
    await processFlower(session, lineId);
    const lot = finishedLot(session);
    const sale = await invokeTool(session, 'sell_direct', {
      channel: 'florist_direct',
      crop: 'processed_bouquet',
      quantity: lot.quantity,
    });
    expect(sale.code).toBe('OK');
    const data = sale.data as {
      saleUnit: string;
      revenueCents: number;
      labourCents: number;
    };
    expect(data.saleUnit).toBe('kg');
    expect(data.revenueCents).toBeGreaterThan(0);
  });

  test('a raw grain lot on florist_direct still fails the unit gate', async () => {
    const { session } = await flowerSession('v6-florist-grain', {
      addRawLot: false,
    });
    const state = session.run.state;
    session.run = {
      ...session.run,
      state: {
        ...state,
        inventory: [
          ...state.inventory,
          {
            id: 'L-CORN-DIRECT',
            productId: 'corn',
            quantity: 100,
            unit: 'bu',
            valueCents: 100_000,
            grade: 'US No. 1',
          } as unknown as FarmState['inventory'][number],
        ],
      },
    };
    const sale = await invokeTool(session, 'sell_direct', {
      channel: 'florist_direct',
      crop: 'corn',
      quantity: 10,
    });
    expect(sale.code).not.toBe('OK');
    expect(['UNIT_MISMATCH', 'VALIDATION_ERROR']).toContain(sale.code);
  });
});

describe('VA-12 cold-chain shelf-life extension is reachable', () => {
  test('a cooled source batch inherits the cooler and gets the 1.5x life', async () => {
    const cooled = await flowerSession('v6-cooler', {
      storageStructureId: 'COOLER-1',
    });
    await processFlower(cooled.session, cooled.lineId);
    const cooledLot = finishedLot(cooled.session);
    const cooledBatch =
      cooled.session.run.state.extendedSystems?.valueAdded?.batches[0];
    expect(cooledLot.coldHoldingStructureId).toBe('COOLER-1');
    expect(cooledBatch).toBeDefined();
    expect(effectiveShelfLifeDays(cooled.session.run.state, cooledBatch!)).toBe(
      15,
    );

    const bench = await flowerSession('v6-bench');
    await processFlower(bench.session, bench.lineId);
    const benchBatch =
      bench.session.run.state.extendedSystems?.valueAdded?.batches[0];
    expect(effectiveShelfLifeDays(bench.session.run.state, benchBatch!)).toBe(
      10,
    );
  });

  test('a failed cooler does not grant the bonus', async () => {
    const { session, lineId } = await flowerSession('v6-failed-cooler', {
      storageStructureId: 'COOLER-FAILED',
    });
    const state = session.run.state;
    session.run = {
      ...session.run,
      state: {
        ...state,
        structures: state.structures.map((structure) =>
          structure.id === 'COOLER-FAILED'
            ? { ...structure, condition: 0 }
            : structure,
        ),
      },
    };
    await processFlower(session, lineId);
    const batch = session.run.state.extendedSystems?.valueAdded?.batches[0];
    expect(effectiveShelfLifeDays(session.run.state, batch!)).toBe(10);
  });
});

describe('VA-13 and VA-14 refusal recovery and pre-Night disposal', () => {
  test('an expired finished lot refuses sell_direct naming dispose_expired_finished_good', async () => {
    const { session, lineId } = await flowerSession('v6-expired-direct');
    await processFlower(session, lineId);
    const state = session.run.state;
    const expiredBatch = {
      ...state.extendedSystems!.valueAdded!.batches[0],
      producedDay: 1,
    };
    session.run = {
      ...session.run,
      state: {
        ...state,
        clock: clockAtTick(state.clock.ticks + 40),
        extendedSystems: {
          ...state.extendedSystems,
          valueAdded: {
            ...state.extendedSystems!.valueAdded!,
            batches: [expiredBatch],
          },
        },
      },
    };
    const sale = await invokeTool(session, 'sell_direct', {
      channel: 'florist_direct',
      crop: 'processed_bouquet',
      quantity: finishedLot(session).quantity,
    });
    expect(sale.code).toBe('EXPIRED_PRODUCT');
    expect((sale.data as { enablingTool: string }).enablingTool).toBe(
      'dispose_expired_finished_good',
    );
  });

  test('dispose_expired_finished_good succeeds on the expiry day before Night', async () => {
    const { session, lineId } = await flowerSession('v6-dispose-expired');
    await processFlower(session, lineId);
    const state = session.run.state;
    const lot = finishedLot(session);
    const expiredBatch = {
      ...state.extendedSystems!.valueAdded!.batches[0],
      producedDay: 1,
      spoiled: false,
    };
    session.run = {
      ...session.run,
      state: {
        ...state,
        clock: clockAtTick(state.clock.ticks + 40),
        extendedSystems: {
          ...state.extendedSystems,
          valueAdded: {
            ...state.extendedSystems!.valueAdded!,
            batches: [expiredBatch],
          },
        },
      },
    };
    const first = await invokeTool(session, 'dispose_expired_finished_good', {
      lotId: lot.id,
    });
    expect(first.code).toBe('OK');
    const second = await invokeTool(session, 'dispose_expired_finished_good', {
      lotId: lot.id,
    });
    expect(['UNKNOWN_ID', 'NOT_FOUND', 'PRECONDITION_FAILED']).toContain(
      second.code,
    );
  });

  test('an unexpired unspoiled batch still refuses disposal', async () => {
    const { session, lineId } = await flowerSession('v6-dispose-fresh');
    await processFlower(session, lineId);
    const lot = finishedLot(session);
    const dispose = await invokeTool(session, 'dispose_expired_finished_good', {
      lotId: lot.id,
    });
    expect(dispose.code).toBe('PRECONDITION_FAILED');
  });
});

describe('VA-15 value_added_batch availability matches its text', () => {
  test('the lever needs a matching raw lot, not just a line', async () => {
    const { session } = await flowerSession('v6-lever', { addRawLot: false });
    expect(
      visibleProfitOpportunities(session.run.state).some(
        (lever) => lever.id === 'value_added_batch',
      ),
    ).toBe(false);
    const state = session.run.state;
    const cornOnly = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-CORN-NOT-FLOWER',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 100_000,
        } as unknown as FarmState['inventory'][number],
      ],
    };
    expect(
      visibleProfitOpportunities(cornOnly).some(
        (lever) => lever.id === 'value_added_batch',
      ),
    ).toBe(false);
    const withFlower = {
      ...state,
      inventory: [...state.inventory, flowerRawLot()],
    };
    expect(
      visibleProfitOpportunities(withFlower).some(
        (lever) => lever.id === 'value_added_batch',
      ),
    ).toBe(true);
  });
});

describe('VA-16 grade table and expected revenue', () => {
  test('flower processing grades stay at par', () => {
    expect(GRADE_DISCOUNTS['bouquet']).toBe(0);
    expect(GRADE_DISCOUNTS['wreath']).toBe(0);
    expect(GRADE_DISCOUNTS['dried']).toBe(0);
  });

  test('expectedRevenueCents applies the persisted florist grade haircut', async () => {
    const { session, lineId } = await flowerSession('v6-expected-revenue', {
      grade: 'florist_c',
    });
    await processFlower(session, lineId);
    const status = await invokeTool(session, 'get_value_added_status', {});
    expect(status.code).toBe('OK');
    const finished = (
      status.data as {
        finishedLots: {
          expectedRevenueCents: number;
          salePriceCentsPerKg: number;
          quantity: number;
        }[];
      }
    ).finishedLots[0];
    const expectedPrice = Math.round(
      4_200 * (1 - GRADE_DISCOUNTS['florist_c']!),
    );
    expect(finished.salePriceCentsPerKg).toBe(expectedPrice);
    expect(finished.expectedRevenueCents).toBe(
      Math.round(expectedPrice * finished.quantity),
    );
  });
});

describe('VA-17 sample_lot has a flower identity path', () => {
  test('sampling a processed flower lot returns traceability and quality', async () => {
    const { session, lineId } = await flowerSession('v6-sample-flower');
    await processFlower(session, lineId);
    const lot = finishedLot(session);
    const sampled = await invokeTool(session, 'sample_lot', { lotId: lot.id });
    expect(sampled.code).toBe('OK');
    const data = sampled.data as {
      programmeId: string;
      traceabilityLotId: string;
      flowerQuality?: { grade: string };
    };
    expect(data.programmeId).toBe('florist_recurring');
    expect(data.traceabilityLotId.length).toBeGreaterThan(0);
    expect(data.flowerQuality?.grade).toBe('florist_a');
  });

  test('sampling an unknown lot still returns UNKNOWN_LOT', async () => {
    const { session } = await flowerSession('v6-sample-unknown', {
      addRawLot: false,
    });
    const sampled = await invokeTool(session, 'sample_lot', {
      lotId: 'NO-SUCH-LOT',
    });
    expect(sampled.code).toBe('UNKNOWN_LOT');
  });
});

describe('VA-04 packaging state is observed and catalog-priced', () => {
  test('packaged and unpackaged batches report their flag and cost', async () => {
    const packed = await flowerSession('v6-packaged');
    await processFlower(packed.session, packed.lineId, { packaged: true });
    const packedLot = finishedLot(packed.session);
    const observation = await invokeTool(packed.session, 'get_observation', {});
    const observedBatches = (
      observation.data as {
        valueAdded: { batches: { packaged: boolean }[] };
      }
    ).valueAdded.batches;
    expect(observedBatches[0]?.packaged).toBe(true);
    const status = await invokeTool(
      packed.session,
      'get_value_added_status',
      {},
    );
    const statusLot = (status.data as { finishedLots: { packaged: boolean }[] })
      .finishedLots[0];
    expect(statusLot?.packaged).toBe(true);
    const batch =
      packed.session.run.state.extendedSystems?.valueAdded?.batches[0];
    expect(batch?.shelfLifeDays).toBe(17);
    expect(batch?.packagingState?.costCents).toBeGreaterThan(0);
    expect(packedLot.quantity).toBeGreaterThan(0);

    const plain = await flowerSession('v6-unpackaged');
    await processFlower(plain.session, plain.lineId);
    const plainStatus = await invokeTool(
      plain.session,
      'get_value_added_status',
      {},
    );
    const plainLot = (
      plainStatus.data as { finishedLots: { packaged: boolean }[] }
    ).finishedLots[0];
    expect(plainLot?.packaged).toBe(false);
  });

  test('an unknown packaging material refuses before any ledger posting', async () => {
    const { session, lineId } = await flowerSession('v6-bad-packaging');
    const cashBefore = accountBalanceCents(session.run.state.ledger, 'cash');
    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-FLOWER-RAW',
      packaged: true,
      packagingMaterial: 'no_such_packaging',
    });
    expect(processed.code).toBe('UNKNOWN_PRODUCT');
    expect(accountBalanceCents(session.run.state.ledger, 'cash')).toBe(
      cashBefore,
    );
    expect(
      session.run.state.extendedSystems?.valueAdded?.batches.length ?? 0,
    ).toBe(0);
    expect(PACKAGING_COST_CENTS_PER_KG).toBe(3);
  });
});

describe('VA-06 processed goods have catalog price rows', () => {
  test('the market catalog carries a processed_bouquet row used by pricing', async () => {
    const { session } = await flowerSession('v6-catalog-price', {
      addRawLot: false,
    });
    const rows = session.run.catalog.markets.processed_goods ?? [];
    const bouquet = rows.find((row) => row.product_id === 'processed_bouquet');
    expect(bouquet).toBeDefined();
    expect(
      finishedGoodPriceCentsPerKg('processed_bouquet', session.run.catalog),
    ).toBe(bouquet?.price_cents_per_kg);
  });

  test('an unknown processed product fails closed at sell_product and sell_direct', async () => {
    const { session } = await flowerSession('v6-unknown-processed', {
      addRawLot: false,
    });
    const product = await invokeTool(session, 'sell_product', {
      product: 'processed_foo',
      quantity: 1,
    });
    expect(product.code).toBe('UNKNOWN_PRODUCT');
    const direct = await invokeTool(session, 'sell_direct', {
      channel: 'direct_local',
      crop: 'processed_foo',
      quantity: 1,
    });
    expect(direct.code).toBe('UNKNOWN_PRODUCT');
  });
});

describe('F-01 detailedNavSync is reachable from get_nav_breakdown', () => {
  test('the NAV readout returns the detailed per-lot lines', async () => {
    const session = createSession(await createRun({ seed: 'v6-nav-detail' }));
    const nav = await invokeTool(session, 'get_nav_breakdown', {});
    expect(nav.code).toBe('OK');
    const data = nav.data as {
      lots?: unknown[];
      components?: Record<string, unknown>;
    };
    expect(Array.isArray(data.lots)).toBe(true);
    expect(data.components).toBeDefined();
  });
});
