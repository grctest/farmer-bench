import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  SettlementReceiptBoard,
  settlementReceiptText,
} from '../src/components/game/market-depth.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#settlement-receipts]]
function render(element: ReturnType<typeof createElement>): string {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window.document.body.textContent ?? '';
}

const receipt = {
  ticketId: 'SETTLE-WO-1-0-5-LOT-1',
  lotId: 'LOT-1',
  yearIndex: 0,
  day: 5,
  netCents: 12_345,
  workOrderId: 'WO-1',
};

describe('settlement receipts', () => {
  test('receipt text is a single copyable line', () => {
    expect(settlementReceiptText(receipt)).toBe(
      'Settlement SETTLE-WO-1-0-5-LOT-1 · lot LOT-1 · Y0 day 5 · net $123.45 · work order WO-1',
    );
    expect(
      settlementReceiptText({ ...receipt, workOrderId: undefined }),
    ).not.toContain('work order');
  });

  test('board shows the persisted nets and names unpresisted lines', () => {
    const text = render(
      createElement(SettlementReceiptBoard, {
        board: {
          receipts: [receipt],
          totalCents: 12_345,
          unpublished: [
            {
              field: 'lineItems',
              reason: 'the record stores the posted net',
            },
          ],
        },
      }),
    );
    expect(text).toContain('SETTLE-WO-1-0-5-LOT-1');
    expect(text).toContain('latest');
    expect(text).toContain('$123.45');
    expect(text).toContain('Lot LOT-1');
    expect(text).toContain('Copy receipt');
    expect(text).toContain(
      'lineItems: Not published (the record stores the posted net)',
    );
  });

  test('board compares the applied grade against the harvest grade', () => {
    const graded = {
      ...receipt,
      appliedGrade: 'US No. 2',
      harvestGrade: 'US No. 1',
    };
    const text = render(
      createElement(SettlementReceiptBoard, {
        board: { receipts: [graded], totalCents: graded.netCents },
      }),
    );
    expect(text).toContain('Grade US No. 2');
    expect(text).toContain('harvest US No. 1');
    expect(settlementReceiptText(graded)).toContain('grade US No. 2');
    expect(settlementReceiptText(graded)).toContain('harvest grade US No. 1');
  });

  test('empty board is explicit rather than blank', () => {
    const text = render(
      createElement(SettlementReceiptBoard, {
        board: { receipts: [], totalCents: 0 },
      }),
    );
    expect(text).toContain('No settlement receipts persisted yet.');
  });
});
