import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { FinanceDesk } from '../src/components/game/finance-desk.tsx';
import {
  CARRYOVER_DELTA_NOTE,
  type CarryoverRow,
  carryoverDelta,
  carryoverGroups,
  carryoverRows,
  MAX_CARRYOVER_ROWS,
} from '../src/game/carryover-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#carryover-plan]]
const populated = {
  yearIndex: 1,
  day: 15,
  orders: [
    {
      id: 'WO-1',
      status: 'paused',
      pausedDays: 3,
      machineHoldRemainingDays: 2,
      overdueDays: 4,
      overdueBumps: 1,
      bumpCap: 3,
      autoCancelDays: 10,
      windowOpen: true,
    },
  ],
  lifecycleAges: [
    {
      kind: 'loan',
      status: 'active',
      sinceYearIndex: 0,
      sinceDay: 200,
      ageDays: 180,
    },
  ],
};

describe('carryoverRows', () => {
  test('flattens the bounded carryover record into labelled typed rows', () => {
    const rows = carryoverRows(populated);
    expect(rows).toHaveLength(14);
    expect(rows[0]).toEqual({
      label: 'Year index',
      value: 1,
      kind: 'count',
    });
    expect(rows[1]).toEqual({ label: 'Day', value: 15, kind: 'count' });
    expect(rows.find((row) => row.label.endsWith('Paused days'))).toEqual({
      label: 'Orders · WO-1 · Paused days',
      value: 3,
      kind: 'count',
    });
    expect(rows.find((row) => row.label.endsWith('Status'))).toEqual({
      label: 'Orders · WO-1 · Status',
      value: 'paused',
      kind: 'state',
    });
    expect(rows.find((row) => row.label.endsWith('Window open'))).toEqual({
      label: 'Orders · WO-1 · Window open',
      value: 'yes',
      kind: 'state',
    });
    expect(rows.find((row) => row.label.endsWith('Age days'))).toEqual({
      label: 'Lifecycle ages · loan · Age days',
      value: 180,
      kind: 'count',
    });
  });

  test('classifies money keys separately from counts', () => {
    expect(carryoverRows({ cashCents: 12_345 })).toEqual([
      { label: 'Cash cents', value: 12_345, kind: 'money' },
    ]);
  });

  test('returns no rows for empty or undefined records', () => {
    expect(carryoverRows(undefined)).toEqual([]);
    expect(carryoverRows(null)).toEqual([]);
    expect(carryoverRows({})).toEqual([]);
    expect(carryoverRows({ orders: [] })).toEqual([]);
    expect(carryoverRows({ orders: [{ id: 'WO-2' }] })).toEqual([]);
  });

  test('omits missing and non-finite values', () => {
    expect(
      carryoverRows({
        yearIndex: Number.NaN,
        note: '',
        day: undefined,
        windowOpen: null,
      }),
    ).toEqual([]);
  });

  test('is bounded to 40 rows', () => {
    const orders = Array.from({ length: 10 }, (_, index) => ({
      id: `WO-${index}`,
      pausedDays: index,
      overdueDays: index,
      overdueBumps: index,
      bumpCap: 3,
      autoCancelDays: 10,
      windowOpen: false,
    }));
    const rows = carryoverRows({ orders });
    expect(rows).toHaveLength(MAX_CARRYOVER_ROWS);
    expect(MAX_CARRYOVER_ROWS).toBe(40);
  });
});

describe('carryoverDelta', () => {
  test('reports closing, opening and delta when both sides are known', () => {
    const report = carryoverDelta(
      { cashCents: 100_000, debtCents: 50_000, navCents: 400_000 },
      { cashCents: 120_000, debtCents: 40_000, navCents: 420_000 },
    );
    expect(report.lines).toEqual([
      {
        label: 'Cash',
        closingCents: 100_000,
        openingCents: 120_000,
        deltaCents: 20_000,
      },
      {
        label: 'Debt',
        closingCents: 50_000,
        openingCents: 40_000,
        deltaCents: -10_000,
      },
      {
        label: 'NAV',
        closingCents: 400_000,
        openingCents: 420_000,
        deltaCents: 20_000,
      },
    ]);
    expect(report.note).toBe(CARRYOVER_DELTA_NOTE);
    expect(report.note).toContain('carryover rows');
    expect(report.note).toContain('not a UI guess');
  });

  test('omits a line when one side is missing', () => {
    const report = carryoverDelta(
      { cashCents: 100_000, debtCents: 50_000 },
      { cashCents: 120_000, navCents: 420_000 },
    );
    expect(report.lines).toEqual([
      {
        label: 'Cash',
        closingCents: 100_000,
        openingCents: 120_000,
        deltaCents: 20_000,
      },
    ]);
    expect(report.note).toBe(CARRYOVER_DELTA_NOTE);
  });

  test('keeps the note and no lines for empty or non-finite sides', () => {
    expect(carryoverDelta({}, {}).lines).toEqual([]);
    expect(
      carryoverDelta({ cashCents: Number.POSITIVE_INFINITY }, { cashCents: 1 })
        .lines,
    ).toEqual([]);
  });
});

describe('carryoverGroups', () => {
  test('groups by kind in money, count, state, other order', () => {
    const rows: CarryoverRow[] = [
      { label: 'Note', value: 'hello', kind: 'other' },
      { label: 'Status', value: 'paused', kind: 'state' },
      { label: 'Paused days', value: 3, kind: 'count' },
      { label: 'Cash', value: 100, kind: 'money' },
      { label: 'Day', value: 5, kind: 'count' },
    ];
    const groups = carryoverGroups(rows);
    expect(groups.map((group) => group.kind)).toEqual([
      'money',
      'count',
      'state',
      'other',
    ]);
    expect(groups[1]?.rows.map((row) => row.label)).toEqual([
      'Paused days',
      'Day',
    ]);
    expect(carryoverGroups([])).toEqual([]);
  });
});

function financeContext(desks: Record<string, unknown>): TurnContext {
  return {
    turnId: 'turn-carryover',
    session: { day: 15, yearIndex: 1, phase: 'planning' },
    observation: undefined,
    weather: { today: {}, days: [] },
    alerts: [],
    deadlines: [],
    fields: [],
    herds: [],
    workOrders: [],
    machines: [],
    workers: [],
    housings: [],
    inventory: [],
    crops: [],
    products: [],
    records: [],
    marketPrices: [],
    finance: {
      cashCents: 120_000,
      debtCents: 50_000,
      operatingLineCents: 200_000,
      navCents: 400_000,
    },
    desks,
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
  } as unknown as TurnContext;
}

function renderDesk(context: TurnContext): string {
  return renderToStaticMarkup(
    createElement(FinanceDesk, {
      context,
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    }),
  );
}

describe('finance desk year boundary', () => {
  test('explains the empty state before the first boundary', () => {
    const markup = renderDesk(financeContext({}));
    expect(markup).toContain('Year boundary');
    expect(markup).toContain(
      'No carryover is reported yet. Carryover is the year-over-year delta published at the first crop-year boundary (day 366); paused or overdue orders belong under Obligations, not here.',
    );
  });

  test('shows grouped carryover rows and opening deltas', () => {
    const markup = renderDesk(
      financeContext({
        carryover: populated,
        finance: { cashCents: 100_000, debtCents: 50_000, navCents: 400_000 },
      }),
    );
    expect(markup).toContain('Year boundary');
    expect(markup).toContain('Carryover count');
    expect(markup).toContain('Orders · WO-1 · Paused days');
    expect(markup).toContain('Opening change');
    expect(markup).toContain('$1,000.00');
    expect(markup).toContain('$1,200.00');
    expect(markup).toContain('+$200.00');
    expect(markup).toContain('Deltas are opening minus closing');
  });
});
