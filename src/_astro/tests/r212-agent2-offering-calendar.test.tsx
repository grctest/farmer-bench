/** Round-212 agent-2 sweep: agritourism offering calendar strip on the Perennial desk. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { PerennialDesk } from '../src/components/game/perennial-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

describe('agritourism offering calendar', () => {
  test('draws the shared work-window strip for each offering season', () => {
    const base = harnessContext();
    const context = {
      ...base,
      desks: {
        ...(base.desks ?? {}),
        catalogues: {
          ...(base.desks?.catalogues ?? {}),
          agritourismOfferings: [
            {
              id: 'pick_your_own',
              label: 'Pick your own',
              pricePerHeadCents: 1_200,
              labourMinutesPerHead: 20,
              maxHeadsPerDay: 40,
              seasonStartDay: 180,
              seasonEndDay: 260,
              standingDelta: 0,
            },
          ],
        },
      },
    } as unknown as TurnContext;
    const html = renderToStaticMarkup(
      createElement(PerennialDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Agritourism offerings');
    expect(html).toContain('Pick your own');
    expect(html).toContain('aria-label="Pick your own:');
    expect(html).toContain('role="img"');
  });
});
