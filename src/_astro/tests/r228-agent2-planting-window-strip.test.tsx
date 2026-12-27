/** Round-228 agent-2 sweep: planting windows render on the shared work-window strip. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CropDesk } from '../src/components/game/crop-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';
import { calendarWindowRunDays } from '../src/game/crop-plan.ts';

describe('planting window strip', () => {
  test('converts a catalog month/day window to run days', () => {
    expect(
      calendarWindowRunDays({
        startMonth: 4,
        startDay: 15,
        endMonth: 5,
        endDay: 20,
      }),
    ).toEqual({ startDay: 105, endDay: 140 });
    expect(calendarWindowRunDays(undefined)).toBeUndefined();
  });

  test('CropDesk draws a work-window strip for each crop planting window', () => {
    const base = harnessContext();
    const crops = base.crops.map((crop, index) =>
      index === 0
        ? {
            ...(crop as Record<string, unknown>),
            plantingWindow: {
              start: { month: 4, day: 15 },
              end: { month: 5, day: 20 },
            },
          }
        : crop,
    );
    const html = renderToStaticMarkup(
      createElement(CropDesk, {
        context: { ...base, crops },
        actions: [],
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    );
    expect(html).toContain(' planting:');
  });
});
