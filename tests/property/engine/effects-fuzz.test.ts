/** Effect stream fuzz harness. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyEffects,
  canonicalEffects,
  type Effect,
  type ScalarTarget,
} from '../../../src/farmbench/engine/effects.ts';
import { stateHash } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';

const catalog = await loadCatalogBundle();

const machineTarget: fc.Arbitrary<ScalarTarget> = fc.record({
  kind: fc.constant('machine' as const),
  machineId: fc.constantFrom(
    'utility_tractor_75',
    'row_crop_tractor_150',
    'planter_8row',
  ),
  field: fc.constantFrom(
    'condition' as const,
    'engineHours' as const,
    'resaleValueCents' as const,
  ),
});

const inventoryTarget: fc.Arbitrary<ScalarTarget> = fc.record({
  kind: fc.constant('inventory' as const),
  lotId: fc.constantFrom('L-001', 'L-002', 'L-003'),
  field: fc.constantFrom('quantity' as const, 'valueCents' as const),
});

const structureTarget: fc.Arbitrary<ScalarTarget> = fc.record({
  kind: fc.constant('structure' as const),
  structureId: fc.constantFrom('barn', 'machine_shed', 'fuel_tank'),
  field: fc.constantFrom('condition' as const, 'resaleValueCents' as const),
});

const herdTarget: fc.Arbitrary<ScalarTarget> = fc.record({
  kind: fc.constant('herd' as const),
  herdId: fc.constant('H-001'),
  field: fc.constantFrom('head' as const, 'valueCents' as const),
});

const financeTarget: fc.Arbitrary<ScalarTarget> = fc.record({
  kind: fc.constant('finance' as const),
  field: fc.constantFrom(
    'cashCents' as const,
    'debtCents' as const,
    'operatingLineCents' as const,
  ),
});

const target = fc.oneof(
  machineTarget,
  inventoryTarget,
  structureTarget,
  herdTarget,
  financeTarget,
);

const accountIds = fc.constantFrom(
  'cash',
  'crop_sales',
  'seed',
  'fertilizer',
  'receivables',
  'accounts_payable',
  'owner_equity',
);

const posting = fc
  .tuple(accountIds, accountIds, fc.integer({ min: 0, max: 200_000 }))
  .map(([debit, credit, amount]) => ({
    type: 'post' as const,
    memo: 'fuzz posting',
    entries:
      debit === credit
        ? [
            {
              accountId: 'cash',
              direction: 'debit' as const,
              amountCents: amount,
            },
            {
              accountId: 'seed',
              direction: 'credit' as const,
              amountCents: amount,
            },
          ]
        : [
            {
              accountId: debit,
              direction: 'debit' as const,
              amountCents: amount,
            },
            {
              accountId: credit,
              direction: 'credit' as const,
              amountCents: amount,
            },
          ],
  }));

const effect: fc.Arbitrary<Effect> = fc.oneof(
  posting,
  fc.record({
    type: fc.constant('set' as const),
    target,
    value: fc.integer({ min: -100, max: 50_000 }),
  }),
  fc.record({
    type: fc.constant('delta' as const),
    target,
    amount: fc.integer({ min: -50_000, max: 50_000 }),
  }),
  fc.record({
    type: fc.constant('create_inventory_lot' as const),
    lot: fc.record({
      id: fc.constantFrom('L-FUZZ-1', 'L-FUZZ-2'),
      productId: fc.constantFrom('diesel', 'corn', 'fertilizer-n'),
      quantity: fc.integer({ min: 0, max: 10_000 }),
      unit: fc.constantFrom('L', 'bu', 'kg'),
      valueCents: fc.integer({ min: 0, max: 100_000 }),
    }),
  }),
  fc.record({
    type: fc.constant('remove_inventory_lot' as const),
    lotId: fc.constantFrom('L-001', 'L-002', 'L-MISSING'),
  }),
  fc.record({
    type: fc.constant('emit' as const),
    code: fc.string({ maxLength: 10 }),
    message: fc.string({ maxLength: 24 }),
  }),
  fc.record({
    type: fc.constant('schedule' as const),
    id: fc.constantFrom('SCH-FUZZ-1', 'SCH-FUZZ-2'),
    dueDay: fc.integer({ min: 0, max: 365 }),
    kind: fc.string({ maxLength: 10 }),
    amountCents: fc.option(fc.integer({ min: 0, max: 100_000 }), { nil: null }),
  }),
);

// @lat: [[property-engine#Engine property tests#effect stream fuzz harness]]
describe('effect stream fuzz harness', () => {
  test('generated streams either apply cleanly or reject without mutating input', () => {
    fc.assert(
      fc.property(fc.array(effect, { maxLength: 12 }), (effects) => {
        const state = buildStartingState(catalog);
        const beforeHash = stateHash(state);
        const beforeEffects = canonicalEffects(effects);
        const effectsSnapshot = structuredClone(effects);
        try {
          const next = applyEffects(state, effects);
          assertStateInvariants(next);
        } catch (error) {
          expect(error instanceof Error).toBe(true);
        }
        expect(stateHash(state)).toBe(beforeHash);
        expect(canonicalEffects(effects)).toBe(beforeEffects);
        expect(effects).toEqual(effectsSnapshot);
      }),
      { numRuns: 120 },
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applyEffects).not.toBeAny();
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(canonicalEffects).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
