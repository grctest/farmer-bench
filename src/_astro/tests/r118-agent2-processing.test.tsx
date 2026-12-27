/** Round-118 agent-2 sweep: was/now reconciliation strip in the processing desk. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProcessingDesk } from '../src/components/game/processing-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

describe('processing source reconciliation', () => {
  test('renders the raw grade and value beside the finished grade', () => {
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
          lines: [
            {
              id: 'LINE-1',
              kind: 'cheese',
              label: 'Cheese line',
              capacityKgPerDay: 100,
              usedTodayKg: 100,
              remainingKg: 0,
              yieldRatio: 0.32,
              shelfLifeDays: 30,
              salePriceCentsPerKg: 9000,
              inputProductId: 'milk',
              inputAliases: [],
              capitalCents: 100,
            },
          ],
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
              sourceGrade: 'B',
              sourceValueCents: 500_000,
              outputQuantity: 32,
              outputUnit: 'kg',
              outputGrade: 'A',
            },
          ],
          finishedLots: [
            {
              lotId: 'LOT-1',
              productId: 'processed_cheese',
              quantity: 32,
              unit: 'kg',
              valueCents: 288_000,
              grade: 'A',
              registerPriceCentsPerKg: 9000,
              estimatedRevenueCents: 288_000,
            },
          ],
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
    expect(html).toContain('Was grade B');
    expect(html).toContain('$5,000.00');
    expect(html).toContain('now grade A');
  });
});
