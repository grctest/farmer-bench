/** Acceptance regressions for processing sale gates, profiles and caller-proof inputs. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { neighbourSaleBlock } from '../../src/farmbench/engine/community.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  COLLATERAL_PLEDGE_PREFIX,
  LIEN_PAYOFF_PREFIX,
} from '../../src/farmbench/engine/lender.ts';
import { POSTHARVEST_LABOUR_CENTS_PER_MINUTE } from '../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  buildProcessingLine,
  processValueAddedBatch,
  VALUE_ADDED_LABOUR_CENTS_PER_MINUTE,
} from '../../src/farmbench/engine/value-added-processing.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { cropAnimalExpansionToolEntries } from '../../src/farmbench/tools/registry/crop-animal-expansion.ts';
import { valueAddedToolEntries } from '../../src/farmbench/tools/registry/value-added-processing.ts';

// @lat: [[unit-engine#Engine unit tests#Processing fix acceptance]]
const catalog = await loadCatalogBundle();

/** A dairy herd with no active treatment. */
function cleanHerd(): HerdState {
  return {
    id: 'H-CLEAN',
    speciesId: 'dairy_cow',
    head: 5,
    valueCents: 500_000,
    feedReserveKg: 100,
    feedReserveValueCents: 1_000,
    waterReserveL: 100,
    healthPct: 100,
    productUnits: 100,
    manureKg: 0,
    housing: 'confined',
  };
}

/** A dairy herd inside a treatment withdrawal window. */
function treatedHerd(): HerdState {
  return {
    ...cleanHerd(),
    id: 'H-TREATED',
    treatments: [
      {
        id: 'T-1',
        groupId: 'H-TREATED',
        product: 'antibiotic',
        startedTick: 0,
        withdrawalTicks: 500,
      },
    ],
  };
}

/** Dispatcher session carrying a finished processed_cheese lot and its lineage. */
async function finishedLotSession(seed: string, pledged: boolean) {
  const session = createSession(await createRun({ seed }));
  const state = session.run.state;
  const applications = [...(state.programsState?.applications ?? [])];
  if (pledged) {
    applications.push(`${COLLATERAL_PLEDGE_PREFIX}L-FINISHED`);
  }
  session.run = {
    ...session.run,
    state: {
      ...state,
      market: {
        ...state.market,
        pricesCents: {
          ...state.market?.pricesCents,
          processed_cheese: 8_500,
        },
      },
      inventory: [
        {
          id: 'L-FINISHED',
          productId: 'processed_cheese',
          quantity: 10,
          unit: 'kg',
          valueCents: 50_000,
          grade: 'artisan',
          processedFromLotId: 'L-RAW',
        },
        {
          id: 'L-RAW',
          productId: 'milk',
          quantity: 10,
          unit: 'kg',
          valueCents: 10_000,
        },
        ...state.inventory.filter(
          (lot) => lot.id !== 'L-FINISHED' && lot.id !== 'L-RAW',
        ),
      ],
      structures: [
        ...state.structures,
        {
          id: 'VAL-VAL-0',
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
          lines: [
            {
              id: 'VAL-VAL-0',
              kind: 'cheese',
              installedYearIndex: state.clock.yearIndex,
              installedDay: state.clock.day,
            },
          ],
          batches: [
            {
              id: 'VAL-BATCH-1',
              lineId: 'VAL-VAL-0',
              outputLotId: 'L-FINISHED',
              sourceLotId: 'L-RAW',
              sourceProductId: 'milk',
              kind: 'cheese',
              producedYearIndex: state.clock.yearIndex,
              producedDay: state.clock.day,
              shelfLifeDays: 60,
              spoiled: false,
            },
          ],
        },
      },
      programsState: {
        applications,
        funds: state.programsState?.funds ?? {},
      },
    },
  };
  return session;
}

/** Dispatcher session carrying one graded crop lot. */
async function gradedLotSession(seed: string, spoiled: boolean) {
  const session = createSession(await createRun({ seed }));
  const state = session.run.state;
  session.run = {
    ...session.run,
    state: {
      ...state,
      inventory: [
        {
          id: 'L-GRADED-POTATO',
          productId: 'potato',
          quantity: 100,
          unit: 'kg',
          valueCents: 300_000,
          grade: 'A',
          gradedAtYearIndex: state.clock.yearIndex,
          gradedAtDay: state.clock.day,
          gradedShelfLifeDays: 7,
          gradedSpoiled: spoiled,
        } as FarmState['inventory'][number],
        ...state.inventory.filter((lot) => lot.productId !== 'potato'),
      ],
    },
  };
  return session;
}

describe('processing fixes: lien guard keys on the sale lot', () => {
  test('a pledged finished lot is blocked at sell_direct with its lot id', async () => {
    const session = await finishedLotSession('lien-lot-id', true);
    const cashBefore = session.run.state.finance.cashCents;
    const blocked = await invokeTool(session, 'sell_direct', {
      channel: 'direct_local',
      crop: 'processed_cheese',
      quantity: 10,
      lotId: 'L-FINISHED',
    });
    expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(blocked.data).toMatchObject({
      lotId: 'L-FINISHED',
      enablingTool: 'pay_off_lien',
    });
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
  });

  test('the same lot settles after release names that lot id', async () => {
    const session = await finishedLotSession('lien-release', true);
    const released = await invokeTool(session, 'release_lien', {
      collateralId: 'L-FINISHED',
    });
    expect(released.code).toBe('PAYOFF_REQUIRED');
    const state = session.run.state;
    session.run = {
      ...session.run,
      state: {
        ...state,
        programsState: {
          applications: [
            ...(state.programsState?.applications ?? []),
            `${LIEN_PAYOFF_PREFIX}L-FINISHED`,
          ],
          funds: state.programsState?.funds ?? {},
        },
      },
    };
    const okay = await invokeTool(session, 'release_lien', {
      collateralId: 'L-FINISHED',
    });
    expect(okay.code).toBe('OK');
    const sale = await invokeTool(session, 'sell_direct', {
      channel: 'direct_local',
      crop: 'processed_cheese',
      quantity: 10,
      lotId: 'L-FINISHED',
    });
    expect(sale.code).toBe('OK');
  });

  test('an unpledged finished lot still settles through the same channel', async () => {
    const session = await finishedLotSession('lien-clean', false);
    const sale = await invokeTool(session, 'sell_direct', {
      channel: 'direct_local',
      crop: 'processed_cheese',
      quantity: 10,
      lotId: 'L-FINISHED',
    });
    expect(sale.code).toBe('OK');
  });
});

describe('processing fixes: graded lot sale gate', () => {
  test('a spoiled graded lot is refused with EXPIRED_PRODUCT', async () => {
    const session = await gradedLotSession('graded-spoiled', true);
    const sale = await invokeTool(session, 'sell_direct', {
      channel: 'direct_csa',
      crop: 'potato',
      quantity: 100,
      lotId: 'L-GRADED-POTATO',
    });
    expect(sale.code).toBe('EXPIRED_PRODUCT');
    expect(sale.data).toMatchObject({ lotId: 'L-GRADED-POTATO' });
  });

  test('a spoiled graded lot cannot be sold to a neighbour and can be disposed', async () => {
    const session = await gradedLotSession('graded-neighbour-spoiled', true);
    const state = session.run.state;
    const lot = state.inventory.find(
      (candidate) => candidate.id === 'L-GRADED-POTATO',
    );
    if (lot === undefined) throw new Error('graded lot missing');
    expect(
      neighbourSaleBlock(state, lot.productId, lot, 'graded-neighbour-spoiled'),
    ).toMatchObject({
      code: 'EXPIRED_PRODUCT',
      enablingTool: 'dispose_expired_finished_good',
    });

    const cashBefore = state.finance.cashCents;
    const disposal = await invokeTool(
      session,
      'dispose_expired_finished_good',
      { lotId: lot.id },
    );
    expect(disposal.code).toBe('OK');
    expect(
      session.run.state.inventory.some((candidate) => candidate.id === lot.id),
    ).toBe(false);
    expect(session.run.state.finance.cashCents).toBeLessThan(cashBefore);
    expect(disposal.data).toMatchObject({ lotId: lot.id, productId: 'potato' });
  });

  test('a clean graded lot settles from its engine-controlled register', async () => {
    const session = await gradedLotSession('graded-clean', false);
    const cashBefore = session.run.state.finance.cashCents;
    const sale = await invokeTool(session, 'sell_direct', {
      channel: 'direct_csa',
      crop: 'potato',
      quantity: 100,
      lotId: 'L-GRADED-POTATO',
      priceCents: 1,
      priceCentsPerKg: 1,
    });
    expect(sale.code).toBe('OK');
    expect(sale.data).toMatchObject({
      gradedRegisterPriceCentsPerUnit: 3_000,
    });
    expect(session.run.state.finance.cashCents).toBeGreaterThan(cashBefore);
  });
});

describe('processing fixes: profiles, order and labour bands', () => {
  test('get_value_added_status publishes the static line profiles', async () => {
    const session = createSession(await createRun({ seed: 'status-profile' }));
    const status = await invokeTool(session, 'get_value_added_status', {});
    expect(status.code).toBe('OK');
    const data = status.data as {
      profiles: Record<string, { capitalCents: number; shelfLifeDays: number }>;
    };
    expect(data.profiles['cheese']?.capitalCents).toBe(9_000_000);
    expect(data.profiles['cheese']?.shelfLifeDays).toBe(60);
    expect(data.profiles['butter']).toBeDefined();
  });

  test('get_postharvest_status discloses capacity and graded-lot age', async () => {
    const session = createSession(await createRun({ seed: 'status-hints' }));
    const built = await invokeTool(session, 'build_postharvest_line', {
      lineKind: 'wash_pack',
    });
    expect(['OK', 'INSUFFICIENT_FUNDS']).toContain(built.code);
    const status = await invokeTool(session, 'get_postharvest_status', {});
    const data = status.data as {
      capacityRemainingKgByLine: Record<string, number>;
      gradedLots: readonly {
        readonly enablingTool: string;
        readonly shelfLifeDays: number;
      }[];
    };
    const lineId = session.run.state.extendedSystems?.postharvest?.lines[0]?.id;
    if (lineId !== undefined) {
      expect(data.capacityRemainingKgByLine[lineId]).toBe(4_000);
    }
    expect(Array.isArray(data.gradedLots)).toBe(true);
  });

  test('value-added tool orders no longer collide with expansion orders', () => {
    expect(valueAddedToolEntries.map((entry) => entry.order)).toEqual([
      144.2, 145.2, 146.2, 146.3, 146.4, 146.6,
    ]);
    const expansionOrders = new Set(
      cropAnimalExpansionToolEntries.map((entry) => entry.order),
    );
    for (const order of valueAddedToolEntries.map((entry) => entry.order)) {
      expect(expansionOrders.has(order)).toBe(false);
    }
  });

  test('labour bands are published separately for manual and assisted lines', () => {
    expect(POSTHARVEST_LABOUR_CENTS_PER_MINUTE).toBe(30);
    expect(VALUE_ADDED_LABOUR_CENTS_PER_MINUTE).toBe(25);
    expect(POSTHARVEST_LABOUR_CENTS_PER_MINUTE).not.toBe(
      VALUE_ADDED_LABOUR_CENTS_PER_MINUTE,
    );
  });

  test('a produce line advertises sell_direct as the reachable outlet', async () => {
    const session = createSession(await createRun({ seed: 'redirect' }));
    const built = await invokeTool(session, 'build_processing_line', {
      kind: 'canning',
    });
    expect(built.code).toBe('OK');
    if (built.code !== 'OK') throw new TypeError('build failed');
    const lineId = (built.data as { id: string }).id;
    const state = session.run.state;
    session.run = {
      ...session.run,
      state: {
        ...state,
        inventory: [
          {
            id: 'L-PROduce',
            productId: 'potato',
            quantity: 100,
            unit: 'kg',
            valueCents: 100_000,
          },
          ...state.inventory,
        ],
      },
    };
    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: 'L-PROduce',
    });
    expect(processed.code).toBe('OK');
    expect(processed.data).toMatchObject({ redirect: ['sell_direct'] });
  });
});

describe('processing fixes: withdrawal probe uses source lineage', () => {
  test('a clean herd lot processes while another herd is in withdrawal', async () => {
    const base = buildStartingState(catalog);
    const funded = {
      ...base,
      finance: { ...base.finance, cashCents: 500_000_000 },
      livestock: [cleanHerd(), treatedHerd()],
    };
    const built = buildProcessingLine(funded, 'cheese', funded.clock);
    if (!built.ok) throw new TypeError('build failed');
    const lineId = built.state.extendedSystems?.valueAdded?.lines[0]?.id ?? '';
    const withLots: FarmState = {
      ...built.state,
      inventory: [
        {
          id: 'L-CLEAN',
          productId: 'milk',
          quantity: 50,
          unit: 'kg',
          valueCents: 100_000,
          sourceHerdId: 'H-CLEAN',
        } as FarmState['inventory'][number],
        {
          id: 'L-TREATED',
          productId: 'milk',
          quantity: 50,
          unit: 'kg',
          valueCents: 100_000,
          sourceHerdId: 'H-TREATED',
        } as FarmState['inventory'][number],
        ...built.state.inventory,
      ],
    };
    const clean = processValueAddedBatch(
      withLots,
      lineId,
      'L-CLEAN',
      withLots.clock,
    );
    expect(clean.ok).toBe(true);
    const treated = processValueAddedBatch(
      clean.ok ? clean.state : withLots,
      lineId,
      'L-TREATED',
      withLots.clock,
    );
    expect(treated).toMatchObject({ ok: false, code: 'WITHDRAWAL_BLOCKED' });
  });
});
