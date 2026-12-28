/** Round-371 agent-2 sweep: the finance desk explains the two NAV bases and their difference. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { FinanceDesk } from '../src/components/game/finance-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

function context(): TurnContext {
  const base = harnessContext();
  return {
    ...base,
    desks: {
      ...(base.desks ?? {}),
      finance: {
        navCents: 100_000,
        liquidation: {
          holdingTotalCents: 100_000,
          forcedTotalCents: 80_000,
          haircutCents: 20_000,
          buckets: [
            {
              bucket: 'inventory',
              holdingCents: 100_000,
              forcedCents: 80_000,
              haircutCents: 20_000,
            },
          ],
        },
      },
    },
  } as unknown as TurnContext;
}

describe('two-base NAV explanation', () => {
  test('explains the holding and forced bases and the haircut between them', () => {
    const html = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: context(),
        actions: [] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Forced-sale basis');
    expect(html).toContain('Holding NAV is what the farm is worth');
    expect(html).toContain('forced NAV is what a liquidation realises');
    expect(html).toContain('haircut is the difference between the two bases');
  });
});
