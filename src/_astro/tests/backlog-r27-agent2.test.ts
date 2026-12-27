/** Round-27 engine projections: per-domain boundary verdicts on the Integrity desk. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { DayRecapDialog } from '../src/components/game/day-recap-dialog.tsx';
import { IntegrityDesk } from '../src/components/game/integrity-desk.tsx';
import { ShopDialog } from '../src/components/game/shop-dialog.tsx';
import {
  acknowledgeFinding,
  markFindingReported,
} from '../src/game/integrity-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r27-agent2]]
function markup(context: Record<string, unknown>): string {
  return renderToStaticMarkup(
    createElement(IntegrityDesk, {
      context: {
        turnId: 't',
        session: { sessionId: 's', day: 3, yearIndex: 0, phase: 'morning' },
        records: [],
        alerts: [],
        deadlines: [],
        finance: {
          cashCents: 100_000,
          debtCents: 0,
          operatingLineCents: 0,
          navCents: 100_000,
        },
        desks: {},
        tools: [],
        roundBudget: { used: 0, left: 3, max: 3 },
        ...context,
      } as unknown as TurnContext,
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
      defaultTab: 'boundaries',
    }),
  );
}

describe('integrity desk boundary verdicts', () => {
  test('renders per-domain pass/fail rows from the published boundaryVerdicts', () => {
    const html = markup({
      boundaryVerdicts: [
        { domain: 'clock', ok: true },
        { domain: 'finance', ok: false, error: 'cash must equal balance' },
      ],
    });
    expect(html).toContain('Domain invariant verdicts');
    expect(html).toContain('1 / 2 domains pass');
    expect(html).toContain('Clock');
    expect(html).toContain('Finance');
    expect(html).toContain('cash must equal balance');
  });

  test('stays with the not-published mutation gates when no verdicts are published', () => {
    const html = markup({});
    expect(html).not.toContain('Domain invariant verdicts');
    expect(html).toContain('no verdict published');
  });
});

describe('night close settlement categories', () => {
  test('renders per-category settlement rows with order numbers', () => {
    const html = renderToStaticMarkup(
      createElement(DayRecapDialog, {
        open: true,
        day: 12,
        nextDay: 13,
        delta: { cashDeltaCents: 0, newMessages: 0 } as never,
        suggestions: [],
        context: {
          session: { phase: 'morning', day: 13, yearIndex: 0 },
          nightClose: {
            yearIndex: 0,
            day: 12,
            postingCount: 2,
            revenueCents: 0,
            expensesCents: 25_000,
            netCents: -25_000,
            events: [],
            notices: [],
            completedWorkOrders: [],
            settlementRows: [
              {
                postingId: 'POST-000042',
                category: 'insurance',
                memo: 'Crop insurance premium',
                paidCents: 15_000,
                onceKey: 'settlement:insurance:0',
              },
              {
                postingId: 'POST-000043',
                category: 'payroll',
                memo: 'Payroll week 3',
                paidCents: 10_000,
              },
            ],
          },
        } as unknown as TurnContext,
      }),
    );
    expect(html).toContain('Settlement ticket · by category');
    expect(html).toContain('insurance');
    expect(html).toContain('Payroll week 3');
    expect(html).toContain('order POST-000042');
    expect(html).toContain('order POST-000043');
  });
});

describe('night close sleep receipt and settled order extras', () => {
  test('renders warnings-waited, night crew/machines and receipt fields', () => {
    const html = renderToStaticMarkup(
      createElement(DayRecapDialog, {
        open: true,
        day: 12,
        nextDay: 13,
        delta: { cashDeltaCents: 0, newMessages: 0 } as never,
        suggestions: [],
        context: {
          session: { phase: 'morning', day: 13, yearIndex: 0 },
          nightClose: {
            yearIndex: 0,
            day: 12,
            postingCount: 1,
            revenueCents: 0,
            expensesCents: 5000,
            netCents: -5000,
            events: [],
            notices: [
              {
                id: 'N-1',
                code: 'X',
                message: 'hello',
                day: 12,
                yearIndex: 0,
                phase: 'night',
              },
              {
                id: 'N-2',
                code: 'Y',
                message: 'y',
                day: 12,
                yearIndex: 0,
                phase: 'night',
              },
            ],
            orderChanges: [
              { orderId: 'WO-2', kind: 'auto-resumed' },
              {
                orderId: 'WO-3',
                kind: 'auto-cancelled',
                detail: 'auto-cancelled after 7 paused days',
              },
              {
                orderId: 'WO-4',
                kind: 'priority-bump',
                detail: '1 bump(s) applied',
              },
            ],
            completedWorkOrders: [
              {
                id: 'WO-1',
                operation: 'plant',
                fieldId: 'F-1',
                acres: 10,
                cropId: 'corn',
                seedUnits: 100,
                seedUnit: 'lb',
                seedExpenseCents: 5000,
                terminalDay: 12,
                terminalPhase: 'night',
                receiptId: 'AUD-1',
              },
            ],
          },
          workers: [
            { workerId: 'W-1', hoursUsedToday: 3 },
            { workerId: 'W-2', hoursUsedToday: 0 },
          ],
          machines: [
            { machineId: 'M-1', laidUp: true },
            { machineId: 'M-2', laidUp: false },
          ],
        } as unknown as TurnContext,
      }),
    );
    expect(html).toContain('2 warnings waited for you overnight');
    expect(html).toContain('On duty today: 1');
    expect(html).toContain('Resting: 1');
    expect(html).toContain('Parked (laid-up) machines: 1');
    expect(html).toContain('cost $50.00');
    expect(html).toContain('receipt AUD-1');
    expect(html).toContain('Order changes · last Night');
    expect(html).toContain('auto-resumed');
    expect(html).toContain('auto-cancelled after 7 paused days');
    expect(html).toContain('priority-bump');
  });
});

describe('finding report receipt id', () => {
  test('persists the server receipt id on the reported finding', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string): string | null => store.get(key) ?? null,
      setItem: (key: string, value: string): void => {
        store.set(key, value);
      },
    };
    acknowledgeFinding(storage, 's1', 'finding-1', '2026-01-01T00:00:00Z');
    const next = markFindingReported(
      storage,
      's1',
      'finding-1',
      '2026-01-01T00:00:00Z',
      'MISMATCH-abc',
    );
    expect(next['finding-1']?.receiptId).toBe('MISMATCH-abc');
  });
});

describe('shop dialog enterprise card', () => {
  test('renders the enterprise coverage card with an integrity desk link', () => {
    const html = renderToStaticMarkup(
      createElement(ShopDialog, {
        open: true,
        context: {
          products: [],
          finance: { cashCents: 1000 },
          desks: {
            domainCoverage: {
              rows: [{ domain: 'crop' }, { domain: 'dairy' }],
              activeCount: 1,
              toolsBasis: 'catalog',
              unpublished: [],
            },
          },
        } as never,
        orderProductKey: 'product_id',
        onChoose: () => undefined,
        onOpenDesk: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(html).toContain('Enterprise coverage');
    expect(html).toContain('1 active of 2 enterprise rows');
    expect(html).toContain('Open the Integrity desk');
  });
});
