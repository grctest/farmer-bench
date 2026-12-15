import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import type { ReactElement } from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PreviewResult } from '../src/api/types.ts';
import {
  groupPreviewDetails,
  PreviewTicket,
} from '../src/components/play/preview-ticket.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#preview-ticket]]
function render(element: ReactElement): Window {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window;
}

function textOf(element: ReactElement): string {
  return render(element).document.body.textContent ?? '';
}

function result(overrides: Partial<PreviewResult> = {}): PreviewResult {
  return {
    name: 'sell_grain',
    ok: true,
    code: 'OK',
    stateChanged: true,
    changedSections: ['cash'],
    ...overrides,
  };
}

describe('groupPreviewDetails', () => {
  test('groups keys by pattern in the fixed group order', () => {
    const groups = groupPreviewDetails({
      notes: 'quiet',
      fieldId: 'F-1',
      dueDay: 3,
      blockedReason: 'lien',
      expectedYieldPct: 4,
      priceCents: 450,
    });
    expect(groups.map((entry) => entry.group)).toEqual([
      'money',
      'effect',
      'risk',
      'timing',
      'reference',
      'other',
    ]);
    expect(groups[0]?.rows.map((row) => row.label)).toEqual(['Price']);
    expect(groups[1]?.rows.map((row) => row.label)).toEqual([
      'Expected Yield Pct',
    ]);
  });

  test('drops empty groups and tolerates missing details', () => {
    expect(groupPreviewDetails(undefined)).toEqual([]);
    expect(groupPreviewDetails({})).toEqual([]);
    const groups = groupPreviewDetails({ feeCents: 25 });
    expect(groups).toHaveLength(1);
    expect(groups[0]?.group).toBe('money');
  });

  test('humanizes the last dotted segment and removes Cents', () => {
    const groups = groupPreviewDetails({
      'settlement.netFeeCents': 123_456,
      'quote.market_price': 12,
    });
    expect(groups[0]?.rows[0]?.label).toBe('Net Fee');
    expect(groups[0]?.rows[1]?.label).toBe('Market Price');
  });

  test('formats money, percentages, units and thousands', () => {
    const groups = groupPreviewDetails({
      netCents: 123_456,
      moisturePct: 14.5,
      quantityKg: 12_345,
      waterLitres: 500,
      dueDay: 3,
      quantity: 12_000,
    });
    const rows = groups.flatMap((entry) => entry.rows);
    const value = (label: string): string | undefined =>
      rows.find((row) => row.label === label)?.value;
    expect(value('Net')).toBe('$1,234.56');
    expect(value('Moisture Pct')).toBe('14.5%');
    expect(value('Quantity Kg')).toBe('12,345 kg');
    expect(value('Water Litres')).toBe('500 L');
    expect(value('Due Day')).toBe('3 days');
    expect(value('Quantity')).toBe('12,000');
  });

  test('marks estimate keys', () => {
    const groups = groupPreviewDetails({
      projectedYieldPct: 4,
      forecastPriceCents: 450,
      netCents: 100,
    });
    const rows = groups.flatMap((entry) => entry.rows);
    expect(rows.filter((row) => row.estimate).map((row) => row.label)).toEqual([
      'Forecast Price',
      'Projected Yield Pct',
    ]);
    expect(rows.find((row) => row.label === 'Net')?.estimate).toBe(false);
  });
});

describe('PreviewTicket', () => {
  test('renders an ok badge, humanized tool name and section chips', () => {
    const window = render(
      createElement(PreviewTicket, {
        result: result({ changedSections: ['cash', 'inventory'] }),
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('ok');
    expect(text).toContain('Sell Grain');
    expect(text).toContain('state changes');
    expect(text).toContain('Cash');
    expect(text).toContain('Inventory');
    expect(text).not.toContain('cash, inventory');
    expect(
      window.document.querySelectorAll('[aria-label="Changed sections"] li')
        .length,
    ).toBe(2);
  });

  test('renders a refused badge and the message', () => {
    const text = textOf(
      createElement(PreviewTicket, {
        result: result({
          ok: false,
          code: 'INSUFFICIENT_FUNDS',
          stateChanged: false,
          changedSections: [],
          message: 'Not enough cash.',
        }),
      }),
    );
    expect(text).toContain('refused');
    expect(text).toContain('Not enough cash.');
    expect(text).not.toContain('state changes');
  });

  test('renders grouped rows with estimates labelled', () => {
    const text = textOf(
      createElement(PreviewTicket, {
        result: result({
          details: {
            netCents: 123_456,
            expectedYieldPct: 4,
            blockedReason: '',
          },
        }),
      }),
    );
    expect(text).toContain('Money');
    expect(text).toContain('Net');
    expect(text).toContain('$1,234.56');
    expect(text).toContain('Effect');
    expect(text).toContain('Expected Yield Pct (estimate)');
    expect(text).toContain('~ 4%');
    expect(text).toContain('Risk');
    expect(text).toContain('Blocked Reason');
  });

  test('shows the empty state when there is nothing to report', () => {
    const text = textOf(createElement(PreviewTicket, { result: result() }));
    expect(text).toContain(
      'No preview details; the action would change nothing.',
    );
    const empty = textOf(
      createElement(PreviewTicket, {
        result: result({ details: {} }),
      }),
    );
    expect(empty).toContain(
      'No preview details; the action would change nothing.',
    );
  });
});
