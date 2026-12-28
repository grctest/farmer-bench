/** Round-353 agent-2 sweep: the parcel soil cell carries a productivity/pivot chip. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { EntityRecordView, TurnContext } from '../src/api/types.ts';
import { LandDesk } from '../src/components/game/land-desk.tsx';
import { parcelRows } from '../src/game/land-plan.ts';

function parcelRecord(): EntityRecordView {
  return {
    id: 'P-1',
    kind: 'parcel',
    label: 'Bottom quarter',
    fields: {
      acres: 80,
      soilClass: 'silt loam',
      productivityIndex: 82,
      irrigation: 'pivot',
    },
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

describe('parcel productivity and irrigation chips', () => {
  test('reads productivity and irrigation from the parcel fields', () => {
    const rows = parcelRows([parcelRecord()]);
    expect(rows[0]?.productivityIndex).toBe(82);
    expect(rows[0]?.irrigation).toBe('pivot');
  });

  test('renders the chips beside the soil class', () => {
    const html = renderToStaticMarkup(
      createElement(LandDesk, {
        context: context([parcelRecord()]),
        actions: [] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('silt loam');
    expect(html).toContain('PI 82');
    expect(html).toContain('Pivot');
  });
});
