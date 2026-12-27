/** Round 173: neighbours desk renders the food-bank intake window. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { NeighboursDesk } from '../src/components/game/neighbours-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#r173-agent3-food-bank-intake]]
describe('food-bank intake window', () => {
  test('shows remaining units and the reset day', () => {
    const base = harnessContext() as unknown as TurnContext;
    const html = renderToStaticMarkup(
      createElement(NeighboursDesk, {
        context: {
          ...base,
          desks: {
            ...(base.desks ?? {}),
            community: {
              intake: {
                dailyCapUnits: 10,
                remainingUnits: 4,
                resetYearIndex: 0,
                resetDay: 60,
              },
            },
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Food-bank intake');
    expect(html).toContain('4 of 10 units left today');
    expect(html).toContain('resets year 1 day 60');
  });
});
