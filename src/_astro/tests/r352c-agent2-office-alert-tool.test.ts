/** Round-352c agent-2 sweep: the office overview names the alert cap and makes the enabling tool actionable. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { OfficeDialog } from '../src/components/game/office-dialog.tsx';

function context(): TurnContext {
  const alerts = Array.from({ length: 8 }, (_, index) => ({
    id: `alert-${index}`,
    kind: 'field',
    message: `Alert ${index}`,
    severity: 'medium',
    enablingTool: 'fence_check',
  }));
  return {
    session: { day: 3, phase: 'plan', yearIndex: 0 },
    calendar: { yearIndex: 0 },
    tools: [],
    fields: [],
    herds: [],
    housings: [],
    records: [],
    alerts,
    deadlines: [],
    marketPrices: [],
    inventory: [],
    workers: [],
    parlourCrew: [],
    finance: {
      cashCents: 100_000,
      debtCents: 0,
      navCents: 100_000,
      operatingLineCents: 50_000,
    },
    roundBudget: { left: 4 },
    desks: {},
  } as unknown as TurnContext;
}

describe('office overview alert cap and tool link', () => {
  test('names the cap and passes the enabling tool handler', () => {
    const html = renderToStaticMarkup(
      createElement(OfficeDialog, {
        open: true,
        context: context(),
        detail: undefined,
        actions: [] as never,
        onOpenAction: () => undefined,
        onOpenToolIndex: () => undefined,
        onOpenTool: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(html).toContain('Showing 6 of 8 alerts.');
    expect(html).toContain('Check fences');
  });
});
