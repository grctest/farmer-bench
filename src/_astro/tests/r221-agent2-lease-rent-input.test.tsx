/** Round-221 agent-2 sweep: lease renewal wizard offers an annual rent input defaulted to the current rent. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { LeaseRenewalWizard } from '../src/components/game/lease-renewal-wizard.tsx';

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

describe('lease renewal annual rent input', () => {
  test('defaults to the current rent from the lease record', () => {
    const html = renderToStaticMarkup(
      createElement(LeaseRenewalWizard, {
        context,
        actions: [],
        onOpenAction: () => undefined,
        onClose: () => undefined,
      }),
    );
    expect(html).toContain('Annual rent ($/season)');
    expect(html).toContain('value="4000"');
    expect(html).toContain('Current rent $4,000.00 per season');
  });
});
