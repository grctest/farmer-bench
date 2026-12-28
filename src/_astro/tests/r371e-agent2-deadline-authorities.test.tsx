/** Round-371e agent-2 sweep: the office deadline list names the authority and flags a disagreement. */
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
    deadlines: [
      { kind: 'rent', daysUntil: 5, enablingTool: 'pay_land_rent' },
      { kind: 'rent', daysUntil: 5, enablingTool: 'renew_lease' },
    ],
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

describe('office deadline authorities', () => {
  test('flags two authorities for the same deadline kind', () => {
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
    expect(html).toContain('authorities disagree');
    expect(html).toContain('Pay land rent');
    expect(html).toContain('Renew lease');
  });
});
