import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  cashStripRows,
  FarmDesk,
  freshnessState,
  needsYouRows,
} from '../src/components/game/farm-desk.tsx';
import {
  pausedOrderRows,
  queueRows,
  WorkOrdersDesk,
  workOrderStatusGroups,
} from '../src/components/game/work-orders-desk.tsx';

function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    session: { day: 12, phase: 'morning' },
    finance: { cashCents: 100_000, debtCents: 0 },
    alerts: [],
    deadlines: [],
    workOrders: [],
    ...overrides,
  } as unknown as TurnContext;
}

function order(overrides: Record<string, unknown> = {}) {
  return {
    id: 'WO-1',
    operation: 'till',
    fieldId: 'F-001',
    status: 'queued',
    progressPct: 0,
    priority: 5,
    dueDay: 20,
    pausedReason: null,
    pausedDay: null,
    machineId: null,
    operatorId: null,
    acres: 10,
    ...overrides,
  };
}

describe('farm desk freshness', () => {
  test('is live when the build stamp matches the session', () => {
    const state = freshnessState(
      context({ builtAt: { day: 12, phase: 'morning', tick: 4 } }),
    );
    expect(state.stale).toBe(false);
    expect(state.label).toContain('day 12');
    expect(state.label).toContain('live');
  });

  test('turns stale when the phase moved past the build', () => {
    const state = freshnessState(
      context({
        session: { day: 12, phase: 'afternoon' },
        builtAt: { day: 12, phase: 'morning', tick: 4 },
      }),
    );
    expect(state.stale).toBe(true);
    expect(state.label).toContain('the farm has moved since');
  });

  test('says the build time is unpublished instead of guessing', () => {
    expect(freshnessState(context()).label).toBe('Build time not published');
  });
});

describe('needs you queue', () => {
  test('orders rows by due urgency, not by source', () => {
    const rows = needsYouRows(
      context({
        deadlines: [{ id: 'D-1', kind: 'loan', daysUntil: 5 }],
        alerts: [{ id: 'A-1', message: 'Pump down', severity: 'high' }],
        notices: [
          {
            id: 'N-1',
            message: 'Zone complete',
            day: 12,
            phase: 'morning',
            enablingTool: 'get_zone_detail',
          },
        ],
      }),
    );
    expect(rows.map((row) => row.id)).toEqual([
      'deadline:D-1',
      'alert:A-1',
      'notice:N-1',
    ]);
  });

  test('reads the paused rail with the auto-cancel countdown', () => {
    const rows = needsYouRows(
      context({
        workOrders: [order({ status: 'paused_weather' })],
        desks: {
          carryover: {
            orders: [
              {
                id: 'WO-1',
                status: 'paused_weather',
                pausedDays: 5,
                overdueDays: 2,
                overdueBumps: 1,
                bumpCap: 3,
                autoCancelDays: 12,
                machineHoldRemainingDays: 2,
                windowOpen: false,
              },
            ],
          },
        },
      }),
    );
    expect(rows[0]?.id).toBe('work-order:WO-1');
    expect(rows[0]?.detail).toContain('overdue 2d');
    expect(rows[0]?.detail).toContain('auto-cancels in 7d');
    expect(rows[0]?.detail).toContain('bumps 1/3');
    expect(rows[0]?.detail).toContain('resume window closed');
  });

  test('keeps an alert entity link and skips passive notices', () => {
    const rows = needsYouRows(
      context({
        alerts: [{ id: 'A-2', kind: 'event', message: 'Storm coming' }],
        notices: [{ id: 'N-2', message: 'Quiet note', day: 1, phase: 'night' }],
      }),
    );
    expect(rows[0]?.entity).toEqual({ kind: 'event', id: 'A-2' });
    expect(rows.some((row) => row.id === 'notice:N-2')).toBe(false);
  });
});

describe('cash strip', () => {
  test('labels the projection as an estimate and committed as unpublished', () => {
    const rows = cashStripRows(
      context({
        cashFlow: {
          horizonDays: 14,
          payableCents: 50_000,
          overdueCents: 0,
          runwayDays: 9,
          critical: false,
        },
      }),
    );
    expect(rows[0]).toMatchObject({ label: 'Cash on hand', state: 'settled' });
    const payables = rows.find((row) => row.label === 'Payables · 14d');
    expect(payables?.state).toBe('estimate');
    expect(rows.find((row) => row.label === 'Committed')?.state).toBe(
      'unavailable',
    );
  });

  test('states cash flow as unpublished when the engine omits it', () => {
    const rows = cashStripRows(context());
    expect(
      rows.find((row) => row.label === 'Cash flow')?.state,
    ).toBe('unavailable');
  });
});

describe('work orders desk', () => {
  test('groups by the engine status word', () => {
    const groups = workOrderStatusGroups([
      order({ id: 'WO-2', status: 'active' }),
      order({ id: 'WO-1', status: 'queued' }),
      order({ id: 'WO-3', status: 'queued' }),
    ]);
    expect(groups.map((group) => group.status)).toEqual(['active', 'queued']);
    expect(groups[1]?.orders).toHaveLength(2);
  });

  test('queue ranks by priority then due day', () => {
    const rows = queueRows([
      order({ id: 'WO-LOW', priority: 1, dueDay: 2 }),
      order({ id: 'WO-HIGH', priority: 9, dueDay: 30 }),
      order({ id: 'WO-EARLY', priority: 5, dueDay: 4 }),
      order({ id: 'WO-LATE', priority: 5, dueDay: 9 }),
      order({ id: 'WO-ACTIVE', status: 'active', priority: 99 }),
    ]);
    expect(rows.map((row) => row.id)).toEqual([
      'WO-HIGH',
      'WO-EARLY',
      'WO-LATE',
      'WO-LOW',
    ]);
  });

  test('paused rows survive a missing carry-over desk', () => {
    expect(pausedOrderRows(undefined)).toEqual([]);
    expect(
      pausedOrderRows({ orders: [{ id: 'WO-1', pausedDays: 3 }] })[0],
    ).toMatchObject({ id: 'WO-1', pausedDays: 3, overdueDays: 0 });
  });
});

describe('desk surfaces', () => {
  const full = () =>
    context({
      roundBudget: { used: 0, left: 4, max: 4 },
      domains: ['farm', 'livestock'],
      builtAt: { day: 12, phase: 'morning', tick: 3 },
      cashFlow: {
        horizonDays: 14,
        payableCents: 50_000,
        overdueCents: 0,
        runwayDays: 9,
        critical: false,
      },
      capacity: {
        active: 1,
        queued: 2,
        paused: 1,
        machineSlots: 3,
        crewSlots: 4,
        serviceableTrucks: 2,
      },
      workOrders: [order()],
      desks: {
        carryover: {
          orders: [
            {
              id: 'WO-1',
              status: 'paused_weather',
              pausedDays: 5,
              overdueDays: 0,
              overdueBumps: 0,
              autoCancelDays: 12,
              windowOpen: true,
            },
          ],
        },
      },
    });

  test('farm desk renders the domain strip and the honest cash labels', () => {
    const markup = renderToStaticMarkup(
      createElement(FarmDesk, { context: full(), actions: [] }),
    );
    expect(markup).toContain('Farm desk');
    expect(markup).toContain('livestock');
    expect(markup).toContain('Committed');
    expect(markup).toContain('(estimate)');
    expect(markup).toContain('live');
  });

  test('work orders desk renders the status, paused rail and capacity boards', () => {
    const markup = renderToStaticMarkup(
      createElement(WorkOrdersDesk, {
        context: full(),
        actions: [],
        onOpenAction: () => {},
      }),
    );
    expect(markup).toContain('Work orders');
    expect(markup).toContain('Paused / overdue');
    expect(markup).toContain('auto-cancels in 7d');
    expect(markup).toContain('Capacity');
    expect(markup).toContain('crew slots');
    expect(markup).toContain('resume window open');
  });
});
