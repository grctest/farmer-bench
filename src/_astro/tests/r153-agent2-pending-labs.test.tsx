/** Round-153 agent-2 sweep: pending lab results card on the water desk. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { WaterDesk } from '../src/components/game/water-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

function render(context: TurnContext): string {
  return renderToStaticMarkup(
    createElement(WaterDesk, {
      context,
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    }),
  );
}

describe('water desk pending lab results', () => {
  test('renders the field, result wait and zone from pendingSoilTest', () => {
    const base = harnessContext();
    const context = {
      ...base,
      fields: [
        ...(base.fields ?? []),
        {
          id: 'F-LAB',
          displayName: 'North 40',
          pendingSoilTest: {
            testId: 'SOIL-1',
            availableDay: 20,
            daysUntilAvailable: 10,
            zoneId: 'Z-1',
          },
        },
      ],
    } as unknown as TurnContext;
    const html = render(context);
    expect(html).toContain('Pending lab results');
    expect(html).toContain('North 40');
    expect(html).toContain('result in 10 day(s)');
    expect(html).toContain('day 20');
    expect(html).toContain('zone Z-1');
  });

  test('omits the card when no field has a pending test', () => {
    const html = render(harnessContext());
    expect(html).not.toContain('Pending lab results');
  });
});
