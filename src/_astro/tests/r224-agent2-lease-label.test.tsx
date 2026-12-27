/** Round-224 agent-2 sweep: lease renewal wizard leads with the record label, id secondary. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { LeaseRenewalWizard } from '../src/components/game/lease-renewal-wizard.tsx';

describe('lease renewal label-first rows', () => {
  test('shows the record label before the raw id', () => {
    const context = {
      session: { day: 10, roundsLeft: 4 },
      records: [
        {
          id: 'L-1',
          kind: 'lease',
          label: 'Home place',
          fields: { annualRentCents: 400_000, acres: 160, status: 'active' },
        },
      ],
      desks: {},
    } as unknown as TurnContext;
    const html = renderToStaticMarkup(
      createElement(LeaseRenewalWizard, {
        context,
        actions: [],
        onOpenAction: () => undefined,
        onClose: () => undefined,
      }),
    );
    const labelAt = html.indexOf('Home place');
    const idAt = html.indexOf('L-1');
    expect(labelAt).toBeGreaterThan(-1);
    expect(idAt).toBeGreaterThan(labelAt);
  });
});
