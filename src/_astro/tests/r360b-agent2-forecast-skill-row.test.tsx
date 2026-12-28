/** Round-360b agent-2 sweep: each forecast row in the Info desk carries its skill summary. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { EntityRecordView, TurnContext } from '../src/api/types.ts';
import { InfoDesk } from '../src/components/game/info-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

function context(records: readonly EntityRecordView[]): TurnContext {
  return {
    ...harnessContext(),
    records,
  } as unknown as TurnContext;
}

describe('forecast skill row in the record list', () => {
  test('prints resolved/forecasts beside a forecast record', () => {
    const records = [
      {
        id: 'F-1',
        kind: 'forecast',
        label: 'Rain forecast 1',
        fields: { topic: 'rain' },
      },
      {
        id: 'F-2',
        kind: 'forecast',
        label: 'Rain forecast 2',
        fields: { topic: 'rain', error: 2 },
      },
    ] as unknown as EntityRecordView[];
    const html = renderToStaticMarkup(
      createElement(InfoDesk, {
        context: context(records),
        actions: [] as never,
        onOpenAction: () => undefined,
        defaultTab: 'settings',
      }),
    );
    expect(html).toContain('1/2 resolved');
  });
});
