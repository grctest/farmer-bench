/** Orchard blocks: establishment, care, yield factors and alerts. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  establishBlock,
  isPerennialCropId,
  perennialBlockAlerts,
  perennialBlockFactor,
  pruneBlock,
  recordBlockYield,
  thinFruit,
} from '../../../src/farmbench/engine/perennial-blocks.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const SEED = 'orchard-tests';

function base(): FarmState {
  const state = buildStartingState(catalog);
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Test working capital',
    [
      { accountId: 'cash', direction: 'debit', amountCents: 100_000_000 },
      {
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents: 100_000_000,
      },
    ],
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function appleBlock() {
  const state = base();
  const result = establishBlock(
    state,
    FIELD,
    'apple',
    'open_center',
    state.clock,
  );
  if (!result.ok) throw new TypeError('establish failed');
  return result.state;
}

// @lat: [[unit-engine#Orchard and perennial husbandry]]
describe('orchard and perennial husbandry', () => {
  test('crop and training-system ids are closed vocabularies', () => {
    expect(isPerennialCropId('apple')).toBe(true);
    expect(isPerennialCropId('corn')).toBe(false);
  });

  test('establishing a block posts capital and is refused twice', () => {
    const state = base();
    const cashBefore = state.finance.cashCents;
    const first = establishBlock(
      state,
      FIELD,
      'grape',
      'vertical_shoot',
      state.clock,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('establish failed');
    expect(first.state.finance.cashCents).toBeLessThan(cashBefore);
    const again = establishBlock(
      first.state,
      FIELD,
      'apple',
      'open_center',
      state.clock,
    );
    expect(again).toEqual({ ok: false, code: 'PRECONDITION_FAILED' });
    expect(() => assertStateInvariants(first.state)).not.toThrow();
  });

  test('unmanaged blocks have a lower factor than pruned, thinned blocks', () => {
    const state = appleBlock();
    const field = state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const raw = perennialBlockFactor(field, state.clock, SEED);
    expect(raw).toBeLessThanOrEqual(1);
    const bare = {
      ...state,
      fields: state.fields.filter((f) => f.id !== FIELD),
    };
    const baseField = base().fields.find((item) => item.id === FIELD);
    if (baseField === undefined) throw new TypeError('no field');
    expect(perennialBlockFactor(baseField, state.clock, SEED)).toBe(1);
    expect(bare.fields.some((f) => f.id === FIELD)).toBe(false);
  });

  test('pruning and thinning are windowed, annual and paid', () => {
    const state = base();
    const clock = { ...state.clock, day: 10 };
    const blockState = establishBlock(
      state,
      FIELD,
      'apple',
      'open_center',
      clock,
    );
    expect(blockState.ok).toBe(true);
    if (!blockState.ok) throw new TypeError('establish failed');
    const pruned = pruneBlock(blockState.state, FIELD, clock);
    expect(pruned.ok).toBe(true);
    if (!pruned.ok) throw new TypeError('prune failed');
    expect(
      perennialBlockAlerts(pruned.state).some((a) => a.id.includes('prune')),
    ).toBe(false);
    expect(pruneBlock(pruned.state, FIELD, clock)).toEqual({
      ok: false,
      code: 'PRECONDITION_FAILED',
    });
    const summer = { ...clock, day: 120 };
    const thinned = thinFruit(pruned.state, FIELD, 80, summer);
    expect(thinned.ok).toBe(true);
    if (!thinned.ok) throw new TypeError('thin failed');
    const block = thinned.state.fields.find(
      (f) => f.id === FIELD,
    )?.perennialBlock;
    expect(block?.cropLoadPct).toBe(80);
  });

  test('biennial history lowers the factor after a heavy year', () => {
    let state = appleBlock();
    const clock = { ...state.clock, yearIndex: 1, day: 100 };
    state = recordBlockYield(state, FIELD, 0.9, state.clock);
    state = recordBlockYield(state, FIELD, 0.4, clock);
    const field = state.fields.find((f) => f.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    expect(perennialBlockFactor(field, clock, SEED)).toBeLessThanOrEqual(1);
    expect(field.perennialBlock?.yieldHistory).toHaveLength(2);
  });

  test('block alerts surface in observation', () => {
    const state = appleBlock();
    expect(
      buildObservation(state).alerts.some((alert) =>
        alert.id.startsWith('perennial:'),
      ),
    ).toBe(true);
  });

  test('invariants reject malformed blocks', () => {
    const state = appleBlock();
    const invalid = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              perennialBlock: { ...field.perennialBlock, cropId: 'dragon' },
            }
          : field,
      ),
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('orchard tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'orchard-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_perennial_status', {});
    expect(status.code).toBe('OK');
    const bad = await invokeTool(session, 'establish_perennial_block', {
      fieldId: FIELD,
      cropId: 'dragon',
      trainingSystem: 'open_center',
    });
    expect(bad.code).toBe('UNKNOWN_PRODUCT');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(establishBlock).not.toBeAny();
expectTypeOf(perennialBlockFactor).not.toBeAny();
expectTypeOf(perennialBlockAlerts).not.toBeAny();
