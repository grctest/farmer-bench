import { describe, expect, test } from 'bun:test';
import { createRun } from '../src/farmbench/engine/facade.ts';
import {
  type LenderStandingBand,
  operatingLineLimit,
} from '../src/farmbench/engine/lender.ts';
import { buildObservation } from '../src/farmbench/engine/observe.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-root#Top-level tests#warehouse-receipt-implementation]]
const SEED = '1';

function cornLot(overrides: Partial<FarmState['inventory'][number]> = {}) {
  return {
    id: 'L-CORN-IMP',
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 460_000,
    grade: 'US No. 1',
    moisturePct: 14,
    storageStructureId: 'elevator',
    ...overrides,
  } satisfies FarmState['inventory'][number];
}

async function sessionWithLot(
  lot: FarmState['inventory'][number] = cornLot(),
): Promise<ReturnType<typeof createSession>> {
  const run = await createRun({ seed: SEED });
  const state: FarmState = {
    ...run.state,
    clock: { ...run.state.clock, ticks: 2, phase: 'evening' },
    inventory: [...run.state.inventory, lot],
  };
  return createSession({ ...run, state });
}

describe('warehouse receipt eligibility', () => {
  test('a non-grain lot is refused instead of entering grain collateral', async () => {
    const session = await sessionWithLot(
      cornLot({
        id: 'L-POTATO-IMP',
        productId: 'potato',
        storageStructureId: 'grain_bin_hopper',
      }),
    );
    const result = await invokeTool(session, 'record_warehouse_receipt', {
      lotId: 'L-POTATO-IMP',
    });
    expect(result.code).toBe('INELIGIBLE_COLLATERAL');
  });

  test('a zero-quantity grain lot is refused as phantom collateral', async () => {
    const session = await sessionWithLot(cornLot({ quantity: 0 }));
    const result = await invokeTool(session, 'record_warehouse_receipt', {
      lotId: 'L-CORN-IMP',
    });
    expect(result.code).toBe('INELIGIBLE_COLLATERAL');
  });

  test('unstored grain without a storage structure is refused', async () => {
    const unstored: FarmState['inventory'][number] = {
      id: 'L-CORN-IMP',
      productId: 'corn',
      quantity: 1_000,
      unit: 'bu',
      valueCents: 460_000,
      grade: 'US No. 1',
      moisturePct: 14,
    };
    const session = await sessionWithLot(unstored);
    const result = await invokeTool(session, 'record_warehouse_receipt', {
      lotId: 'L-CORN-IMP',
    });
    expect(result.code).toBe('INELIGIBLE_COLLATERAL');
  });

  test('a depleted receipted lot drops out of collateral and re-pledge fails', async () => {
    const session = await sessionWithLot();
    await invokeTool(session, 'record_warehouse_receipt', {
      lotId: 'L-CORN-IMP',
    });
    await invokeTool(session, 'pledge_collateral', {
      collateralId: 'L-CORN-IMP',
    });
    const depleted: FarmState = {
      ...session.run.state,
      inventory: session.run.state.inventory.map((candidate) =>
        candidate.id === 'L-CORN-IMP'
          ? { ...candidate, quantity: 0, valueCents: 0 }
          : candidate,
      ),
    };
    const replay = createSession({ ...session.run, state: depleted });
    const result = await invokeTool(replay, 'pledge_collateral', {
      collateralId: 'L-CORN-IMP',
    });
    expect(result.code).toBe('UNKNOWN_COLLATERAL');
  });
});

describe('lender status and observation expose pledged headroom', () => {
  test('get_lender_status includes collateral headroom in the line limit', async () => {
    const session = await sessionWithLot();
    await invokeTool(session, 'record_warehouse_receipt', {
      lotId: 'L-CORN-IMP',
    });
    await invokeTool(session, 'pledge_collateral', {
      collateralId: 'L-CORN-IMP',
    });
    const status = await invokeTool(session, 'get_lender_status', {});
    const data = status.data as {
      pledgedCollateralHeadroomCents: number;
      effectiveBorrowingBaseCents: number;
      standingBand: LenderStandingBand;
      package: { complete: boolean; missing: readonly string[] };
      lineLimit: { limitCents: number };
    };
    expect(data.pledgedCollateralHeadroomCents).toBe(276_000);
    expect(data.effectiveBorrowingBaseCents).toBe(276_000);
    expect(data.lineLimit.limitCents).toBe(
      operatingLineLimit(
        session.run.state.finance.operatingLineCents,
        data.effectiveBorrowingBaseCents,
        data.package,
        data.standingBand,
      ).limitCents,
    );
  });

  test('observation surfaces receipted grain before a pledge', async () => {
    const session = await sessionWithLot();
    expect(buildObservation(session.run.state).lender).toBeUndefined();
    await invokeTool(session, 'record_warehouse_receipt', {
      lotId: 'L-CORN-IMP',
    });
    const lender = buildObservation(session.run.state).lender;
    expect(lender).toMatchObject({ receiptedGrainCents: 460_000 });
  });
});

describe('partial lien payoff and haul pre-flight', () => {
  test('paying one lot exposure releases it while the rest of the line stays', async () => {
    const session = await sessionWithLot();
    await invokeTool(session, 'record_warehouse_receipt', {
      lotId: 'L-CORN-IMP',
    });
    await invokeTool(session, 'pledge_collateral', {
      collateralId: 'L-CORN-IMP',
    });
    const borrow = await invokeTool(session, 'borrow_operating_line', {
      amountCents: 1_000_000,
    });
    expect(borrow.code).toBe('OK');
    const over = await invokeTool(session, 'pay_off_lien', {
      collateralId: 'L-CORN-IMP',
      amountCents: 300_000,
    });
    expect(over.code).toBe('INVALID_AMOUNT');
    const partial = await invokeTool(session, 'pay_off_lien', {
      collateralId: 'L-CORN-IMP',
      amountCents: 276_000,
    });
    expect(partial.code).toBe('OK');
    expect(partial.data).toMatchObject({
      payoffCents: 276_000,
      remainingDebtCents: 724_000,
      payoffReady: true,
    });
    const release = await invokeTool(session, 'release_lien', {
      collateralId: 'L-CORN-IMP',
    });
    expect(release.code).toBe('OK');
    expect(release.data).toMatchObject({ remainingDebtCents: 724_000 });
    const sold = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      quantity: 100,
      lotId: 'L-CORN-IMP',
    });
    expect(sold.code).toBe('OK');
  });

  test('schedule_delivery pre-flights the lien when a lot is named', async () => {
    const run = await createRun({ seed: SEED });
    const lot = cornLot({ id: 'L-SCHED-IMP' });
    const state: FarmState = {
      ...run.state,
      inventory: [...run.state.inventory, lot],
    };
    const session = createSession({ ...run, state });
    await invokeTool(session, 'record_warehouse_receipt', {
      lotId: lot.id,
    });
    await invokeTool(session, 'pledge_collateral', {
      collateralId: lot.id,
    });
    const booking = await invokeTool(session, 'schedule_delivery', {
      dest: 'elevator',
      bushels: 100,
      lotId: lot.id,
    });
    expect(booking.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect((booking.data as Record<string, unknown>)['enablingTool']).toBe(
      'pay_off_lien',
    );
  });

  test('haul_load pre-flights the lien on a pledged lot', async () => {
    const session = await sessionWithLot();
    await invokeTool(session, 'record_warehouse_receipt', {
      lotId: 'L-CORN-IMP',
    });
    await invokeTool(session, 'pledge_collateral', {
      collateralId: 'L-CORN-IMP',
    });
    const haul = await invokeTool(session, 'haul_load', {
      fieldId: session.run.state.fields[0]?.id,
      lotId: 'L-CORN-IMP',
      bushels: 100,
    });
    expect(haul.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect((haul.data as Record<string, unknown>)['enablingTool']).toBe(
      'pay_off_lien',
    );
    expect(
      session.run.state.inventory.find((l) => l.id === 'L-CORN-IMP')?.quantity,
    ).toBe(1_000);
  });
});
