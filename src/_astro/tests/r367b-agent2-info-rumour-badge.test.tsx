/** Round-367b agent-2 sweep: the office Info tab carries the new-rumour count badge. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { OfficeDialog } from '../src/components/game/office-dialog.tsx';

function context(): TurnContext {
  return {
    session: { day: 3, phase: 'plan', yearIndex: 0 },
    calendar: { yearIndex: 0 },
    tools: [],
    fields: [],
    herds: [],
    housings: [],
    records: [],
    alerts: [],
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
    desks: {
      information: {
        rumours: [{ id: 'r1' }, { id: 'r2' }],
      },
    },
  } as unknown as TurnContext;
}

describe('office info tab rumour badge', () => {
  test('shows a count badge for the new rumours', () => {
    const html = renderToStaticMarkup(
      createElement(OfficeDialog, {
        open: true,
        context: context(),
        detail: undefined,
        actions: [] as never,
        onOpenAction: () => undefined,
        onOpenToolIndex: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(html).toContain('2 new rumours');
  });

  test('hides the badge when there are no new rumours', () => {
    const base = context();
    (base as unknown as { desks: { information: { rumours: unknown[] } } }).desks.information.rumours =
      [];
    const html = renderToStaticMarkup(
      createElement(OfficeDialog, {
        open: true,
        context: base,
        detail: undefined,
        actions: [] as never,
        onOpenAction: () => undefined,
        onOpenToolIndex: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(html).not.toContain('new rumours');
  });
});
