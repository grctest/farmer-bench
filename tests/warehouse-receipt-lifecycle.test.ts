import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { settleDueCreditDisbursements } from '../src/farmbench/engine/finance.ts';
import { postLedgerEntry } from '../src/farmbench/engine/ledger.ts';
import {
  hasLienPayoff,
  hasLienRelease,
  isCollateralPledged,
  lienSaleGuard,
  recordCollateralPledge,
  recordLienPayoff,
  recordLienRelease,
  warehouseReceiptKey,
} from '../src/farmbench/engine/lender.ts';
import { settleLimitOrdersNight } from '../src/farmbench/engine/market-system.ts';
import { buildObservation } from '../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { financeToolEntries } from '../src/farmbench/tools/registry/finance.ts';
import { financeCreditToolEntries } from '../src/farmbench/tools/registry/finance-credit.ts';
import { sellSpotToolEntries } from '../src/farmbench/tools/registry/markets-tool-sell-spot.ts';
import type { OrderedToolDefinition } from '../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-root#Top-level tests#warehouse-receipt-lifecycle]]
const catalog = await loadCatalogBundle();
const SEED = 'warehouse-receipt-lifecycle';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invokeEntry(
  entries: readonly OrderedToolDefinition[],
  name: string,
  state: FarmState,
  args: unknown,
) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function cornLot(
  id: string,
  overrides: Partial<FarmState['inventory'][number]> = {},
): FarmState['inventory'][number] {
  return {
    id,
    productId: 'corn',
    quantity: 100,
    unit: 'bu',
    valueCents: 46_000,
    grade: 'US No. 1',
    moisturePct: 14,
    storageStructureId: 'grain_bin_hopper',
    ...overrides,
  };
}

function withLots(
  state: FarmState,
  lots: readonly FarmState['inventory'][number][],
  applications: readonly string[] = [],
): FarmState {
  return {
    ...state,
    inventory: [...state.inventory, ...lots],
    programsState: { applications: [...applications], funds: {} },
  };
}

describe('sell_spot lien guard', () => {
  test('checks the elevator lot that delivery enforcement will actually sell', () => {
    const first = cornLot('L-CORN-FIRST');
    const pledged = cornLot('L-CORN-ELEV', { storageStructureId: 'elevator' });
    const state = withLots(
      baseState(),
      [first, pledged],
      [`collateral_pledge:${pledged.id}`],
    );
    const result = invokeEntry(sellSpotToolEntries, 'sell_spot', state, {
      crop: 'corn',
      quantity: 10,
      enforceDelivery: true,
    });
    expect(result.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(dataOf(result)).toMatchObject({
      lotId: pledged.id,
      enablingTool: 'pay_off_lien',
    });
    expect(result.state).toBe(state);
  });

  test('two unpledged corn lots still sell under delivery enforcement', () => {
    const first = cornLot('L-CORN-A');
    const second = cornLot('L-CORN-B', { storageStructureId: 'elevator' });
    const state = withLots(baseState(), [first, second]);
    const result = invokeEntry(sellSpotToolEntries, 'sell_spot', state, {
      crop: 'corn',
      quantity: 10,
      enforceDelivery: true,
    });
    expect(result.code).not.toBe('SALE_REQUIRES_LIEN_RELEASE');
  });
});

describe('released lien cycle', () => {
  test('a released lot can be re-pledged and blocks sale again', () => {
    const lotId = 'L-CYCLE';
    const clock = { yearIndex: 0, day: 3 };
    let applications = recordCollateralPledge([], lotId);
    applications = recordLienPayoff(applications, lotId);
    applications = recordLienRelease(
      applications,
      lotId,
      clock.yearIndex,
      clock.day,
    );
    expect(hasLienRelease(applications, lotId)).toBe(true);
    expect(lienSaleGuard(applications, lotId).allowed).toBe(true);
    applications = recordCollateralPledge(applications, lotId);
    expect(isCollateralPledged(applications, lotId)).toBe(true);
    expect(hasLienRelease(applications, lotId)).toBe(false);
    expect(hasLienPayoff(applications, lotId)).toBe(false);
    expect(
      applications.filter((entry) => entry === `collateral_pledge:${lotId}`),
    ).toHaveLength(1);
    expect(lienSaleGuard(applications, lotId)).toMatchObject({
      allowed: false,
      enablingTool: 'pay_off_lien',
    });
  });

  test('a repeated release_lien is idempotent and adds no notice', () => {
    const lot = cornLot('L-REL');
    const state = withLots(
      baseState(),
      [lot],
      [
        warehouseReceiptKey(lot.id),
        `collateral_pledge:${lot.id}`,
        `lender_payoff:${lot.id}`,
      ],
    );
    const first = invokeEntry(financeCreditToolEntries, 'release_lien', state, {
      collateralId: lot.id,
    });
    expect(first.code).toBe('OK');
    expect(dataOf(first)['alreadyReleased']).toBeUndefined();
    const noticeCount = first.state.notices.length;
    const second = invokeEntry(
      financeCreditToolEntries,
      'release_lien',
      first.state,
      { collateralId: lot.id },
    );
    expect(second.code).toBe('OK');
    expect(dataOf(second)['alreadyReleased']).toBe(true);
    expect(second.state).toBe(first.state);
    expect(second.state.notices.length).toBe(noticeCount);
  });
});

describe('request_credit collateral validation', () => {
  test('an invented collateral id is refused before any schedule is created', () => {
    const state = withLots(baseState(), [cornLot('L-REQ')]);
    const unknown = invokeEntry(
      financeCreditToolEntries,
      'request_credit',
      state,
      {
        product: 'equipment_term',
        amountCents: 100_000,
        rating: 'B',
        primePct: 8,
        collateralId: 'L-NOT-A-LOT',
      },
    );
    expect(unknown.code).toBe('UNKNOWN_COLLATERAL');
    expect(unknown.state).toBe(state);
    expect(unknown.state.scheduled).toEqual(state.scheduled);
  });

  test('an un-receipted stored-grain lot is refused as ineligible collateral', () => {
    const lot = cornLot('L-REQ-GRAIN');
    const state = withLots(baseState(), [lot]);
    const result = invokeEntry(
      financeCreditToolEntries,
      'request_credit',
      state,
      {
        product: 'equipment_term',
        amountCents: 100_000,
        rating: 'B',
        primePct: 8,
        collateralId: lot.id,
      },
    );
    expect(result.code).toBe('INELIGIBLE_COLLATERAL');
    expect(dataOf(result)['enablingTool']).toBe('record_warehouse_receipt');
    expect(result.state).toBe(state);
    expect(result.state.scheduled).toEqual(state.scheduled);
  });

  test('a pending pledge is dropped when its lot is gone at disbursement', () => {
    const lot = cornLot('L-REQ-DISB');
    const state = withLots(baseState(), [lot], [warehouseReceiptKey(lot.id)]);
    const requested = invokeEntry(
      financeCreditToolEntries,
      'request_credit',
      state,
      {
        product: 'equipment_term',
        amountCents: 100_000,
        rating: 'B',
        primePct: 8,
        collateralId: lot.id,
      },
    );
    expect(requested.code).toBe('OK');
    const disbursementDay = dataOf(requested)['disbursementDay'] as number;
    const gone: FarmState = {
      ...requested.state,
      inventory: requested.state.inventory.filter(
        (candidate) => candidate.id !== lot.id,
      ),
    };
    const clock = {
      ...gone.clock,
      day: disbursementDay,
      phase: 'night' as const,
    };
    const settled = settleDueCreditDisbursements(gone, clock);
    const applications = settled.programsState?.applications ?? [];
    expect(applications).not.toContain(`collateral_pledge:${lot.id}`);
    expect(
      applications.some((entry) =>
        entry.startsWith(`collateral_pledge:${lot.id}`),
      ),
    ).toBe(false);
    expect(
      applications.some((entry) =>
        entry.startsWith('collateral_pledge_pending:'),
      ),
    ).toBe(false);
    expect(
      settled.notices.some(
        (notice) => notice.code === 'COLLATERAL_PLEDGE_SKIPPED',
      ),
    ).toBe(true);
  });
});

describe('lender readouts', () => {
  test('observation publishes per-lot enabling tool and payoff amount', () => {
    const lot = cornLot('L-OBS');
    const base = withLots(
      baseState(),
      [lot],
      [warehouseReceiptKey(lot.id), `collateral_pledge:${lot.id}`],
    );
    const clock = base.clock;
    const ledger = postLedgerEntry(base.ledger, clock, 'Test operating draw', [
      { accountId: 'cash', direction: 'debit', amountCents: 250_000 },
      {
        accountId: 'operating_loan',
        direction: 'credit',
        amountCents: 250_000,
      },
    ]);
    const owed: FarmState = { ...base, ledger };
    const before = buildObservation(owed, { seed: SEED }).lender;
    expect(before?.pledgedLots[0]).toMatchObject({
      lotId: lot.id,
      enablingTool: 'pay_off_lien',
      payoffCents: 250_000,
      payoffReady: false,
    });
    const paid: FarmState = {
      ...owed,
      programsState: {
        applications: [
          ...(owed.programsState?.applications ?? []),
          `lender_payoff:${lot.id}`,
        ],
        funds: {},
      },
    };
    const afterPayoff = buildObservation(paid, { seed: SEED }).lender;
    expect(afterPayoff?.pledgedLots[0]).toMatchObject({
      enablingTool: 'release_lien',
      payoffReady: true,
      payoffCents: 0,
    });
    const status = invokeEntry(
      financeToolEntries,
      'get_lender_status',
      owed,
      {},
    );
    expect(status.code).toBe('OK');
    const pledged = dataOf(status)['pledgedCollateral'] as ReadonlyArray<
      Record<string, unknown>
    >;
    expect(pledged[0]).toMatchObject({
      collateralId: lot.id,
      enablingTool: 'pay_off_lien',
      payoffCents: 250_000,
    });
  });

  test('a sold pledged lot drops out of the lender readouts', () => {
    const lot = cornLot('L-SOLD');
    const state = withLots(
      baseState(),
      [lot],
      [warehouseReceiptKey(lot.id), `collateral_pledge:${lot.id}`],
    );
    const sold: FarmState = {
      ...state,
      inventory: state.inventory.filter((candidate) => candidate.id !== lot.id),
    };
    const lender = buildObservation(sold, { seed: SEED }).lender;
    expect(lender?.pledgedCollateralIds ?? []).toEqual([]);
    expect(lender?.pledgedLots ?? []).toEqual([]);
    const status = invokeEntry(
      financeToolEntries,
      'get_lender_status',
      sold,
      {},
    );
    expect(status.code).toBe('OK');
    expect(dataOf(status)['pledgedCollateral']).toEqual([]);
  });
});

describe('night limit order lien refusal', () => {
  function limitOrderNight(applications: readonly string[]): FarmState {
    const lot = cornLot('L-LIMIT-LIEN', { quantity: 1_000 });
    const base = withLots(baseState(), [lot], applications);
    return {
      ...base,
      clock: { ...base.clock, day: 365, phase: 'night' },
      scheduled: [
        ...base.scheduled,
        {
          id: 'SCHED-LIMIT-LIEN',
          dueDay: 365,
          dueYearIndex: 0,
          kind: 'limit_order',
          amountCents: 1,
          productId: 'corn',
          quantity: 100,
          inventoryLotId: lot.id,
        },
      ],
    };
  }

  function rejectionMessage(state: FarmState): string | undefined {
    const settled = settleLimitOrdersNight(state, state.clock);
    return settled.notices.find(
      (notice) =>
        notice.code === 'SALE_REQUIRES_LIEN_RELEASE' &&
        notice.id === 'NOTICE-LIMIT-REJECTED-SCHED-LIMIT-LIEN',
    )?.message;
  }

  test('reports pay_off_lien before the payoff and release_lien after it', () => {
    const before = rejectionMessage(
      limitOrderNight(['collateral_pledge:L-LIMIT-LIEN']),
    );
    expect(before).toContain('enablingTool: pay_off_lien');
    const after = rejectionMessage(
      limitOrderNight([
        'collateral_pledge:L-LIMIT-LIEN',
        'lender_payoff:L-LIMIT-LIEN',
      ]),
    );
    expect(after).toContain('enablingTool: release_lien');
  });
});

describe('collateral marker invariants', () => {
  test('a non-grain warehouse receipt is rejected', () => {
    const state = baseState();
    const bad: FarmState = {
      ...state,
      programsState: {
        applications: [
          `warehouse_receipt:${state.inventory[0]?.id ?? 'L-001'}`,
        ],
        funds: {},
      },
    };
    expect(() => assertStateInvariants(bad)).toThrow(/warehouse receipt/);
  });

  test('an unbacked lien release is rejected and a valid cycle passes', () => {
    const state = baseState();
    const bad: FarmState = {
      ...state,
      programsState: {
        applications: ['lien_release:L-1'],
        funds: {},
      },
    };
    expect(() => assertStateInvariants(bad)).toThrow(/lien release/);
    const valid: FarmState = {
      ...state,
      programsState: {
        applications: [
          'collateral_pledge:L-1',
          'lender_payoff:L-1',
          'lien_release:L-1',
        ],
        funds: {},
      },
    };
    expect(() => assertStateInvariants(valid)).not.toThrow();
  });
});
