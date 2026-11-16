/** Upcoming-obligation wall: known payables only, never receivables. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

describe('get_upcoming_obligations', () => {
  test('aggregates payables and excludes receivables/prepaid deliveries', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      scheduled: [
        {
          id: 'C-1',
          dueDay: base.clock.day + 2,
          dueYearIndex: base.clock.yearIndex,
          kind: 'contractor_booking',
          amountCents: 1_200,
          productId: 'custom_hire',
          quantity: 1,
          unit: 'crew-days',
        },
        {
          id: 'G-1',
          dueDay: base.clock.day + 2,
          dueYearIndex: base.clock.yearIndex,
          kind: 'grant_payment',
          amountCents: 9_999,
          productId: 'eqip',
          quantity: 1,
          unit: 'acre',
        },
      ],
      finance: {
        ...base.finance,
        termLoans: [
          {
            id: 'T-1',
            balanceCents: 5_000,
            annualInterestBps: 800,
            dueYearIndex: base.clock.yearIndex,
            dueDay: base.clock.day + 5,
          },
        ],
        propertyTaxAccrualYearIndex: base.clock.yearIndex,
        propertyTaxAccruedCents: 7_500,
        propertyTaxInstallmentsPaid: 0,
      },
      labour: {
        ...(base.labour ?? { workers: [], wagesPayableCents: 0 }),
        wagesPayableCents: 2_500,
      },
    };
    const result = requireTool('get_upcoming_obligations').invoke(state, {
      horizonDays: 30,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      items: readonly { id: string; kind: string; amountCents: number }[];
      totalCents: number;
      overdueCents: number;
      horizonDays: number;
    };
    const ids = data.items.map((item) => item.id);
    expect(ids).toContain('C-1');
    expect(ids).toContain('term-loan-T-1');
    expect(ids).toContain('property-tax-1');
    expect(ids).toContain('payroll-now');
    expect(ids).not.toContain('G-1');
    expect(data.totalCents).toBe(
      data.items.reduce((sum, item) => sum + item.amountCents, 0),
    );
    expect(data.horizonDays).toBe(30);
  });

  test('rejects out-of-range horizons', () => {
    const base = buildStartingState(catalog);
    expect(
      requireTool('get_upcoming_obligations').invoke(base, { horizonDays: 0 })
        .code,
    ).toBe('VALIDATION_ERROR');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
