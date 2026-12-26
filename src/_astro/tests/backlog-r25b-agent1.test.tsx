import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  SettlementReceiptBoard,
  settlementReceiptText,
} from '../src/components/game/market-depth.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r25b-agent1]]
function render(element: ReturnType<typeof createElement>): string {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window.document.body.textContent ?? '';
}

const itemized = {
  ticketId: 'SETTLE-WO-1-0-5-LOT-1',
  lotId: 'LOT-1',
  yearIndex: 0,
  day: 5,
  netCents: 10_000,
  workOrderId: 'WO-1',
  grossCents: 12_000,
  deductionsCents: -2_000,
  lines: [
    { label: 'gross', amountCents: 12_000 },
    { label: 'moisture_shrink', amountCents: -1_500 },
    { label: 'grade_discount', amountCents: -500 },
  ],
};

describe('round-25b itemized receipt board', () => {
  test('renders the persisted ticket lines instead of naming them unpublished', () => {
    const text = render(
      createElement(SettlementReceiptBoard, {
        board: { receipts: [itemized], totalCents: 10_000 },
      }),
    );
    expect(text).toContain('Gross');
    expect(text).toContain('$120.00');
    expect(text).toContain('Moisture Shrink');
    expect(text).toContain('Grade Discount');
    expect(text).toContain('Deductions');
    expect(text).not.toContain('lineItems: Not published');
  });

  test('copyable receipt text carries the itemized lines', () => {
    const text = settlementReceiptText(itemized);
    expect(text).toContain('Gross $120.00');
    expect(text).toContain('Moisture Shrink -$15.00');
    expect(text).toContain('Grade Discount -$5.00');
  });

  test('legacy receipt without lines keeps its plain text', () => {
    const legacy = {
      ticketId: 'SETTLE-LEGACY',
      lotId: 'LOT-2',
      yearIndex: 0,
      day: 1,
      netCents: 500,
    };
    expect(settlementReceiptText(legacy)).toBe(
      'Settlement SETTLE-LEGACY · lot LOT-2 · Y0 day 1 · net $5.00',
    );
  });
});
