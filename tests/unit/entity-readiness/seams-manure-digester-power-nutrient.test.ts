/**
 * Entity-readiness regressions for the manure->digester->power->nutrient seam
 * (prompt_results/entity-readiness/seams/manure-digester-power-nutrient).
 *
 * F1: retire + rebuild in one crop year must not settle a second biogas payment
 *     or mint duplicate digestate lot ids.
 * F2: digestate credits N, P and K at a field-size-independent kg/ha rate.
 * F4: settlement publishes net cash matching the actual cash movement.
 * F6: the retirement lien refusal names the shared guard's enabling tool.
 * F7: settlement refuses and posts nothing when cash cannot cover digestate cost.
 * F8: the published one-season NAV delta matches the real build->settle->apply
 *     NAV movement.
 */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  DIGESTATE_PRODUCT_ID,
  digesterNavDeltaCents,
  digesterOneSeasonNavDeltaCents,
} from '../../../src/farmbench/engine/diversified-enterprises.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { attachRealismZonesForAcquiredField } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const seed = 'seam-manure-digester-power-nutrient';
const baseRun = await createRun({ seed });

function sessionAt(yearIndex: number, day: number) {
  return createSession({
    ...baseRun,
    state: {
      ...baseRun.state,
      clock: clockAtTick((yearIndex * 365 + (day - 1)) * 4),
    },
  });
}

async function qualifyingSession(yearIndex: number, day: number) {
  const session = sessionAt(yearIndex, day);
  const bought = await invokeTool(session, 'buy_livestock', {
    species: 'sheep',
    head: 40,
  });
  if (bought.code !== 'OK') {
    throw new Error(`sheep purchase failed: ${bought.code}`);
  }
  session.run.state = {
    ...session.run.state,
    livestock: session.run.state.livestock.map((herd) => ({
      ...herd,
      manureKg: 100_000,
    })),
  };
  return session;
}

function moveTo(
  session: Awaited<ReturnType<typeof qualifyingSession>>,
  year: number,
  day: number,
) {
  session.run.state = {
    ...session.run.state,
    clock: clockAtTick((year * 365 + (day - 1)) * 4),
  };
}

/** Lowers cash through the ledger so the cash invariant still holds. */
function drainCash(
  session: Awaited<ReturnType<typeof qualifyingSession>>,
  targetCashCents: number,
) {
  const state = session.run.state;
  const reductionCents = state.finance.cashCents - targetCashCents;
  if (reductionCents <= 0) return;
  const ledger = postLedgerEntry(state.ledger, state.clock, 'Test cash drain', [
    {
      accountId: 'utilities',
      direction: 'debit',
      amountCents: reductionCents,
    },
    { accountId: 'cash', direction: 'credit', amountCents: reductionCents },
  ]);
  session.run.state = {
    ...state,
    ledger,
    finance: { ...state.finance, cashCents: targetCashCents },
  };
}

describe('manure digester power nutrient seam', () => {
  test('F1: retire + rebuild in one crop year cannot settle twice', async () => {
    const session = await qualifyingSession(1, 1);
    expect((await invokeTool(session, 'build_digester', {})).code).toBe('OK');
    const firstDigesterId =
      session.run.state.extendedSystems?.diversified?.digesters?.[0]?.id;
    expect(firstDigesterId).toBeDefined();

    moveTo(session, 1, 365);
    expect((await invokeTool(session, 'settle_biogas_revenue', {})).code).toBe(
      'OK',
    );
    const lotsAfterFirst = session.run.state.inventory.filter(
      (lot) => lot.productId === DIGESTATE_PRODUCT_ID,
    );
    expect(lotsAfterFirst).toHaveLength(1);
    const firstLotId = lotsAfterFirst[0].id;
    expect(firstLotId).toBe(`DIGESTATE-${firstDigesterId}-1`);

    expect(
      (
        await invokeTool(session, 'retire_enterprise', {
          target: 'digester',
        })
      ).code,
    ).toBe('OK');
    expect((await invokeTool(session, 'build_digester', {})).code).toBe('OK');
    const rebuiltId =
      session.run.state.extendedSystems?.diversified?.digesters?.[0]?.id;
    expect(rebuiltId).not.toBe(firstDigesterId);

    const cashBeforeSecond = session.run.state.finance.cashCents;
    const second = await invokeTool(session, 'settle_biogas_revenue', {});
    expect(second.code).toBe('ALREADY_SETTLED');
    expect(session.run.state.finance.cashCents).toBe(cashBeforeSecond);
    expect(
      session.run.state.inventory.filter(
        (lot) => lot.productId === DIGESTATE_PRODUCT_ID,
      ),
    ).toHaveLength(0);
  });

  test('F1: the state invariant rejects duplicate inventory lot ids', async () => {
    const session = await qualifyingSession(1, 365);
    expect((await invokeTool(session, 'build_digester', {})).code).toBe('OK');
    expect((await invokeTool(session, 'settle_biogas_revenue', {})).code).toBe(
      'OK',
    );
    const state = session.run.state;
    const lot = state.inventory.find(
      (candidate) => candidate.productId === DIGESTATE_PRODUCT_ID,
    );
    if (lot === undefined) throw new Error('missing digestate lot');
    expect(() =>
      assertStateInvariants({ ...state, inventory: [...state.inventory, lot] }),
    ).toThrow(/duplicate inventory lot IDs/);
  });

  test('F2: digestate credits N, P and K at a field-size-independent rate', async () => {
    const session = await qualifyingSession(1, 365);
    expect((await invokeTool(session, 'build_digester', {})).code).toBe('OK');
    // Give the digester a large digestate lot and a second, larger field so the
    // per-acre rate is not capped by the lot.
    const baseField = session.run.state.fields[0];
    const extraField = attachRealismZonesForAcquiredField({
      ...baseField,
      id: 'F-002',
      acres: 200,
    });
    session.run.state = {
      ...session.run.state,
      fields: [...session.run.state.fields, extraField],
      inventory: [
        {
          id: 'DIGESTATE-TEST-1',
          productId: DIGESTATE_PRODUCT_ID,
          quantity: 1_000_000,
          unit: 'kg',
          valueCents: 2_000_000,
        },
      ],
    };
    const small = await invokeTool(session, 'apply_digestate', {
      fieldId: 'F-001',
    });
    expect(small.code).toBe('OK');
    const smallData = small.data as Record<string, number>;
    const big = await invokeTool(session, 'apply_digestate', {
      fieldId: 'F-002',
    });
    expect(big.code).toBe('OK');
    const bigData = big.data as Record<string, number>;

    expect(smallData['phosphorusKgHa']).toBeGreaterThan(0);
    expect(smallData['potassiumKgHa']).toBeGreaterThan(0);
    expect(smallData['nitrogenKgHa']).toBe(bigData['nitrogenKgHa']);
    expect(smallData['phosphorusKgHa']).toBe(bigData['phosphorusKgHa']);
    expect(smallData['potassiumKgHa']).toBe(bigData['potassiumKgHa']);

    const fieldAfter = session.run.state.fields.find(
      (field) => field.id === 'F-001',
    );
    const soilBefore = baseField.soil;
    expect(fieldAfter?.soil.phosphorusKgHa).toBe(
      soilBefore.phosphorusKgHa + smallData['phosphorusKgHa'],
    );
    expect(fieldAfter?.soil.potassiumKgHa).toBe(
      soilBefore.potassiumKgHa + smallData['potassiumKgHa'],
    );
  });

  test('F4: settlement publishes net cash equals the real cash move', async () => {
    const session = await qualifyingSession(1, 365);
    expect((await invokeTool(session, 'build_digester', {})).code).toBe('OK');
    const cashBefore = session.run.state.finance.cashCents;
    const settled = await invokeTool(session, 'settle_biogas_revenue', {
      amountCents: 1,
    });
    expect(settled.code).toBe('OK');
    const data = settled.data as Record<string, unknown>;
    const cashAfter = session.run.state.finance.cashCents;
    expect(data['netCashCents']).toBe(cashAfter - cashBefore);
    expect(data['netCashCents']).toBeLessThan(
      data['grossRevenueCents'] as number,
    );
    expect(data['ignoredArgs']).toEqual(['amountCents']);
  });

  test('F6: retirement lien refusal uses the shared guard enabling tool', async () => {
    const session = await qualifyingSession(1, 1);
    expect((await invokeTool(session, 'build_digester', {})).code).toBe('OK');
    const digesterId =
      session.run.state.extendedSystems?.diversified?.digesters?.[0]?.id;
    const baseApps = session.run.state.programsState?.applications ?? [];

    session.run.state = {
      ...session.run.state,
      programsState: {
        applications: [...baseApps, `collateral_pledge:${digesterId}`],
        funds: session.run.state.programsState?.funds ?? {},
      },
    };
    const beforePayoff = await invokeTool(session, 'retire_enterprise', {
      target: 'digester',
    });
    expect(beforePayoff.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect((beforePayoff.data as Record<string, unknown>)['enablingTool']).toBe(
      'pay_off_lien',
    );

    session.run.state = {
      ...session.run.state,
      programsState: {
        applications: [
          ...baseApps,
          `collateral_pledge:${digesterId}`,
          `lender_payoff:${digesterId}`,
        ],
        funds: session.run.state.programsState?.funds ?? {},
      },
    };
    const afterPayoff = await invokeTool(session, 'retire_enterprise', {
      target: 'digester',
    });
    expect(afterPayoff.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect((afterPayoff.data as Record<string, unknown>)['enablingTool']).toBe(
      'release_lien',
    );
  });

  test('F7: settlement refuses and posts nothing when cash is short', async () => {
    const session = await qualifyingSession(1, 365);
    expect((await invokeTool(session, 'build_digester', {})).code).toBe('OK');
    drainCash(session, 0);
    const postingsBefore = session.run.state.ledger.postings.length;
    const refused = await invokeTool(session, 'settle_biogas_revenue', {});
    expect(refused.code).toBe('INSUFFICIENT_CASH');
    expect(session.run.state.ledger.postings.length).toBe(postingsBefore);
    expect(
      session.run.state.inventory.filter(
        (lot) => lot.productId === DIGESTATE_PRODUCT_ID,
      ),
    ).toHaveLength(0);
  });

  test('F8: one-season NAV delta matches the real build->settle->apply move', async () => {
    const session = await qualifyingSession(1, 365);
    const head = session.run.state.livestock.reduce(
      (total, herd) => total + herd.head,
      0,
    );
    const navBefore = computeNav(session.run.state).total;
    expect((await invokeTool(session, 'build_digester', {})).code).toBe('OK');
    const navAfterBuild = computeNav(session.run.state).total;
    expect(navAfterBuild - navBefore).toBe(digesterNavDeltaCents());
    expect((await invokeTool(session, 'settle_biogas_revenue', {})).code).toBe(
      'OK',
    );
    expect(
      (
        await invokeTool(session, 'apply_digestate', {
          fieldId: 'F-001',
        })
      ).code,
    ).toBe('OK');
    const navAfter = computeNav(session.run.state).total;
    expect(navAfter - navBefore).toBe(digesterOneSeasonNavDeltaCents(head));
  });
});
