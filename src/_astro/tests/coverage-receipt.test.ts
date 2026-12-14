import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  CoverageReceipt,
  coverageMapState,
  coverageReceiptRows,
} from '../src/components/game/coverage-receipt.tsx';

function order(overrides: Record<string, unknown> = {}) {
  return {
    id: 'WO-1',
    fieldId: 'F-001',
    operation: 'spray',
    status: 'active',
    progressPct: 40,
    priority: 5,
    dueDay: 20,
    pausedReason: null,
    pausedDay: null,
    machineId: null,
    operatorId: null,
    acres: 20,
    zoneProgress: { 'Z-2': 10, 'Z-1': 70 },
    doneAcres: 8,
    ...overrides,
  };
}

function context(workOrders: unknown[]): TurnContext {
  return { workOrders } as unknown as TurnContext;
}

describe('coverage receipt', () => {
  test('reads zone progress and worked acres, zones in id order', () => {
    const rows = coverageReceiptRows([
      order(),
      order({ id: 'WO-2', zoneProgress: undefined, doneAcres: undefined }),
    ] as never);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      orderId: 'WO-1',
      plannedAcres: 20,
      doneAcres: 8,
    });
    expect(rows[0]?.zones).toEqual([
      { zoneId: 'Z-1', progressPct: 70 },
      { zoneId: 'Z-2', progressPct: 10 },
    ]);
  });

  test('an unzoned run says so instead of drawing an empty mask', () => {
    const html = renderToStaticMarkup(
      createElement(CoverageReceipt, { context: context([]) }),
    );
    expect(html).toContain('No zoned pass is running');
    expect(html).toContain('get_grid_status');
  });

  test('renders worked versus planned acres and per-zone bars', () => {
    const html = renderToStaticMarkup(
      createElement(CoverageReceipt, { context: context([order()]) }),
    );
    expect(html).toContain('Coverage receipt');
    expect(html).toContain('8 of 20 ac');
    expect(html).toContain('Z-1 70% worked');
    expect(html).toContain('Z-2 10% worked');
    expect(html).toContain('not published');
  });

  test('keeps the exact percentage, names the caps and shows the engine fallback', () => {
    const html = renderToStaticMarkup(
      createElement(CoverageReceipt, {
        context: {
          workOrders: [
            order({ coverageRuns: 40, coverageInvariants: 'pass' }),
          ],
          spatial: {
            coverageCaps: { runCap: 512, cellCap: 100_000, maxCols: 316 },
            fields: [],
          },
          notices: [
            {
              id: 'N-1',
              code: 'WORK_ORDER_MASK_FALLBACK',
              message:
                '[work-orders] mask cap exceeded; falling back to permille bands: WO-1 (600 runs over cap)',
              day: 3,
              yearIndex: 0,
              phase: 'afternoon',
            },
          ],
        } as unknown as TurnContext,
      }),
    );
    expect(html).toContain('40% worked · exact');
    expect(html).toContain('512 runs');
    expect(html).toContain('100,000 cells');
    expect(html).toContain('resolution) is not a fallback cause');
    expect(html).toContain('Map simplified');
    expect(html).toContain('600 runs over cap');
    expect(html).toContain('40 coverage run(s) published');
  });

  test('a mask the projection does not carry is an honest unavailable state', () => {
    const row = coverageReceiptRows([order()] as never)[0];
    if (row === undefined) throw new Error('expected one coverage row');
    expect(coverageMapState(row)).toBe(
      'Map: unavailable - no mask runs are published for this order.',
    );
    const html = renderToStaticMarkup(
      createElement(CoverageReceipt, { context: context([order()]) }),
    );
    expect(html).toContain('Map: unavailable');
  });

  test('an invariant failure is a visible banner, never a silent blank', () => {
    const html = renderToStaticMarkup(
      createElement(CoverageReceipt, {
        context: context([
          order({
            coverageInvariants: 'fail',
            coverageInvariantsError:
              'coverage doneAcres must be within [0, orderAcres]',
          }),
        ]),
      }),
    );
    expect(html).toContain('be drawn safely for WO-1');
    expect(html).toContain('Progress is unchanged - report this.');
    expect(html).toContain('coverage doneAcres must be within');
    expect(html).toContain('Map withheld');
  });
});
