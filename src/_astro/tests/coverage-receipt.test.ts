import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  CoverageReceipt,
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
});
