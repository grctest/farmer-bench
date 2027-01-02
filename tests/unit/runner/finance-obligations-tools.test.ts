/** Upcoming-obligation wall: known payables only, never receivables. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  COOP_CALL_PAYABLE_CENTS_PREFIX,
  COOP_CALL_PAYABLE_PREFIX,
  COOP_CAPITAL_CALL_KIND,
} from '../../../src/farmbench/engine/coop-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-runner#Runner unit tests#finance-obligations-tools]]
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

  test('lists a defaulted co-op call recoverable balance from persisted records', () => {
    const base = buildStartingState(catalog);
    const callId = 'COOPCALL-LATE-0';
    const recoverableCents = 4_500;
    const payableCents = 3_500;
    const state = {
      ...base,
      programsState: {
        applications: [`${COOP_CALL_PAYABLE_PREFIX}${callId}`],
        funds: {
          [`${COOP_CALL_PAYABLE_CENTS_PREFIX}${callId}`]: payableCents,
          coop_call_default_cents: recoverableCents,
        },
      },
    };
    const result = requireTool('get_upcoming_obligations').invoke(state, {
      horizonDays: 30,
    });
    expect(result.code).toBe('OK');
    const items = (
      result.data as {
        items: readonly {
          id: string;
          kind: string;
          amountCents: number;
          overdue?: boolean;
          enablingTool?: string;
        }[];
      }
    ).items;
    const payable = items.find(
      (item) => item.id === `coop-call-payable-${callId}`,
    );
    expect(payable?.kind).toBe(COOP_CAPITAL_CALL_KIND);
    // The wall publishes the balance pay_coop_call demands in cash, not the
    // accounts-payable remainder which the ledger item already shows.
    expect(payable?.amountCents).toBe(recoverableCents);
    expect(payable?.enablingTool).toBe('pay_coop_call');
    expect(payable?.overdue).toBe(true);
    const exposure = (
      result.data as {
        coopDefaultExposure?: {
          recoverableCents: number;
          payableCents: number;
          debtCents: number;
        };
      }
    ).coopDefaultExposure;
    expect(exposure?.recoverableCents).toBe(recoverableCents);
    expect(exposure?.payableCents).toBe(payableCents);
    expect(exposure?.debtCents).toBe(recoverableCents + payableCents);
  });

  test('rejects out-of-range horizons', () => {
    const base = buildStartingState(catalog);
    expect(
      requireTool('get_upcoming_obligations').invoke(base, { horizonDays: 0 })
        .code,
    ).toBe('VALIDATION_ERROR');
  });
});

describe('project_cash_flow', () => {
  test('projects the payable wall against cash on hand', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      scheduled: [
        {
          id: 'C-PROJECT',
          dueDay: base.clock.day + 2,
          dueYearIndex: base.clock.yearIndex,
          kind: 'contractor_booking',
          amountCents:
            base.finance.cashCents + base.finance.operatingLineCents + 500,
          productId: 'custom_hire',
          quantity: 1,
          unit: 'crew-days',
        },
      ],
    };
    const result = requireTool('project_cash_flow').invoke(state, {
      horizonDays: 30,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      readonly critical: boolean;
      readonly shortfallCents: number;
      readonly projectedBalanceCents: number;
      readonly obligations: { readonly totalCents: number };
      readonly ledgerCashFlow: { readonly postingCount: number };
    };
    expect(data.critical).toBe(true);
    expect(data.projectedBalanceCents).toBe(
      base.finance.cashCents - data.obligations.totalCents,
    );
    expect(data.shortfallCents).toBe(
      data.obligations.totalCents - base.finance.cashCents,
    );
    expect(data.ledgerCashFlow.postingCount).toBeGreaterThanOrEqual(0);
  });

  test('emits a high-severity cash-flow alert when payables exceed cash', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      scheduled: [
        {
          id: 'C-ALERT',
          dueDay: base.clock.day + 1,
          dueYearIndex: base.clock.yearIndex,
          kind: 'contractor_booking',
          amountCents:
            base.finance.cashCents + base.finance.operatingLineCents + 100,
          productId: 'custom_hire',
          quantity: 1,
          unit: 'crew-days',
        },
      ],
    };
    const observation = buildObservation(state);
    expect(observation.cashFlow?.critical).toBe(true);
    expect(
      observation.alerts.some(
        (alert) =>
          alert.kind === 'finance' && alert.id === 'cash_flow:payable_wall',
      ),
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
