import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import type { ReactElement } from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  AlertRow,
  BasisChip,
  CalendarStrip,
  DateWindow,
  DeskKpiHeader,
  EntityPicker,
  LedgerTable,
  MetricGauge,
  MoneyValue,
  QueueBoard,
  Receipt,
  StatStrip,
  StatusCard,
  Timeline,
} from '../src/components/common/game-ui.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#game-ui]]
function render(element: ReactElement): Window {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window;
}

function textOf(element: ReactElement): string {
  return render(element).document.body.textContent ?? '';
}

describe('game ui primitives', () => {
  test('status card shows title, status, hint and actions', () => {
    const text = textOf(
      createElement(StatusCard, {
        title: 'Bin 3',
        status: 'low',
        tone: 'warning',
        hint: 'Aerate today.',
        actions: createElement('button', { type: 'button' }, 'Open'),
      }),
    );
    expect(text).toContain('Bin 3');
    expect(text).toContain('low');
    expect(text).toContain('Aerate today.');
    expect(text).toContain('Open');
  });

  test('alert row keeps the event identity, severity and way out', () => {
    const text = textOf(
      createElement(AlertRow, {
        id: 'crop:hail:F-1',
        kind: 'event',
        message: 'Hail damage on F-1',
        severity: 'high',
        enablingTool: 'get_field_microclimate',
      }),
    );
    expect(text).toContain('event:crop:hail:F-1');
    expect(text).toContain('high');
    expect(text).toContain('Hail damage on F-1');
    expect(text).toContain('get_field_microclimate');
  });

  test('alert row offers an Open button for the enabling tool', () => {
    const window = render(
      createElement(AlertRow, {
        id: 'crop:hail:F-1',
        kind: 'event',
        message: 'Hail damage on F-1',
        enablingTool: 'get_field_microclimate',
        onOpenTool: () => undefined,
      }),
    );
    const button = window.document.querySelector('button');
    expect(button?.textContent).toContain('Open get_field_microclimate');
  });

  test('metric gauge exposes an aria value', () => {
    const window = render(
      createElement(MetricGauge, {
        label: 'Moisture',
        value: 14.5,
        max: 20,
        unit: '%',
      }),
    );
    const bar = window.document.querySelector('progress');
    expect(bar?.getAttribute('aria-label')).toBe('Moisture');
    expect(bar?.getAttribute('value')).toBe('14.5');
    expect(bar?.getAttribute('max')).toBe('20');
  });

  test('band gauge names its markers and tags an estimate', () => {
    const window = render(
      createElement(MetricGauge, {
        label: 'Soil water',
        value: 61,
        max: 120,
        unit: ' mm',
        min: 30,
        target: 80,
        estimate: true,
      }),
    );
    const bar = window.document.querySelector('progress');
    expect(bar?.getAttribute('aria-valuetext')).toBe(
      '61 mm of 120 (min 30 mm, target 80 mm) estimate',
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('min 30 mm');
    expect(text).toContain('target 80 mm');
    expect(text).toContain('est.');
  });

  test('money value marks estimates', () => {
    const estimate = textOf(
      createElement(MoneyValue, { cents: 123_456, state: 'estimate' }),
    );
    expect(estimate).toContain('~');
    expect(estimate).toContain('est.');
    const settled = textOf(createElement(MoneyValue, { cents: 123_456 }));
    expect(settled).not.toContain('est.');
  });

  test('receipt renders rows and a footer', () => {
    const text = textOf(
      createElement(Receipt, {
        title: 'Sale',
        subtitle: 'Day 4',
        rows: [
          { label: 'Gross', value: '$10.00', kind: 'credit' },
          { label: 'Fee', value: '$1.00', kind: 'debit' },
          { label: 'Net', value: '$9.00', kind: 'total' },
        ],
        footer: 'thanks',
      }),
    );
    expect(text).toContain('Sale');
    expect(text).toContain('Day 4');
    expect(text).toContain('$10.00');
    expect(text).toContain('$9.00');
    expect(text).toContain('thanks');
  });

  test('stat strip lists labelled values', () => {
    const text = textOf(
      createElement(StatStrip, {
        items: [
          { label: 'Cash', value: '$5.00' },
          { label: 'Debt', value: '$1.00' },
        ],
      }),
    );
    expect(text).toContain('Cash');
    expect(text).toContain('$5.00');
    expect(text).toContain('Debt');
  });

  test('date window reports open and closed states', () => {
    const open = render(
      createElement(DateWindow, {
        label: 'Planting window',
        startDay: 10,
        endDay: 20,
        currentDay: 15,
      }),
    );
    expect(open.document.body.textContent).toContain('5 days left');
    expect(open.document.body.textContent).toContain('day 10–20');
    const bar = open.document.querySelector('[role="progressbar"]');
    expect(bar?.getAttribute('aria-valuenow')).toBe('50');
    const closed = textOf(
      createElement(DateWindow, {
        label: 'Planting window',
        startDay: 10,
        endDay: 20,
        currentDay: 25,
      }),
    );
    expect(closed).toContain('closed');
  });

  test('timeline renders items and an empty state', () => {
    const text = textOf(
      createElement(Timeline, {
        items: [
          { id: 'a', title: 'Delivered', at: 'day 3', detail: '12 loads' },
          { id: 'b', title: 'Settled', tone: 'success' },
        ],
      }),
    );
    expect(text).toContain('Delivered');
    expect(text).toContain('day 3');
    expect(text).toContain('Settled');
    expect(
      textOf(createElement(Timeline, { items: [], emptyLabel: 'No history' })),
    ).toContain('No history');
  });

  test('ledger table renders money columns and an empty state', () => {
    const text = textOf(
      createElement(LedgerTable, {
        title: 'Cash ledger',
        rows: [
          {
            label: 'Sale',
            creditCents: 10_000,
            balanceCents: 15_000,
          },
          { label: 'Fuel', debitCents: 2_500, note: 'diesel' },
        ],
      }),
    );
    expect(text).toContain('Cash ledger');
    expect(text).toContain('Sale');
    expect(text).toContain('$100.00');
    expect(text).toContain('$150.00');
    expect(text).toContain('$25.00');
    expect(text).toContain('diesel');
    expect(
      textOf(createElement(LedgerTable, { rows: [], emptyLabel: 'No moves' })),
    ).toContain('No moves');
  });

  test('queue board keeps order and shows statuses', () => {
    const window = render(
      createElement(QueueBoard, {
        items: [
          { id: 't1', title: 'Haul lot 1', status: 'booked', tone: 'info' },
          { id: 't2', title: 'Haul lot 2', status: 'late', tone: 'danger' },
        ],
        onSelect: () => undefined,
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Haul lot 1');
    expect(text).toContain('booked');
    expect(text).toContain('late');
    expect(window.document.querySelectorAll('button').length).toBe(2);
  });

  test('calendar strip marks the selected day', () => {
    const window = render(
      createElement(CalendarStrip, {
        days: [
          { day: 3, label: 'Mon', marker: 'delivery' },
          { day: 4, label: 'Tue', tone: 'warning' },
        ],
        selectedDay: 4,
        onSelect: () => undefined,
      }),
    );
    const buttons = [...window.document.querySelectorAll('button')];
    expect(
      buttons.map((button) => button.getAttribute('aria-pressed')),
    ).toEqual(['false', 'true']);
  });

  test('entity picker switches from select to searchable input', () => {
    const small = render(
      createElement(EntityPicker, {
        name: 'field_id',
        entities: [
          { value: 'F-1', label: 'North (F-1)' },
          { value: 'F-2', label: 'South (F-2)' },
        ],
        onChange: () => undefined,
      }),
    );
    expect(small.document.querySelector('select')).not.toBeNull();
    expect(small.document.querySelectorAll('option').length).toBe(3);

    const many = render(
      createElement(EntityPicker, {
        name: 'herd_id',
        entities: Array.from({ length: 25 }, (_, index) => ({
          value: `H-${index}`,
          label: `Herd ${index}`,
        })),
        onChange: () => undefined,
      }),
    );
    const input = many.document.querySelector('input');
    expect(input?.getAttribute('list')).toBe('herd_id-entity-options');
    expect(many.document.querySelectorAll('datalist option').length).toBe(25);
  });
});

describe('desk layout primitives', () => {
  test('domain desk renders title, stats, actions and body', async () => {
    const { DomainDesk } = await import(
      '../src/components/game/domain-desk.tsx'
    );
    const text = textOf(
      createElement(DomainDesk, {
        title: 'Water desk',
        subtitle: 'Rights, wells and pumps',
        stats: [{ label: 'Wells', value: 3 }],
        actions: createElement('button', { type: 'button' }, 'Book test'),
        children: createElement('p', null, 'No shortages.'),
      }),
    );
    expect(text).toContain('Water desk');
    expect(text).toContain('Rights, wells and pumps');
    expect(text).toContain('Wells');
    expect(text).toContain('Book test');
    expect(text).toContain('No shortages.');
  });

  test('record page formats cents and prompts for a selection', async () => {
    const { RecordPage } = await import(
      '../src/components/game/record-page.tsx'
    );
    const empty = textOf(createElement(RecordPage, { record: undefined }));
    expect(empty).toContain('Select a record');
    const text = textOf(
      createElement(RecordPage, {
        record: {
          kind: 'contract',
          id: 'C-1',
          label: 'Forward sale',
          fields: { balanceCents: 12_345, active: true },
        },
        liveMetrics: [{ label: 'remainingCents', value: 500 }],
      }),
    );
    expect(text).toContain('Forward sale');
    expect(text).toContain('$123.45');
    expect(text).toContain('yes');
    expect(text).toContain('$5.00');
  });
});

describe('desk KPI header', () => {
  test('labels each figure with its basis and keeps absent values explicit', () => {
    const text = textOf(
      createElement(DeskKpiHeader, {
        items: [
          { label: 'Cash', value: '$1,200.00', basis: 'settled' },
          {
            label: 'Covenant headroom',
            value: 'Not published',
            basis: 'not-published',
            detail: 'The lender slice publishes no headroom.',
          },
          { label: 'Drying cost', value: '~$40.00', basis: 'estimate' },
        ],
      }),
    );
    expect(text).toContain('Cash');
    expect(text).toContain('Settled');
    expect(text).toContain('Covenant headroom');
    expect(text).toContain('Not published');
    expect(text).toContain('The lender slice publishes no headroom.');
    expect(text).toContain('Estimate');
  });

  test('basis chips name the three bases', () => {
    expect(textOf(createElement(BasisChip, { basis: 'settled' }))).toBe(
      'Settled',
    );
    expect(textOf(createElement(BasisChip, { basis: 'estimate' }))).toBe(
      'Estimate',
    );
    expect(textOf(createElement(BasisChip, { basis: 'not-published' }))).toBe(
      'Not published',
    );
  });
});
