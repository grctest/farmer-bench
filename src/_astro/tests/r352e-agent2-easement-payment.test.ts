/** Round-352e agent-2 sweep: the easement row carries its payment band and annual payment. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { EntityRecordView } from '../src/api/types.ts';
import type { TurnContext } from '../src/api/types.ts';
import { LandDesk } from '../src/components/game/land-desk.tsx';
import { easementRows } from '../src/game/land-plan.ts';

function record(fields: Record<string, string | number>): EntityRecordView {
  return {
    id: 'E-1',
    kind: 'easement',
    label: 'Creek buffer',
    fields: { acres: 12, ...fields },
  } as EntityRecordView;
}

function context(records: readonly EntityRecordView[]): TurnContext {
  return {
    session: { day: 10, yearIndex: 0 },
    fields: [],
    records,
    deadlines: [],
    alerts: [],
    notices: [],
    desks: {},
  } as unknown as TurnContext;
}

describe('easement payment band and annual payment', () => {
  test('reads the payment band and annual payment from the easement record', () => {
    const rows = easementRows([
      record({ annualPaymentCents: 120_000, paymentBand: 'CRP tier 2' }),
    ]);
    expect(rows[0]?.annualPaymentCents).toBe(120_000);
    expect(rows[0]?.paymentBand).toBe('CRP tier 2');
  });

  test('renders the payment column with a not-reported state', () => {
    const html = renderToStaticMarkup(
      createElement(LandDesk, {
        context: context([
          record({ annualPaymentCents: 120_000, paymentBand: 'CRP tier 2' }),
        ]),
        actions: [] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Payment');
    expect(html).toContain('$1,200.00/yr');
    expect(html).toContain('CRP tier 2');
    const plain = renderToStaticMarkup(
      createElement(LandDesk, {
        context: context([record({})]),
        actions: [] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(plain).toContain('Payment');
    expect(plain).not.toContain('/yr');
  });
});
