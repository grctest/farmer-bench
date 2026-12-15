import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BuyerCard,
  buyerFacts,
  buyerSuspension,
  receivablesByBuyer,
} from '../src/components/game/buyer-card.tsx';
import type { CounterpartyStandingView } from '../src/game/desk-views.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#buyer-card]]
const buyer: CounterpartyStandingView = {
  counterpartyId: 'elevator',
  score: 72,
  band: 'trusted',
  priceMultiplier: 1.03,
  termsMultiplier: 1.01,
  reputationScore: 68,
  deliveryStanding: 76,
  deliveryMissPenaltyCents: 1500,
  blacklisted: false,
  blacklistCause: null,
};

function render(element: ReturnType<typeof createElement>): string {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window.document.body.textContent ?? '';
}

describe('buyer card', () => {
  test('shows every published standing fact', () => {
    const facts = buyerFacts(buyer, 25_000);
    expect(facts).toContainEqual({ label: 'Band', value: 'trusted' });
    expect(facts).toContainEqual({ label: 'Score', value: '72/100' });
    expect(facts).toContainEqual({ label: 'Price terms', value: '×1.03' });
    expect(facts).toContainEqual({ label: 'Payment terms', value: '×1.01' });
    expect(facts).toContainEqual({
      label: 'Reputation only',
      value: '68/100',
    });
    expect(facts).toContainEqual({
      label: 'Delivery standing',
      value: '76/100',
    });
    expect(facts).toContainEqual({
      label: 'Delivery-miss penalty',
      value: '$15.00',
    });
    expect(facts).toContainEqual({
      label: 'Outstanding receivable',
      value: '$250.00',
    });
  });

  test('names unpublished fields instead of guessing', () => {
    const sparse: CounterpartyStandingView = {
      counterpartyId: 'processor',
      score: 50,
      band: 'neutral',
      priceMultiplier: 1,
    };
    const facts = buyerFacts(sparse);
    expect(facts).toContainEqual({
      label: 'Payment terms',
      value: 'Not published',
      missing: true,
    });
    expect(facts).toContainEqual({
      label: 'Delivery standing',
      value: 'Not published',
      missing: true,
    });
    expect(facts).toContainEqual({
      label: 'Delivery-miss penalty',
      value: 'Not published',
      missing: true,
    });
    const text = render(createElement(BuyerCard, { buyer: sparse }));
    expect(text).toContain('Last-five delivery outcomes: Not published');
    expect(text).toContain('Payment record: Not published');
  });

  test('suspension names the authority that reported it', () => {
    expect(buyerSuspension(buyer)).toBeUndefined();
    expect(
      buyerSuspension({ ...buyer, blacklisted: true, blacklistCause: 'list' }),
    ).toBe('suspended · listed');
    expect(
      buyerSuspension({ ...buyer, blacklisted: true, blacklistCause: 'band' }),
    ).toBe('suspended · score band');
    expect(
      buyerSuspension({
        ...buyer,
        blacklisted: true,
        blacklistCause: undefined,
      }),
    ).toBe('suspended');
  });

  test('receivables sum from the published contract rows per buyer', () => {
    const totals = receivablesByBuyer({
      feeBands: [],
      settlementReceiptsCents: 0,
      defaultMarkers: [],
      blacklistedBuyers: [],
      appealEvidenceReady: false,
      receivables: [
        {
          contractId: 'C-1',
          buyer: 'elevator',
          dueYearIndex: 0,
          dueDay: 10,
          amountCents: 1000,
          status: 'open',
        },
        {
          contractId: 'C-2',
          buyer: 'elevator',
          dueYearIndex: 0,
          dueDay: 20,
          amountCents: 2500,
          status: 'open',
        },
        {
          contractId: 'C-3',
          buyer: 'processor',
          dueYearIndex: 0,
          dueDay: 30,
          amountCents: 400,
          status: 'open',
        },
      ],
    });
    expect(totals.get('elevator')).toBe(3500);
    expect(totals.get('processor')).toBe(400);
    expect(receivablesByBuyer(undefined).size).toBe(0);
  });
});
