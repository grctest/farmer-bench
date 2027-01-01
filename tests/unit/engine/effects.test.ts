/** Effects. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyEffects,
  canonicalEffects,
  type Effect,
  hashEffects,
} from '../../../src/farmbench/engine/effects.ts';
import { stateHash } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#effects]]
describe('effects', () => {
  test('posts to the ledger and keeps finance cash in sync', () => {
    const state = buildStartingState(catalog);
    const next = applyEffects(state, [
      {
        type: 'post',
        memo: 'Sell corn',
        entries: [
          { accountId: 'cash', direction: 'debit', amountCents: 500_000 },
          {
            accountId: 'crop_sales',
            direction: 'credit',
            amountCents: 500_000,
          },
        ],
      },
    ]);
    expect(next.finance.cashCents).toBe(10_500_000);
    expect(accountBalanceCents(next.ledger, 'crop_sales')).toBe(500_000);
    assertStateInvariants(next);
  });

  test('sets and deltas typed scalars with bounds', () => {
    const state = buildStartingState(catalog);
    const next = applyEffects(state, [
      {
        type: 'delta',
        target: {
          kind: 'machine',
          machineId: 'utility_tractor_75',
          field: 'engineHours',
        },
        amount: 12,
      },
      {
        type: 'set',
        target: {
          kind: 'inventory',
          lotId: 'L-001',
          field: 'quantity',
        },
        value: 900,
      },
      {
        type: 'delta',
        target: { kind: 'herd', herdId: 'H-001', field: 'head' },
        amount: -10,
      },
    ]);
    expect(next.machinery.machines[0]?.engineHours).toBe(3_212);
    expect(next.inventory[0]?.quantity).toBe(900);
    expect(next.livestock[0]?.head).toBe(50);

    expect(() =>
      applyEffects(state, [
        {
          type: 'set',
          target: {
            kind: 'machine',
            machineId: 'utility_tractor_75',
            field: 'condition',
          },
          value: 101,
        },
      ]),
    ).toThrow(/condition/);
  });

  test('creates, removes, emits, and schedules', () => {
    const state = buildStartingState(catalog);
    const next = applyEffects(state, [
      {
        type: 'create_inventory_lot',
        lot: {
          id: 'L-005',
          productId: 'fertilizer-n',
          quantity: 1_000,
          unit: 'kg',
          valueCents: 50_000,
        },
      },
      { type: 'remove_inventory_lot', lotId: 'L-004' },
      { type: 'emit', code: 'INFO', message: 'Seed delivered' },
      {
        type: 'schedule',
        id: 'SCH-001',
        dueDay: 15,
        kind: 'delivery',
        amountCents: 50_000,
      },
    ]);
    expect(next.inventory.map((lot) => lot.id)).toEqual([
      'L-001',
      'L-002',
      'L-003',
      'L-005',
    ]);
    expect(next.notices).toHaveLength(1);
    expect(next.notices[0]?.id).toBe('NOTICE-INFO-0-1');
    expect(next.scheduled[0]?.dueDay).toBe(15);
    expect(() =>
      applyEffects(state, [
        {
          type: 'schedule',
          id: 'SCH-002',
          dueDay: 0,
          kind: 'delivery',
          amountCents: null,
        },
      ]),
    ).toThrow(/past/);
  });

  test('canonical effect encoding is insertion-order independent', () => {
    const left: Effect[] = [
      { type: 'emit', code: 'A', message: 'one' },
      { type: 'emit', code: 'B', message: 'two' },
    ];
    const right: Effect[] = [
      { type: 'emit', message: 'one', code: 'A' },
      { type: 'emit', message: 'two', code: 'B' },
    ];
    expect(canonicalEffects(left)).toBe(canonicalEffects(right));
    expect(hashEffects(left)).toBe(hashEffects(right));
  });

  test('fuzz: accepted effect streams satisfy invariants and never mutate input', () => {
    const effectArbitrary: fc.Arbitrary<Effect> = fc.oneof(
      fc.record({
        type: fc.constant('post' as const),
        memo: fc.string({ maxLength: 12 }),
        entries: fc
          .constant([
            { accountId: 'cash', direction: 'debit' as const },
            { accountId: 'crop_sales', direction: 'credit' as const },
          ])
          .chain((entries) =>
            fc
              .integer({ min: 0, max: 1_000 })
              .map((amountCents) =>
                entries.map((entry) => ({ ...entry, amountCents })),
              ),
          ),
      }),
      fc.record({
        type: fc.constant('delta' as const),
        target: fc.constant({
          kind: 'machine' as const,
          machineId: 'utility_tractor_75',
          field: 'condition' as const,
        }),
        amount: fc.integer({ min: -200, max: 200 }),
      }),
      fc.record({
        type: fc.constant('delta' as const),
        target: fc.constant({
          kind: 'inventory' as const,
          lotId: 'L-001',
          field: 'quantity' as const,
        }),
        amount: fc.integer({ min: -2_000, max: 2_000 }),
      }),
      fc.record({
        type: fc.constant('set' as const),
        target: fc.constant({
          kind: 'herd' as const,
          herdId: 'H-001',
          field: 'head' as const,
        }),
        value: fc.integer({ min: -10, max: 200 }),
      }),
      fc.record({
        type: fc.constant('emit' as const),
        code: fc.string({ maxLength: 8 }),
        message: fc.string({ maxLength: 16 }),
      }),
      fc.record({
        type: fc.constant('schedule' as const),
        id: fc.string({ minLength: 1, maxLength: 8 }),
        dueDay: fc.integer({ min: 0, max: 365 }),
        kind: fc.string({ maxLength: 8 }),
        amountCents: fc.option(fc.integer({ min: 0, max: 1_000 }), {
          nil: null,
        }),
      }),
    );

    fc.assert(
      fc.property(fc.array(effectArbitrary, { maxLength: 10 }), (effects) => {
        const state = buildStartingState(catalog);
        const before = stateHash(state);
        try {
          const next = applyEffects(state, effects);
          assertStateInvariants(next);
        } catch (error) {
          expect(error).toBeInstanceOf(TypeError);
        }
        expect(stateHash(state)).toBe(before);
      }),
      { numRuns: 100 },
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(applyEffects).not.toBeAny();
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(canonicalEffects).not.toBeAny();
expectTypeOf(hashEffects).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
