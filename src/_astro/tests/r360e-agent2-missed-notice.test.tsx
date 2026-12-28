/** Round-360e agent-2 sweep: a missed notice deadline reads as missed with an explanation. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { LandDesk } from '../src/components/game/land-desk.tsx';

function context(): TurnContext {
  return {
    session: { day: 120, yearIndex: 0 },
    fields: [],
    records: [],
    deadlines: [
      { kind: 'lease_notice', daysUntil: -3, parcelId: 'parcel-1' },
    ],
    alerts: [],
    notices: [],
    desks: {},
  } as unknown as TurnContext;
}

describe('missed notice deadline', () => {
  test('labels the line as missed and explains there is no recurrence', () => {
    const html = renderToStaticMarkup(
      createElement(LandDesk, {
        context: context(),
        actions: [] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('3 days late · missed');
    expect(html).toContain('A missed notice deadline does not come back');
    expect(html).toContain('the listed obligation applies now');
  });
});
