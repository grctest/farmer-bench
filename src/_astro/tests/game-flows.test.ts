import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import type { ReactElement } from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ActionWizard,
  MarketBoard,
  PreviewPanel,
  SettlementTicket,
} from '../src/components/common/game-flows.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#game-flows]]
function render(element: ReactElement): Window {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window;
}

function textOf(element: ReactElement): string {
  return render(element).document.body.textContent ?? '';
}

describe('game flow primitives', () => {
  test('preview panel tags estimates and keeps line states', () => {
    const text = textOf(
      createElement(PreviewPanel, {
        state: 'estimate',
        lines: [
          { label: 'Gross', value: '$120.00' },
          {
            label: 'Net',
            value: '$110.00',
            tone: 'danger',
            state: 'estimate',
          },
        ],
        note: 'Prices move until settlement.',
      }),
    );
    expect(text).toContain('estimate');
    expect(text).toContain('Gross');
    expect(text).toContain('$110.00');
    expect(text).toContain('blocked');
    expect(text).toContain('Prices move until settlement.');
    const settled = textOf(
      createElement(PreviewPanel, {
        state: 'settled',
        lines: [{ label: 'Net', value: '$110.00' }],
      }),
    );
    expect(settled).toContain('settled');
  });

  test('settlement ticket totals to net and labels its state', () => {
    const text = textOf(
      createElement(SettlementTicket, {
        subtitle: 'Lot 4',
        rows: [
          { label: 'Gross', value: '$120.00', kind: 'credit' },
          { label: 'Basis', value: '-$10.00', kind: 'debit' },
        ],
        netCents: 11_000,
      }),
    );
    expect(text).toContain('Settlement ticket');
    expect(text).toContain('Lot 4');
    expect(text).toContain('$120.00');
    expect(text).toContain('$110.00');
    expect(text).toContain('estimate - not a promise');
    expect(
      textOf(
        createElement(SettlementTicket, {
          state: 'settled',
          rows: [],
          netCents: 0,
        }),
      ),
    ).toContain('settled');
  });

  test('market board shows quote, change, holding and sell affordance', () => {
    const text = textOf(
      createElement(MarketBoard, {
        prices: [
          { productId: 'corn', priceCents: 450, changeCents: 12 },
          { productId: 'soy', priceCents: 1_100, changeCents: -5 },
        ],
        inventory: new Map([
          ['corn', { quantity: 120, unit: 'bu', valueCents: 54_000 }],
        ]),
        onSell: () => undefined,
      }),
    );
    expect(text).toContain('corn');
    expect(text).toContain('$4.50');
    expect(text).toContain('+$0.12');
    expect(text).toContain('-$0.05');
    expect(text).toContain('120 bu');
    expect(text).toContain('Sell');
    expect(
      textOf(
        createElement(MarketBoard, {
          prices: [],
          inventory: new Map(),
        }),
      ),
    ).toContain('No prices reported yet.');
  });

  test('action wizard renders each stage and its controls', () => {
    const steps = [
      { id: 'field', label: 'Field' },
      { id: 'week', label: 'Week' },
    ];
    const step = render(
      createElement(ActionWizard, {
        title: 'Book contractor',
        steps,
        activeStep: 0,
        stage: 'step',
        onNext: () => undefined,
        onBack: () => undefined,
        children: createElement('p', null, 'Pick a field'),
      }),
    );
    const stepText = step.document.body.textContent ?? '';
    expect(stepText).toContain('Book contractor');
    expect(stepText).toContain('1. Field');
    expect(stepText).toContain('Pick a field');
    expect(stepText).toContain('Review');
    expect(stepText).not.toContain('Back');

    const preview = textOf(
      createElement(ActionWizard, {
        title: 'Book contractor',
        steps,
        activeStep: 1,
        stage: 'preview',
        onBack: () => undefined,
        onConfirm: () => undefined,
        children: null,
        preview: createElement('p', null, 'Crew-days: 3'),
      }),
    );
    expect(preview).toContain('Crew-days: 3');
    expect(preview).toContain('Confirm');
    expect(preview).toContain('Back');

    const receipt = textOf(
      createElement(ActionWizard, {
        title: 'Book contractor',
        steps,
        activeStep: 1,
        stage: 'receipt',
        onClose: () => undefined,
        children: null,
        receipt: createElement('p', null, 'Booked week 12'),
      }),
    );
    expect(receipt).toContain('Booked week 12');
    expect(receipt).toContain('Done');
    expect(receipt).not.toContain('Confirm');
  });
});
