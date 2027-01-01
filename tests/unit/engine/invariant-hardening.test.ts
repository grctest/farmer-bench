/** Invariant hardening: domain tags, summary-tier work orders, duplicate ledger rows. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun, endPhase } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  assertStateInvariants,
  assertSummaryInvariants,
} from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

describe('invariant hub domain attribution', () => {
  test('a hub failure names the failing subsystem', () => {
    const state = { ...baseState(), schemaVersion: 2 } as unknown as FarmState;
    expect(() => assertStateInvariants(state)).toThrow(
      /^\[schema\] state schemaVersion must be 1$/,
    );
  });

  test('a clock failure names the clock subsystem', () => {
    const state = {
      ...baseState(),
      clock: { ...baseState().clock, ticks: -1 },
    } as unknown as FarmState;
    expect(() => assertStateInvariants(state)).toThrow(
      /^\[clock\] state clock is invalid$/,
    );
  });
});

describe('summary tier work-order validation', () => {
  test('an invalid work-order operation fails the every-tick tier', () => {
    const state = {
      ...baseState(),
      workOrders: [
        {
          id: 'WO-BAD',
          status: 'queued',
          operation: 'nonsense',
          progressPct: 0,
        },
      ],
    } as unknown as FarmState;
    expect(() => assertSummaryInvariants(state)).toThrow(
      /work order WO-BAD has an invalid operation/,
    );
    expect(() =>
      runTick(state, [], {}, undefined, {
        allowPartialSystems: true,
        validate: false,
      }),
    ).toThrow(/work order WO-BAD has an invalid operation/);
  });

  test('a valid work-order vocabulary passes the summary tier', () => {
    const state = {
      ...baseState(),
      workOrders: [
        { id: 'WO-OK', status: 'queued', operation: 'till', progressPct: 0 },
      ],
    } as unknown as FarmState;
    expect(() => assertSummaryInvariants(state)).not.toThrow();
  });

  test('endPhase rejects an invalid work-order operation on the first day tick', async () => {
    const run = await createRun({ seed: 'every-tick-work-order' });
    const system = {
      name: 'climate' as const,
      run: (state: FarmState) => ({
        ...state,
        workOrders: [
          {
            id: 'WO-BAD',
            status: 'queued',
            operation: 'nonsense',
            progressPct: 0,
          },
        ],
      }),
    };
    expect(() => endPhase(run, [system as never], ['climate'])).toThrow(
      /invalid operation/,
    );
  });
});

describe('duplicate ledger account rows', () => {
  test('a cloned zero-value account row is rejected', () => {
    const ledger = baseState().ledger;
    const zero = ledger.accounts.find(
      (account) => account.debitsCents === 0 && account.creditsCents === 0,
    );
    if (zero === undefined) throw new Error('ledger has no untouched account');
    expect(() =>
      assertLedgerBalanced({
        ...ledger,
        accounts: [...ledger.accounts, { ...zero }],
      }),
    ).toThrow(/duplicate ledger account row/);
  });
});

describe('domain prerequisite gate', () => {
  test('a livestock tool rejects when no herd activates the domain', async () => {
    const run = await createRun({ seed: 'domain-gate' });
    const session = createSession({
      ...run,
      state: { ...run.state, livestock: [] },
    });
    const result = await invokeTool(session, 'get_herd_health_status', {});
    expect(result.ok).toBe(false);
    expect(result.data).toMatchObject({ prerequisite: 'livestock' });
  });
});

expectTypeOf(createRun).not.toBeAny();
expectTypeOf(assertStateInvariants).not.toBeAny();
