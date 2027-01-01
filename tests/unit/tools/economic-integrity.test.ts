/** Task 03 — economic integrity: failing-first conservation tests.
 *
 * No agent action may create value outside the engine's books. Each test
 * stages the exploit from the v2 audit and asserts the engine-derived
 * outcome; all price-override tests compare an absurd caller mark against
 * the no-mark call on identical seeds and expect identical results.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { applyZoneDECommit } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { createRun, stateHash } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { marketPrice } from '../../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';

async function sessionFor(seed: string): Promise<ToolSession> {
  const run = await createRun({ seed });
  return createSession(run);
}

function termDebtCents(state: FarmState): number {
  return (state.finance.termLoans ?? []).reduce(
    (total, loan) => total + loan.balanceCents,
    0,
  );
}

/** BM-8a: financed machine purchase must be cash-neutral (plus debt). */
// @lat: [[unit-tools#Tool unit tests#financed purchases conserve cash]]
describe('financed purchases conserve cash', () => {
  test('financed buy leaves cash unchanged and adds exactly cost in debt', async () => {
    const session = await sessionFor('econ-financed');
    const cashBefore = session.run.state.finance.cashCents;
    const debtBefore = termDebtCents(session.run.state);
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'planter_8row',
      financed: true,
    });
    expect(bought.code).toBe('OK');
    const costCents = (bought.data as { purchasePriceCents: number })
      .purchasePriceCents;
    expect(costCents).toBeGreaterThan(0);
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    expect(termDebtCents(session.run.state)).toBe(debtBefore + costCents);
  }, 120_000);
});

/** BM-8b: option settlement uses the engine market mark, not a caller mark. */
// @lat: [[unit-tools#Tool unit tests#option settlement uses the engine mark]]
describe('option settlement uses the engine mark', () => {
  async function settledCashDelta(
    seed: string,
    settlementArgs: Record<string, unknown>,
  ): Promise<unknown> {
    const session = await sessionFor(seed);
    const opened = await invokeTool(session, 'open_option', {
      contractId: 'opt-corn-call-dec',
      side: 'long',
      quantity: 5_000,
      strikeCentsPerUnit: 500,
      expiresDay: 320,
    });
    expect(opened.code).toBe('OK');
    const positionId = (
      session.run.state.options?.positions?.[0] as { id?: string } | undefined
    )?.id;
    if (positionId === undefined) throw new TypeError('missing option');
    const settled = await invokeTool(session, 'settle_option', {
      positionId,
      exercise: true,
      ...settlementArgs,
    });
    expect(settled.code).toBe('OK');
    return settled.data;
  }

  test('absurd caller mark settles identically to no mark', async () => {
    const absurd = (await settledCashDelta('econ-option', {
      underlyingPriceCents: 1_000_000_000,
    })) as Record<string, unknown>;
    const plain = (await settledCashDelta('econ-option', {})) as Record<
      string,
      unknown
    >;
    expect(absurd['ignoredArgs']).toEqual(['underlyingPriceCents', 'exercise']);
    expect(plain['ignoredArgs']).toEqual(['exercise']);
    const { ignoredArgs: _a, ...absurdRest } = absurd;
    const { ignoredArgs: _p, ...plainRest } = plain;
    expect(absurdRest).toEqual(plainRest);
  }, 120_000);
});

/** BM-8c: elevator lot settlement uses the market price. */
// @lat: [[unit-tools#Tool unit tests#elevator settlement uses the market price]]
describe('elevator settlement uses the market price', () => {
  function withElevatorLot(session: ToolSession): void {
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          {
            id: 'LOT-E1',
            productId: 'corn',
            quantity: 100,
            unit: 'bu',
            valueCents: 50_000,
            storageStructureId: 'elevator',
          },
        ],
      },
    };
  }

  async function settledRevenue(
    seed: string,
    args: Record<string, unknown>,
  ): Promise<{ code: string; data: unknown }> {
    const session = await sessionFor(seed);
    withElevatorLot(session);
    const result = await invokeTool(session, 'settle_elevator', {
      lotId: 'LOT-E1',
      ...args,
    });
    return { code: result.code, data: result.data };
  }

  test('absurd caller price is rejected before settlement', async () => {
    const absurd = await settledRevenue('econ-elevator', {
      priceCentsPerBu: 1_000_000_000,
    });
    const plain = await settledRevenue('econ-elevator', {});
    expect(absurd.code).toBe('INVALID_SALE');
    expect(plain.code).toBe('OK');
    const absurdData = absurd.data as Record<string, unknown>;
    const plainData = plain.data as Record<string, unknown>;
    expect(absurdData['rejectionCode']).toBe('CALLER_PRICING_IGNORED');
    expect(absurdData['ignoredArgs']).toEqual(['priceCentsPerBu']);
    expect(plainData['ignoredArgs']).toEqual([]);
    const revenue = (plain.data as { revenueCents: number }).revenueCents;
    expect(revenue).toBeGreaterThan(0);
    expect(revenue).toBeLessThan(100 * 1_000_000_000);
  }, 120_000);
});

/** BM-8d: specialty settlement requires a real lot and consumes it. */
// @lat: [[unit-tools#Tool unit tests#specialty settlement consumes inventory]]
describe('specialty settlement consumes inventory', () => {
  function withSpecialtyLot(session: ToolSession): void {
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          {
            id: 'LOT-S1',
            productId: 'corn',
            quantity: 50,
            unit: 'bu',
            valueCents: 25_000,
            storageStructureId: 'bin-1',
            specialtyIdentity: { programmeId: 'ethanol_processor' },
          },
        ],
        extendedSystems: {
          ...session.run.state.extendedSystems,
          signedSpecialtyContracts: {
            contracts: [
              {
                id: 'SPEC-ECON-1',
                programmeId: 'ethanol_processor',
                status: 'signed' as const,
                signedYearIndex: session.run.state.clock.yearIndex,
                signedDay: session.run.state.clock.day,
                deliverySlot: null,
                priceBasis: null,
                deliveryDay: 1,
                deliveryYearIndex: session.run.state.clock.yearIndex,
                documents: [
                  'delivery_slot',
                  'moisture_record',
                  'test_weight_record',
                ],
                settledLotIds: [],
              },
            ],
          },
        },
      },
    };
  }

  test('settlement without a lot is rejected with no cash movement', async () => {
    const session = await sessionFor('econ-specialty-missing');
    const cashBefore = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'settle_specialty_contract', {
      quantity: 50,
      priceCentsPerUnit: 1_000_000_000,
    });
    expect(result.code).toBe('UNKNOWN_LOT');
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
  }, 120_000);

  test('absurd caller price settles identically and decrements the lot', async () => {
    const runAbsurd = await sessionFor('econ-specialty');
    withSpecialtyLot(runAbsurd);
    const absurd = await invokeTool(runAbsurd, 'settle_specialty_contract', {
      lotId: 'LOT-S1',
      contractId: 'SPEC-ECON-1',
      quantity: 50,
      priceCentsPerUnit: 1_000_000_000,
    });
    const runPlain = await sessionFor('econ-specialty');
    withSpecialtyLot(runPlain);
    const plain = await invokeTool(runPlain, 'settle_specialty_contract', {
      lotId: 'LOT-S1',
      contractId: 'SPEC-ECON-1',
      quantity: 50,
    });
    expect(absurd.code).toBe('OK');
    expect(plain.code).toBe('OK');
    const absurdData = absurd.data as Record<string, unknown>;
    const plainData = plain.data as Record<string, unknown>;
    expect(absurdData['ignoredArgs']).toEqual(['priceCentsPerUnit']);
    expect(plainData['ignoredArgs']).toEqual([]);
    const { ignoredArgs: _a, ...absurdRest } = absurdData;
    const { ignoredArgs: _p, ...plainRest } = plainData;
    expect(absurdRest).toEqual(plainRest);
    expect(
      runAbsurd.run.state.inventory.some((lot) => lot.id === 'LOT-S1'),
    ).toBe(false);
  }, 120_000);
});

/** BM-8e: livestock sale/cull use the engine cull value and sync cash.
 *
 * Proceeds post to the ledger, so the comparison reads ledger cash (the
 * finance.cashCents field must mirror it — a second, quieter bug fixed here).
 */
// @lat: [[unit-tools#Tool unit tests#livestock sale and cull use the engine cull value]]
describe('livestock sale and cull use the engine cull value', () => {
  async function sellLedgerDelta(
    seed: string,
    action: 'sell' | 'cull',
    priceArgs: Record<string, unknown>,
  ): Promise<{ delta: number; synced: boolean }> {
    const session = await sessionFor(seed);
    const herd = session.run.state.livestock[0];
    if (herd === undefined) throw new TypeError('starter herd missing');
    const cashBefore = accountBalanceCents(session.run.state.ledger, 'cash');
    const result =
      action === 'sell'
        ? await invokeTool(session, 'manage_livestock', {
            action: 'sell',
            herdId: herd.id,
            head: 1,
            ...priceArgs,
          })
        : await invokeTool(session, 'cull_livestock', {
            herdId: herd.id,
            headCount: 1,
            ...priceArgs,
          });
    expect(result.code).toBe('OK');
    const ledgerCash = accountBalanceCents(session.run.state.ledger, 'cash');
    return {
      delta: ledgerCash - cashBefore,
      synced: session.run.state.finance.cashCents === ledgerCash,
    };
  }

  test('absurd sale price pays identically to no price, cash synced', async () => {
    const absurd = await sellLedgerDelta('econ-sale', 'sell', {
      priceCentsPerHead: 1_000_000_000,
    });
    const plain = await sellLedgerDelta('econ-sale', 'sell', {});
    expect(absurd.delta).toBe(plain.delta);
    expect(absurd.delta).toBeGreaterThan(0);
    expect(absurd.delta).toBeLessThan(1_000_000_000);
    expect(absurd.synced).toBe(true);
    expect(plain.synced).toBe(true);
  }, 120_000);

  test('absurd cull price pays identically to no price', async () => {
    const absurd = await sellLedgerDelta('econ-cull', 'cull', {
      priceCentsPerHead: 1_000_000_000,
    });
    const plain = await sellLedgerDelta('econ-cull', 'cull', {});
    expect(absurd.delta).toBe(plain.delta);
    expect(absurd.delta).toBeLessThan(1_000_000_000);
  }, 120_000);
});

/** EH-5: a rejected planting must not leak violation records. */
// @lat: [[unit-tools#Tool unit tests#rejected plantings leave no diagnostic residue]]
describe('rejected plantings leave no diagnostic residue', () => {
  test('CRP violation plus later validation failure keeps state hash', async () => {
    const session = await sessionFor('econ-planting');
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        programsState: {
          applications: [`crp:${field.parcelId}`],
          funds: {},
        },
      },
    };
    const hashBefore = stateHash(session.run.state);
    const result = await invokeTool(session, 'plant_field', {
      fieldId: field.id,
      cropId: 'corn',
      acres: field.acres + 1,
    });
    expect(result.code).not.toBe('OK');
    expect(stateHash(session.run.state)).toBe(hashBefore);
  }, 120_000);
});

/** EH-1: zone commit failures are loud, never silent skips. */
// @lat: [[unit-tools#Tool unit tests#zone commit failures throw with order and zone context]]
describe('zone commit failures throw with order and zone context', () => {
  test('acres mismatch throws instead of silently skipping', async () => {
    const run = await createRun({ seed: 'econ-zone' });
    const state = buildStartingState(run.catalog, {
      rulesetId: 'realism_v1',
    });
    const field = state.fields[0];
    if (field === undefined || field.zones === undefined) {
      throw new TypeError('realism zones missing');
    }
    const zone = field.zones[0];
    if (zone === undefined) throw new TypeError('zone missing');
    const order = createWorkOrder({
      id: 'WO-ZONE-1',
      operation: 'plant',
      fieldId: field.id,
      acres: zone.acres + 5,
      zones: [{ id: zone.id, acres: zone.acres + 5 }],
      plan: {
        passes: 1,
        distanceKm: 1,
        fieldEfficiency: 0.8,
        areaRateHaH: 1,
        areaRateAcH: 1,
        timeHours: 1,
      },
      createdTick: 0,
      effectData: { kind: 'plant_crop', cropId: 'corn' } as never,
    });
    expect(() =>
      applyZoneDECommit(state, order, zone.id, state.clock, run.catalog.crops),
    ).toThrow(/WO-ZONE-1/);
  }, 120_000);
});

/** Market sanity: the fixture market actually prices corn. */
// @lat: [[unit-tools#Tool unit tests#market fixture sanity]]
describe('market fixture sanity', () => {
  test('fresh runs price corn above zero', async () => {
    const run = await createRun({ seed: 'econ-market' });
    const market = run.state.market;
    if (market === undefined) throw new TypeError('market missing');
    expect(marketPrice(market, 'corn')).toBeGreaterThan(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(applyZoneDECommit).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(marketPrice).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
