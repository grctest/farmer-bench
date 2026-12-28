/** Round-367g agent-2 sweep: the negotiation session card shows the relationship band and session count. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NegotiationTab } from '../src/components/game/contract-book.tsx';
import type { ContractTermsView } from '../src/game/desk-views.ts';

function session(id: string): Record<string, unknown> {
  return {
    id,
    counterpartyId: 'elevator',
    counterpartyKind: 'buyer',
    subjectKind: 'output',
    status: 'open',
    openedYearIndex: 0,
    openedDay: 1,
    maxRounds: 4,
    markCents: 500,
    bandMinCents: 470,
    bandMaxCents: 530,
    offers: [],
    agreedPriceCents: null,
    relationshipScore: 62,
    enablingTool: 'get_negotiation_status',
  };
}

describe('negotiation session card band and count', () => {
  test('shows the relationship band and the session count for the counterparty', () => {
    const book = {
      negotiations: [session('N-1'), session('N-2')],
    } as unknown as ContractTermsView;
    const html = renderToStaticMarkup(
      createElement(NegotiationTab, { book }),
    );
    expect(html).toContain('relationship 62/100 (fair)');
    expect(html).toContain('2 sessions');
  });
});
