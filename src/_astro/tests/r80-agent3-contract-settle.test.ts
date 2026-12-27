/** Round 80: disabled settlement shows its reason beside the Settle button. */
import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NegotiationTab } from '../src/components/game/contract-book.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#r80-agent3-contract-settle]]
function renderText(element: ReturnType<typeof createElement>): string {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window.document.body.textContent ?? '';
}

describe('negotiation settlement reason', () => {
  test('prints why Settle sale is disabled', () => {
    const book = {
      feeBands: [],
      settlementReceiptsCents: 0,
      defaultMarkers: [],
      blacklistedBuyers: [],
      appealEvidenceReady: false,
      negotiations: [
        {
          id: 'N-1',
          counterpartyId: 'B-1',
          counterpartyKind: 'buyer',
          subjectKind: 'output',
          status: 'accepted',
          openedYearIndex: 0,
          openedDay: 30,
          maxRounds: 4,
          markCents: 10_000,
          bandMinCents: 5_000,
          bandMaxCents: 20_000,
          bandMinMultiple: 0.5,
          bandMaxMultiple: 2,
          offers: [],
          agreedPriceCents: 3_000,
          enablingTool: 'get_negotiation_status',
        },
      ],
    };
    const text = renderText(
      createElement(NegotiationTab, { book } as never),
    );
    expect(text).toContain('Settle sale');
    expect(text).toContain(
      'The agreed price is outside the published band, so the engine would reject settlement.',
    );
  });
});
