/** Round-117 agent-2 sweep: processing batch outturn line. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProcessingDesk } from '../src/components/game/processing-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

describe('processing batch outturn', () => {
  test('renders the input, output and trim loss when published', () => {
    const base = harnessContext();
    const context = {
      ...base,
      desks: {
        valueAdded: {
          hasLines: true,
          lineCount: 1,
          maxLines: 4,
          batchCount: 1,
          batchesInFlight: 1,
          spoiledBatches: 0,
          lines: [],
          batches: [
            {
              id: 'BATCH-1',
              lineId: 'LINE-1',
              outputLotId: 'LOT-1',
              kind: 'cheese',
              producedYearIndex: 0,
              producedDay: 10,
              shelfLifeDays: 30,
              spoiled: false,
              ageDays: 5,
              daysToExpiry: 25,
              processedKg: 100,
              inputKg: 100,
              outputKg: 32.5,
              trimLossKg: 67.5,
              outputQuantity: 32.5,
              outputUnit: 'kg',
            },
          ],
          finishedLots: [],
          lineCatalog: [],
        },
      },
    } as unknown as TurnContext;
    const html = renderToStaticMarkup(
      React.createElement(ProcessingDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('100 kg in');
    expect(html).toContain('32.5 kg out');
    expect(html).toContain('trim 67.5 kg');
  });
});
